<script setup>
import { Bell, Heart, MessageCircle, UserPlus, Award, AtSign } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings.js'
import { formatRelativeTime } from '@/utils/formatters.js'

// Ligne réutilisable pour afficher une notification individuelle
const props = defineProps({
  item: { type: Object, required: true },
})

const emit = defineEmits(['read'])
const settings = useSettingsStore()

function iconFor(type) {
  if (type === 'like') return Heart
  if (type === 'comment' || type === 'reply') return MessageCircle
  if (type === 'follow') return UserPlus
  if (type === 'mention') return AtSign
  if (type === 'level' || type === 'badge') return Award
  return Bell
}
</script>

<template>
  <button
    type="button"
    class="oc-card w-full text-left p-4 flex items-start gap-3 cursor-pointer transition"
    :style="item.read ? 'opacity: 0.72;' : 'border-color: var(--cyan);'"
    @click="emit('read', item.id)"
  >
    <div
      class="w-10 h-10 rounded-xl grid place-items-center shrink-0"
      style="background: var(--s2); color: var(--cyan);"
    >
      <component :is="iconFor(item.type)" :size="18" />
    </div>
    <div class="min-w-0 flex-1 grid gap-0.5">
      <p class="text-sm font-bold text-white leading-snug">
        {{ item.message || item.title }}
      </p>
      <span class="text-[11px] font-semibold" style="color: var(--mu);">
        {{ formatRelativeTime(item.createdAt, settings.uiLocale) }}
      </span>
    </div>
    <span
      v-if="!item.read"
      class="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
      style="background: var(--cyan);"
    ></span>
  </button>
</template>
