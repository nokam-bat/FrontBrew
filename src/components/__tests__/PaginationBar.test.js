/*
 * Fichier : src/components/__tests__/PaginationBar.test.js
 * Rôle    : Vérifie l’affichage, les limites et les événements de pagination.
 */

import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PaginationBar from '../PaginationBar.vue'

describe('PaginationBar', () => {
  it('affiche la page courante sans total quand totalPages vaut null', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2 },
    })

    expect(wrapper.find('.pagination__info').text()).toBe('Page 2')
  })

  it('affiche le nombre total de pages lorsqu’il est renseigné', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5 },
    })

    expect(wrapper.find('.pagination__info').text()).toBe('Page 2 / 5')
  })

  it('désactive « Précédent » sur la première page', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 1, totalPages: 4 },
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(prevBtn.attributes('disabled')).toBeDefined()
    expect(nextBtn.attributes('disabled')).toBeUndefined()
  })

  it('désactive « Suivant » sur la dernière page', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 4, totalPages: 4 },
    })

    const [, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('utilise hasMore lorsque le nombre total de pages est inconnu', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 3, totalPages: null, hasMore: false },
    })

    const [, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('désactive les deux boutons lorsque disabled vaut true', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5, disabled: true },
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(prevBtn.attributes('disabled')).toBeDefined()
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('émet la page demandée au clic sur « Suivant » ou « Précédent »', async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5 },
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')

    await nextBtn.trigger('click')
    await prevBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toEqual([[3], [1]])
  })

  it('n’émet pas change-page lorsque le composant est désactivé', async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5, disabled: true },
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    await prevBtn.trigger('click')
    await nextBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toBeUndefined()
  })

  it('n’émet pas change-page lorsque les boutons sont bloqués par les limites', async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 1, totalPages: 1 },
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    await prevBtn.trigger('click')
    await nextBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toBeUndefined()
  })
})