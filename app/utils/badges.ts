import type { PhaseStatus } from '~/types/parcoursup'

/** Label and DSFR colour of a status, for the component and for the light script. */
export const statusBadge = (status: PhaseStatus) => {
  switch (status) {
    case 'active':
      return { label: 'En cours', type: 'success' as const }
    case 'upcoming':
      return { label: 'À venir', type: 'info' as const }
    case 'finished':
      return { label: 'Terminé', type: 'new' as const }
    case 'date_unconfirmed':
      return { label: 'Date à confirmer', type: 'warning' as const }
    case 'outside_calendar':
      return { label: 'Hors calendrier', type: 'info' as const }
  }
}
