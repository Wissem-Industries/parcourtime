<script setup lang="ts">
import { type campaignView, type Unit, unitLabel } from '~/utils/view'

defineProps<{
  id: string
  view: ReturnType<typeof campaignView>
}>()

// The page is rendered at build time: the light script fills the values.
const units: Unit[] = ['days', 'hours', 'minutes', 'seconds']
</script>

<template>
  <section class="pt-hero-panel" :aria-labelledby="`countdown-title-${id}`">
    <p class="fr-text--sm fr-mb-1w pt-muted">Prochaine échéance</p>

    <h2 :id="`countdown-title-${id}`" class="fr-h3 fr-mb-1w" data-pt="deadlineTitle">
      {{ view.deadlineTitle }}
    </h2>
    <p class="fr-text--sm fr-mb-0" data-pt="deadlineDetail">
      {{ view.deadlineDetail }}
    </p>
    <p class="fr-text--sm fr-mt-1v fr-mb-0" data-pt="deadlineLocal" :hidden="!view.deadlineLocal">
      {{ view.deadlineLocal }}
    </p>

    <div
        class="pt-countdown fr-mt-3w"
        role="timer"
        :aria-label="view.countdownLabel ?? undefined"
        :hidden="!view.countdownLabel"
        data-pt="countdown"
    >
      <div v-for="unit in units" :key="unit" class="pt-countdown__item">
        <span class="pt-countdown__value" :data-pt="unit">–</span>
        <span class="pt-countdown__label" :data-pt="`${unit}Label`">{{ unitLabel(unit, 2) }}</span>
      </div>
    </div>
  </section>
</template>
