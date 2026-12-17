/*
 * Fichier : src/components/__tests__/ErrorMess.test.js
 * Rôle    : Vérifie l’affichage du message d’erreur et de la mascotte.
 */

import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ErrorMess from '../ErrorMess.vue'

describe('ErrorMess.vue', () => {
  it('affiche le code, le titre, le message et la mascotte', () => {
    const wrapper = mount(ErrorMess, {
      props: {
        code: 404,
        title: 'Not Found',
        message: 'Aucun résultat trouvé.',
      },
    })

    expect(wrapper.get('h1').text()).toBe('404 - Not Found')
    expect(wrapper.get('p').text()).toBe('Aucun résultat trouvé.')
    expect(wrapper.get('img').attributes('alt')).toBe('Notre mascotte')
  })
})