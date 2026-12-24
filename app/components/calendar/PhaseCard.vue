<script setup lang="ts">
import type { ParcoursupPhase, Source } from '~/types/parcoursup'
import { formatPhaseRange, getPhaseStatus, statesHour } from '~/utils/calendar'
import { cardState } from '~/utils/view'

const props = defineProps<{
  phase: ParcoursupPhase
  now: Date
  sources: Source[]
}>()

const status = computed(() => getPhaseStatus(props.phase, props.now))
</script>

<template>
  <article class="fr-card pt-phase-card" :class="cardState(phase, now)" :data-phase="phase.id">
    <div class="fr-card__body">
      <div class="fr-card__content">
        <div class="pt-phase-meta">
          <StatusBadge :status="status"/>
          <CertaintyBadge :certainty="phase.certainty"/>
        </div>

        <h3 class="fr-card__title">
          {{ phase.title }}
        </h3>

        <p class="fr-card__desc">
          {{ phase.shortDescription }}
        </p>

        <p class="fr-text--sm fr-mb-2w">
          <strong>Dates :</strong> {{ formatPhaseRange(phase) }}
        </p>

        <div v-if="phase.milestones?.length" class="fr-mt-2w">
          <p class="fr-text--sm fr-mb-1w"><strong>Échéances clés</strong></p>
          <ul class="pt-milestone-list fr-text--sm">
            <li v-for="milestone in phase.milestones" :key="milestone.id">
              {{ milestone.title }}
              <span v-if="milestone.displayDate"
              >· {{ milestone.displayDate }}</span
              >
              <span
                  v-if="statesHour(milestone.displayDate)"
                  :data-pt-moment="milestone.date"
                  hidden
              />
              <span v-if="milestone.shortDescription">
                · {{ milestone.shortDescription }}
              </span>
            </li>
          </ul>
        </div>

        <p v-if="sources.length" class="fr-text--xs fr-mt-2w fr-mb-0 pt-muted">
          Source :
          <template v-for="(source, index) in sources" :key="source.id">
            <template v-if="index">, </template>
            <a
                :href="source.url"
                :title="`${source.title} - nouvelle fenêtre`"
                target="_blank"
                rel="noopener noreferrer"
            >{{ source.title }}</a>
          </template>
        </p>
      </div>
    </div>
  </article>
</template>
