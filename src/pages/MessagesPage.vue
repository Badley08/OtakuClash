<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, MessageSquare, Send, Smile, LogIn, Ban, ShieldOff } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import ChatMessageBubble from '@/components/chat/ChatMessageBubble.vue'
import MessageActionSheet from '@/components/chat/MessageActionSheet.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import { useDmStore } from '@/stores/dm.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { useSocialStore } from '@/stores/social.js'
import { useAdminStore } from '@/stores/admin.js'
import { translate } from '@/i18n/index.js'

// Page de messagerie privée 1-à-1 temps réel
const router = useRouter()
const props = defineProps({
  embedded: { type: Boolean, default: false },
})
const dm = useDmStore()
const auth = useAuthStore()
const settings = useSettingsStore()
const toast = useToastStore()
const social = useSocialStore()
const admin = useAdminStore()

const draft = ref('')
const emojiOpen = ref(false)
const actionTarget = ref(null)
const reactionsByMessage = ref({})

const currentUid = computed(() => auth.user?.uid || '')
const activePeer = computed(() => otherParticipant(dm.activeConversation))
const peerBlocked = computed(() => social.isBlocked(activePeer.value.pseudo, activePeer.value.uid))
const canModerateMessages = computed(() =>
  Boolean(auth.user?.emailVerified && (
    auth.isFounder || ['moderator', 'admin', 'owner'].includes(auth.profile?.role || '')
  ))
)
const canBanCommunityUsers = computed(() =>
  Boolean(auth.user?.emailVerified && (
    auth.isFounder || ['admin', 'owner'].includes(auth.profile?.role || '')
  ))
)
const visibleMessages = computed(() =>
  dm.liveMessages
    .filter((msg) => !dm.deletedLocalIds.includes(msg.id))
    .map((message) => {
      const author = social.findUserByUid(message.authorUid)
      return {
        ...message,
        role: author?.role || (message.authorUid === auth.user?.uid ? auth.profile?.role : '') || '',
        isFounder: Boolean(author?.isFounder || (message.authorUid === auth.user?.uid && auth.isFounder)),
      }
    })
)

