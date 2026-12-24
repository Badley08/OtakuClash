<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="500"
    :title="translate('err.500Title')"
    :description="translate('err.500Desc')"
    accent="var(--red)"
  />
</template>
