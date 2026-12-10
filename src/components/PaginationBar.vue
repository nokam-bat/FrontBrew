<script setup>
import { computed } from 'vue'

// defineProps déclare les données que ce composant attends de recevoir de son 
// parent BreweryExplorer.vue via des attributs html (:page="...", etc.)
const props = defineProps({
    // numéro de la page actuelle
    page: {
        type: Number,
        required: true
    },
    // nombre total de pages
    totalPages: {
        type: Number, // doit être un nombre ou null
        default: null // si le parent ne le donne pas ou envoie null, sa valeur par défaut est null
    },
    // indique s'il existe une page suivante (dans le cas où totalPages vaut null)
    hasMore: {
        type: Boolean,
        default: true // on suppose que oui, par défaut
    },
    // bloquer tous les boutons pendant que l'API charge
    disabled: {
        type: Boolean,
        default: false
    }
})

// définir la liste d'événement que ce composant a le droit d'envoyer au parent.
// le signal change-page avec le numéro de la nouvelle page
const emit = defineEmits(['change-page'])

// on calcul une variable (true ou false) pour savoir si on est sur la première page.
// Si props.page vaut 1 (ou moins), isFirstPage devient true 
// -> sert à désactiver le bouton "Précédent".
const isFirstPage = computed(() => props.page <= 1)

// on calcul une variable (true ou false) pour voir si on est sur la dernière page.
// pour désactiver le bouton suivant
const isLastPage = computed(() => {
    // si on connait le nombre total de pages, 
    if (props.totalPages !== null) {
        return props.page >= props.totalPages // alors on est à la dernière page si la page acctuelle est >= au total
    }
    // si totalPages vaut null (on connait pas le total), on regarde hasMore
    // si hasMore est false (l'API a envoyé moins de 21 brasseries) alors !props.hasMore vaut true
    // donc c'est la dernière page.
    return !props.hasMore
})

// Boutons suivant ou précédent
// suivant : targetPage = page + 1
// précédent : targetPage = page - 1
function goTo(targetPage) {
    // si les boutons sont bloqué par un chargement API en cours, on arrête la fonction
    if (props.disabled) return
    // Si la page demandées est inférieure à 1 (donc à la page 0) on arrête
    if (targetPage < 1) return
    // si on connaît le total de pages et que la page demandée le dépasse, on arrête
    if (props.totalPages !== null && targetPage > props.totalPages) return
    // si l'utilisateur clique sur la page sur laquelle il est, il ne se passe rien
    if (targetPage === props.page) return

    // si tout est ok, on envoie l'événement chage-page au parent 
    // en lui transmettant le numéro de la nouvelle page targetPage
    emit('change-page', targetPage)
}
</script>

<template>
    <!-- on affiche la barre nav avec les deux boutons et le compteur de page -->
    <nav class="pagination" aria-label="Pagination des brasseries">
        <button type="button" class="pagination__btn" :disabled="disabled || isFirstPage" @click="goTo(page - 1)">
            ← Précédent
        </button>

        <span class="pagination__info">
            Page <strong>{{ page }}</strong>
            <template v-if="totalPages !== null"> / {{ totalPages }}</template>
        </span>

        <button type="button" class="pagination__btn" :disabled="disabled || isLastPage" @click="goTo(page + 1)">
            Suivant →
        </button>
    </nav>

</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 28px;
}

.pagination__btn {
  padding: 0.45rem 0.95rem;
  font-size: 14px;
  border-radius: 999px;
  background: rgba(28, 19, 12, 0.5);
  border: 1px solid var(--line);
  color: inherit;
  cursor: pointer;
  transition: border-color 0.2s, opacity 0.2s;
}

.pagination__btn:hover:not(:disabled) {
  border-color: var(--amber);
}

.pagination__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination__info {
  font-size: 14px;
  color: var(--muted);
}

.pagination__info strong {
  color: var(--amber);
}
</style>