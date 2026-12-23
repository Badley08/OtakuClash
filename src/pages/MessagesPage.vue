<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, MessageSquare, Send, Smile, LogIn } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import ChatMessageBubble from '@/components/chat/ChatMessageBubble.vue'
import MessageActionSheet from '@/components/chat/MessageActionSheet.vue'
import { useDmStore } from '@/stores/dm.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Page de messagerie privée 1-à-1 temps réel
const router = useRouter()
const dm = useDmStore()
const auth = useAuthStore()
const settings = useSettingsStore()
const toast = useToastStore()

const draft = ref('')
const emojiOpen = ref(false)
const actionTarget = ref(null)
const reactionsByMessage = ref({})

const currentUid = computed(() => auth.user?.uid || '')
const visibleMessages = computed(() =>
  dm.liveMessages.filter((msg) => !dm.deletedLocalIds.includes(msg.id))
)

onMounted(() => {
  if (auth.user?.uid) {
    dm.loadConversations(auth.user.uid)
  }
})

onBeforeUnmount(() => {
  dm.stopListener()
})

function otherParticipant(conv) {
  const profiles = conv?.participantProfiles || {}
  const otherUid = (conv?.participants || []).find((uid) => uid !== currentUid.value)
  return profiles[otherUid] || { pseudo: 'Membre', avatarUrl: '' }
}

async function handleSend() {
  if (!draft.value.trim()) return
  await dm.sendMessage({
    authorUid: currentUid.value,
    author: auth.displayName,
    text: draft.value,
  })
  draft.value = ''
  emojiOpen.value = false
}

async function handleRemove(message) {
  const res = await dm.removeMessage(message, currentUid.value)
  if (res === 'retracted') toast.info('Message annulé pour les deux participants.')
  else if (res === 'deleted_local') toast.info('Message supprimé de votre vue.')
}

function handleCopy(message) {
  if (!message?.text || !navigator.clipboard) return
  navigator.clipboard.writeText(message.text).then(() => {
    toast.success('Texte copié.')
  }).catch(() => {})
}

function handleReact(message, emoji) {
  const id = message.id
  const current = { ...(reactionsByMessage.value[id] || {}) }
  current[emoji] = (current[emoji] || 0) + 1
  reactionsByMessage.value = {
    ...reactionsByMessage.value,
    [id]: current,
  }
}
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-4">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        @click="router.back()"
      >
        <ArrowLeft :size="18" />
      </button>
      <h1 class="text-2xl font-extrabold text-white flex items-center gap-2">
        <MessageSquare :size="20" style="color: var(--cyan);" />
        <span>Messages privés</span>
      </h1>
    </header>

    <div v-if="!auth.isAuthenticated" class="oc-card p-8 text-center grid gap-4 justify-items-center">
      <MessageSquare :size="34" style="color: var(--cyan);" />
      <p class="font-extrabold text-white">Connecte-toi pour accéder à ta messagerie privée</p>
      <button type="button" class="oc-btn oc-btn-cyan" @click="auth.openAuthModal('login')">
        <LogIn :size="16" />
        <span>{{ translate('common.login') }}</span>
      </button>
    </div>

    <div v-else class="grid md:grid-cols-[260px_1fr] gap-4 items-start">
      <aside class="oc-card p-3 grid gap-2">
        <button
          v-for="conv in dm.conversations"
          :key="conv.id"
          type="button"
          class="w-full text-left p-2.5 rounded-xl border-2 flex items-center gap-2.5 cursor-pointer transition"
          :style="
            dm.activeConversationId === conv.id
              ? 'background: var(--s2); border-color: var(--cyan);'
              : 'background: transparent; border-color: var(--bd);'
          "
          @click="dm.selectConversation(conv.id)"
        >
          <AvatarBadge :name="otherParticipant(conv).pseudo" :src="otherParticipant(conv).avatarUrl" :size="36" />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-extrabold text-white truncate">{{ otherParticipant(conv).pseudo }}</p>
            <p class="text-xs truncate" style="color: var(--mu);">{{ conv.lastMessage || 'Nouvelle conversation' }}</p>
          </div>
        </button>

        <p v-if="!dm.conversations.length" class="text-xs text-center py-6" style="color: var(--mu);">
          Aucune conversation pour le moment. Ouvre un profil et clique sur « Message ».
        </p>
      </aside>

      <div class="oc-card flex flex-col min-h-[460px] max-h-[68vh] overflow-hidden">
        <template v-if="dm.activeConversation">
          <header class="px-4 py-3 border-b flex items-center gap-2.5" style="border-color: var(--bd); background: var(--s2);">
            <AvatarBadge
              :name="otherParticipant(dm.activeConversation).pseudo"
              :src="otherParticipant(dm.activeConversation).avatarUrl"
              :size="34"
            />
            <span class="font-extrabold text-white">{{ otherParticipant(dm.activeConversation).pseudo }}</span>
          </header>

          <div class="flex-1 overflow-y-auto p-4 grid gap-3 content-start">
            <ChatMessageBubble
              v-for="msg in visibleMessages"
              :key="msg.id"
              :message="msg"
              :is-mine="msg.authorUid === currentUid"
              :can-retract="dm.canRetract(msg, currentUid)"
              :can-pin="false"
              :locale="settings.uiLocale"
              :reactions="reactionsByMessage[msg.id]"
              @long-press="(m) => (actionTarget = m)"
              @react="handleReact"
              @remove="handleRemove"
              @open-profile="(p) => router.push({ name: 'user-profile', params: { pseudo: p } })"
            />
          </div>

          <div class="relative p-3 border-t" style="border-color: var(--bd); background: var(--s1);">
            <div v-if="emojiOpen" class="absolute bottom-[74px] left-3 z-30">
              <EmojiPicker @select="(e) => (draft += e)" />
            </div>
            <form class="flex items-center gap-2" @submit.prevent="handleSend">
              <button
                type="button"
                class="w-10 h-10 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
                style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
                @click="emojiOpen = !emojiOpen"
              >
                <Smile :size="19" />
              </button>
              <input v-model="draft" type="text" class="oc-input py-2.5 text-sm" placeholder="Écrire un message privé…" />
              <button type="submit" class="oc-btn oc-btn-cyan px-4 py-2.5 shrink-0">
                <Send :size="16" />
              </button>
            </form>
          </div>
        </template>
        <div v-else class="flex-1 flex items-center justify-center p-8 text-sm font-semibold" style="color: var(--mu);">
          Sélectionne une conversation.
        </div>
      </div>
    </div>

    <MessageActionSheet
      v-if="actionTarget"
      :message="actionTarget"
      :can-retract="dm.canRetract(actionTarget, currentUid)"
      :can-pin="false"
      @close="actionTarget = null"
      @copy="handleCopy"
      @remove="handleRemove"
      @react="(emoji) => handleReact(actionTarget, emoji)"
    />
  </section>
</template>
