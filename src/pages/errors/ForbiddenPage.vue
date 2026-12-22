<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
</script>

<template>
  <ErrorLayout
    code="403"
    title="Accès refusé"
    description="Tu n’disposes pas des permissions nécessaires pour consulter cette ressource ou cet espace réservé."
    accent="var(--red)"
  />
</template>
