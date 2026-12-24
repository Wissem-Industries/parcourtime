import type { Campaign, ParcoursupPhase, PhaseStatus } from '~/types/parcoursup'
import {
  formatPhaseRange,
  getCampaignProgress,
  getCurrentPhases,
  getNextDeadline,
  getPhaseStatus,
  PARIS,
  statesHour,
  writeFirst,
} from './calendar'
import { splitDuration } from './duration'

const percent = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const moment = (date: Date, timeZone: string) =>
  writeFirst(
    new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(date),
  )

/** The same moment on the clock of a visitor, when it is not the clock of Paris. */
export const localMoment = (date: Date, timeZone: string) => {
  const local = moment(date, timeZone)
  return local === moment(date, PARIS) ? null : local
}

const UNITS = { days: 'jour', hours: 'heure', minutes: 'minute', seconds: 'seconde' } as const
export type Unit = keyof typeof UNITS

/** In French, zero is singular: « 0 jour », « 1 jour », « 2 jours ». */
export const unitLabel = (unit: Unit, value: number) => `${UNITS[unit]}${value > 1 ? 's' : ''}`

/** What to say when no phase is open. */
const outsidePhases = (campaign: Campaign, now: Date) => {
  const statuses = new Set(campaign.phases.map((phase) => getPhaseStatus(phase, now)))
  const [only] = statuses
  if (statuses.size === 1 && only === 'finished') {
    return {
      status: 'finished' as const,
      phaseTitle: 'Campagne terminée',
      phaseDescription: `Toutes les phases de la campagne ${campaign.id} sont passées.`,
    }
  }
  if (statuses.size === 1 && only === 'upcoming') {
    return {
      status: 'upcoming' as const,
      phaseTitle: 'La campagne n’a pas commencé',
      phaseDescription: `Aucune phase de la campagne ${campaign.id} n’est encore ouverte.`,
    }
  }
  return {
    status: 'outside_calendar' as const,
    phaseTitle: 'Aucune phase active',
    phaseDescription: 'Aucune phase n’est ouverte, ou ses dates ne sont pas encore confirmées.',
  }
}

/** What the hero shows for a campaign at a given time: rendered in the page, then kept up to date by the light script. */
export const campaignView = (campaign: Campaign, now: Date, timeZone: string = PARIS) => {
  const [phase, ...others] = getCurrentPhases(campaign, now)
  const deadline = getNextDeadline(campaign, now)
  const progress = getCampaignProgress(campaign, now)
  const { status, phaseTitle, phaseDescription } = phase
    ? {
        status: 'active' as const,
        phaseTitle: phase.title,
        phaseDescription: phase.shortDescription,
      }
    : outsidePhases(campaign, now)
  const local =
    deadline && statesHour(deadline.displayDate) ? localMoment(deadline.date, timeZone) : null
  return {
    status,
    phaseTitle,
    phaseDescription,
    phaseDates: phase ? formatPhaseRange(phase) : null,
    alsoOpen: others.length
      ? others.map((other) => `${other.title} (${lowerFirst(formatPhaseRange(other))})`).join(', ')
      : null,
    progress,
    progressLabel: progress === null ? null : `${percent.format(progress)} %`,
    deadlineTitle: deadline?.title ?? 'Aucune échéance à venir',
    deadlineDetail: deadline
      ? `${deadline.displayDate} · ${deadline.phaseTitle}`
      : status === 'finished'
        ? 'Les dates de la campagne sont toutes passées.'
        : 'Les prochaines dates ne sont pas encore confirmées.',
    deadlineLocal: local && `Chez vous : ${local}.`,
    countdownLabel: deadline ? `Temps restant avant ${deadline.title}` : null,
    remaining: deadline ? splitDuration(deadline.date.getTime() - now.getTime()) : null,
  }
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

const CARD_STATES: Partial<Record<PhaseStatus, string>> = {
  active: 'pt-phase-card--active',
  finished: 'pt-phase-card--finished',
  date_unconfirmed: 'pt-phase-card--unconfirmed',
}

export const cardState = (phase: ParcoursupPhase, now: Date) =>
  CARD_STATES[getPhaseStatus(phase, now)] ?? ''
