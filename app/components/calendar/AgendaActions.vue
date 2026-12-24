<script setup lang="ts">
import { icsPath } from '~/utils/ics'

const props = defineProps<{ id: string }>()

const path = icsPath(props.id)
const address = `parcourtime.wissem.pro${path}`
</script>

<template>
  <div>
    <ul class="fr-btns-group fr-btns-group--sm pt-agenda-actions">
      <li>
        <a
            class="fr-btn fr-btn--secondary"
            :href="`webcal://${address}`"
            title="S’abonner au calendrier Parcoursup dans mon agenda"
        >
          S’abonner dans mon agenda
        </a>
      </li>
      <li>
        <a class="fr-btn fr-btn--tertiary" :href="path" :download="`parcoursup-${id}.ics`">
          Télécharger les échéances (.ics)
        </a>
      </li>
    </ul>
    <!-- Nothing opens a webcal: link when no calendar application has claimed it. -->
    <details class="fr-text--sm fr-mb-0 pt-agenda-address">
      <summary>Rien ne s’ouvre ? S’abonner par l’adresse</summary>
      <p class="fr-text--sm fr-mt-1w fr-mb-1w">
        Dans Google Agenda ou Outlook, sur ordinateur, ajoutez un agenda à partir de cette adresse :
      </p>
      <p class="fr-text--sm fr-mb-1w"><strong>https://{{ address }}</strong></p>
      <button
          type="button"
          class="fr-btn fr-btn--sm fr-btn--tertiary"
          :data-pt-copy="`https://${address}`"
          hidden
      >
        Copier l’adresse
      </button>
      <span class="pt-copied" role="status"/>
    </details>
  </div>
</template>
