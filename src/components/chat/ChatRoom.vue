<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Smile, Send, Trash2, Undo2 } from 'lucide-vue-next'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Salon de discussion de groupe avec sélecteur d'emojis PC et retrait < 15s
const router = useRouter()
const chatsStore = useChatsStore()
const auth = useAuthStore()
const toast = useToastStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const messageDraft = ref('')
const emojiOpen = ref(false)

const currentUid = computed(() => auth.user?.uid || 'guest')
const visibleMessages = computed(() =>
  (chatsStore.activeGroup?.messages || []).filter((msg) => !msg.deletedForMe)
)

function appendEmoji(emoji) {
  messageDraft.value += emoji
}

function handleSend() {
  if (!messageDraft.value.trim()) return
  requireAuth(() => {
    chatsStore.sendMessage({
      authorUid: currentUid.value,
      author: auth.displayName,
      isFounder: auth.isFounder,
      text: messageDraft.value,
    })
    messageDraft.value = ''
    emojiOpen.value = false
  })
}

function handleRemove(message) {
  const outcome = chatsStore.retractOrDeleteMessage(message.id, currentUid.value)
  if (outcome === 'retracted') {
    toast.info('Message annulé pour tous.')
  } else if (outcome === 'deleted_local') {
    toast.info('Message supprimé de votre vue.')
  }
}
</script>

<template>
  <div v-if="chatsStore.activeGroup" class="oc-card flex flex-col min-h-[460px] max-h-[68vh] overflow-hidden">
    <!-- En-tête du groupe -->
    <header class="px-4 py-3 border-b flex items-center justify-between gap-2" style="border-color: var(--bd); background: var(--s2);">
      <div class="min-w-0">
        <h2 class="font-extrabold text-white text-base truncate">{{ chatsStore.activeGroup.name }}</h2>
        <p class="text-xs font-semibold truncate" style="color: var(--mu);">
          {{ chatsStore.activeGroup.description }} · {{ chatsStore.activeGroup.membersCount }} membres
        </p>
      </div>
    </header>

    <!-- Liste des messages -->
    <div class="flex-1 overflow-y-auto p-4 grid gap-3 content-start">
      <div
        v-for="msg in visibleMessages"
        :key="msg.id"
        class="flex flex-col gap-1 max-w-[85%]"
        :class="msg.authorUid === currentUid ? 'ml-auto items-end' : 'items-start'"
      >
        <div class="flex items-center gap-1.5 text-[11px] font-bold" style="color: var(--mu);">
          <button
            type="button"
            class="text-white hover:underline cursor-pointer"
            @click="router.push({ name: 'user-profile', params: { pseudo: msg.author } })"
          >
            {{ msg.author }}
          </button>
          <FounderBadge v-if="msg.isFounder" compact />
          <span>· {{ formatRelativeTime(msg.createdAt, settings.uiLocale) }}</span>
        </div>

        <div
          class="group relative px-3.5 py-2.5 rounded-2xl text-sm font-medium border"
          :style="
            msg.retracted
              ? 'background: var(--s2); border-color: var(--bd); color: var(--mu); font-style: italic;'
              : msg.authorUid === currentUid
                ? 'background: var(--blue); border-color: var(--cyan); color: #fff;'
                : 'background: var(--s2); border-color: var(--bd); color: #fff;'
          "
        >
          <span>{{ msg.retracted ? translate('chats.retractedText') : msg.text }}</span>

          <button
            v-if="!msg.retracted && auth.isAuthenticated"
            type="button"
            class="ml-2 inline-flex align-middle opacity-65 hover:opacity-100 cursor-pointer"
            :title="
              chatsStore.canRetractMessage(msg, currentUid)
                ? translate('chats.retract')
                : translate('chats.deleteLocal')
            "
            @click="handleRemove(msg)"
          >
            <Undo2 v-if="chatsStore.canRetractMessage(msg, currentUid)" :size="14" />
            <Trash2 v-else :size="14" />
          </button>
        </div>
      </div>
    </div>

    <!-- Barre de saisie avec sélecteur d'emojis PC -->
    <div class="relative p-3 border-t" style="border-color: var(--bd); background: var(--s1);">
      <div v-if="emojiOpen" class="absolute bottom-[74px] left-3 z-30">
        <EmojiPicker @select="appendEmoji" />
      </div>

      <form class="flex items-center gap-2" @submit.prevent="handleSend">
        <button
          type="button"
          class="w-11 h-11 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          aria-label="Ouvrir le sélecteur d'emojis"
          @click="emojiOpen = !emojiOpen"
        >
          <Smile :size="20" />
        </button>

        <input
          v-model="messageDraft"
          type="text"
          class="oc-input py-2.5 text-sm"
          :placeholder="translate('chats.placeholder')"
        />

        <button type="submit" class="oc-btn oc-btn-cyan px-4 py-2.5 shrink-0" :aria-label="translate('common.send')">
          <Send :size="17" />
        </button>
      </form>
    </div>
  </div>
</template>
