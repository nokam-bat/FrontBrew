/*
 * Fichier : src/components/__tests__/BreweryDetailView.test.js
 * Rôle    : Vérifie le chargement, les erreurs et la navigation de la fiche.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import axios from 'axios'
import BreweryDetailView from '../../views/BreweryDetailView.vue'

vi.mock('axios', () => ({
  default: { get: vi.fn() },
}))

// Permet de contrôler le moment où la requête se termine
function deferred() {
  let resolve
  let reject

  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

const brewery = {
  id: 'brewery-1',
  name: 'Brasserie du Lac',
  brewery_type: 'micro',
  city: 'Lausanne',
  country: 'Switzerland',
}

describe('BreweryDetailView', () => {
  let wrapper
  let router

  beforeEach(() => {
    axios.get.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.restoreAllMocks()
  })

  async function render(id = 'brewery-1') {
    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/',
          component: { template: '<p>Accueil</p>' },
        },
        {
          path: '/breweries/:id',
          component: BreweryDetailView,
        },
      ],
    })

    await router.push(`/breweries/${id}`)
    await router.isReady()

    wrapper = mount(
      { template: '<RouterView />' },
      { global: { plugins: [router] } },
    )

    await flushPromises()
  }

  it('charge la brasserie correspondant à l’identifiant de l’URL', async () => {
    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)

    await render()

    expect(axios.get).toHaveBeenCalledTimes(1)
    expect(axios.get).toHaveBeenCalledWith(
      'https://api.openbrewerydb.org/v1/breweries/brewery-1',
    )
    expect(wrapper.get('[role="status"]').text()).toContain(
      'Chargement de la brasserie...',
    )
    expect(wrapper.find('[data-test="detail"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)

    request.resolve({ data: brewery })
    await flushPromises()

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('affiche la fiche après un chargement réussi', async () => {
    axios.get.mockResolvedValueOnce({ data: brewery })

    await render()

    expect(wrapper.get('[data-test="detail"] h1').text()).toBe(
      'Brasserie du Lac - micro',
    )
    expect(wrapper.get('[data-test="address"]').text()).toContain('Lausanne')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it.each([
    [
      'brasserie introuvable',
      { response: { status: 404 } },
      '404',
      'Le serveur ne peut pas traiter la demande. Réessaie plus tard.',
    ],
    [
      'erreur serveur',
      { response: { status: 500 } },
      '500',
      'Le serveur ne peut pas traiter la demande. Réessaie plus tard.',
    ],
    [
      'erreur réseau',
      { request: {}, code: 'ERR_NETWORK' },
      'ERR_NETWORK',
      'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.',
    ],
  ])(
    'affiche le message et le code après une %s',
    async (_label, failure, code, message) => {
      const request = deferred()
      axios.get.mockReturnValueOnce(request.promise)

      await render()

      expect(wrapper.find('[role="status"]').exists()).toBe(true)

      request.reject(failure)
      await flushPromises()

      const alert = wrapper.get('[role="alert"]')

      expect(alert.text()).toContain(message)
      expect(alert.text()).toContain(`Code : ${code}`)
      expect(wrapper.find('[role="status"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="detail"]').exists()).toBe(false)

      await alert.get('a').trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.path).toBe('/')
    },
  )

  it('recharge la fiche lorsque l’identifiant change', async () => {
    axios.get.mockResolvedValueOnce({ data: brewery })

    await render()

    expect(wrapper.get('h1').text()).toContain('Brasserie du Lac')

    const request = deferred()
    axios.get.mockReturnValueOnce(request.promise)

    await router.push('/breweries/brewery-2')
    await flushPromises()

    expect(axios.get).toHaveBeenCalledTimes(2)
    expect(axios.get).toHaveBeenLastCalledWith(
      'https://api.openbrewerydb.org/v1/breweries/brewery-2',
    )
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail"]').exists()).toBe(false)

    request.resolve({
      data: {
        id: 'brewery-2',
        name: 'Brasserie des Alpes',
        brewery_type: 'brewpub',
      },
    })
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe('Brasserie des Alpes - brewpub')
    expect(wrapper.text()).not.toContain('Brasserie du Lac')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('revient à l’accueil au clic sur le bouton retour', async () => {
    axios.get.mockResolvedValueOnce({ data: brewery })

    await render()
    await wrapper.get('[data-test="back"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.text()).toContain('Accueil')
    expect(wrapper.find('[data-test="detail"]').exists()).toBe(false)
  })
})