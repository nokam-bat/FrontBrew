/**
 * @file src/services/breweries.js
 * @description Centralise les appels à l’API Open Brewery DB pour rechercher,
 *              filtrer et récupérer les brasseries.
 */

// Centralise la recherche dans le service API
import axios from 'axios'

const BASE_URL = 'https://api.openbrewerydb.org/v1/breweries'
const SEARCH_URL = `${BASE_URL}/search`

// Uniformise le code et le message des erreurs renvoyées par l’API
export function toUserError(error) {
  const status = error.response?.status
  const code = status || error.code || 'UNKNOWN_ERROR'

  let message = 'Une erreur inattendue est survenue.'
  if (status === 422) {
    message = 'Au moins un des champs est invalide. Il faut au moins 3 caractères par champ pour effectuer une recherche ou filtrer.'
  } else if (error.code === 'ERR_NETWORK') {
    message = 'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.'
  } else if (error.response) {
    message = 'Le serveur ne peut pas traiter la demande. Réessaie plus tard.'
  }

  return { code, message }
}

// Recherche des brasseries correspondant au terme fourni
export async function searchBreweries(rawQuery) {
  const term = rawQuery.trim()

  // Évite un appel API si le terme est vide
  if (!term) return []

  const url = new URL(SEARCH_URL)
  url.searchParams.set('query', term)

  // URLSearchParams encode les caractères spéciaux, les accents et les espaces
  const response = await axios.get(url.toString())
  return response.data
}

// Types de brasseries acceptés par le paramètre by_type
export const BREWERY_TYPES = [
  'micro',
  'nano',
  'regional',
  'brewpub',
  'large',
  'planning',
  'bar',
  'contract',
  'proprietor',
  'closed',
]

// Récupère une brasserie à partir de son identifiant
export async function getBreweryById(id) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('Identifiant de brasserie manquant')
  }

  // Encode l’identifiant pour protéger l’URL des caractères spéciaux
  const response = await axios.get(`${BASE_URL}/${encodeURIComponent(id.trim())}`)
  return response.data
}

// Construit les paramètres d’URL à partir des filtres renseignés
export function buildFilterParams(filters = {}) {
  const params = new URLSearchParams()
  const textFilters = {
    by_name: filters.name,
    by_city: filters.city,
    by_country: filters.country,
  }

  for (const [param, value] of Object.entries(textFilters)) {
    const term = typeof value === 'string' ? value.trim() : ''
    if (term) params.set(param, term.replace(/\s+/g, '_'))
  }

  if (BREWERY_TYPES.includes(filters.type)) {
    params.set('by_type', filters.type)
  }

  return params
}

// Filtre les brasseries par nom, ville, pays ou type
// Le filtre par nom accepte une partie du nom.
export async function filterBreweries(filters = {}, perPage = 50, page = 1) {
  const params = buildFilterParams(filters)

  // Évite un appel API si aucun filtre n’est renseigné
  if (![...params.keys()].length) return []

  const url = new URL(BASE_URL)
  url.search = params.toString()
  url.searchParams.set('per_page', String(perPage))
  url.searchParams.set('page', String(page))

  const response = await axios.get(url.toString())
  return response.data
}
