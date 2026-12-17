<!-- ==========================================================================
     Fichier : src/components/MediaList.vue
     Rôle    : Affiche les cartes des brasseries et le nombre de résultats.
     ========================================================================== -->

<script setup>
// Affiche une carte pour chaque brasserie reçue de l’API
import MediaCard from './MediaCard.vue'
import ErrorMess from './ErrorMess.vue'

// Reçoit les brasseries et les informations sur les résultats
defineProps({
  items: { type: Array, default: () => [] },
  hasSearched: { type: Boolean, default: false },
  totalCount: { type: Number, default: null },
})

// Transmet au parent l’identifiant de la brasserie sélectionnée
const emit = defineEmits(['details'])
</script>

<template>
  <section class="media-list">
    <template v-if="items.length">
      <p class="media-list__count" data-test="count">
        <template v-if="totalCount !== null">
          {{ items.length }} affichée{{ items.length > 1 ? 's' : '' }} sur
          {{ totalCount }} résultat{{ totalCount > 1 ? 's' : '' }}
        </template>
        <template v-else>
          {{ items.length }} résultat{{ items.length > 1 ? 's' : '' }}
        </template>
      </p>

      <ul class="media-list__panel">
        <MediaCard
          v-for="brewery in items"
          :key="brewery.id"
          :brewery="brewery"
          @details="(id) => emit('details', id)"
        />
      </ul>
    </template>

    <div v-else-if="hasSearched" data-test="empty">
      <ErrorMess
        :code="404"
        title="Not found"
        message="Aucun élément correspondant à votre recherche n'a été trouvé. Essayez une autre recherche."
      />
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

/* Affiche les cartes sur une à trois colonnes selon la largeur disponible */
.media-list__panel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
