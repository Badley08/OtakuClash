<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="502"
    :title="translate('err.502Title')"
    :description="translate('err.502Desc')"
    accent="var(--yel)"
  />
</template>
