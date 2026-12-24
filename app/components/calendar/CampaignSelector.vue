<script setup lang="ts">
import type { Campaign } from '~/types/parcoursup'

defineProps<{
  campaigns: Campaign[]
  selected: string
}>()
</script>

<template>
  <div class="fr-select-group pt-campaign">
    <label class="fr-label" for="campaign-select">Campagne Parcoursup</label>
    <select
        id="campaign-select"
        class="fr-select"
        name="campaign"
    >
      <option
          v-for="campaign in campaigns"
          :key="campaign.id"
          :value="campaign.id"
          :selected="campaign.id === selected"
      >
        {{ campaign.id }}
      </option>
    </select>
  </div>
</template>