onMounted(() => {
  if (!social.usersLoaded) social.loadRealUsers()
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
  return { uid: otherUid || '', pseudo: 'Membre', avatarUrl: '', ...(profiles[otherUid] || {}) }
}

async function handleSend() {
  if (!draft.value.trim() || peerBlocked.value) return
  try {
    await dm.sendMessage({
      authorUid: currentUid.value,
      author: auth.displayName,
      text: draft.value,
    })
    draft.value = ''
    emojiOpen.value = false
  } catch (error) {
    console.error('[OtakuClash] Erreur envoi message privé :', error)
    toast.error(translate('dm.sendFailed'))
  }
}

async function handleRemove(message) {
  try {
    if (dm.canRetract(message, currentUid.value)) {
      await handleRemoveForEveryone(message)
      return
    }
    const res = await dm.removeMessage(message, currentUid.value)
    if (res === 'deleted_local') toast.info(translate('dm.deletedForMe'))
  } catch (error) {
    console.error('[OtakuClash] Erreur suppression message privé :', error)
    toast.error(translate('dm.deleteFailed'))
  }
}

async function handleRemoveForEveryone(message) {
  try {
    const ok = await dm.removeMessageForEveryone(message, currentUid.value, canModerateMessages.value)
    if (ok) toast.info(translate('dm.deletedForEveryone'))
    else toast.error(translate('dm.deleteFailed'))
  } catch (error) {
    console.error('[OtakuClash] Erreur suppression du message :', error)
    toast.error(translate('dm.deleteFailed'))
  }
}

async function handleToggleBlock() {
  if (!activePeer.value.uid) return
  const wasBlocked = peerBlocked.value
  try {
    await social.toggleBlock(activePeer.value.pseudo, activePeer.value.uid)
    toast.success(translate(wasBlocked ? 'dm.userUnblocked' : 'dm.userBlocked', { pseudo: activePeer.value.pseudo }))
  } catch (error) {
    console.error('[OtakuClash] Erreur blocage utilisateur :', error)
    toast.error(translate('dm.blockFailed'))
  }
}

async function handleReport(message) {
  const ok = await dm.reportMessage(message, currentUid.value)
  if (ok) toast.success(translate('dm.reportSent'))
  else toast.error(translate('dm.reportFailed'))
}

async function handleBanAuthor(message) {
  if (!canBanCommunityUsers.value || !message?.authorUid || message.authorUid === currentUid.value) return
  if (!window.confirm(translate('chats.communityBanConfirm', { pseudo: message.author }))) return
  try {
    const result = await admin.banCommunityUser(message.authorUid)
    toast.success(result.messageCleanupComplete && result.authDisabled
      ? translate('chats.userBanned', { pseudo: message.author })
      : translate('chats.banCleanupWarning'))
  } catch (error) {
    console.error('[OtakuClash] Erreur bannissement utilisateur :', error)
    toast.error(translate('chats.banFailed'))
  }
}

function handleCopy(message) {
  if (!message?.text || !navigator.clipboard) return
  navigator.clipboard.writeText(message.text).then(() => {
    toast.success(translate('dm.copied'))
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
  <section :class="props.embedded ? 'grid gap-4' : 'oc-container oc-container-wide grid gap-4'">
    <header v-if="!props.embedded" class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        :aria-label="translate('common.back')"
        @click="router.back()"
      >
        <ArrowLeft :size="18" />
      </button>
      <h1 class="text-2xl font-extrabold text-white flex items-center gap-2">
        <MessageSquare :size="20" style="color: var(--cyan);" />
        <span>{{ translate('dm.title') }}</span>
      </h1>
    </header>

    <div v-if="!auth.isAuthenticated" class="oc-card p-8 text-center grid gap-4 justify-items-center">
      <MessageSquare :size="34" style="color: var(--cyan);" />
      <p class="font-extrabold text-white">{{ translate('dm.loginRequired') }}</p>
      <button type="button" class="oc-btn oc-btn-cyan" @click="auth.openAuthModal('login')">
        <LogIn :size="16" />
        <span>{{ translate('common.login') }}</span>
      </button>
    </div>

    <div v-else class="grid md:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
      <aside class="oc-card p-3 grid gap-2" :class="dm.activeConversation ? 'hidden md:grid' : 'grid'">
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
            <p class="text-xs truncate" style="color: var(--mu);">{{ conv.lastMessage || translate('dm.newConversation') }}</p>
          </div>
        </button>

        <ComicLoader
          v-if="dm.loading && !dm.loaded"
          :label="translate('loading.privateChats')"
        />
        <p v-else-if="!dm.conversations.length" class="text-xs text-center py-6" style="color: var(--mu);">
          {{ translate('dm.noConversations') }}
        </p>
      </aside>

      <div
        class="oc-card flex flex-col min-h-[460px] max-h-[68vh] overflow-hidden"
        :class="dm.activeConversation ? 'flex' : 'hidden md:flex'"
      >
        <template v-if="dm.activeConversation">
          <header class="px-4 py-3 border-b flex items-center gap-2.5" style="border-color: var(--bd); background: var(--s2);">
            <AvatarBadge :name="activePeer.pseudo" :src="activePeer.avatarUrl" :size="34" />
            <span class="font-extrabold text-white flex-1">{{ activePeer.pseudo }}</span>
            <button
              type="button"
              class="oc-btn oc-btn-ghost py-1.5 px-2.5 text-xs"
              :title="translate(peerBlocked ? 'dm.unblockUser' : 'dm.blockUser')"
              @click="handleToggleBlock"
            >
              <ShieldOff v-if="peerBlocked" :size="14" />
              <Ban v-else :size="14" />
              <span>{{ translate(peerBlocked ? 'dm.unblockUser' : 'dm.blockUser') }}</span>
            </button>
          </header>

          <div v-if="peerBlocked" class="px-4 py-2 text-xs font-semibold text-center" style="background: rgba(255, 59, 92, 0.12); color: var(--red);">
            {{ translate('dm.blockedNotice', { pseudo: activePeer.pseudo }) }}
          </div>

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
                :aria-label="translate('dm.emoji')"
                :disabled="peerBlocked"
                @click="emojiOpen = !emojiOpen"
              >
                <Smile :size="19" />
              </button>
              <input v-model="draft" type="text" class="oc-input py-2.5 text-sm" :placeholder="translate('dm.placeholder')" :disabled="peerBlocked" />
              <button type="submit" class="oc-btn oc-btn-cyan px-4 py-2.5 shrink-0" :disabled="peerBlocked">
                <Send :size="16" />
              </button>
            </form>
          </div>
        </template>
        <div v-else class="flex-1 flex items-center justify-center p-8 text-sm font-semibold" style="color: var(--mu);">
          {{ translate('dm.selectConversation') }}
        </div>
      </div>
    </div>

    <MessageActionSheet
      v-if="actionTarget"
      :message="actionTarget"
      :can-retract="dm.canRetract(actionTarget, currentUid)"
      :can-delete-for-all="canModerateMessages"
      :can-report="actionTarget.authorUid !== currentUid"
      :can-ban-author="canBanCommunityUsers && actionTarget.authorUid !== currentUid"
      :can-pin="false"
      @close="actionTarget = null"
      @copy="handleCopy"
      @remove="handleRemove"
      @remove-all="handleRemoveForEveryone"
      @report="handleReport"
      @ban-author="handleBanAuthor"
      @react="(emoji) => handleReact(actionTarget, emoji)"
    />
  </section>
</template>
