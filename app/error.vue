<script setup lang="ts">
import type { NuxtError } from '#app'
import { campaigns, defaultCampaignId } from '~/data/parcoursup/campaigns'

const props = defineProps<{ error: NuxtError }>()

const copy =
  props.error.statusCode === 404
    ? {
        title: 'Cette page n’existe pas',
        text: 'L’adresse contient peut-être une faute de frappe, ou la page a été retirée. ParcourTime tient en une seule page : le calendrier.',
      }
    : {
        title: 'La page n’a pas pu s’afficher',
        text: 'L’erreur vient du site, pas de vous. Réessayez dans quelques minutes, ou consultez le calendrier officiel.',
      }

useSeoMeta({ title: `${copy.title} | ParcourTime`, robots: 'noindex' })
</script>

<template>
  <div class="pt-page">
    <AppHeader/>

    <main id="content" class="pt-hero">
      <div class="fr-container">
        <p class="fr-text--sm fr-mb-1w pt-muted">Erreur {{ error.statusCode }}</p>
        <h1 class="fr-mb-2w">{{ copy.title }}</h1>
        <p class="fr-text--lg fr-mb-4w">{{ copy.text }}</p>
        <a class="fr-btn" href="/">Voir le calendrier</a>
      </div>
    </main>

    <AppFooter :campaigns="campaigns" :selected="defaultCampaignId"/>
  </div>
</template>
