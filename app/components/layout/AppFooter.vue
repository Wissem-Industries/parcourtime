<script setup lang="ts">
import type { Campaign } from '~/types/parcoursup'
import { formatIsoDay } from '~/utils/calendar'

defineProps<{
  campaigns: Campaign[]
  selected: string
}>()
</script>

<template>
  <footer class="fr-footer" role="contentinfo">
    <div class="fr-container">
      <div class="fr-footer__body">
        <div class="fr-footer__brand fr-enlarge-link">
          <strong>ParcourTime</strong>
        </div>
        <div class="fr-footer__content">
          <p class="fr-footer__content-desc pt-footer-note">
            ParcourTime est un projet de Wissem’s Industries, indépendant et non officiel. Vérifiez le calendrier Parcoursup avant toute démarche.
          </p>
          <p class="fr-text--sm fr-mb-0">
            Dernière mise à jour des données :
            <span
                v-for="campaign in campaigns"
                :key="campaign.id"
                :data-campaign="campaign.id"
                :hidden="campaign.id !== selected"
            >{{ formatIsoDay(campaign.lastUpdated) }}.</span>
          </p>
        </div>
      </div>

      <div class="fr-footer__bottom pt-footer-bottom">
        <ul class="fr-footer__bottom-list pt-footer-links">
          <li>
            <a
                class="fr-footer__bottom-link"
                href="https://www.parcoursup.gouv.fr/"
                title="Parcoursup - nouvelle fenêtre"
                target="_blank"
                rel="noopener noreferrer"
            >
              Parcoursup
            </a>
          </li>
          <li>
            <a
                class="fr-footer__bottom-link"
                href="https://www.parcoursup.gouv.fr/calendrier"
                title="Calendrier officiel - nouvelle fenêtre"
                target="_blank"
                rel="noopener noreferrer"
            >
              Calendrier officiel
            </a>
          </li>
          <li>
            <a
                class="fr-footer__bottom-link pt-footer-signature"
                href="https://www.wissem.pro/"
                title="Wissem’s Industries - nouvelle fenêtre"
                target="_blank"
                rel="noopener noreferrer"
            >
              Wissem’s Industries
            </a>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>
