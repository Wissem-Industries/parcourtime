import type { Campaign, ParcoursupPhase, PhaseStatus } from '~/types/parcoursup'
import {
  formatPhaseRange,
  getCampaignProgress,
  getCurrentPhase,
  getNextDeadline,
  getPhaseStatus,
} from './calendar'
import { splitDuration } from './duration'

const percent = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** What the hero shows for a campaign at a given time: rendered in the page, then kept up to date by the light script. */
export const campaignView = (campaign: Campaign, now: Date) => {
  const phase = getCurrentPhase(campaign, now)
  const deadline = getNextDeadline(campaign, now)
  const progress = getCampaignProgress(campaign, now)
  const status: PhaseStatus = phase ? getPhaseStatus(phase, now) : 'outside_calendar'
  return {
    status,
    phaseTitle: phase?.title ?? 'Aucune phase active',
    phaseDescription:
      phase?.shortDescription ??
      'La campagne est hors calendrier ou ses dates ne sont pas encore confirmées.',
    phaseDates: phase ? formatPhaseRange(phase) : null,
    progress,
    progressLabel: progress === null ? null : `${percent.format(progress)} %`,
    deadlineTitle: deadline?.title ?? 'Aucune échéance à venir',
    deadlineDetail: deadline
      ? `${deadline.displayDate} · ${deadline.phaseTitle}`
      : 'La campagne sélectionnée est terminée ou ses dates ne sont pas encore confirmées.',
    countdownLabel: deadline ? `Temps restant avant ${deadline.title}` : null,
    remaining: deadline ? splitDuration(deadline.date.getTime() - now.getTime()) : null,
  }
}

const CARD_STATES: Partial<Record<PhaseStatus, string>> = {
  active: 'pt-phase-card--active',
  finished: 'pt-phase-card--finished',
  date_unconfirmed: 'pt-phase-card--unconfirmed',
}

export const cardState = (phase: ParcoursupPhase, now: Date) =>
  CARD_STATES[getPhaseStatus(phase, now)] ?? ''
