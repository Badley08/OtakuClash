<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
</script>

<template>
  <ErrorLayout
    code="502"
    title="Passerelle indisponible"
    description="Le serveur ou un service externe (AniList, média ou base de données) ne répond pas temporairement. Réessaie dans un instant."
    accent="var(--yel)"
  />
</template>
