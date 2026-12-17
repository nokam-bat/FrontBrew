<script setup>
import { reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import MediaList from '../components/MediaList.vue'
import ErrorMess from './ErrorMess.vue'
import SearchBar from '../components/SearchBar.vue' // importer le composant de barre de recherche
import BreweryFilters from '../components/BreweryFilters.vue'
import {
  searchBreweries as searchBreweriesApi,
  filterBreweries as filterBreweriesApi,
  buildFilterParams
} from '../services/breweries.js' //  importation de la fonction qui apelle l'API
import PaginationBar from './PaginationBar.vue' // appelle la pagination

const router = useRouter()

const state = reactive({
  breweries: [],
  allSearchResults: [],
  showBreweries: true,
  error: null,
  isLoading: false,
  hasSearched: false,
  page: 1, // page actuelle
  perPage: 21, // nombre de brasseries par page
  totalPages: null,
  activeFilters: null, // mémorise les filtres actuellement appliqués pour les conserver lorsqu'on change de page
  isPaginated: true, // indique si la pagination est active
  totalCount: null
})

// pagination côté client
function sliceSearchPage(page) {
  const start = (page - 1) * state.perPage
  const end = start + state.perPage
  state.breweries = state.allSearchResults.slice(start, end)
  state.page = page
}

// change de page en conservant les filtres actifs
function goToPage(newPage) {
  if (state.allSearchResults.length > 0) {
    sliceSearchPage(newPage)
    return
  }
  return loadBreweries(newPage, state.activeFilters)
}

// erreurs
// Notes : Dans la doc de l'API, ils ne disent pas quelles erreurs sont renvoyées quand.
function formatFallbackError(error) {
  const status = error.response?.status

  let title = error.name || 'UNKNOWN_ERROR'
  let message = 'Une erreur inattendue est survenue.'

  // Erreur 422
  if (status === 422) {
    title = 'Unprocessable Content'
    message = 'Au moins un des champs est invalide. Il faut au moins 3 caractères par champs pour effectuer une recherche ou filtrer.'
  }
  // Erreur réseau
  else if (error.code === 'ERR_NETWORK') {
    title = 'Network Error',
      message = 'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.'
  }
  // Autre erreur
  else if (error.response) {
    message = 'Le serveur ne peut pas traiter la demande. Réessaie plus tard.'
  }

  // Ce qui peut être utilisé par le composant ErrorMess
  return {
    code: status || error.code || 'UNKNOWN_ERROR',
    title,
    message
  }
}

// récupérer les brasseries avec ou sans filtres selon la page demandée
async function loadBreweries(page, filters) {
  // empêche plusieurs requêtes simultanées
  if (state.isLoading) return
  state.isLoading = true

  try {
    // réinitialise les erreurs précédentes (si y'en a eu) et l'éventuelle recherche précédente
    state.error = null
    state.allSearchResults = []
    state.totalPages = null
    state.totalCount = null

    if (filters) {
      // Récupérer les brasseries avec les filtres actifs et la pagination
      state.breweries = await filterBreweriesApi(
        filters,
        state.perPage,
        page
      )
      // Récupérer le total correspondant aux mêmes filtres
      const metaParams = buildFilterParams(filters)
      if ([...metaParams.keys()].length) {
        const metaRes = await axios.get(
          `https://api.openbrewerydb.org/v1/breweries/meta?${metaParams.toString()}`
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
      // si aucun filtre n'est appliqué on récupère toutes les brasseries de la page demandée
      const [response, metaRes] = await Promise.all([
        axios.get(
          `https://api.openbrewerydb.org/v1/breweries?page=${page}&per_page=${state.perPage}`
        ),
        axios.get('https://api.openbrewerydb.org/v1/breweries/meta')
      ])

      // stocke le tableau de brasseries renvoyées par l'API
      state.breweries = response.data

      const total = Number(metaRes.data.total)
      if (!Number.isNaN(total)) {
        state.totalCount = total
        state.totalPages = Math.max(1, Math.ceil(total / state.perPage))
      }
    }
    // mets à jour le numéro de la page actuelle
    state.page = page
    // conserve une copie des filtres pour les prochains changement de page
    // ou null si aucun filtre n'est appliqué
    state.activeFilters = filters ? { ...filters } : null
    // affiche les résultats
    state.showBreweries = true
    // indique si une recherche par filtres a été effectuée
    state.hasSearched = filters !== null
    // active la barre de pagination
    state.isPaginated = true

  } catch (error) {
    // transforme l'erreur API en message compréhensible
    state.error = formatFallbackError(error)
    console.error(error)
  } finally {
    // termine le chargement, que la requête ait réussi ou échoué
    state.isLoading = false
  }
}


// Récupérer toutes les brasseries
function showAllBreweries() {
  return loadBreweries(1, null)
}

// Cache le résultat des brasseries
function HideBreweries() {
  state.error = null
  state.showBreweries = false
}

// Chercher les brasseries en fonction de la requête de recherche (ex tester avec : Brouwhuys)
async function searchBreweries(term) {
  // US 04 : ne rien envoyer si le texte est vide.
  if (typeof term !== 'string' || !term.trim()) return
  if (state.isLoading) return
  state.isLoading = true
  try {
    state.error = null
    const results = await searchBreweriesApi(term.trim())
    state.allSearchResults = results
    state.totalPages = results.length > 0
      ? Math.ceil(results.length / state.perPage)
      : 1
    sliceSearchPage(1)
    // le service renvoie directement le tableau.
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

// Prend une brewerie aléatoire
async function getRandomBrewery() {
  if (state.isLoading) return
  state.isLoading = true
  try {
    state.error = null
    const response = await axios.get(
      'https://api.openbrewerydb.org/v1/breweries/random'
    )
    state.breweries = response.data
    state.allSearchResults = []
    state.totalPages = null
    state.totalCount = null
    state.showBreweries = true
    // Désactive la pagination pour une brasserie aléatoire.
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

// chercher avec les filtres de l'API (by_name accepte une partie du nom)
function filterBreweries(filters) {
  return loadBreweries(
    1, // chaque fois que l'utilisateur applique de nouveaux filtres, la pagination revient à 1 
    Object.keys(filters).length ? filters : null
  )
}

function goToBreweryDetails(breweryId) {
  router.push(`/breweries/${breweryId}`)
}

onMounted(() => {
  showAllBreweries()
})
</script>


<template>
  <div class="page">
    <!-- Design : bandeau d'accueil avec la recherche -->
    <section class="hero">
      <div class="container hero__inner">
        <h1 class="hero__title">Trouvez une brasserie proche de chez vous</h1>
        <p class="hero__subtitle">
          Cherchez par nom, ville ou pays parmi les brasseries référencées par Open Brewery DB.
        </p>

        <!-- US 04 : la nouvelle barre de recherche transmet le texte à SearchBreweries. -->
        <SearchBar :disabled="state.isLoading" @search="searchBreweries" />
        <!-- @search écoute le text envoyé par SearchBar et disabled bloque la barre pendant le chargement -->

        <!-- Boutons pour afficher ou cacher les brasseries -->
        <div class="toolbar">
          <button :disabled="state.isLoading" @click="showAllBreweries">Voir tout</button>
          <button :disabled="state.isLoading" @click="HideBreweries">Cacher tout</button>
          <button :disabled="state.isLoading" @click="getRandomBrewery">Brasserie aléatoire</button>
        </div>

        <!-- US 09 : filtres de l'API (partie du nom, ville, pays, type) -->
        <details class="advanced">
          <summary>Filtres avancés</summary>
          <BreweryFilters :disabled="state.isLoading" @filter="filterBreweries" />
        </details>
      </div>
    </section>

    <!-- Design : zone des résultats -->
    <section class="container results">
      <!-- US 06 : ce bloc existe seulement pendant la requête. -->
      <div v-if="state.isLoading" class="loader" role="status" data-test="loader">
        <span class="spinner" aria-hidden="true"></span>
        Chargement des brasseries...
      </div>


      <!-- US 06 : expliquer l'échec avec un message d'erreur et un code. -->
      <div v-if="state.error && !state.isLoading" role="alert" data-test="error">
        <ErrorMess :code="state.error.code" :title="state.error.title" :message="state.error.message" />
      </div>
      <!-- Affichage des brasseries (US 05 : MediaList + MediaCard) -->
      <MediaList v-if="state.showBreweries && !state.error && !state.isLoading" :items="state.breweries"
        :has-searched="state.hasSearched" :total-count="state.totalCount" @details="goToBreweryDetails" />

      <!-- Barre de pagination -->
      <PaginationBar
        v-if="state.isPaginated && state.showBreweries && !state.error && !state.isLoading && (state.breweries.length > 0 || state.page > 1)"
        :page="state.page" :total-pages="state.totalPages" :has-more="state.breweries.length === state.perPage"
        :disabled="state.isLoading" @change-page="goToPage" />
    </section>

  </div>
</template>


<!-- US 06 : dessin du spinner-->
<style scoped>
/* US 06 : cercle visible pendant le chargement. */
.spinner {
  display: inline-block;
  width: 1.25rem;
  height: 1.25rem;
  margin-right: .5rem;
  border: 3px solid var(--line);
  border-top-color: var(--amber);
  border-radius: 50%;
  animation: spin .8s linear infinite;
}

/* ---------- Design ---------- */
.container {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Bandeau d'accueil : photo du bar (maquette) + dégradé vers le fond */
.hero {
  padding: 72px 0 40px;
  background:
    linear-gradient(180deg, rgba(28, 19, 12, 0.55) 0%, rgba(28, 19, 12, 0.85) 70%, var(--bg) 100%),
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
  margin: 12px auto 28px;
  max-width: 560px;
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

/* Filtres repliables */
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

/* US 06 : faire tourner le cercle. */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Respecter les préférences de réduction des animations.
   Le texte de chargement reste visible. */
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>