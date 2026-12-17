/* ============================================================================
 * Fichier : src/main.js
 * Rôle    : Initialise l’application Vue, charge les styles globaux et active
 *           le routeur avant le montage de l’application.
 * ============================================================================ */

import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

// Monte l’application avec le routeur sur l’élément #app
createApp(App).use(router).mount('#app')