<!-- Composant du message d'erreur -->
<script setup>
// Récupère un code d'erreur, un titre et un message du parent, le template l'affiche avec l'image du nain (fait maison)
defineProps({
    code:{type:Number, required: true},
    title:{type:String, required:true},
    message:{type:String, required:true}
})
</script>
<template>
    <h1>{{ code }} - {{ title }}</h1>
    <p>{{ message }}</p>
    <img src="../assets/nainbrew.png" alt="Notre Mascotte">
</template>
<style scoped>

h1{
    margin-top: 48px;
    text-align: center;
}

p{
    margin-top: 48px;
    text-align: center;
    color: var(--muted);
}

img {
  display: block;
  margin: 48px auto 0;
  max-width: 250px;
  width: 100%;
  height: auto;
}
</style>