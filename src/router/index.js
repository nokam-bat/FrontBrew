import {createRouter, createWebHistory} from 'vue-router'
import HomeView from '../views/HomeView.vue'
import BreweryDetailView from '../views/BreweryDetailView.vue'

const routes = [
    { path: '/', component: HomeView},
    { path: '/breweries/:id', component: BreweryDetailView}
]

const router = createRouter({
    history: createWebHistory(), 
    routes
})

export default router