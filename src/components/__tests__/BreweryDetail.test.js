/**
 * @file src/components/_tests_/BreweryDetail.test.js
 * @description Vérifie l’affichage des informations et les interactions de la fiche.
 */

// Tests de la fiche avec des réponses API simulées
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BreweryDetail from '../BreweryDetail.vue'

// Réponse simulée de GET /breweries/{id}
const fullBrewery = {
  id: 'b54b16e1-ac3b-4bff-a11f-f7ae9ddc27e0',
  name: 'Brasserie artisanale Broyarde',
  brewery_type: 'micro',
  address_1: 'Rue de la Broye 1',
  address_2: null,
  address_3: null,
  postal_code: '1530',
  city: 'Payerne',
  state_province: 'Vaud',
  country: 'Switzerland',
  phone: '0795389001',
  website_url: 'https://www.brassarti.ch/',
}

describe('US 09 — BreweryDetail.vue', () => {
  it('affiche l’adresse, le téléphone et le site web', () => {
    const wrapper = mount(BreweryDetail, {
      props: { brewery: fullBrewery },
    })

    expect(wrapper.get('h1').text()).toBe(
      'Brasserie artisanale Broyarde - micro',
    )

    const address = wrapper.get('[data-test="address"]').text()
    expect(address).toContain('Rue de la Broye 1')
    expect(address).toContain('1530 Payerne')
    expect(address).toContain('Vaud, Switzerland')
    expect(address).not.toContain('null')

    expect(wrapper.get('[data-test="phone"] a').attributes('href')).toBe(
      'tel:0795389001',
    )

    const link = wrapper.get('[data-test="website"] a')
    expect(link.attributes('href')).toBe('https://www.brassarti.ch/')
    expect(link.attributes('target')).toBe('_blank')
    expect(link.text()).toBe('www.brassarti.ch')
  })

  it('gère les champs absents', () => {
    const wrapper = mount(BreweryDetail, {
      props: {
        brewery: { id: 'x', name: 'Mini', phone: null, website_url: null },
      },
    })

    expect(wrapper.get('[data-test="address"]').text()).toBe('Non renseignée')
    expect(wrapper.get('[data-test="phone"]').text()).toBe('Non renseigné')
    expect(wrapper.get('[data-test="website"]').text()).toBe('Non renseigné')
    expect(wrapper.find('a').exists()).toBe(false)
  })

  it('refuse une URL de site web qui ne commence pas par http ou https', () => {
    const wrapper = mount(BreweryDetail, {
      props: {
        brewery: {
          id: 'x',
          name: 'Mini',
          website_url: 'javascript:alert(1)',
        },
      },
    })

    expect(wrapper.get('[data-test="website"]').text()).toBe('Non renseigné')
  })

  it('émet back au clic sur « Retour à la liste »', async () => {
    const wrapper = mount(BreweryDetail, {
      props: { brewery: fullBrewery },
    })

    await wrapper.get('[data-test="back"]').trigger('click')

    expect(wrapper.emitted('back')).toHaveLength(1)
  })
})