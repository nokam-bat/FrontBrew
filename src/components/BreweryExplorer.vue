<!--
  Fichier : src/components/BreweryExplorer.vue
  Rôle    : Orchestre la recherche, les filtres, la pagination et l’affichage de la liste des
            brasseries.
-->

<script setup>
import { reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import MediaList from '../components/MediaList.vue'
import ErrorMess from './ErrorMess.vue'
import SearchBar from '../components/SearchBar.vue'
import BreweryFilters from '../components/BreweryFilters.vue'
import {
  searchBreweries as searchBreweriesApi,
  filterBreweries as filterBreweriesApi,
  buildFilterParams,
  toUserError,
} from '../services/breweries.js'
import PaginationBar from './PaginationBar.vue'

const router = useRouter()

// La liste contient la page visible ; allSearchResults conserve les résultats
// de la recherche textuelle pour changer de page sans nouvelle requête.
const state = reactive({
  breweries: [],
  allSearchResults: [],
  showBreweries: true,
  error: null,
  isLoading: false,
  hasSearched: false,
  page: 1,
  perPage: 21,
  // null indique que le total est inconnu ; PaginationBar utilise alors hasMore.
  totalPages: null,
  activeFilters: null,
  isPaginated: true,
  totalCount: null,
})

// Découpe les résultats déjà reçus en pages de perPage éléments.
function sliceSearchPage(page) {
  const start = (page - 1) * state.perPage
  const end = start + state.perPage
  state.breweries = state.allSearchResults.slice(start, end)
  state.page = page
}

// Change de page en conservant le mode d’affichage et les filtres actifs
function goToPage(newPage) {
  if (state.allSearchResults.length > 0) {
    sliceSearchPage(newPage)
    return
  }

  return loadBreweries(newPage, state.activeFilters)
}

// Complète le message du service avec le titre attendu par ErrorMess.
function formatFallbackError(error) {
  const { code, message } = toUserError(error)
  const title = code === 'ERR_NETWORK'
    ? 'Network Error'
    : code === 422
      ? 'Unprocessable Content'
      : error.name || 'Erreur'
  return {
    code,
    title,
    message,
  }
}

// Charge une page depuis l’API et utilise /meta pour obtenir le total.
// filters vaut null pour la liste complète ; sinon, les deux requêtes utilisent les mêmes filtres.
async function loadBreweries(page, filters) {
  // Évite de lancer une autre action tant que le chargement est en cours.
  if (state.isLoading) return
  state.isLoading = true

  try {
    state.error = null
    state.allSearchResults = []
    state.totalPages = null
    state.totalCount = null

    if (filters) {

      // Le total filtré permet de calculer les pages au-delà des résultats reçus.
      state.breweries = await filterBreweriesApi(filters, state.perPage, page)
      const metaParams = buildFilterParams(filters)
      if ([...metaParams.keys()].length) {
        const metaRes = await axios.get(
          `https://api.openbrewerydb.org/v1/breweries/meta?${metaParams.toString()}`,
        )
        const total = Number(metaRes.data.total)

        if (!Number.isNaN(total)) {
          state.totalCount = total
          state.totalPages = Math.max(1, Math.ceil(total / state.perPage))
        }
      } else {
        state.totalCount = 0
        state.totalPages = 1
      }
    } else {
      // Charge en parallèle la page courante et le total global.
      const [response, metaRes] = await Promise.all([
        axios.get(
          `https://api.openbrewerydb.org/v1/breweries?page=${page}&per_page=${state.perPage}`,
        ),
        axios.get('https://api.openbrewerydb.org/v1/breweries/meta'),
      ])

      state.breweries = response.data

      const total = Number(metaRes.data.total)
      if (!Number.isNaN(total)) {
        state.totalCount = total
        state.totalPages = Math.max(1, Math.ceil(total / state.perPage))
      }
    }

    state.page = page
    state.activeFilters = filters ? { ...filters } : null
    state.showBreweries = true
    state.hasSearched = filters !== null
    state.isPaginated = true
  } catch (error) {
    state.error = formatFallbackError(error)
    console.error(error)
  } finally {
    state.isLoading = false
  }
}

// Affiche la première page de toutes les brasseries
function showAllBreweries() {
  return loadBreweries(1, null)
}

// Masque les résultats affichés sans perdre l'état courant
function hideBreweries() {
  state.error = null
  state.showBreweries = false
}

// Conserve les résultats de la recherche textuelle et affiche leur première page.
async function searchBreweries(term) {
  if (typeof term !== 'string' || !term.trim()) return
  if (state.isLoading) return

  state.isLoading = true

  try {
    state.error = null
    const results = await searchBreweriesApi(term.trim())
    state.allSearchResults = results
    state.totalPages =
      results.length > 0 ? Math.ceil(results.length / state.perPage) : 1
    sliceSearchPage(1)
    state.showBreweries = true
    state.totalCount = results.length
    state.hasSearched = true
    state.activeFilters = null
    state.isPaginated = true
  } catch (error) {
    state.error = formatFallbackError(error)
    console.error(error)
  } finally {
    state.isLoading = false
  }
}

// Récupère une brasserie aléatoire (pagination désactivée car résultat unique)
async function getRandomBrewery() {
  if (state.isLoading) return
  state.isLoading = true

  try {
    state.error = null
    const response = await axios.get(
      'https://api.openbrewerydb.org/v1/breweries/random',
    )
    state.breweries = response.data
    state.allSearchResults = []
    state.totalPages = null
    state.totalCount = null
    state.showBreweries = true
    state.page = 1
    state.activeFilters = null
    state.hasSearched = false
    state.isPaginated = false
  } catch (error) {
    state.error = formatFallbackError(error)
    console.error(error)
  } finally {
    state.isLoading = false
  }
}

// Repart de la première page ; un objet vide rétablit la liste complète.
function filterBreweries(filters) {
  return loadBreweries(1, Object.keys(filters).length ? filters : null)
}

// Navigue vers la fiche détaillée de la brasserie sélectionnée
function goToBreweryDetails(breweryId) {
  router.push(`/breweries/${breweryId}`)
}

onMounted(() => {
  showAllBreweries()
})
</script>

<template>
  <div class="page">
    <section class="hero">
      <div class="container hero__inner">
        <h1 class="hero__title">Trouvez une brasserie proche de chez vous</h1>
        <p class="hero__subtitle">
          Cherchez par nom, ville ou pays parmi les brasseries référencées par Open Brewery DB.
        </p>

        <SearchBar :disabled="state.isLoading" @search="searchBreweries" />

        <div class="toolbar">
          <button :disabled="state.isLoading" @click="showAllBreweries">
            Voir tout
          </button>
          <button :disabled="state.isLoading" @click="hideBreweries">
            Cacher tout
          </button>
          <button :disabled="state.isLoading" @click="getRandomBrewery">
            Brasserie aléatoire
          </button>
        </div>

        <details class="advanced">
          <summary>Filtres avancés</summary>
          <BreweryFilters :disabled="state.isLoading" @filter="filterBreweries" />
        </details>
      </div>
    </section>

    <section class="container results">
      <div v-if="state.isLoading" class="loader" role="status" data-test="loader">
        <span class="spinner" aria-hidden="true"></span>
        Chargement des brasseries...
      </div>

      <div v-if="state.error && !state.isLoading" role="alert" data-test="error">
        <ErrorMess
          :code="state.error.code"
          :title="state.error.title"
          :message="state.error.message"
        />
      </div>

      <MediaList
        v-if="state.showBreweries && !state.error && !state.isLoading"
        :items="state.breweries"
        :has-searched="state.hasSearched"
        :total-count="state.totalCount"
        @details="goToBreweryDetails"
      />

      <!-- Si le total est inconnu, une page pleine laisse proposer la suivante. -->
      <PaginationBar
        v-if="
          state.isPaginated &&
          state.showBreweries &&
          !state.error &&
          !state.isLoading &&
          (state.breweries.length > 0 || state.page > 1)
        "
        :page="state.page"
        :total-pages="state.totalPages"
        :has-more="state.breweries.length === state.perPage"
        :disabled="state.isLoading"
        @change-page="goToPage"
      />
    </section>
  </div>
</template>

<style scoped>
/* Indicateur affiché pendant le chargement des brasseries */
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

/* Conteneur principal centré */
.container {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Bandeau d’accueil avec fond fondu vers la couleur principale */
.hero {
  padding: 72px 0 40px;
  background:
    linear-gradient(
      180deg,
      rgba(28, 19, 12, 0.55) 0%,
      rgba(28, 19, 12, 0.85) 70%,
      var(--bg) 100%
    ),
    url('../assets/bar-bg.jpg') center 35% / cover;
}

.hero__inner {
  max-width: 760px;
  text-align: center;
}

.hero__title {
  font-size: clamp(2rem, 5vw, 3.2rem);
  letter-spacing: -0.01em;
}

.hero__subtitle {
  max-width: 560px;
  margin: 12px auto 28px;
  color: var(--muted);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.toolbar button {
  padding: 0.45rem 0.95rem;
  font-size: 14px;
  background: rgba(28, 19, 12, 0.5);
  border-radius: 999px;
}

/* Panneau repliable des filtres avancés */
.advanced {
  margin-top: 18px;
  text-align: left;
}

.advanced summary {
  width: fit-content;
  margin: 0 auto;
  padding: 4px 8px;
  font-size: 14px;
  color: var(--amber);
  cursor: pointer;
  list-style: none;
}

/* Masque la flèche native pour gérer l’indicateur d’ouverture via ::after */
.advanced summary::-webkit-details-marker {
  display: none;
}

.advanced summary::after {
  content: ' ▾';
}

.advanced[open] summary::after {
  content: ' ▴';
}

.results {
  padding-top: 8px;
  padding-bottom: 24px;
}

.loader {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 32px;
  color: var(--muted);
}

@media (max-width: 600px) {
  .hero {
    padding: 40px 0 28px;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Accessibilité : coupe l’animation si la réduction des mouvements est demandée */
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
