import { expect, type Page, test } from '@playwright/test'
import axe from 'axe-core'

const standards = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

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
  await page.evaluate(axe.source)
  const read = await page.evaluate(async (runOnly) => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly,
    })
    const { scrollWidth, clientWidth } = document.documentElement
    return {
      violations: violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target)}`),
      overflow: scrollWidth - clientWidth,
    }
  }, standards)
  if (read.overflow > 0) found.push(`wider than the screen by ${read.overflow} px`)
  return [...found, ...read.violations]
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

test('another campaign can be chosen, shared and left', async ({ page }) => {
  await page.goto('/')
  const heading = (id: string) => page.locator(`[data-campaign="${id}"] [data-pt="phaseTitle"]`)
  await expect(heading('2026-2027')).toBeVisible()

  await page.getByLabel('Campagne Parcoursup').selectOption('2025-2026')
  await expect(page).toHaveURL(/\?campagne=2025-2026$/)
  await expect(page).toHaveTitle(/2026/)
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
