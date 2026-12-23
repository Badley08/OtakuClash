<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Smile, Send, Paperclip, Pin, X, Info } from 'lucide-vue-next'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import ChatMessageBubble from '@/components/chat/ChatMessageBubble.vue'
import GroupInfoDrawer from '@/components/chat/GroupInfoDrawer.vue'
import MessageActionSheet from '@/components/chat/MessageActionSheet.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { canSendChatMedia, recordChatMediaSent, remainingChatMedia } from '@/utils/mediaQuota.js'
import { translate } from '@/i18n/index.js'

// Salon de groupe temps réel façon WhatsApp Web (réponses, épinglage, admins, emojis PC, 5 médias/jour)
const router = useRouter()
const chatsStore = useChatsStore()
const auth = useAuthStore()
const toast = useToastStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const messageDraft = ref('')
const emojiOpen = ref(false)
const infoOpen = ref(false)
const replyTarget = ref(null)
const actionTarget = ref(null)
const reactionsByMessage = ref({})
const uploadingMedia = ref(false)
const scrollContainer = ref(null)

const currentUid = computed(() => auth.user?.uid || 'guest')
const iAmAdmin = computed(() => chatsStore.isAdmin(chatsStore.activeGroup, currentUid.value))
const visibleMessages = computed(() =>
  chatsStore.liveMessages.filter((msg) => !chatsStore.deletedLocalIds.includes(msg.id))
)
const mediaLeft = computed(() => remainingChatMedia(currentUid.value))

watch(
  () => visibleMessages.value.length,
  async () => {
    await nextTick()
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight
    }
  }
)

onBeforeUnmount(() => {
  chatsStore.stopMessagesListener()
})

function appendEmoji(emoji) {
  messageDraft.value += emoji
}

function handleSend() {
  if (!messageDraft.value.trim()) return
  requireAuth(async () => {
    await chatsStore.sendMessage({
      authorUid: currentUid.value,
      author: auth.displayName,
      isFounder: auth.isFounder,
      text: messageDraft.value,
      replyTo: replyTarget.value,
    })
    messageDraft.value = ''
    replyTarget.value = null
    emojiOpen.value = false
  })
}

async function handleMediaUpload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  requireAuth(async () => {
    if (!canSendChatMedia(currentUid.value)) {
      toast.warning('Limite atteinte : 5 photos ou vidéos maximum par jour.')
      return
    }
    const isVideo = file.type.startsWith('video/')
    const check = validateMediaFile(file, isVideo ? 'video' : 'image')
    if (!check.ok) {
      toast.error('Fichier refusé (image max 5 Mo, vidéo max 20 Mo).')
      return
    }
    uploadingMedia.value = true
    try {
      const uploaded = await uploadMediaToCloudinary(file, isVideo ? 'video' : 'image')
      recordChatMediaSent(currentUid.value)
      await chatsStore.sendMessage({
        authorUid: currentUid.value,
        author: auth.displayName,
        isFounder: auth.isFounder,
        text: messageDraft.value.trim(),
        mediaUrl: uploaded.url,
        mediaType: isVideo ? 'video' : 'image',
        replyTo: replyTarget.value,
      })
      messageDraft.value = ''
      replyTarget.value = null
      toast.success(`Média envoyé (${remainingChatMedia(currentUid.value)} restants aujourd’hui).`)
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi média chat :', error)
      toast.error(translate('err.502Desc'))
    } finally {
      uploadingMedia.value = false
    }
  })
}

async function handleRemove(message) {
  const outcome = await chatsStore.retractOrDeleteMessage(message, currentUid.value)
  if (outcome === 'retracted') toast.info('Message annulé pour tous.')
  else if (outcome === 'deleted_local') toast.info('Message supprimé de votre vue.')
}

