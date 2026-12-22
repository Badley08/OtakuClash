<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="429"
    :title="translate('err.429Title')"
    :description="translate('err.429Desc')"
    accent="var(--yel)"
  />
</template>
