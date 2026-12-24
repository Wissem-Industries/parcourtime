// Script of the page, which is served without Vue: shows the requested campaign and keeps its
// statuses, countdown and progress up to date.
import { campaigns, defaultCampaignId, getCampaignById } from '~/data/parcoursup/campaigns'
import { statusBadge } from '~/utils/badges'
import { getPhaseStatus } from '~/utils/calendar'
import { pageDescription, pageTitle } from '~/utils/seo'
import { campaignView, cardState, localMoment, type Unit, unitLabel } from '~/utils/view'

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
const select = document.querySelector<HTMLSelectElement>('#campaign-select')
let selectedId: string = defaultCampaignId

const each = (name: string, update: (element: HTMLElement) => void) => {
  for (const element of document.querySelectorAll<HTMLElement>(
    `[data-campaign="${selectedId}"] [data-pt="${name}"]`,
  )) {
    update(element)
  }
}

// Written only when it changes, so a screen reader and the browser have nothing to do each second.
const write = (element: Element, value: string) => {
  if (element.textContent !== value) element.textContent = value
}

const setBadge = (badge: Element | null, { label, type }: ReturnType<typeof statusBadge>) => {
  if (!badge || badge.textContent === label) return
  badge.className = badge.className.replace(/fr-badge--(?!sm)\w+/, `fr-badge--${type}`)
  const text = badge.querySelector('span') ?? badge
  text.textContent = label
}

const refresh = () => {
  const campaign = getCampaignById(selectedId)
  if (!campaign) return
  const now = new Date()
  const view = campaignView(campaign, now, timeZone)

  for (const name of [
    'phaseTitle',
    'phaseDescription',
    'progressLabel',
    'deadlineTitle',
    'deadlineDetail',
  ] as const) {
    each(name, (element) => write(element, view[name] ?? ''))
  }
  for (const name of ['phaseDates', 'alsoOpen'] as const) {
    each(name, (element) => {
      write(element, view[name] ?? '')
      if (element.parentElement) element.parentElement.hidden = !view[name]
    })
  }
  each('deadlineLocal', (element) => {
    write(element, view.deadlineLocal ?? '')
    element.hidden = !view.deadlineLocal
  })
  each('countdown', (element) => {
    element.hidden = !view.countdownLabel
    if (view.countdownLabel) element.ariaLabel = view.countdownLabel
  })
  if (view.remaining) {
    for (const [unit, value] of Object.entries(view.remaining) as [Unit, number][]) {
      each(unit, (element) => write(element, String(value)))
      each(`${unit}Label`, (element) => write(element, unitLabel(unit, value)))
    }
  }
  each('progress', (element) => {
    const { progress } = view
    if (progress === null) return
    element.ariaValueNow = String(Number(progress.toFixed(5)))
    element.ariaValueText = view.progressLabel
    const bar = element.firstElementChild
    if (bar instanceof HTMLElement) bar.style.width = `${progress}%`
  })
  setBadge(
    document.querySelector(`[data-campaign="${selectedId}"] .pt-hero-panel .fr-badge`),
    statusBadge(view.status),
  )
  for (const phase of campaign.phases) {
    const card = document.querySelector(
      `[data-campaign="${selectedId}"] [data-phase="${phase.id}"]`,
    )
    if (!card) continue
    const className = `fr-card pt-phase-card ${cardState(phase, now)}`.trim()
    if (card.className !== className) card.className = className
    setBadge(card.querySelector('.fr-badge'), statusBadge(getPhaseStatus(phase, now)))
  }
}

const show = (id: string) => {
  const campaign = getCampaignById(id)
  if (!campaign) return
  selectedId = id
  if (select) select.value = id
  for (const element of document.querySelectorAll<HTMLElement>('[data-campaign]')) {
    element.hidden = element.dataset.campaign !== id
  }
  document.title = pageTitle(campaign)
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', pageDescription(campaign))
  refresh()
}

const requested = () => {
  const id = new URLSearchParams(location.search).get('campagne') ?? ''
  return campaigns.some((campaign) => campaign.id === id) ? id : defaultCampaignId
}

select?.addEventListener('change', () => {
  const url = new URL(location.href)
  if (select.value === defaultCampaignId) url.searchParams.delete('campagne')
  else url.searchParams.set('campagne', select.value)
  history.replaceState(history.state, '', url)
  show(select.value)
})
addEventListener('popstate', () => show(requested()))

// The hours of the calendar are those of Paris: a visitor elsewhere also reads them on their clock.
for (const element of document.querySelectorAll<HTMLElement>('[data-pt-moment]')) {
  const local = localMoment(new Date(element.dataset.ptMoment ?? ''), timeZone)
  element.hidden = !local
  element.textContent = local && `· chez vous : ${local}`
}

// These buttons only work with this script, so the page leaves them hidden.
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-pt-copy]')) {
  button.hidden = false
  button.addEventListener('click', async () => {
    const { ptCopy = '' } = button.dataset
    const copied = await navigator.clipboard.writeText(ptCopy).then(
      () => true,
      () => false,
    )
    const status = button.nextElementSibling
    if (status) {
      write(
        status,
        copied ? 'Adresse copiée.' : 'Le navigateur refuse la copie : sélectionnez l’adresse.',
      )
    }
  })
}

// The bar starts from zero: the first frame shows it empty, then it fills.
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    show(requested())
    document.querySelector('[data-pt-outdated]')?.remove()
  }),
)
setInterval(refresh, 1000)

// Visits go through this origin (server/middleware/plausible-proxy.ts).
const count = async () => {
  const { init } = await import('@plausible-analytics/tracker')
  init({ domain: location.hostname, endpoint: '/_w/api/event' })
}
void count()
