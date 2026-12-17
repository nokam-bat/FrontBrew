/*
 * Fichier : vite.config.js
 * Rôle    : Configure la compilation Vue avec Vite et l’environnement de test Vitest.
 */

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  // Fournit un DOM simulé pour monter les composants Vue dans les tests.
  test: {
    environment: 'jsdom',
  },
})
