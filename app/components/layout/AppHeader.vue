<script setup lang="ts">
// The error page has no such section: from there, the link goes back to the calendar.
const about = useError().value ? '/#about' : '#about'
</script>

<template>
  <header role="banner" class="fr-header">
    <div class="fr-header__body">
      <div class="fr-container">
        <div class="fr-header__body-row">
          <div class="fr-header__brand fr-enlarge-link">
            <div class="fr-header__service">
              <NuxtLink to="/" title="Accueil - ParcourTime">
                ParcourTime
              </NuxtLink>
              <p class="fr-header__service-tagline">
                Calendrier Parcoursup clair et accessible
              </p>
            </div>
          </div>

          <div class="fr-header__tools">
            <div class="fr-header__tools-links">
              <ul class="fr-btns-group">
                <li>
                  <a
                      class="fr-btn fr-btn--tertiary-no-outline"
                      href="https://www.parcoursup.gouv.fr/"
                      title="Parcoursup officiel - nouvelle fenêtre"
                      target="_blank"
                      rel="noopener noreferrer"
                  >
                    Parcoursup officiel
                  </a>
                </li>
                <li>
                  <a class="fr-btn fr-btn--tertiary-no-outline" :href="about">
                    À propos
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>
