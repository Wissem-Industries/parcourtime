import { describe, expect, it } from 'vitest'
import type { Campaign } from '../../app/types/parcoursup'
import { campaignView, cardState } from '../../app/utils/view'

const phase = {
  id: 'voeux',
  order: 1,
  title: 'Vœux',
  shortDescription: 'Choisir ses formations.',
  start: '2027-01-20T08:00:00+01:00',
  end: '2027-03-12T23:59:59+01:00',
  certainty: 'official' as const,
  sourceIds: [],
  milestones: [
    {
      id: 'fin',
      title: 'Dernier jour',
      date: '2027-03-12T23:59:59+01:00',
      displayDate: '12 mars 2027',
      certainty: 'official' as const,
      sourceIds: [],
    },
  ],
}
const campaign: Campaign = {
  id: '2026-2027',
  label: '2026-2027',
  timezone: 'Europe/Paris',
  lastUpdated: '2026-12-01',
  sources: [],
  phases: [phase],
}

describe('campaignView', () => {
  it('shows the current phase and the time left before its deadline', () => {
    const view = campaignView(campaign, new Date('2027-03-11T22:59:58+01:00'))
    expect(view).toMatchObject({
      status: 'active',
      phaseTitle: 'Vœux',
      deadlineDetail: '12 mars 2027 · Vœux',
      countdownLabel: 'Temps restant avant Dernier jour',
      remaining: { days: 1, hours: 1, minutes: 0, seconds: 1 },
    })
    expect(view.progressLabel).toMatch(/^9\d,\d\d %$/)
  })

  it('says so when the campaign is over', () => {
    const view = campaignView(campaign, new Date('2027-10-01T12:00:00Z'))
    expect(view).toMatchObject({
      status: 'outside_calendar',
      phaseTitle: 'Aucune phase active',
      phaseDates: null,
      deadlineTitle: 'Aucune échéance à venir',
      countdownLabel: null,
      remaining: null,
      progress: 100,
    })
  })

  it('gives each phase card its state', () => {
    expect(cardState(phase, new Date('2027-01-01T12:00:00Z'))).toBe('')
    expect(cardState(phase, new Date('2027-02-01T12:00:00Z'))).toBe('pt-phase-card--active')
    expect(cardState(phase, new Date('2027-04-01T12:00:00Z'))).toBe('pt-phase-card--finished')
  })
})
