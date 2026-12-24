<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="403"
    :title="translate('err.403Title')"
    :description="translate('err.403Desc')"
    accent="var(--red)"
  />
</template>
