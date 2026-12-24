<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="503"
    :title="translate('err.503Title')"
    :description="translate('err.503Desc')"
    accent="var(--yel)"
  />
</template>
