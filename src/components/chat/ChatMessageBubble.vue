<script setup>
import { computed } from 'vue'
import { Reply, Pin, Undo2, Trash2 } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useMessageGestures } from '@/composables/useMessageGestures.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Bulle de message façon WhatsApp Web & Mobile (swipe pour répondre, appui long, réactions)
const props = defineProps({
  message: { type: Object, required: true },
  isMine: { type: Boolean, default: false },
  canRetract: { type: Boolean, default: false },
  canPin: { type: Boolean, default: false },
  currentUid: { type: String, default: '' },
  locale: { type: String, default: 'fr' },
  reactions: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['reply', 'pin', 'remove', 'open-profile', 'long-press', 'react'])

const { dragX, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } = useMessageGestures({
  onReply: () => {
    if (!props.message.retracted) emit('reply', props.message)
  },
  onLongPress: () => {
    if (!props.message.retracted) emit('long-press', props.message)
  },
})

const reactionEntries = computed(() => {
  const source = props.reactions || props.message?.reactions || {}
  return Object.entries(source)
    .map(([emoji, val]) => {
      if (Array.isArray(val)) {
        return { emoji, count: val.length, mine: Boolean(props.currentUid && val.includes(props.currentUid)) }
      }
      return { emoji, count: Number(val) || 0, mine: false }
    })
    .filter((entry) => entry.count > 0)
})
</script>

<template>
  <div
    class="relative flex items-end gap-2 max-w-[88%] select-none"
    :class="isMine ? 'ml-auto flex-row-reverse' : 'items-start'"
    @touchstart.passive="onTouchStart"
    @touchmove.passive="onTouchMove"
    @touchend="onTouchEnd"
    @touchcancel="onTouchCancel"
    @contextmenu.prevent="!message.retracted && emit('long-press', message)"
  >
    <!-- Icône de réponse révélée pendant le swipe à droite -->
    <span
      v-if="dragX > 12"
      class="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full grid place-items-center pointer-events-none"
      :style="{
        opacity: Math.min(1, dragX / 55),
        background: 'var(--s2)',
        color: 'var(--cyan)',
      }"
    >
      <Reply :size="15" />
    </span>

    <button
      v-if="!isMine"
      type="button"
      class="shrink-0 cursor-pointer mt-1"
      @click="emit('open-profile', message.author)"
    >
      <AvatarBadge :name="message.author || 'OC'" :size="28" />
    </button>

    <div
      class="relative rounded-2xl px-3.5 py-2.5 border grid gap-1.5 min-w-[120px] shadow-md"
      :style="[
        {
          transform: dragX ? `translateX(${dragX}px)` : 'none',
          transition: dragX ? 'none' : 'transform 0.18s ease-out',
        },
        message.retracted
          ? 'background: var(--s2); border-color: var(--bd); color: var(--mu); font-style: italic;'
          : isMine
            ? 'background: linear-gradient(135deg, #0E47B8, #1F6BFF); border-color: rgba(0,229,255,0.45); color: #fff;'
            : 'background: var(--s2); border-color: var(--bd); color: #fff;',
      ]"
    >
      <!-- Auteur -->
      <div v-if="!isMine && !message.retracted" class="flex items-center gap-1.5 text-[11px] font-extrabold">
        <button
          type="button"
          class="cursor-pointer hover:underline"
          style="color: var(--cyan);"
          @click="emit('open-profile', message.author)"
        >
          {{ message.author }}
        </button>
        <FounderBadge v-if="message.isFounder" compact />
      </div>

      <!-- Bloc de réponse citée -->
      <div
        v-if="message.replyTo && !message.retracted"
        class="rounded-xl px-2.5 py-1.5 text-xs border-l-4"
        style="background: rgba(4, 18, 46, 0.45); border-color: var(--cyan);"
      >
        <p class="font-extrabold text-[10px]" style="color: var(--cyan);">{{ message.replyTo.author }}</p>
        <p class="truncate opacity-85">{{ message.replyTo.text }}</p>
      </div>

      <!-- Média photo / vidéo / message vocal -->
      <template v-if="!message.retracted && message.mediaUrl">
        <img
          v-if="message.mediaType === 'image'"
          :src="message.mediaUrl"
          alt="Image partagée"
          class="rounded-xl max-h-64 w-auto object-cover border"
          style="border-color: rgba(255,255,255,0.12);"
          loading="lazy"
        />
        <video
          v-else-if="message.mediaType === 'video'"
          :src="message.mediaUrl"
          controls
          preload="metadata"
          class="rounded-xl max-h-64 w-full bg-black"
        ></video>
        <audio
          v-else-if="message.mediaType === 'audio'"
          :src="message.mediaUrl"
          controls
          preload="metadata"
          class="w-full max-w-[240px] h-9"
        ></audio>
      </template>

      <!-- Texte -->
      <p class="text-sm leading-snug break-words">
        {{ message.retracted ? translate('chats.retractedText') : message.text }}
      </p>

      <!-- Pastilles de réactions (cliquer à nouveau retire la réaction) -->
      <div v-if="reactionEntries.length" class="flex flex-wrap gap-1 pt-0.5">
        <button
          v-for="entry in reactionEntries"
          :key="entry.emoji"
          type="button"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer transition"
          :style="
            entry.mine
              ? 'background: rgba(0, 229, 255, 0.2); border-color: var(--cyan); color: #fff;'
              : 'background: rgba(4, 18, 46, 0.72); border-color: var(--bd); color: #fff;'
          "
          :title="entry.mine ? 'Retirer ma réaction' : 'Réagir'"
          @click="emit('react', message, entry.emoji)"
        >
          <span>{{ entry.emoji }}</span>
          <span>{{ entry.count }}</span>
        </button>
      </div>

      <!-- Horodatage + actions desktop -->
      <div class="flex items-center justify-between gap-3 text-[10px] opacity-75 pt-0.5">
        <span>{{ formatRelativeTime(message.createdAt, locale) }}</span>
        <div v-if="!message.retracted" class="flex items-center gap-1.5">
          <button type="button" class="hover:opacity-100 cursor-pointer" title="Répondre" @click="emit('reply', message)">
            <Reply :size="12" />
          </button>
          <button v-if="canPin" type="button" class="hover:opacity-100 cursor-pointer" title="Épingler" @click="emit('pin', message)">
            <Pin :size="12" />
          </button>
          <button
            type="button"
            class="hover:opacity-100 cursor-pointer"
            :title="canRetract ? translate('chats.retract') : translate('chats.deleteLocal')"
            @click="emit('remove', message)"
          >
            <Undo2 v-if="canRetract" :size="12" />
            <Trash2 v-else :size="12" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
