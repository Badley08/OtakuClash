<script setup>
import { Reply, Pin, Copy, Undo2, Trash2, X, Flag, Ban } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

// Menu contextuel mobile/PC façon WhatsApp (appui long ou clic droit)
defineProps({
  message: { type: Object, required: true },
  canRetract: { type: Boolean, default: false },
  canDeleteForAll: { type: Boolean, default: false },
  canReport: { type: Boolean, default: false },
  canBanAuthor: { type: Boolean, default: false },
  canPin: { type: Boolean, default: false },
  myReactions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'reply', 'pin', 'copy', 'remove', 'remove-all', 'react', 'report', 'ban-author'])

const QUICK_REACTIONS = ['❤️', '😂', '🔥', '😮', '😢', '👍']
</script>

<template>
  <Transition name="oc-modal">
    <div
      class="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-3"
      style="background: rgba(3, 6, 21, 0.76); backdrop-filter: blur(6px);"
      @click.self="emit('close')"
    >
      <div class="oc-card w-full max-w-sm p-4 grid gap-3 oc-animate-pop">
        <!-- Barre de réactions rapides (clic pour ajouter ou retirer) -->
        <div
          class="flex items-center justify-between gap-1 px-2 py-2 rounded-2xl border"
          style="background: var(--bg); border-color: var(--bd);"
        >
          <button
            v-for="emoji in QUICK_REACTIONS"
            :key="emoji"
            type="button"
            class="w-10 h-10 rounded-full text-xl grid place-items-center cursor-pointer transition hover:scale-125 border"
            :style="
              myReactions.includes(emoji)
                ? 'background: var(--s2); border-color: var(--cyan);'
                : 'border-color: transparent;'
            "
            :title="myReactions.includes(emoji) ? translate('chats.removeReaction') : translate('chats.react')"
            @click="emit('react', emoji); emit('close')"
          >
            {{ emoji }}
          </button>
        </div>

        <!-- Extrait du message -->
        <div
          class="px-3 py-2 rounded-xl text-xs border-l-4"
          style="background: var(--s2); border-color: var(--cyan); color: var(--mu);"
        >
          <p class="font-extrabold text-[10px]" style="color: var(--cyan);">{{ message.author }}</p>
          <p class="truncate text-white">{{ message.text || translate('chats.media') }}</p>
        </div>

        <!-- Actions -->
        <div class="grid gap-1.5">
          <button
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer hover:brightness-110"
            style="background: var(--s2);"
            @click="emit('reply', message); emit('close')"
          >
            <Reply :size="16" style="color: var(--cyan);" />
            <span>{{ translate('chats.reply') }}</span>
          </button>

          <button
            v-if="message.text"
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer hover:brightness-110"
            style="background: var(--s2);"
            @click="emit('copy', message); emit('close')"
          >
            <Copy :size="16" style="color: var(--cyan);" />
            <span>{{ translate('chats.copyText') }}</span>
          </button>

          <button
            v-if="canPin"
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer hover:brightness-110"
            style="background: var(--s2);"
            @click="emit('pin', message); emit('close')"
          >
            <Pin :size="16" style="color: var(--yel);" />
            <span>{{ translate('chats.pin') }}</span>
          </button>

          <button
            v-if="canDeleteForAll || canRetract"
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold cursor-pointer hover:brightness-110"
            style="background: rgba(255, 59, 92, 0.16); color: var(--red);"
            @click="emit('remove-all', message); emit('close')"
          >
            <Undo2 :size="16" />
            <span>{{ translate('chats.deleteEveryone') }}</span>
          </button>

          <button
            v-if="canReport"
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer hover:brightness-110"
            style="background: var(--s2);"
            @click="emit('report', message); emit('close')"
          >
            <Flag :size="16" style="color: var(--yel);" />
            <span>{{ translate('chats.report') }}</span>
          </button>

          <button
            v-if="canBanAuthor"
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold cursor-pointer hover:brightness-110"
            style="background: rgba(255, 59, 92, 0.16); color: var(--red);"
            @click="emit('ban-author', message); emit('close')"
          >
            <Ban :size="16" />
            <span>{{ translate('chats.banAuthor') }}</span>
          </button>

          <button
            type="button"
            class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold cursor-pointer hover:brightness-110"
            style="background: rgba(255, 59, 92, 0.08); color: var(--red);"
            @click="emit('remove', message); emit('close')"
          >
            <Trash2 :size="16" />
            <span>{{ translate('chats.deleteLocal') }}</span>
          </button>
        </div>

        <button
          type="button"
          class="oc-btn oc-btn-ghost py-2 text-xs w-full"
          @click="emit('close')"
        >
          <X :size="14" />
          <span>{{ translate('common.cancel') }}</span>
        </button>
      </div>
    </div>
  </Transition>
</template>
