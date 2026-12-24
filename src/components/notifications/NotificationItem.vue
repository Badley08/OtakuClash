<script setup>
import { Bell, Heart, MessageCircle, UserPlus, Award, AtSign, Megaphone, ShieldAlert, RefreshCw, Trash2 } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Ligne réutilisable pour afficher une notification individuelle
const props = defineProps({
  item: { type: Object, required: true },
  selected: { type: Boolean, default: false },
})

const emit = defineEmits(['read', 'delete', 'toggle'])
const settings = useSettingsStore()

function iconFor(type) {
  if (type === 'like') return Heart
  if (type === 'comment' || type === 'reply') return MessageCircle
  if (type === 'follow') return UserPlus
  if (type === 'mention') return AtSign
  if (type === 'level' || type === 'badge') return Award
  if (type === 'announcement' || type === 'update') return Megaphone
  if (type === 'alert' || type === 'ban') return ShieldAlert
  if (type === 'maintenance') return RefreshCw
  return Bell
}
</script>

<template>
  <article
    class="oc-card w-full p-3.5 flex items-center gap-3 transition"
    :style="[
      item.read ? 'opacity: 0.78;' : 'border-color: var(--cyan);',
      selected ? 'background: var(--s2);' : '',
    ]"
  >
    <input
      type="checkbox"
      class="checkbox checkbox-info checkbox-sm shrink-0"
      :checked="selected"
      :aria-label="translate('notifications.selectOne')"
      @change="emit('toggle', item.id)"
    />
    <div
      class="w-10 h-10 rounded-xl grid place-items-center shrink-0"
      style="background: var(--s2); color: var(--cyan);"
    >
      <component :is="iconFor(item.type)" :size="18" />
    </div>
    <button
      type="button"
      class="min-w-0 flex-1 grid gap-0.5 text-left cursor-pointer"
      @click="emit('read', item.id)"
    >
      <span v-if="item.title" class="text-xs font-extrabold" style="color: var(--cyan);">
        {{ item.title }}
      </span>
      <span class="text-sm font-bold text-white leading-snug">
        {{ item.message || item.title }}
      </span>
      <span class="text-[11px] font-semibold" style="color: var(--mu);">
        {{ formatRelativeTime(item.createdAt, settings.uiLocale) }}
      </span>
    </button>
    <span
      v-if="!item.read"
      class="w-2.5 h-2.5 rounded-full shrink-0"
      style="background: var(--cyan);"
    ></span>
    <button
      type="button"
      class="w-8 h-8 rounded-lg grid place-items-center shrink-0 cursor-pointer"
      style="color: var(--red); background: var(--s2);"
      :aria-label="translate('notifications.deleteOne')"
      @click="emit('delete', item.id)"
    >
      <Trash2 :size="15" />
    </button>
  </article>
</template>
