import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PaginationBar from '../PaginationBar.vue'

describe('PaginationBar', () => {
  it('affiche la page courante sans total quand totalPages est null', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2 }
    })

    expect(wrapper.find('.pagination__info').text()).toBe('Page 2')
  })

  it('affiche "Page X / Y" quand totalPages est renseigné', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5 }
    })

    expect(wrapper.find('.pagination__info').text()).toBe('Page 2 / 5')
  })

  it('désactive "Précédent" sur la page 1 et active "Suivant"', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 1, totalPages: 4 }
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(prevBtn.attributes('disabled')).toBeDefined()
    expect(nextBtn.attributes('disabled')).toBeUndefined()
  })

  it('désactive "Suivant" quand page >= totalPages', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 4, totalPages: 4 }
    })

    const [, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('se base sur hasMore quand totalPages vaut null', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 3, totalPages: null, hasMore: false }
    })

    const [, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('désactive les deux boutons quand disabled vaut true', () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5, disabled: true }
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    expect(prevBtn.attributes('disabled')).toBeDefined()
    expect(nextBtn.attributes('disabled')).toBeDefined()
  })

  it('émet "change-page" avec la page suivante ou précédente au clic', async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5 }
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')

    await nextBtn.trigger('click')
    await prevBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toEqual([[3], [1]])
  })

  it("n'émet pas \"change-page\" si le composant est désactivé", async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 2, totalPages: 5, disabled: true }
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    await prevBtn.trigger('click')
    await nextBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toBeUndefined()
  })

  it("n'émet pas \"change-page\" si on clique sur un bouton déjà bloqué par les bornes", async () => {
    const wrapper = mount(PaginationBar, {
      props: { page: 1, totalPages: 1 }
    })

    const [prevBtn, nextBtn] = wrapper.findAll('button.pagination__btn')
    await prevBtn.trigger('click')
    await nextBtn.trigger('click')

    expect(wrapper.emitted('change-page')).toBeUndefined()
  })
})