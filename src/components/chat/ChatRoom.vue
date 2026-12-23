<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Smile, Send, Paperclip, Pin, X, Info, Lock, KeyRound } from 'lucide-vue-next'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import ChatMessageBubble from '@/components/chat/ChatMessageBubble.vue'
import GroupInfoDrawer from '@/components/chat/GroupInfoDrawer.vue'
import GroupPollsDrawer from '@/components/chat/GroupPollsDrawer.vue'
import MessageActionSheet from '@/components/chat/MessageActionSheet.vue'
import VoiceRecorderButton from '@/components/chat/VoiceRecorderButton.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { canSendChatMedia, recordChatMediaSent, remainingChatMedia } from '@/utils/mediaQuota.js'
import { translate } from '@/i18n/index.js'

// Salon de groupe temps réel façon WhatsApp Web (voix, réactions toggle, restrictions, code d'invitation)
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
const inviteInput = ref('')
const uploadingMedia = ref(false)
const scrollContainer = ref(null)

const currentUid = computed(() => auth.user?.uid || 'guest')
const group = computed(() => chatsStore.activeGroup)
const iAmAdmin = computed(() => chatsStore.isAdmin(group.value, currentUid.value))
const isMember = computed(() => {
  if (!group.value) return false
  if (iAmAdmin.value) return true
  if (!group.value.inviteCode) return true
  return (group.value.memberUids || []).includes(currentUid.value)
})
const lockedForMe = computed(() => Boolean(group.value?.onlyAdminsCanSend && !iAmAdmin.value))

const visibleMessages = computed(() =>
  chatsStore.liveMessages.filter((msg) => !chatsStore.deletedLocalIds.includes(msg.id))
)
const mediaLeft = computed(() => remainingChatMedia(currentUid.value))

const actionMyReactions = computed(() => {
  const reactions = actionTarget.value?.reactions || {}
  return Object.entries(reactions)
    .filter(([, list]) => Array.isArray(list) && list.includes(currentUid.value))
    .map(([emoji]) => emoji)
})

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

async function handleJoinWithCode() {
  requireAuth(async () => {
    const res = await chatsStore.joinWithInviteCode(inviteInput.value, {
      uid: currentUid.value,
      pseudo: auth.displayName,
      avatarUrl: auth.profile?.avatarUrl || auth.user?.photoURL || '',
    })
    if (res.ok) {
      inviteInput.value = ''
      toast.success('Bienvenue dans le groupe !')
    } else {
      toast.error('Code d’invitation invalide.')
    }
  })
}

