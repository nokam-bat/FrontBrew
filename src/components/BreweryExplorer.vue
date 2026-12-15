<script setup>
import { reactive, onMounted} from 'vue'
import { useRouter} from 'vue-router'
import axios from 'axios'
import MediaList from '../components/MediaList.vue'
import ErrorMess from './ErrorMess.vue'
import SearchBar from '../components/SearchBar.vue' // importer le composant de barre de recherche
import BreweryFilters from '../components/BreweryFilters.vue'
import {
    searchBreweries as searchBreweriesApi,
    filterBreweries as filterBreweriesApi
} from '../services/breweries.js' //  importation de la fonction qui apelle l'API

const router = useRouter()

const state = reactive({
    breweries: [],
    showBreweries: true,
    error: null,
    isLoading: false,
    hasSearched: false
})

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

// Récupérer toutes les brasseries
async function showAllBreweries() { 
    if (state.isLoading) return 
    state.isLoading = true
    try {
        state.error = null
        const response = await axios.get(
          // en ajoutant ?per_page=x permet d'afficher x brasseries au lieu de 20 par défaut
          'https://api.openbrewerydb.org/v1/breweries?per_page=21'
        )
        state.breweries = response.data
        state.showBreweries = true
    } catch (error) {
        state.error = formatFallbackError(error)
        // console.error(error) // Ligne existante pour le diagnostic.    
    } finally {
        state.isLoading = false
    }
}

// Cache le résultat des brasseries
function HideBreweries() {
    state.error = null
    state.showBreweries = false
}

// Chercher les brasseries en fonction de la requête de recherche (ex tester avec : Brouwhuys)
async function searchBreweries(term) {
    // US 04 : ne rien envoyer si le texte est vide.
    if (typeof term!== 'string' || !term.trim()) return
    if (state.isLoading) return
    state.isLoading = true
    try {
        state.error = null
    // le service renvoie directement le tableau.
        state.breweries = await searchBreweriesApi(term)
        state.showBreweries = true
        state.hasSearched = true
    } catch (error) {
        state.error = formatFallbackError(error)
        // console.error(error)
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
        state.showBreweries = true
    } catch (error) {
        state.error = formatFallbackError(error)
        // console.error(error)
    } finally {
        state.isLoading = false
    }
}

// US 09 : chercher avec les filtres de l'API (by_name accepte une partie du nom)
async function filterBreweries(filters) {
    if (state.isLoading) return
    state.isLoading = true
    try {
        state.error = null
        state.breweries = await filterBreweriesApi(filters)
        state.showBreweries = true
        state.hasSearched = true
    } catch (error) {
        state.error = formatFallbackError(error)
        // console.error(error)
    } finally {
        state.isLoading = false
    }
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
        <SearchBar :disabled="state.isLoading" @search="searchBreweries" /> <!-- @search écoute le text envoyé par SearchBar et disabled bloque la barre pendant le chargement -->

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
      <ErrorMess :code="state.error.code" :title="state.error.title" :message="state.error.message"/>
    </div>
    
    <!-- Affichage des brasseries (US 05 : MediaList + MediaCard) -->
    <MediaList
      v-if="state.showBreweries && !state.error && !state.isLoading"
      :items="state.breweries"
      :has-searched="state.hasSearched"
      @details="goToBreweryDetails"
    />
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
  to { transform: rotate(360deg); }
}

/* Respecter les préférences de réduction des animations.
   Le texte de chargement reste visible. */
@media (prefers-reduced-motion: reduce) {
  .spinner { animation: none; }
}
</style>