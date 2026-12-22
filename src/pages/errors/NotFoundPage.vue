<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
</script>

<template>
  <ErrorLayout
    code="404"
    title="Page introuvable"
    description="Cette page n’existe pas ou a été déplacée. Retourne vers le fil d’actualité pour continuer ta navigation."
    accent="var(--cyan)"
  />
</template>