function handleSend() {
  if (lockedForMe.value || !messageDraft.value.trim()) return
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
  if (!file || lockedForMe.value) return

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

async function handleVoiceRecorded(audioFile) {
  if (lockedForMe.value) return
  requireAuth(async () => {
    uploadingMedia.value = true
    try {
      const uploaded = await uploadMediaToCloudinary(audioFile, 'video')
      await chatsStore.sendMessage({
        authorUid: currentUid.value,
        author: auth.displayName,
        isFounder: auth.isFounder,
        text: '',
        mediaUrl: uploaded.url,
        mediaType: 'audio',
        replyTo: replyTarget.value,
      })
      replyTarget.value = null
      toast.success('Message vocal envoyé.')
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi vocal :', error)
      toast.error(translate('err.502Desc'))
    } finally {
      uploadingMedia.value = false
    }
  })
}

async function handleRemoveLocal(message) {
  await chatsStore.deleteMessageLocally(message)
  toast.info('Message supprimé de votre vue.')
}

async function handleRemoveAll(message) {
  const ok = await chatsStore.retractForEveryone(message, currentUid.value)
  if (ok) toast.info('Message supprimé pour tout le monde.')
}

async function handlePin(message) {
  await chatsStore.togglePinMessage(message)
}

function handleCopy(message) {
  if (!message?.text || !navigator.clipboard) return
  navigator.clipboard.writeText(message.text).then(() => toast.success('Texte copié.')).catch(() => {})
}

function handleReact(message, emoji) {
  requireAuth(() => {
    chatsStore.toggleReaction(message, emoji, currentUid.value)
  })
}

function openProfile(pseudo) {
  if (pseudo) router.push({ name: 'user-profile', params: { pseudo } })
}
</script>

<template>
  <div v-if="group" class="oc-card flex flex-col min-h-[500px] max-h-[72vh] overflow-hidden">
    <!-- En-tête cliquable (infos & admins) -->
    <header
      class="px-4 py-3 border-b flex items-center justify-between gap-2 cursor-pointer"
      style="border-color: var(--bd); background: var(--s2);"
      @click="infoOpen = true"
    >
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <h2 class="font-extrabold text-white text-base truncate">{{ group.name }}</h2>
          <Lock v-if="group.inviteCode" :size="13" style="color: var(--yel);" title="Code d’invitation requis" />
        </div>
        <p class="text-xs font-semibold truncate" style="color: var(--mu);">
          {{ group.description }} · {{ group.members?.length || group.membersCount || 1 }} membres
        </p>
      </div>
      <div class="flex items-center gap-2 shrink-0" @click.stop>
        <GroupPollsDrawer :is-admin="iAmAdmin" />
        <button
          type="button"
          class="w-9 h-9 rounded-xl grid place-items-center shrink-0 cursor-pointer"
          style="background: var(--bg); color: var(--cyan);"
          @click="infoOpen = true"
        >
          <Info :size="18" />
        </button>
      </div>
    </header>

    <!-- Barrière de code d'invitation si le créateur a verrouillé l'entrée -->
    <div v-if="!isMember" class="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
      <div class="w-14 h-14 rounded-2xl grid place-items-center" style="background: var(--s2); color: var(--yel);">
        <KeyRound :size="26" />
      </div>
      <div class="grid gap-1">
        <h3 class="text-lg font-extrabold text-white">Groupe sur invitation</h3>
        <p class="text-xs max-w-xs" style="color: var(--mu);">
          Entre le code d’invitation fourni par le créateur ou un administrateur pour rejoindre ce groupe.
        </p>
      </div>
      <form class="flex gap-2 w-full max-w-xs" @submit.prevent="handleJoinWithCode">
        <input v-model="inviteInput" type="text" class="oc-input text-sm" placeholder="Code d’invitation" required />
        <button type="submit" class="oc-btn oc-btn-cyan text-xs shrink-0">Entrer</button>
      </form>
    </div>

    <template v-else>
      <!-- Message épinglé -->
      <div
        v-if="group.pinnedMessage"
        class="px-4 py-2 border-b flex items-center justify-between gap-2 text-xs"
        style="background: rgba(0, 229, 255, 0.08); border-color: var(--bd);"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Pin :size="13" style="color: var(--cyan);" class="shrink-0" />
          <span class="font-extrabold text-white shrink-0">{{ group.pinnedMessage.author }} :</span>
          <span class="truncate" style="color: var(--mu);">{{ group.pinnedMessage.text }}</span>
        </div>
        <button
          v-if="iAmAdmin"
          type="button"
          class="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          @click="handlePin(group.pinnedMessage)"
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
          :current-uid="currentUid"
          :can-retract="chatsStore.canRetractMessage(msg, currentUid) || iAmAdmin"
          :can-pin="iAmAdmin"
          :locale="settings.uiLocale"
          :reactions="msg.reactions"
          @reply="(m) => !lockedForMe && (replyTarget = m)"
          @long-press="(m) => (actionTarget = m)"
          @react="handleReact"
          @pin="handlePin"
          @remove="handleRemoveLocal"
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

      <!-- Bandeau restriction (seuls les admins peuvent écrire, mais les réactions restent actives) -->
      <div
        v-if="lockedForMe"
        class="px-4 py-3 border-t text-center text-xs font-bold flex items-center justify-center gap-2"
        style="background: var(--s2); border-color: var(--bd); color: var(--mu);"
      >
        <Lock :size="14" style="color: var(--yel);" />
        <span>Seuls les administrateurs peuvent envoyer des messages. Tu peux toujours réagir aux messages.</span>
      </div>

      <!-- Barre de saisie complète (emojis PC + média 5/jour + vocal + envoi) -->
      <div v-else class="relative p-3 border-t" style="border-color: var(--bd); background: var(--s1);">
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

          <VoiceRecorderButton v-if="!messageDraft.trim()" @recorded="handleVoiceRecorded" />
          <button v-else type="submit" class="oc-btn oc-btn-cyan px-4 py-2.5 shrink-0" :aria-label="translate('common.send')">
            <Send :size="17" />
          </button>
        </form>
      </div>
    </template>

    <GroupInfoDrawer v-if="infoOpen" @close="infoOpen = false" />

    <MessageActionSheet
      v-if="actionTarget"
      :message="actionTarget"
      :can-retract="chatsStore.canRetractMessage(actionTarget, currentUid)"
      :can-delete-for-all="iAmAdmin"
      :can-pin="iAmAdmin"
      :my-reactions="actionMyReactions"
      @close="actionTarget = null"
      @reply="(m) => !lockedForMe && (replyTarget = m)"
      @pin="handlePin"
      @copy="handleCopy"
      @remove="handleRemoveLocal"
      @remove-all="handleRemoveAll"
      @react="(emoji) => handleReact(actionTarget, emoji)"
    />
  </div>
</template>
