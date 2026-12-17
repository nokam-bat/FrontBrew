/**
 * @file src/components/_tests_/BreweryExplorer.test.js
 * @description Vérifie le chargement, les erreurs, les actions et la navigation
 *              de l’explorateur de brasseries.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import axios from 'axios'
import BreweryExplorer from '../BreweryExplorer.vue'
import MediaList from '../MediaList.vue'

// Empêche les appels au serveur réel
vi.mock('axios', () => ({
  default: { get: vi.fn() },
}))

// Permet de vérifier la navigation sans changer de page
const { push } = vi.hoisted(() => ({
  push: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}))

// Crée une promesse dont la résolution est contrôlée par le test
function deferred() {
  let resolve
  let reject

  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

describe('BreweryExplorer — chargement et erreurs', () => {
  let wrapper

  beforeEach(() => {
    axios.get.mockReset()
    push.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  function mountExplorer() {
    wrapper = mount(BreweryExplorer, {
      attachTo: document.body,
    })
  }

  // Attend la fin du chargement initial avant de tester une action
  async function renderReady(items = []) {
    axios.get.mockResolvedValueOnce({ data: items })
    axios.get.mockResolvedValueOnce({ data: { total: items.length } })
    mountExplorer()
    await flushPromises()

    // Réinitialise les appels pour ne vérifier que ceux de l’action testée
    axios.get.mockClear()
  }

  async function clickButton(label) {
    const button = wrapper.findAll('button')
      .find((button) => button.text() === label)

    expect(button).toBeDefined()
    await button.trigger('click')
  }

  async function search() {
    await wrapper.get('input[type="search"]').setValue('Lac')
    await clickButton('Rechercher')
  }

  it('charge automatiquement les brasseries à l’ouverture', async () => {
    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)
    axios.get.mockResolvedValueOnce({ data: { total: 1 } })

    mountExplorer()
    await wrapper.vm.$nextTick()

    expect(axios.get).toHaveBeenCalledTimes(2)
    expect(axios.get).toHaveBeenCalledWith(
      'https://api.openbrewerydb.org/v1/breweries?page=1&per_page=21',
    )
    expect(axios.get).toHaveBeenCalledWith(
      'https://api.openbrewerydb.org/v1/breweries/meta',
    )
    expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)
    expect(wrapper.findComponent(MediaList).exists()).toBe(false)

    request.resolve({
      data: [{ id: '1', name: 'Brasserie du Lac' }],
    })
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Brasserie du Lac')
  })

  it('affiche le chargement et masque la liste pendant la recherche', async () => {
    await renderReady([{ id: 'old', name: 'Ancien résultat' }])

    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)

    await search()

    expect(axios.get).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)
    expect(wrapper.findComponent(MediaList).exists()).toBe(false)
    expect(wrapper.find('[data-test="error"]').exists()).toBe(false)

    request.resolve({ data: [] })
    await flushPromises()
  })

  it('affiche les cartes après une recherche réussie', async () => {
    await renderReady()

    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)

    await search()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)

    request.resolve({
      data: [
        { id: '1', name: 'Brasserie du Lac' },
        { id: '2', name: 'Brasserie des Alpes' },
      ],
    })
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="error"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="media-card"]')).toHaveLength(2)
    expect(wrapper.text()).toContain('Brasserie du Lac')
  })

  it.each([
    [
      '500',
      { response: { status: 500 } },
      'Le serveur ne peut pas traiter la demande. Réessaie plus tard.',
    ],
    [
      'ERR_NETWORK',
      { request: {}, code: 'ERR_NETWORK' },
      'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.',
    ],
  ])(
    'affiche le message et le code %s après un échec',
    async (code, failure, message) => {
      await renderReady()

      const request = deferred()
      axios.get.mockReturnValueOnce(request.promise)

      await search()

      expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)

      request.reject(failure)
      await flushPromises()

      expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
      expect(wrapper.findComponent(MediaList).exists()).toBe(false)

      const alert = wrapper.get('[data-test="error"]')

      expect(alert.attributes('role')).toBe('alert')
      expect(alert.text()).toContain(message)
      expect(alert.text()).toContain(`${code} -`)
    },
  )

  it('affiche le message de résultat vide après une recherche sans résultat', async () => {
    await renderReady()
    axios.get.mockResolvedValueOnce({ data: [] })

    await search()
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="error"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="empty"]').exists()).toBe(true)
  })

  it.each([
    [
      'Voir tout',
      'https://api.openbrewerydb.org/v1/breweries?page=1&per_page=21',
    ],
    [
      'Brasserie aléatoire',
      'https://api.openbrewerydb.org/v1/breweries/random',
    ],
  ])('gère le chargement au clic sur « %s »', async (label, url) => {
    await renderReady()

    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)
    if (label === 'Voir tout') {
      axios.get.mockResolvedValueOnce({ data: { total: 1 } })
    }

    await clickButton(label)

    expect(axios.get).toHaveBeenCalledTimes(label === 'Voir tout' ? 2 : 1)
    expect(axios.get).toHaveBeenCalledWith(url)
    expect(wrapper.find('[data-test="loader"]').exists()).toBe(true)
    expect(wrapper.findComponent(MediaList).exists()).toBe(false)

    request.resolve({
      data: [{ id: '1', name: 'Résultat de test' }],
    })
    await flushPromises()

    expect(wrapper.find('[data-test="loader"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Résultat de test')
  })

  it('masque la liste sans appeler l’API', async () => {
    await renderReady([{ id: '1', name: 'Brasserie du Lac' }])

    expect(wrapper.find('[data-test="media-card"]').exists()).toBe(true)

    await clickButton('Cacher tout')

    expect(wrapper.findComponent(MediaList).exists()).toBe(false)
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('ouvre la fiche de la brasserie au clic sur les détails', async () => {
    await renderReady([{ id: 'abc-123', name: 'Brasserie du Lac' }])

    await wrapper.get('[data-test="details"]').trigger('click')

    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('/breweries/abc-123')
    expect(axios.get).not.toHaveBeenCalled()
  })
})
