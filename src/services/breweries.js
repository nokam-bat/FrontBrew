// US 04 : isoler la recherche dans le service API
import axios from 'axios'

const BASE_URL = 'https://api.openbrewerydb.org/v1/breweries'
const SEARCH_URL = `${BASE_URL}/search`

export async function searchBreweries(rawQuery) {
  const term = rawQuery.trim()
  // Protection si le service est appelé ailleurs que depuis SearchBar.
  if (!term) return []

  const url = new URL(SEARCH_URL)
  url.searchParams.set('query', term)
  // URLSearchParams encode notamment &, +, les accents et les espaces.
  const response = await axios.get(url.toString())
  return response.data // Le tableau, pas l'objet réponse Axios complet.
}



// Types acceptés par le paramètre by_type (documentation Open Brewery DB).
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

// US 09 : relier la fiche à l'API grâce à l'identifiant de la brasserie.
export async function getBreweryById(id) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('Identifiant de brasserie manquant')
  }
  // encodeURIComponent protège l'URL si l'id contient un caractère spécial.
  const response = await axios.get(`${BASE_URL}/${encodeURIComponent(id.trim())}`)
  return response.data // L'objet brasserie, pas la réponse Axios complète.
}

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


// US 09 : filtres de la documentation (by_name, by_city, by_country, by_type).
// by_name accepte une partie du nom : « alp » trouve « Alpine Beer Company ».
export async function filterBreweries(filters = {}, perPage = 50, page = 1) {
  const params = buildFilterParams(filters)

  // Aucun filtre rempli : on n'appelle pas l'API.
  if (![...params.keys()].length) return []

  const url = new URL(BASE_URL)
  url.search = params.toString()
  url.searchParams.set('per_page', String(perPage))
  url.searchParams.set('page', String(page))
  const response = await axios.get(url.toString())
  return response.data
}

