<script setup>
import { Crown, Shield, ShieldCheck, Sparkles } from 'lucide-vue-next'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { translate } from '@/i18n/index.js'

defineProps({
  role: { type: String, default: '' },
  isFounder: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
})

const ROLE_PRESENTATION = {
  admin: { key: 'admin.role.admin', icon: ShieldCheck, style: 'background: #632b34; color: #ff9eaa; box-shadow: 0 2px 0 #3d1920;' },
  owner: { key: 'admin.role.owner', icon: Crown, style: 'background: #632b34; color: #ff9eaa; box-shadow: 0 2px 0 #3d1920;' },
  moderator: { key: 'admin.role.moderator', icon: Shield, style: 'background: #422c72; color: #c7a8ff; box-shadow: 0 2px 0 #291c4a;' },
  creator: { key: 'admin.role.creator', icon: Sparkles, style: 'background: #174b63; color: #7de4ff; box-shadow: 0 2px 0 #0d3040;' },
}
</script>

<template>
  <span class="inline-flex items-center gap-1.5 flex-wrap">
    <FounderBadge v-if="isFounder" :compact="compact" />
    <span
      v-if="ROLE_PRESENTATION[role]"
      class="inline-flex items-center gap-1 rounded-full font-extrabold uppercase tracking-wide shrink-0"
      :class="compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'"
      :style="ROLE_PRESENTATION[role].style"
    >
      <component :is="ROLE_PRESENTATION[role].icon" :size="compact ? 10 : 12" :stroke-width="2.6" />
      <span>{{ translate(ROLE_PRESENTATION[role].key) }}</span>
    </span>
  </span>
</template>
