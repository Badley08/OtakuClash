<script setup>
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { translate } from '@/i18n/index.js'
</script>

<template>
  <ErrorLayout
    code="404"
    :title="translate('err.pageNotFoundTitle')"
    :description="translate('err.pageNotFoundDesc')"
    accent="var(--cyan)"
  />
</template>
