<script setup>
// US 05 – Conteneur : affiche une MediaCard par brasserie reçue de l'API
import MediaCard from './MediaCard.vue'
import ErrorMess from './ErrorMess.vue';

defineProps({
  // Tableau de brasseries tel que renvoyé par l'API Open Brewery DB
  items: { type: Array, default: () => [] },
  // true après une recherche : permet d'afficher « aucun résultat »
  hasSearched: { type: Boolean, default: false },
  // nombre total de résultats (liste complète, filtres ou recherche)
  totalCount: { type: Number, default: null },
})

// On fait remonter le clic « Voir les détails » au composant parent
const emit = defineEmits(['details'])
</script>

<template>
  <section class="media-list">
    <template v-if="items.length">
      <p class="media-list__count" data-test="count">
        <template v-if="totalCount !== null">
          {{ items.length }} affichée{{ items.length > 1 ? 's' : '' }} sur {{ totalCount }} résultat{{ totalCount > 1 ?
            's' : '' }}
        </template>
        <template v-else>
          {{ items.length }} résultat{{ items.length > 1 ? 's' : '' }}
        </template>
      </p>
      <ul class="media-list__panel">
        <MediaCard v-for="brewery in items" :key="brewery.id" :brewery="brewery"
          @details="(id) => emit('details', id)" />
      </ul>
    </template>

    <div v-else-if="hasSearched">
      <ErrorMess :code="404" title="Not Found"
        message="Aucun élément correspondant à votre recherche n'a été trouvé. Essayez une autre recherche." />
    </div>
  </section>
</template>

<style scoped>
.media-list {
  width: 100%;
  margin: 24px 0 0;
}

.media-list__count {
  margin: 0 0 14px;
  font-size: 14px;
  color: var(--muted);
}

/* Grille de cartes : 1 à 3 colonnes selon la largeur */
.media-list__panel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
