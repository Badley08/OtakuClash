<script setup>
import { Reply, Pin, Undo2, Trash2 } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Bulle de message façon WhatsApp Web (réponse citée, média photo/vidéo, actions au survol)
defineProps({
  message: { type: Object, required: true },
  isMine: { type: Boolean, default: false },
  canRetract: { type: Boolean, default: false },
  canPin: { type: Boolean, default: false },
  locale: { type: String, default: 'fr' },
})

const emit = defineEmits(['reply', 'pin', 'remove', 'open-profile'])
</script>

<template>
  <div
    class="flex items-end gap-2 max-w-[86%]"
    :class="isMine ? 'ml-auto flex-row-reverse' : 'items-start'"
  >
    <button
      v-if="!isMine"
      type="button"
      class="shrink-0 cursor-pointer mt-1"
      @click="emit('open-profile', message.author)"
    >
      <AvatarBadge :name="message.author || 'OC'" :size="28" />
    </button>

    <div
      class="rounded-2xl px-3.5 py-2.5 border grid gap-1.5 min-w-[120px] shadow-md"
      :style="
        message.retracted
          ? 'background: var(--s2); border-color: var(--bd); color: var(--mu); font-style: italic;'
          : isMine
            ? 'background: linear-gradient(135deg, #0E47B8, #1F6BFF); border-color: rgba(0,229,255,0.45); color: #fff;'
            : 'background: var(--s2); border-color: var(--bd); color: #fff;'
      "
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

      <!-- Bloc de réponse citée (style WhatsApp) -->
      <div
        v-if="message.replyTo && !message.retracted"
        class="rounded-xl px-2.5 py-1.5 text-xs border-l-4"
        style="background: rgba(4, 18, 46, 0.45); border-color: var(--cyan);"
      >
        <p class="font-extrabold text-[10px]" style="color: var(--cyan);">{{ message.replyTo.author }}</p>
        <p class="truncate opacity-85">{{ message.replyTo.text }}</p>
      </div>

      <!-- Média photo / vidéo -->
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
      </template>

      <!-- Texte -->
      <p class="text-sm leading-snug break-words">
        {{ message.retracted ? translate('chats.retractedText') : message.text }}
      </p>

      <!-- Horodatage + actions -->
      <div class="flex items-center justify-between gap-3 text-[10px] opacity-75 pt-0.5">
        <span>{{ formatRelativeTime(message.createdAt, locale) }}</span>
        <div v-if="!message.retracted" class="flex items-center gap-1.5">
          <button
            type="button"
            class="hover:opacity-100 cursor-pointer"
            title="Répondre"
            @click="emit('reply', message)"
          >
            <Reply :size="12" />
          </button>
          <button
            v-if="canPin"
            type="button"
            class="hover:opacity-100 cursor-pointer"
            title="Épingler"
            @click="emit('pin', message)"
          >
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
