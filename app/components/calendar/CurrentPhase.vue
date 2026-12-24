<script setup lang="ts">
import type { campaignView } from '~/utils/view'

defineProps<{
  id: string
  view: ReturnType<typeof campaignView>
}>()
</script>

<template>
  <section class="pt-hero-panel" :aria-labelledby="`current-phase-title-${id}`">
    <p class="fr-text--sm fr-mb-1w pt-muted">Phase actuelle</p>
    <div class="pt-phase-meta">
      <StatusBadge :status="view.status"/>
    </div>

    <h2 :id="`current-phase-title-${id}`" class="fr-h2 fr-mb-1w" data-pt="phaseTitle">
      {{ view.phaseTitle }}
    </h2>
    <p class="fr-text--lg" data-pt="phaseDescription">
      {{ view.phaseDescription }}
    </p>
    <p class="fr-text--sm fr-mb-1w" :hidden="!view.phaseDates">
      <strong>Dates :</strong> <span data-pt="phaseDates">{{ view.phaseDates }}</span>
    </p>
    <p class="fr-text--sm fr-mb-1w" :hidden="!view.alsoOpen">
      <strong>Ouverte en même temps :</strong> <span data-pt="alsoOpen">{{ view.alsoOpen }}</span>
    </p>

    <div v-if="view.progress !== null" class="pt-progress-card fr-mt-4w">
      <div class="pt-progress-card__header">
        <p class="fr-text--sm fr-mb-0">Progression du calendrier</p>
        <strong data-pt="progressLabel">{{ view.progressLabel }}</strong>
      </div>

      <div
          class="pt-progress"
          role="progressbar"
          aria-label="Progression du calendrier Parcoursup"
          :aria-valuetext="view.progressLabel ?? undefined"
          :aria-valuenow="Number(view.progress.toFixed(5))"
          aria-valuemin="0"
          aria-valuemax="100"
          data-pt="progress"
      >
        <div class="pt-progress__bar" style="width: 0%"/>
      </div>

      <p class="fr-text--sm fr-mt-2w fr-mb-0">
        La progression commence 30 jours avant l’ouverture de la
        campagne et avance jusqu’à sa fin.
      </p>
    </div>
  </section>
</template>
