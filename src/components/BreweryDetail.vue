<!-- ==========================================================================
     Fichier : src/components/BreweryDetail.vue
     Rôle    : Affiche les informations détaillées d’une brasserie (adresse,
               téléphone, site web et carte Google Maps intégrée).
     ========================================================================== -->

<script setup>
import { computed } from 'vue'

const props = defineProps({
  brewery: { type: Object, required: true },
})

const emit = defineEmits(['back'])

// Assemble l’adresse (les lignes d'adresses) en ignorant les champs absents ou vides
const addressLines = computed(() => {
  const brewery = props.brewery
  // Prend address_1 en priorité, avec repli sur street si l’API renvoie ce champ
  const street = [
    brewery.address_1 ?? brewery.street,
    brewery.address_2,
    brewery.address_3,
  ].filter(Boolean)
  const city = [brewery.postal_code, brewery.city].filter(Boolean).join(' ')
  const region = [brewery.state_province, brewery.country].filter(Boolean).join(', ')

  return [...street, city, region].filter(Boolean)
})

// Écarte les URL de site web qui ne commencent pas par http:// ou https://
const websiteUrl = computed(() => {
  const url = props.brewery.website_url
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''
})

// Formate l’URL pour un affichage plus lisible dans le lien
const websiteLabel = computed(() =>
  websiteUrl.value.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
)
</script>

<template>
  <article class="detail" data-test="detail">
    <button
      type="button"
      class="detail__back"
      data-test="back"
      @click="emit('back')"
    >
      ← Retour à la liste
    </button>

    <h1>
      {{ brewery.name }}<template v-if="brewery.brewery_type">
        - {{ brewery.brewery_type }}</template
      >
    </h1>

    <dl>
      <dt>Adresse</dt>
      <dd data-test="address">
        <template v-if="addressLines.length">
          <span v-for="line in addressLines" :key="line">{{ line }}</span>
        </template>
        <span v-else class="detail__empty">Non renseignée</span>
      </dd>

      <dt>Contact</dt>
      <dd data-test="phone">
        <a v-if="brewery.phone" :href="`tel:${brewery.phone}`">
          {{ brewery.phone }}
        </a>
        <span v-else class="detail__empty">Non renseigné</span>
      </dd>

      <dt>Site web</dt>
      <dd data-test="website">
        <a
          v-if="websiteUrl"
          :href="websiteUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ websiteLabel }}
        </a>
        <span v-else class="detail__empty">Non renseigné</span>
      </dd>

      <dt>Maps</dt>
      <dd data-test="maps">
        <iframe
          v-if="brewery.latitude && brewery.longitude"
          width="550"
          height="400"
          style="border-radius: 10px"
          loading="lazy"
          allowfullscreen
          :src="`https://maps.google.com/maps?q=${brewery.latitude},${brewery.longitude}&z=15&output=embed`"
        ></iframe>
        <span v-else class="detail__empty">
          Aucune coordonnée disponible
        </span>
      </dd>
    </dl>
  </article>
</template>

<style scoped>
.detail {
  max-width: 760px;
  margin: 24px auto 0;
  text-align: left;
}

.detail__back {
  margin-bottom: 18px;
  padding: 0;
  font-size: 15px;
  color: var(--amber);
  background: none;
  border: none;
}

.detail__back:hover:not(:disabled) {
  color: var(--beige);
  background: none;
}

h1 {
  margin: 0 0 24px;
  font-size: clamp(1.8rem, 4vw, 2.6rem);
}

/* Disposition en deux colonnes : libellés à gauche, valeurs à droite */
dl {
  display: grid;
  grid-template-columns: 140px 1fr;
  margin: 0;
  padding: 8px 24px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
}

dt,
dd {
  padding: 16px 0;
}

dt {
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}

/* Ajoute un séparateur horizontal entre chaque bloc à partir du deuxième */
dt:not(:first-of-type),
dt:not(:first-of-type) + dd {
  border-top: 1px solid var(--line);
}

dd {
  display: flex;
  flex-direction: column;
  margin: 0;
  overflow-wrap: anywhere;
}

.detail__empty {
  font-style: italic;
  color: var(--muted);
}

/* Passage sur une seule colonne sur petit écran */
@media (max-width: 600px) {
  dl {
    grid-template-columns: 1fr;
    padding: 4px 18px;
  }

  dt {
    padding-bottom: 2px;
  }

  /* Évite une bordure entre le titre de champ et sa valeur empilée en dessous */
  dt + dd {
    padding-top: 0;
    border-top: none !important;
  }
}
</style>