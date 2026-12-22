<script setup>
import { Crown } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

// Badge affiché uniquement pour les deux emails fondateurs vérifiés
defineProps({
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full font-extrabold uppercase tracking-wide shrink-0"
    :class="compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'"
    style="
      background: linear-gradient(135deg, var(--yel), #ff9e1a);
      color: var(--ink);
      box-shadow: 0 2px 0 var(--yelD);
    "
  >
    <Crown :size="compact ? 10 : 12" :stroke-width="2.6" />
    <span>{{ translate('common.founder') }}</span>
  </span>
</template>
