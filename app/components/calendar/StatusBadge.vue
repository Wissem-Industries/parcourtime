<script setup lang="ts">
import { DsfrBadge } from '@gouvminint/vue-dsfr'
import type { PhaseStatus } from '~/types/parcoursup'
import { statusBadge } from '~/utils/badges'

defineProps<{
  status: PhaseStatus
}>()
</script>

<template>
  <DsfrBadge v-bind="statusBadge(status)" data-pt="status"/>
</template>
