/**
 * @file src/components/_tests_/BreweryFilters.test.js
 * @description Vérifie les filtres, les appels au service et leur intégration
 *              dans BreweryExplorer.
 */

// Tests des filtres selon la documentation de l’API
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import axios from 'axios'
import BreweryFilters from '../BreweryFilters.vue'
import BreweryExplorer from '../BreweryExplorer.vue'
import {
  filterBreweries,
  getBreweryById,
  toUserError,
} from '../../services/breweries.js'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

beforeEach(() => axios.get.mockReset())

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe('US 09 — service', () => {
  it('recherche avec une partie du nom (by_name)', async () => {
    axios.get.mockResolvedValueOnce({
      data: [{ id: '1', name: 'Alpine Beer Company' }],
    })

    const result = await filterBreweries({ name: '  alp  ' })
    const url = new URL(axios.get.mock.calls[0][0])

    expect(url.pathname).toBe('/v1/breweries')
    expect(url.searchParams.get('by_name')).toBe('alp')
    expect(result).toEqual([{ id: '1', name: 'Alpine Beer Company' }])
  })

  it('combine les filtres et remplace les espaces par des tirets bas', async () => {
    axios.get.mockResolvedValueOnce({ data: [] })

    await filterBreweries({
      name: 'stone',
      city: 'San Diego',
      country: 'United States',
      type: 'micro',
    })

    const url = new URL(axios.get.mock.calls[0][0])
    expect(url.searchParams.get('by_name')).toBe('stone')
    expect(url.searchParams.get('by_city')).toBe('San_Diego')
    expect(url.searchParams.get('by_country')).toBe('United_States')
    expect(url.searchParams.get('by_type')).toBe('micro')
    expect(url.searchParams.get('per_page')).toBe('50')
  })

  it('ignore un type absent de la documentation', async () => {
    axios.get.mockResolvedValueOnce({ data: [] })

    await filterBreweries({ name: 'alp', type: 'inconnu' })

    const url = new URL(axios.get.mock.calls[0][0])
    expect(url.searchParams.has('by_type')).toBe(false)
  })

  it('n’appelle pas l’API lorsqu’aucun filtre n’est renseigné', async () => {
    expect(await filterBreweries({ name: '   ' })).toEqual([])
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('encode l’identifiant de la brasserie dans l’URL', async () => {
    axios.get.mockResolvedValueOnce({ data: { id: 'a b' } })

    await getBreweryById('a b')

    expect(axios.get).toHaveBeenCalledWith(
      'https://api.openbrewerydb.org/v1/breweries/a%20b',
    )
  })

  it('refuse un identifiant de brasserie vide', async () => {
    await expect(getBreweryById('')).rejects.toThrow(
      'Identifiant de brasserie manquant',
    )
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('renvoie les messages attendus pour les erreurs API', () => {
    expect(toUserError({ response: { status: 500 } })).toEqual({
      code: 500,
      message: 'Le serveur ne peut pas traiter la demande. Réessaie plus tard.',
    })

    expect(toUserError({ request: {}, code: 'ERR_NETWORK' }).message).toBe(
      'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.',
    )
  })
})

describe('US 09 — BreweryFilters.vue', () => {
  it('émet les filtres renseignés sans espaces superflus', async () => {
    const wrapper = mount(BreweryFilters)

    await wrapper.get('[data-test="filter-name"]').setValue('  alp ')
    await wrapper.get('[data-test="filter-type"]').setValue('micro')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('filter')).toEqual([
      [{ name: 'alp', type: 'micro' }],
    ])
  })

  it('affiche un message lorsqu’aucun filtre n’est renseigné', async () => {
    const wrapper = mount(BreweryFilters)

    await wrapper.get('[data-test="filter-city"]').setValue('   ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('filter')).toBeUndefined()
    expect(wrapper.get('[data-test="filter-message"]').text()).toBe(
      'Remplis au moins un filtre.',
    )
  })

  it('propose les types de brasserie de la documentation', () => {
    const wrapper = mount(BreweryFilters)
    const values = wrapper.findAll('option').map((option) => option.attributes('value'))

    expect(values).toEqual(
      expect.arrayContaining(['micro', 'brewpub', 'regional', 'closed']),
    )
  })

  it('désactive le bouton pendant le chargement', () => {
    const wrapper = mount(BreweryFilters, { props: { disabled: true } })

    expect(
      wrapper.get('[data-test="filter-submit"]').attributes('disabled'),
    ).toBeDefined()
  })
})

describe('US 09 — filtres dans BreweryExplorer.vue', () => {
  let wrapper

  beforeEach(async () => {
    // Fournit la réponse au chargement automatique de la page
    axios.get.mockResolvedValueOnce({ data: [] })
    axios.get.mockResolvedValueOnce({ data: { total: 0 } })

    wrapper = mount(BreweryExplorer, {
      attachTo: document.body,
    })

    await flushPromises()
    axios.get.mockClear()
  })

  afterEach(() => {
    wrapper?.unmount()
    document.body.innerHTML = ''
  })

  it('affiche le chargement puis les résultats filtrés par nom', async () => {
    let resolve
    axios.get.mockReturnValueOnce(
      new Promise((resolveRequest) => {
        resolve = resolveRequest
      }),
    )
    axios.get.mockResolvedValueOnce({ data: { total: 1 } })

    const filters = wrapper.getComponent(BreweryFilters)

    await filters.get('[data-test="filter-name"]').setValue('alp')
    await filters.get('form').trigger('submit')

    expect(axios.get).toHaveBeenCalledTimes(1)

    const url = new URL(axios.get.mock.calls[0][0])
    expect(url.searchParams.get('by_name')).toBe('alp')
    expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)

    resolve({
      data: [{ id: '1', name: 'Alpine Beer Company' }],
    })
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="media-card"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('Alpine Beer Company')
  })

  it('affiche le message de résultat vide lorsque l’API ne renvoie rien', async () => {
    axios.get.mockResolvedValueOnce({ data: [] })
    axios.get.mockResolvedValueOnce({ data: { total: 0 } })

    const filters = wrapper.getComponent(BreweryFilters)

    await filters.get('[data-test="filter-name"]').setValue('zzzz')
    await filters.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="error"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="empty"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-test="media-card"]')).toHaveLength(0)
  })
})
