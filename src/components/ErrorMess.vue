<!-- ==========================================================================
     Fichier : src/components/ErrorMess.vue
     Rôle    : Affiche un message d’erreur accompagné de la mascotte.
     ========================================================================== -->

<script setup>
// Récupère un code d'erreur, un titre et un message du parent, le template l'affiche avec l'image du nain (fait maison)
defineProps({
  code: { type: [Number, String], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
})
</script>

<template>
  <h1>{{ code }} - {{ title }}</h1>
  <p>{{ message }}</p>
  <img src="../assets/nainbrew.png" alt="Notre mascotte" />
</template>

<style scoped>
h1 {
  margin-top: 48px;
  text-align: center;
}

p {
  margin-top: 48px;
  text-align: center;
  color: var(--muted);
}

img {
  display: block;
  width: 100%;
  max-width: 250px;
  height: auto;
  margin: 48px auto 0;
}
</style>
