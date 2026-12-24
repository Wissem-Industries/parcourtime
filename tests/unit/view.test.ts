import { describe, expect, it } from 'vitest'
import type { Campaign } from '../../app/types/parcoursup'
import { campaignView, cardState, localMoment, unitLabel } from '../../app/utils/view'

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
      status: 'finished',
      phaseTitle: 'Campagne terminée',
      phaseDescription: 'Toutes les phases de la campagne 2026-2027 sont passées.',
      phaseDates: null,
      deadlineTitle: 'Aucune échéance à venir',
      countdownLabel: null,
      remaining: null,
      progress: 100,
    })
  })

  it('tells a campaign to come from one whose dates are unknown', () => {
    const now = new Date('2026-10-01T12:00:00Z')
    expect(campaignView(campaign, now)).toMatchObject({
      status: 'upcoming',
      phaseTitle: 'La campagne n’a pas commencé',
    })
    const undated: Campaign = {
      ...campaign,
      phases: [{ ...phase, certainty: 'to_confirm', milestones: [] }],
    }
    expect(campaignView(undated, now)).toMatchObject({
      status: 'outside_calendar',
      phaseTitle: 'Aucune phase active',
    })
  })

  it('names the other phases that are open', () => {
    const second = { ...phase, id: 'suite', order: 2, title: 'Suite', displayDate: 'Du 1 au 9' }
    const both: Campaign = { ...campaign, phases: [second, phase] }
    const now = new Date('2027-02-01T12:00:00Z')
    expect(campaignView(both, now)).toMatchObject({
      phaseTitle: 'Vœux',
      alsoOpen: 'Suite (du 1 au 9)',
    })
    expect(campaignView(campaign, now).alsoOpen).toBeNull()
  })

  it('gives a closing hour on the clock of the visitor, only when it differs', () => {
    const closing = new Date('2027-03-12T23:59:59+01:00')
    expect(localMoment(closing, 'America/Guadeloupe')).toBe('vendredi 12 mars à 18:59')
    expect(localMoment(closing, 'Indian/Reunion')).toBe('samedi 13 mars à 02:59')
    expect(localMoment(closing, 'Europe/Brussels')).toBeNull()
    expect(localMoment(new Date('2027-04-01T23:59:59+02:00'), 'America/Cayenne')).toBe(
      'jeudi 1er avril à 18:59',
    )

    const stated: Campaign = {
      ...campaign,
      phases: [
        {
          ...phase,
          milestones: phase.milestones.map((milestone) => ({
            ...milestone,
            displayDate: '12 mars 2027 à 23h59 (heure de Paris)',
          })),
        },
      ],
    }
    const now = new Date('2027-03-01T12:00:00Z')
    expect(campaignView(stated, now, 'America/Guadeloupe').deadlineLocal).toBe(
      'Chez vous : vendredi 12 mars à 18:59.',
    )
    // A day without an hour is the same day everywhere.
    expect(campaignView(campaign, now, 'America/Guadeloupe').deadlineLocal).toBeNull()
  })

  it('writes zero and one in the singular', () => {
    expect([0, 1, 2].map((value) => unitLabel('days', value))).toEqual(['jour', 'jour', 'jours'])
  })

  it('gives each phase card its state', () => {
    expect(cardState(phase, new Date('2027-01-01T12:00:00Z'))).toBe('')
    expect(cardState(phase, new Date('2027-02-01T12:00:00Z'))).toBe('pt-phase-card--active')
    expect(cardState(phase, new Date('2027-04-01T12:00:00Z'))).toBe('pt-phase-card--finished')
  })
})
