<!-- ==========================================================================
     Fichier : src/views/BreweryDetailView.vue
     Rôle    : Charge et affiche les détails d’une brasserie selon son identifiant.
     ========================================================================== -->

<script setup>
import { reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BreweryDetail from '../components/BreweryDetail.vue'
import { getBreweryById, toUserError } from '../services/breweries.js'

const route = useRoute()
const router = useRouter()

const state = reactive({
  brewery: null,
  isLoading: false,
  error: null,
})

// Charge les données de la brasserie et met à jour l’état de la vue
async function fetchBrewery(id) {
  if (!id) return

  state.isLoading = true
  state.error = null
  state.brewery = null

  try {
    state.brewery = await getBreweryById(id)
  } catch (err) {
    state.error = toUserError(err)
  } finally {
    state.isLoading = false
  }
}

// Revient à la liste des brasseries
function goBack() {
  router.push('/')
}

onMounted(() => {
  fetchBrewery(route.params.id)
})

// Recharge les données si l’identifiant change dans l’URL
watch(
  () => route.params.id,
  (newId) => {
    if (newId) fetchBrewery(newId)
  }
)
</script>

<template>
  <section class="container">
    <div v-if="state.isLoading" class="loader" role="status">
      <span class="spinner" aria-hidden="true"></span>
      Chargement de la brasserie...
    </div>

    <div v-else-if="state.error" class="error" role="alert">
      <p>{{ state.error.message }}</p>
      <p>Code : {{ state.error.code }}</p>
      <RouterLink to="/">← Retour à la liste</RouterLink>
    </div>

    <BreweryDetail
      v-else-if="state.brewery"
      :brewery="state.brewery"
      @back="goBack"
    />

    <div v-else>
      <p>Brasserie introuvable.</p>
      <RouterLink to="/">← Retour à la liste</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.container {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 20px;
}

.loader {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 32px;
  color: var(--muted);
}

.spinner {
  display: inline-block;
  width: 1.25rem;
  height: 1.25rem;
  margin-right: 0.5rem;
  border: 3px solid var(--line);
  border-top-color: var(--amber);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.error {
  max-width: 620px;
  margin: 24px auto 0;
  padding: 14px 16px;
  background: rgba(60, 18, 10, 0.9);
  border: 1px solid rgba(242, 163, 149, 0.4);
  border-left-width: 4px;
  border-radius: 10px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
