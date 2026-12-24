<script setup lang="ts">
import { campaigns, defaultCampaignId, getCampaignById } from '~/data/parcoursup/campaigns'
import type { Campaign } from '~/types/parcoursup'
import { hasUnconfirmedDates } from '~/utils/calendar'
import { icsPath } from '~/utils/ics'
import { buildStructuredData, pageDescription, pageTitle, SITE_URL } from '~/utils/seo'
import { campaignView } from '~/utils/view'

// Rendered once, at build time, with every campaign: the light script (light/main.ts) shows the
// requested one and keeps the statuses, the countdown and the progress up to date.
const now = new Date()
const allCampaigns = campaigns as Campaign[]
const defaultCampaign = getCampaignById(defaultCampaignId) ?? (campaigns[0] as Campaign)
const socialImage = `https://parcourtime.wissem.pro/og.png?v=${defaultCampaign.lastUpdated}`

const title = pageTitle(defaultCampaign)
const description = pageDescription(defaultCampaign)
const views = allCampaigns.map((campaign) => ({
  campaign,
  view: campaignView(campaign, now),
  shown: campaign.id === defaultCampaign.id,
}))

useSeoMeta({
  title,
  description,
  robots: 'index, follow, max-image-preview:large',
  ogTitle: title,
  ogDescription: description,
  ogImage: socialImage,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  ogImageAlt: `Calendrier Parcoursup ${defaultCampaign.id} : les phases de la campagne`,
  ogType: 'website',
  ogSiteName: 'ParcourTime',
  ogLocale: 'fr_FR',
  ogUrl: SITE_URL,
  twitterCard: 'summary_large_image',
  twitterTitle: title,
  twitterDescription: description,
  twitterImage: socialImage,
})

useHead({
  script: [
    {
      key: 'structured-data',
      type: 'application/ld+json',
      textContent: JSON.stringify(buildStructuredData(defaultCampaign, allCampaigns)),
    },
  ],
})
</script>

<template>
  <div class="pt-page">
    <aside class="pt-affiliation-banner" aria-label="Avertissement">
      <div class="fr-container">
        Ce site n’est pas affilié à Parcoursup. Vérifiez toujours les
        informations importantes sur le site officiel.
      </div>
    </aside>

    <AppHeader/>

    <main id="content">
      <section class="pt-hero">
        <div class="fr-container">
          <div class="pt-toolbar fr-mb-4w">
            <div>
              <h1 class="fr-display--xs fr-mb-1w">
                Le calendrier Parcoursup, lisible au premier coup d’œil
              </h1>
              <p class="fr-text--lg fr-mb-0">
                ParcourTime suit les phases de la campagne, affiche la phase en
                cours et met en avant la prochaine échéance importante.
              </p>
            </div>

            <CampaignSelector :campaigns="allCampaigns" :selected="defaultCampaign.id"/>
          </div>

          <div
              v-for="{ campaign, view, shown } in views"
              :key="campaign.id"
              :data-campaign="campaign.id"
              :hidden="!shown"
          >
            <div
                v-if="hasUnconfirmedDates(campaign)"
                class="fr-alert fr-alert--warning fr-mb-4w"
            >
              <h2 class="fr-alert__title">Calendrier prévisionnel</h2>
              <p>
                Certaines dates de cette campagne sont des estimations. Elles seront mises à jour après publication du calendrier officiel.
              </p>
            </div>

            <div class="pt-hero-grid">
              <CurrentPhase :id="campaign.id" :view="view"/>
              <CountdownDisplay :id="campaign.id" :view="view"/>
            </div>
          </div>
        </div>
      </section>

      <section class="pt-section" aria-labelledby="timeline-title">
        <div class="fr-container">
          <div
              class="fr-grid-row fr-grid-row--gutters fr-grid-row--middle fr-mb-3w"
          >
            <div class="fr-col-12 fr-col-md-8">
              <h2 id="timeline-title" class="fr-h2 fr-mb-1w">
                Calendrier complet
              </h2>
              <p class="fr-text--lg fr-mb-0">
                Les phases sont triées chronologiquement, avec un état visuel
                clair pour distinguer ce qui est passé, actif ou à venir.
              </p>
            </div>
            <div class="fr-col-12 fr-col-md-4">
              <ul
                  v-for="{ campaign, shown } in views"
                  :key="campaign.id"
                  class="fr-btns-group fr-btns-group--sm pt-agenda-actions"
                  :data-campaign="campaign.id"
                  :hidden="!shown"
              >
                <li>
                  <a
                      class="fr-btn fr-btn--secondary"
                      :href="`webcal://parcourtime.wissem.pro${icsPath(campaign.id)}`"
                      title="S’abonner au calendrier Parcoursup dans mon agenda"
                  >
                    S’abonner dans mon agenda
                  </a>
                </li>
                <li>
                  <a
                      class="fr-btn fr-btn--tertiary"
                      :href="icsPath(campaign.id)"
                      :download="`parcoursup-${campaign.id}.ics`"
                  >
                    Télécharger les échéances (.ics)
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <PhaseTimeline
              v-for="{ campaign, shown } in views"
              :key="campaign.id"
              :campaign="campaign"
              :now="now"
              :data-campaign="campaign.id"
              :hidden="!shown"
          />
        </div>
      </section>

      <section
          id="about"
          class="pt-section pt-section--muted"
          aria-labelledby="about-title"
      >
        <div class="fr-container">
          <div class="fr-grid-row fr-grid-row--gutters">
            <div class="fr-col-12 fr-col-md-7">
              <h2 id="about-title" class="fr-h2">Parcoursup, c’est quoi ?</h2>
              <p class="fr-text--lg">
                Parcoursup est la plateforme nationale de préinscription en
                première année de l’enseignement supérieur en France. Elle
                centralise un dossier, un calendrier et les propositions
                d’admission des formations.
              </p>
              <p class="fr-mb-0">
                Ce site ne remplace pas votre dossier Parcoursup : il sert à
                rendre les grandes échéances plus faciles à suivre.
              </p>
            </div>

            <div class="fr-col-12 fr-col-md-5">
              <div class="fr-callout">
                <h3 class="fr-callout__title">Calendrier officiel</h3>
                <p class="fr-callout__text">
                  Consultez le calendrier institutionnel avant toute démarche importante.
                </p>
                <ul
                    v-for="{ campaign, shown } in views"
                    :key="campaign.id"
                    class="pt-source-list"
                    :data-campaign="campaign.id"
                    :hidden="!shown"
                >
                  <li
                      v-for="source in campaign.sources"
                      :key="source.id"
                  >
                    <a
                        class="fr-link"
                        :href="source.url"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                      {{ source.title }}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <AppFooter :campaigns="allCampaigns" :selected="defaultCampaign.id"/>
  </div>
</template>