async function handlePin(message) {
  await chatsStore.togglePinMessage(message)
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

function openProfile(pseudo) {
  if (pseudo) {
    router.push({ name: 'user-profile', params: { pseudo } })
  }
}
</script>

<template>
  <div v-if="chatsStore.activeGroup" class="oc-card flex flex-col min-h-[500px] max-h-[72vh] overflow-hidden">
    <!-- En-tête cliquable (ouvre les infos & admins façon WhatsApp) -->
    <header
      class="px-4 py-3 border-b flex items-center justify-between gap-2 cursor-pointer"
      style="border-color: var(--bd); background: var(--s2);"
      @click="infoOpen = true"
    >
      <div class="min-w-0">
        <h2 class="font-extrabold text-white text-base truncate">{{ chatsStore.activeGroup.name }}</h2>
        <p class="text-xs font-semibold truncate" style="color: var(--mu);">
          {{ chatsStore.activeGroup.description }} · {{ chatsStore.activeGroup.members?.length || chatsStore.activeGroup.membersCount || 1 }} membres
        </p>
      </div>
      <span class="w-9 h-9 rounded-xl grid place-items-center shrink-0" style="background: var(--bg); color: var(--cyan);">
        <Info :size="18" />
      </span>
    </header>

    <!-- Message épinglé -->
    <div
      v-if="chatsStore.activeGroup.pinnedMessage"
      class="px-4 py-2 border-b flex items-center justify-between gap-2 text-xs"
      style="background: rgba(0, 229, 255, 0.08); border-color: var(--bd);"
    >
      <div class="flex items-center gap-2 min-w-0">
        <Pin :size="13" style="color: var(--cyan);" class="shrink-0" />
        <span class="font-extrabold text-white shrink-0">{{ chatsStore.activeGroup.pinnedMessage.author }} :</span>
        <span class="truncate" style="color: var(--mu);">{{ chatsStore.activeGroup.pinnedMessage.text }}</span>
      </div>
      <button
        v-if="iAmAdmin"
        type="button"
        class="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
        @click="handlePin(chatsStore.activeGroup.pinnedMessage)"
      >
        <X :size="14" />
      </button>
    </div>

    <!-- Flux temps réel des messages -->
    <div
      ref="scrollContainer"
      class="flex-1 overflow-y-auto p-4 grid gap-3 content-start"
      style="
        background-color: #070B1F;
        background-image: radial-gradient(rgba(42, 53, 128, 0.22) 1px, transparent 1px);
        background-size: 20px 20px;
      "
    >
      <p v-if="!visibleMessages.length" class="text-xs font-semibold text-center py-10" style="color: var(--mu);">
        Aucun message pour le moment. Lance la discussion !
      </p>

      <ChatMessageBubble
        v-for="msg in visibleMessages"
        :key="msg.id"
        :message="msg"
        :is-mine="msg.authorUid === currentUid"
        :can-retract="chatsStore.canRetractMessage(msg, currentUid)"
        :can-pin="iAmAdmin"
        :locale="settings.uiLocale"
        :reactions="reactionsByMessage[msg.id]"
        @reply="(m) => (replyTarget = m)"
        @long-press="(m) => (actionTarget = m)"
        @react="handleReact"
        @pin="handlePin"
        @remove="handleRemove"
        @open-profile="openProfile"
      />
    </div>

    <!-- Barre de réponse active -->
    <div
      v-if="replyTarget"
      class="px-4 py-2 border-t flex items-center justify-between gap-2 text-xs"
      style="background: var(--s2); border-color: var(--bd);"
    >
      <div class="min-w-0 border-l-4 pl-2.5" style="border-color: var(--cyan);">
        <p class="font-extrabold text-[10px]" style="color: var(--cyan);">{{ replyTarget.author }}</p>
        <p class="truncate" style="color: var(--mu);">{{ replyTarget.text || 'Média' }}</p>
      </div>
      <button type="button" class="cursor-pointer opacity-75 hover:opacity-100" @click="replyTarget = null">
        <X :size="15" />
      </button>
    </div>

    <!-- Barre de saisie (emojis PC + média 5/jour + envoi) -->
    <div class="relative p-3 border-t" style="border-color: var(--bd); background: var(--s1);">
      <div v-if="emojiOpen" class="absolute bottom-[74px] left-3 z-30">
        <EmojiPicker @select="appendEmoji" />
      </div>

      <form class="flex items-center gap-2" @submit.prevent="handleSend">
        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          aria-label="Ouvrir le sélecteur d'emojis"
          @click="emojiOpen = !emojiOpen"
        >
          <Smile :size="19" />
        </button>

        <label
          class="w-10 h-10 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          :title="`Envoyer une photo ou vidéo (${mediaLeft}/5 restants aujourd’hui)`"
        >
          <Paperclip :size="18" />
          <input
            type="file"
            accept="image/*,video/*"
            class="hidden"
            :disabled="uploadingMedia"
            @change="handleMediaUpload"
          />
        </label>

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

    <GroupInfoDrawer v-if="infoOpen" @close="infoOpen = false" />

    <MessageActionSheet
      v-if="actionTarget"
      :message="actionTarget"
      :can-retract="chatsStore.canRetractMessage(actionTarget, currentUid)"
      :can-pin="iAmAdmin"
      @close="actionTarget = null"
      @reply="(m) => (replyTarget = m)"
      @pin="handlePin"
      @copy="handleCopy"
      @remove="handleRemove"
      @react="(emoji) => handleReact(actionTarget, emoji)"
    />
  </div>
</template>
