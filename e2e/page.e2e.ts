import { expect, type Page, test } from '@playwright/test'
import axe from 'axe-core'

const standards = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/** The parts of the page that belong to the campaign on screen. */
const shown = (page: Page, name: string) =>
  page.locator(`[data-campaign]:not([hidden]) [data-pt="${name}"]`)

const accessibility = async (page: Page) => {
  await page.evaluate(axe.source)
  return page.evaluate(async (runOnly) => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly,
    })
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target)}`)
  }, standards)
}

/** What a visitor would notice: refused scripts, requests to other sites, accessibility, width. */
const inspect = async (page: Page, path: string) => {
  const found: string[] = []
  page.on('pageerror', (error) => found.push(`script error: ${error.message}`))
  page.on('console', (message) => {
    // The visit counter answers 502 here: its server is out of reach on purpose.
    if (message.type() === 'error' && !message.location().url.includes('/_w/'))
      found.push(`console: ${message.text()}`)
  })
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:4173/')) found.push(`outside: ${request.url()}`)
  })
  await page.goto(path, { waitUntil: 'networkidle' })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  if (overflow > 0) found.push(`wider than the screen by ${overflow} px`)
  return [...found, ...(await accessibility(page))]
}

for (const [screen, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['phone', { width: 360, height: 740 }],
] as const) {
  test(`the calendar is readable (${screen})`, async ({ page }) => {
    await page.setViewportSize(viewport)
    expect(await inspect(page, '/')).toEqual([])
  })
}

test('the page only loads its own two fonts, in their real weights', async ({ page }) => {
  const fonts: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(new URL(request.url()).pathname)
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(fonts.sort()).toEqual(['/fonts/Marianne-Bold.woff2', '/fonts/Marianne-Regular.woff2'])
})

test('a page built weeks ago shows the phase of today', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-10T12:00:00+01:00') })
  await page.goto('/?campagne=2026-2027')
  const campaign = page.locator('[data-campaign="2026-2027"]').first()
  await expect(campaign.locator('[data-pt="phaseTitle"]')).toHaveText(
    'Je m’inscris et je formule mes vœux',
  )
  await expect(campaign.locator('[data-pt="days"]')).toHaveText('1')

  // The phase changes while the page stays open.
  await page.clock.setFixedTime(new Date('2027-03-12T00:00:01+01:00'))
  await page.clock.runFor(1000)
  await expect(campaign.locator('[data-pt="phaseTitle"]')).toHaveText(
    'Je finalise mon dossier et je confirme mes vœux',
  )
})

for (const [screen, viewport] of [
  ['a small phone', { width: 360, height: 640 }],
  ['a laptop', { width: 1366, height: 650 }],
] as const) {
  test(`the next deadline and its countdown are on the first screen of ${screen}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(shown(page, 'deadlineTitle')).toBeInViewport({ ratio: 1 })
    await expect(shown(page, 'countdown')).toBeInViewport({ ratio: 1 })
  })
}

test('two phases open at the same time are both named', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-06-15T12:00:00+02:00') })
  await page.goto('/')
  await expect(shown(page, 'phaseTitle')).toHaveText(
    'Je reçois les réponses des formations et je décide',
  )
  await expect(page.getByText('Ouverte en même temps').filter({ visible: true })).toBeVisible()
  await expect(shown(page, 'alsoOpen')).toHaveText(
    'Phase d’admission complémentaire (du jeudi 10 juin au jeudi 9 septembre 2027)',
  )
})

test.describe('far from Paris', () => {
  test.use({ timezoneId: 'America/Guadeloupe' })

  test('a closing hour is also given on the clock of the visitor', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-03-11T15:00:00-04:00') })
    await page.goto('/')
    await expect(shown(page, 'deadlineDetail')).toContainText(
      'Jeudi 11 mars 2027 à 23h59 (heure de Paris)',
    )
    await expect(shown(page, 'deadlineLocal')).toHaveText('Chez vous : jeudi 11 mars à 18:59.')
    await expect(
      page.locator('[data-phase="confirmation"]').filter({ visible: true }),
    ).toContainText('chez vous : jeudi 1er avril à 17:59')
  })
})

test('the hour of Paris is enough in Paris', async ({ page }) => {
  await page.goto('/')
  await expect(shown(page, 'days')).not.toHaveText('–')
  await expect(page.getByText(/chez vous/i).filter({ visible: true })).toHaveCount(0)
})

test('the address of the calendar can be copied where nothing opens the link', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByText('Rien ne s’ouvre ?').filter({ visible: true }).click()
  await page.getByRole('button', { name: 'Copier l’adresse' }).click()
  await expect(page.getByText('Adresse copiée.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'https://parcourtime.wissem.pro/agenda/2026-2027.ics',
  )
})

test.describe('without the script', () => {
  test.use({ javaScriptEnabled: false })

  test('the page says that the phase may be out of date', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Cette page n’a pas pu se mettre à jour')).toBeVisible({
      timeout: 8000,
    })
    await expect(page.locator('[data-phase="voeux"]').filter({ visible: true })).toContainText(
      'Jeudi 11 mars 2027 à 23h59 (heure de Paris)',
    )
  })
})

test('with the script, that notice never shows', async ({ page }) => {
  await page.goto('/')
  await expect(shown(page, 'days')).not.toHaveText('–')
  await expect(page.getByText('Cette page n’a pas pu se mettre à jour')).toHaveCount(0)
})

test('an unknown address says so and leads to the calendar', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404')) problems.push(message.text())
  })
  const response = await page.goto('/une-page-retiree')
  expect(response?.status()).toBe(404)
  await expect(page).toHaveTitle('Cette page n’existe pas | ParcourTime')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cette page n’existe pas')
  expect(await accessibility(page)).toEqual([])
  expect(problems).toEqual([])
  await page.getByRole('link', { name: 'Voir le calendrier' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('another campaign can be chosen, shared and left', async ({ page }) => {
  await page.goto('/')
  const heading = (id: string) => page.locator(`[data-campaign="${id}"] [data-pt="phaseTitle"]`)
  await expect(heading('2026-2027')).toBeVisible()

  await page.getByLabel('Campagne Parcoursup').selectOption('2025-2026')
  await expect(page).toHaveURL(/\?campagne=2025-2026$/)
  await expect(page).toHaveTitle(/2026/)
  await expect(heading('2025-2026')).toHaveText('Campagne terminée')
  await expect(heading('2025-2026')).toBeVisible()
  await expect(heading('2026-2027')).toBeHidden()

  await page.reload()
  await expect(heading('2025-2026')).toBeVisible()
  await page.getByLabel('Campagne Parcoursup').selectOption('2026-2027')
  await expect(page).toHaveURL(/\/$/)
})

test('a request too large to be a visit is refused before it is read', async ({ request }) => {
  const response = await request.post('/_w/api/event', { data: 'x'.repeat(65 * 1024) })
  expect(response.status()).toBe(413)
})
