/**
 * @file src/components/_tests_/MediaList.test.js
 * @description Vérifie l’affichage des cartes, du compteur et des résultats vides.
 */

// Tests de la liste et de ses cartes
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MediaList from '../MediaList.vue'
import MediaCard from '../MediaCard.vue'

const items = [
  { id: '1', name: 'A' },
  { id: '2', name: 'B' },
  { id: '3', name: 'C' },
]

describe('MediaList.vue', () => {
  it('affiche une carte par brasserie', () => {
    const wrapper = mount(MediaList, { props: { items } })

    expect(wrapper.findAllComponents(MediaCard)).toHaveLength(3)
    expect(wrapper.get('[data-test="count"]').text()).toBe('3 résultats')
  })

  it('met la liste à jour lorsque les données changent', async () => {
    const wrapper = mount(MediaList, { props: { items } })

    await wrapper.setProps({ items: [items[0]] })

    expect(wrapper.findAllComponents(MediaCard)).toHaveLength(1)
    expect(wrapper.get('[data-test="count"]').text()).toBe('1 résultat')
  })

  it('transmet au parent le clic sur « Voir les détails »', async () => {
    const wrapper = mount(MediaList, { props: { items } })

    await wrapper.findAll('[data-test="details"]')[1].trigger('click')

    expect(wrapper.emitted('details')).toEqual([['2']])
  })

  it('affiche le message 404 lorsqu’une recherche ne donne aucun résultat', () => {
    const wrapper = mount(MediaList, {
      props: { items: [], hasSearched: true },
    })

    expect(wrapper.get('[data-test="empty"]').text()).toContain('404 - Not found')
  })

  it('n’affiche aucun résultat avant la première recherche', () => {
    const wrapper = mount(MediaList, { props: { items: [] } })

    expect(wrapper.find('[data-test="empty"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="count"]').exists()).toBe(false)
  })
})