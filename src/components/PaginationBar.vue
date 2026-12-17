<!-- ==========================================================================
     Fichier : src/components/PaginationBar.vue
     Rôle    : Affiche la pagination et transmet au parent la page sélectionnée.
     ========================================================================== -->

<script setup>
import { computed } from 'vue'

// Reçoit la page actuelle, les limites de pagination et l’état de chargement
const props = defineProps({
  page: {
    type: Number,
    required: true,
  },
  totalPages: {
    type: Number,
    default: null,
  },
  hasMore: {
    type: Boolean,
    default: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

// Signale au parent le numéro de la page demandée
const emit = defineEmits(['change-page'])

// Indique si la page actuelle est la première
const isFirstPage = computed(() => props.page <= 1)

// Détermine si la page actuelle est la dernière
const isLastPage = computed(() => {
  if (props.totalPages !== null) {
    return props.page >= props.totalPages
  }

  return !props.hasMore
})

// Demande au parent d’afficher la page indiquée
function goTo(targetPage) {
  if (props.disabled) return
  if (targetPage < 1) return
  if (props.totalPages !== null && targetPage > props.totalPages) return
  if (targetPage === props.page) return

  emit('change-page', targetPage)
}
</script>

<template>
  <nav class="pagination" aria-label="Pagination des brasseries">
    <button
      type="button"
      class="pagination__btn"
      :disabled="disabled || isFirstPage"
      @click="goTo(page - 1)"
    >
      ← Précédent
    </button>

    <span class="pagination__info">
      Page <strong>{{ page }}</strong>
      <template v-if="totalPages !== null"> / {{ totalPages }}</template>
    </span>

    <button
      type="button"
      class="pagination__btn"
      :disabled="disabled || isLastPage"
      @click="goTo(page + 1)"
    >
      Suivant →
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 28px;
}

.pagination__btn {
  padding: 0.45rem 0.95rem;
  font-size: 14px;
  border-radius: 999px;
  background: rgba(28, 19, 12, 0.5);
  border: 1px solid var(--line);
  color: inherit;
  cursor: pointer;
  transition: border-color 0.2s, opacity 0.2s;
}

.pagination__btn:hover:not(:disabled) {
  border-color: var(--amber);
}

.pagination__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination__info {
  font-size: 14px;
  color: var(--muted);
}

.pagination__info strong {
  color: var(--amber);
}
</style>