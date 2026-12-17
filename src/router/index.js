/* ============================================================================
 * Fichier : src/router/index.js
 * Rôle    : Définit les routes de l’application et crée le routeur Vue.
 * ============================================================================ */

import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import BreweryDetailView from '../views/BreweryDetailView.vue'

const routes = [
  { path: '/', component: HomeView },
  { path: '/breweries/:id', component: BreweryDetailView },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router