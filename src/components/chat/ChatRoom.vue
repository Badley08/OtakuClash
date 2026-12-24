<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Smile, Send, Paperclip, Pin, X, Info, Lock, KeyRound, Users } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import EmojiPicker from '@/components/chat/EmojiPicker.vue'
import ChatMessageBubble from '@/components/chat/ChatMessageBubble.vue'
import GroupInfoDrawer from '@/components/chat/GroupInfoDrawer.vue'
import GroupPollsDrawer from '@/components/chat/GroupPollsDrawer.vue'
import MessageActionSheet from '@/components/chat/MessageActionSheet.vue'
import VoiceRecorderButton from '@/components/chat/VoiceRecorderButton.vue'
import { useSocialStore } from '@/stores/social.js'
import { searchAniListMedia } from '@/services/anilist/client.js'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useAdminStore } from '@/stores/admin.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { canSendChatMedia, recordChatMediaSent, remainingChatMedia } from '@/utils/mediaQuota.js'
import { isGroupMemberBanned } from '@/services/firebase/moderation.js'
import { subscribeGroupMute } from '@/services/firebase/groups.js'
import { translate } from '@/i18n/index.js'

// Salon de groupe temps réel façon WhatsApp Web (voix, réactions toggle, restrictions, code d'invitation)
const props = defineProps({
  inviteCode: { type: String, default: '' },
})
const emit = defineEmits(['back'])
const router = useRouter()
const chatsStore = useChatsStore()
const auth = useAuthStore()
const social = useSocialStore()
const toast = useToastStore()
const admin = useAdminStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const messageDraft = ref('')
const messageInput = ref(null)
const activeAutocomplete = ref(null)
const workSuggestions = ref([])
const workSearching = ref(false)
const emojiOpen = ref(false)
const infoOpen = ref(false)
const replyTarget = ref(null)
const actionTarget = ref(null)
const inviteInput = ref('')
const uploadingMedia = ref(false)
const groupBanned = ref(false)
const mutedUntil = ref(0)
const muteClock = ref(Date.now())
const joinRequestPending = ref(false)
const scrollContainer = ref(null)
let unsubscribeMute = null
let muteExpiryTimer = null
let workSearchTimer = null
let workSearchRequest = 0

const currentUid = computed(() => auth.user?.uid || 'guest')
const group = computed(() => chatsStore.activeGroup)
const canManageGroup = computed(() => chatsStore.canManageGroup(group.value, currentUid.value))
const pinnedMessage = computed(() => {
  const pinned = group.value?.pinnedMessage
  if (!pinned) return null
  const message = chatsStore.liveMessages.find((item) => item.id === pinned.id)
  return message?.retracted ? null : pinned
})
const canBanCommunityUsers = computed(() =>
  Boolean(auth.user?.emailVerified && (
    auth.isFounder || ['admin', 'owner'].includes(auth.profile?.role || '')
  ))
)
const isMember = computed(() => {
  if (!group.value) return false
  if (groupBanned.value) return false
  return canManageGroup.value
    || (group.value.memberUids || []).includes(currentUid.value)
})
const joinMode = computed(() => group.value?.joinMode || (group.value?.inviteCode ? 'code' : 'open'))
const isMuted = computed(() => mutedUntil.value > muteClock.value)
const lockedForMe = computed(() => Boolean(group.value?.onlyAdminsCanSend && !canManageGroup.value))

const visibleMessages = computed(() =>
  chatsStore.liveMessages
    .filter((msg) => !chatsStore.deletedLocalIds.includes(msg.id))
    .map((message) => {
      const author = social.findUserByUid(message.authorUid)
      return {
        ...message,
        role: author?.role || '',
        isFounder: Boolean(author?.isFounder || (message.authorUid === auth.user?.uid && auth.isFounder)),
      }
    })
)
const mediaLeft = computed(() => remainingChatMedia(currentUid.value))

const actionMyReactions = computed(() => {
  const reactions = actionTarget.value?.reactions || {}
  return Object.entries(reactions)
    .filter(([, list]) => Array.isArray(list) && list.includes(currentUid.value))
    .map(([emoji]) => emoji)
})

const groupMentionSuggestions = computed(() => {
  if (activeAutocomplete.value?.type !== '@') return []
  const query = activeAutocomplete.value.query.toLowerCase()
  const memberByUid = new Map((group.value?.members || []).map((member) => [member.uid, member]))
  const members = (group.value?.memberUids || [])
    .map((uid) => {
      const member = memberByUid.get(uid)
      return {
        uid,
        pseudo: String(member?.pseudo || (uid === currentUid.value ? auth.displayName : uid)),
        avatarUrl: member?.avatarUrl || '',
      }
    })
    .filter((member) => member.pseudo.toLowerCase().includes(query))
    .slice(0, 7)
  const allOption = { uid: '*', pseudo: 'all', avatarUrl: '', isAll: true }
  return 'all'.startsWith(query) ? [...members, allOption] : members
})

watch(
  () => [group.value?.id, currentUid.value],
  async ([groupId, uid]) => {
    groupBanned.value = false
    mutedUntil.value = 0
    if (typeof unsubscribeMute === 'function') {
      unsubscribeMute()
      unsubscribeMute = null
    }
    if (!groupId || !uid || uid === 'guest') return
    try {
      const banned = await isGroupMemberBanned(groupId, uid)
      groupBanned.value = banned && !chatsStore.isGlobalModerator(uid)
    } catch (error) {
      console.error('[OtakuClash] Erreur vérification bannissement du groupe :', error)
    }
    unsubscribeMute = subscribeGroupMute(
      groupId,
      uid,
      (until) => { mutedUntil.value = until },
      (error) => console.error('[OtakuClash] Erreur vérification sourdine :', error)
    )
  },
  { immediate: true }
)

watch(
  () => props.inviteCode,
  (value) => { inviteInput.value = value },
  { immediate: true }
)

watch(
  () => [group.value?.id, isMember.value],
  ([groupId, member]) => {
    if (groupId && member) chatsStore.selectGroup(groupId)
  },
  { immediate: true }
)

watch(mutedUntil, (until) => {
  if (muteExpiryTimer) clearTimeout(muteExpiryTimer)
  if (until > Date.now()) {
    muteExpiryTimer = setTimeout(() => {
      muteClock.value = Date.now()
    }, until - Date.now())
  }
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
  if (typeof unsubscribeMute === 'function') unsubscribeMute()
  if (muteExpiryTimer) clearTimeout(muteExpiryTimer)
  if (workSearchTimer) clearTimeout(workSearchTimer)
  chatsStore.stopMessagesListener()
})

function appendEmoji(emoji) {
  messageDraft.value += emoji
  nextTick(refreshAutocomplete)
}

function clearWorkSuggestions() {
  if (workSearchTimer) clearTimeout(workSearchTimer)
  workSearchTimer = null
  workSearchRequest += 1
  workSearching.value = false
  workSuggestions.value = []
}

function refreshAutocomplete() {
  const input = messageInput.value
  if (!input) return
  const cursor = input.selectionStart ?? messageDraft.value.length
  const beforeCursor = messageDraft.value.slice(0, cursor)
  const match = beforeCursor.match(/(^|\s)([@#])([^\s@#]*)$/u)
  if (!match) {
    activeAutocomplete.value = null
    clearWorkSuggestions()
    return
  }

  const type = match[2]
  const tokenStart = beforeCursor.length - match[0].length + match[1].length
  activeAutocomplete.value = {
    type,
    start: tokenStart,
    end: cursor,
    query: match[3],
  }
  if (type === '@') {
    clearWorkSuggestions()
    return
  }

  const searchTerm = match[3].replace(/[_-]+/g, ' ').trim()
  if (searchTerm.length < 2) {
    clearWorkSuggestions()
    return
  }
  if (workSearchTimer) clearTimeout(workSearchTimer)
  const requestId = ++workSearchRequest
  workSearching.value = true
  workSearchTimer = setTimeout(async () => {
    try {
      const results = await searchAniListMedia(searchTerm, 6)
      if (requestId === workSearchRequest) workSuggestions.value = results
    } catch (error) {
      console.error('[OtakuClash] Erreur recherche AniList pour le chat :', error)
      if (requestId === workSearchRequest) workSuggestions.value = []
    } finally {
      if (requestId === workSearchRequest) workSearching.value = false
    }
  }, 250)
}

async function insertAutocomplete(value) {
  const token = activeAutocomplete.value
  if (!token) return
  messageDraft.value = `${messageDraft.value.slice(0, token.start)}${value}${messageDraft.value.slice(token.end)}`
  activeAutocomplete.value = null
  clearWorkSuggestions()
  await nextTick()
  messageInput.value?.focus()
  const cursor = token.start + value.length
  messageInput.value?.setSelectionRange(cursor, cursor)
}

function selectMention(member) {
  insertAutocomplete(`@${member.pseudo} `)
}

function selectWork(work) {
  const title = work.title?.english || work.title?.romaji || work.title?.native || ''
  const slug = title
    .normalize('NFKC')
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
  if (slug) insertAutocomplete(`#${slug} `)
}

function handleInputKeydown(event) {
  if (event.key === 'Escape' && activeAutocomplete.value) {
    activeAutocomplete.value = null
    clearWorkSuggestions()
    return
  }
  if (event.key !== 'Enter' || event.shiftKey || !activeAutocomplete.value) return
  if (activeAutocomplete.value.type === '@' && groupMentionSuggestions.value.length) {
    event.preventDefault()
    selectMention(groupMentionSuggestions.value[0])
  } else if (activeAutocomplete.value.type === '#' && workSuggestions.value.length) {
    event.preventDefault()
    selectWork(workSuggestions.value[0])
  }
}

function getDraftMentions(text) {
  const tags = new Set(
    [...String(text).matchAll(/(?:^|\s)@([^\s@#]+)/g)].map((match) => match[1].toLowerCase())
  )
  const mentionAll = tags.has('all')
  const memberByUid = new Map((group.value?.members || []).map((member) => [member.uid, member]))
  const mentions = mentionAll
    ? []
    : (group.value?.memberUids || [])
        .filter((uid) => {
          const member = memberByUid.get(uid)
          const pseudo = member?.pseudo || (uid === currentUid.value ? auth.displayName : uid)
          return tags.has(String(pseudo).toLowerCase())
        })
  return { mentions, mentionAll }
}

async function handleJoinWithCode() {
  requireAuth(async () => {
    try {
      await chatsStore.joinSelectedGroup(inviteInput.value)
      inviteInput.value = ''
      toast.success(translate('groups.joinedToast'))
    } catch (error) {
      console.error('[OtakuClash] Erreur pour rejoindre le groupe :', error)
      toast.error(error.code === 'functions/permission-denied'
        ? translate('groups.invalidInvite')
        : translate('groups.joinFailed'))
    }
  })
}

function handleRequestAccess() {
  requireAuth(async () => {
    try {
      const result = await chatsStore.requestGroupAccess()
      joinRequestPending.value = Boolean(result?.pending)
      toast.success(translate('groups.requestSent'))
    } catch (error) {
      console.error('[OtakuClash] Erreur demande d’accès au groupe :', error)
      toast.error(translate('groups.requestFailed'))
    }
  })
}

function handleSend() {
  if (lockedForMe.value || isMuted.value || !messageDraft.value.trim()) return
  requireAuth(async () => {
    try {
      const text = messageDraft.value.trim()
      const mentionData = getDraftMentions(text)
      await chatsStore.sendMessage({
        authorUid: currentUid.value,
        author: auth.displayName,
        isFounder: auth.isFounder,
        text,
        ...mentionData,
        replyTo: replyTarget.value,
      })
      messageDraft.value = ''
      activeAutocomplete.value = null
      clearWorkSuggestions()
      replyTarget.value = null
      emojiOpen.value = false
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi message :', error)
      toast.error(translate('chats.sendFailed'))
    }
  })
}

async function handleMediaUpload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || lockedForMe.value || isMuted.value) return

  requireAuth(async () => {
    if (!canSendChatMedia(currentUid.value)) {
      toast.warning(translate('chats.mediaLimit'))
      return
    }
    const isVideo = file.type.startsWith('video/')
    const check = validateMediaFile(file, isVideo ? 'video' : 'image')
    if (!check.ok) {
      toast.error(translate('chats.mediaRejected'))
      return
    }
    uploadingMedia.value = true
    try {
      const uploaded = await uploadMediaToCloudinary(file, isVideo ? 'video' : 'image')
      recordChatMediaSent(currentUid.value)
      const text = messageDraft.value.trim()
      await chatsStore.sendMessage({
        authorUid: currentUid.value,
        author: auth.displayName,
        isFounder: auth.isFounder,
        text,
        ...getDraftMentions(text),
        mediaUrl: uploaded.url,
        mediaType: isVideo ? 'video' : 'image',
        replyTo: replyTarget.value,
      })
      messageDraft.value = ''
      replyTarget.value = null
      toast.success(translate('chats.mediaSent', { count: remainingChatMedia(currentUid.value) }))
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi média chat :', error)
      toast.error(error?.message === 'cloudinary_not_configured'
        ? translate('media.hostingUnavailable')
        : translate('err.502Desc'))
    } finally {
      uploadingMedia.value = false
    }
  })
}

async function handleVoiceRecorded(audioFile) {
  if (lockedForMe.value || isMuted.value) return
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
      toast.success(translate('chats.voiceSent'))
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi vocal :', error)
      toast.error(error?.message === 'cloudinary_not_configured'
        ? translate('media.hostingUnavailable')
        : translate('err.502Desc'))
    } finally {
      uploadingMedia.value = false
    }
  })
}

async function handleRemoveLocal(message) {
  await chatsStore.deleteMessageLocally(message)
  toast.info(translate('dm.deletedForMe'))
}

async function handleRemove(message) {
  if (chatsStore.canRetractMessage(message, currentUid.value)) {
    await handleRemoveAll(message)
  } else {
    await handleRemoveLocal(message)
  }
}

async function handleRemoveAll(message) {
  const ok = await chatsStore.removeMessageForEveryone(message, currentUid.value)
  if (ok) toast.info(translate('chats.messageDeleted'))
  else toast.error(translate('chats.deleteFailed'))
}

async function handlePin(message) {
  await chatsStore.togglePinMessage(message)
}

function handleReport(message) {
  requireAuth(async () => {
    const ok = await chatsStore.reportMessage(message, currentUid.value)
    if (ok) toast.success(translate('chats.reportSent'))
    else toast.error(translate('chats.reportFailed'))
  })
}

async function handleBanAuthor(message) {
  if (!canBanCommunityUsers.value || !message?.authorUid || message.authorUid === currentUid.value) return
  if (!window.confirm(translate('chats.communityBanConfirm', { pseudo: message.author }))) return
  try {
    const result = await admin.banCommunityUser(message.authorUid)
    if (!result.messageCleanupComplete || !result.authDisabled) {
      toast.warning(translate('chats.banCleanupWarning'))
    } else {
      toast.success(translate('chats.userBanned', { pseudo: message.author }))
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur bannissement utilisateur :', error)
    toast.error(translate('chats.banFailed'))
  }
}

function handleCopy(message) {
  if (!message?.text || !navigator.clipboard) return
  navigator.clipboard.writeText(message.text).then(() => toast.success(translate('dm.copied'))).catch(() => {})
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
    <!-- Group header and profile -->
    <header
      class="px-4 py-3 border-b flex items-center justify-between gap-2 cursor-pointer"
      style="border-color: var(--bd); background: var(--s2);"
      :class="{ 'cursor-pointer': isMember, 'cursor-default': !isMember }"
      @click="isMember && (infoOpen = true)"
    >
      <button
        type="button"
        class="w-9 h-9 rounded-xl grid place-items-center shrink-0 cursor-pointer md:hidden"
        style="background: var(--bg); color: var(--cyan);"
        :aria-label="translate('common.back')"
        @click.stop="emit('back')"
      >
        <ArrowLeft :size="17" />
      </button>
      <AvatarBadge :name="group.name" :src="group.avatarUrl || ''" :size="38" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <h2 class="font-extrabold text-white text-base truncate">{{ group.name }}</h2>
          <Lock v-if="joinMode !== 'open'" :size="13" style="color: var(--yel);" :title="translate('groups.joinMode')" />
        </div>
        <p class="text-xs font-semibold truncate" style="color: var(--mu);">
          {{ group.description || translate('groups.noDescription') }} · {{ group.members?.length || group.membersCount || 1 }}
          {{ translate('groups.membersShort') }}
        </p>
      </div>
      <div class="flex items-center gap-2 shrink-0" @click.stop>
        <GroupPollsDrawer :is-admin="canManageGroup" />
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

    <!-- Access barrier for group members only -->
    <div v-if="groupBanned" class="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
      <div class="w-14 h-14 rounded-2xl grid place-items-center" style="background: var(--s2); color: var(--red);">
        <Lock :size="26" />
      </div>
      <div class="grid gap-1">
        <h3 class="text-lg font-extrabold text-white">{{ translate('chats.groupBannedTitle') }}</h3>
        <p class="text-xs max-w-xs" style="color: var(--mu);">{{ translate('chats.groupBannedDescription') }}</p>
      </div>
    </div>

    <div v-else-if="!isMember" class="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
      <div class="w-14 h-14 rounded-2xl grid place-items-center" style="background: var(--s2); color: var(--yel);">
        <KeyRound :size="26" />
      </div>
      <div class="grid gap-1">
        <h3 class="text-lg font-extrabold text-white">{{ translate('groups.accessTitle') }}</h3>
        <p class="text-xs max-w-sm" style="color: var(--mu);">
          {{ group.description || translate('groups.noDescription') }}
        </p>
      </div>
      <p v-if="group.rules" class="w-full max-w-sm whitespace-pre-line rounded-xl p-3 text-xs text-left" style="background: var(--s2); color: var(--mu);">
        <strong class="block mb-1" style="color: var(--cyan);">{{ translate('groups.rules') }}</strong>
        {{ group.rules }}
      </p>
      <button
        v-if="joinMode === 'open'"
        type="button"
        class="oc-btn oc-btn-cyan text-xs"
        @click="handleJoinWithCode"
      >
        {{ translate('groups.joinNow') }}
      </button>
      <form v-else-if="joinMode === 'code'" class="flex gap-2 w-full max-w-xs" @submit.prevent="handleJoinWithCode">
        <input v-model="inviteInput" type="text" class="oc-input text-sm" :placeholder="translate('groups.inviteCode')" required />
        <button type="submit" class="oc-btn oc-btn-cyan text-xs shrink-0">{{ translate('groups.joinNow') }}</button>
      </form>
      <button
        v-else-if="joinMode === 'approval'"
        type="button"
        class="oc-btn oc-btn-cyan text-xs"
        :disabled="joinRequestPending"
        @click="handleRequestAccess"
      >
        {{ translate(joinRequestPending ? 'groups.requestPending' : 'groups.requestJoin') }}
      </button>
      <p v-else class="max-w-xs text-xs" style="color: var(--mu);">
        {{ translate('groups.memberInviteRequired') }}
      </p>
    </div>

    <template v-else>
      <!-- Message épinglé -->
      <div
        v-if="pinnedMessage"
        class="px-4 py-2 border-b flex items-center justify-between gap-2 text-xs"
        style="background: rgba(0, 229, 255, 0.08); border-color: var(--bd);"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Pin :size="13" style="color: var(--cyan);" class="shrink-0" />
          <span class="font-extrabold text-white shrink-0">{{ pinnedMessage.author }} :</span>
          <span class="truncate" style="color: var(--mu);">{{ pinnedMessage.text }}</span>
        </div>
        <button
          v-if="canManageGroup"
          type="button"
          class="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          @click="handlePin(pinnedMessage)"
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
          {{ translate('chats.noMessages') }}
        </p>

        <ChatMessageBubble
          v-for="msg in visibleMessages"
          :key="msg.id"
          :message="msg"
          :is-mine="msg.authorUid === currentUid"
          :current-uid="currentUid"
          :can-retract="chatsStore.canRetractMessage(msg, currentUid)"
          :can-pin="canManageGroup"
          :locale="settings.uiLocale"
          :reactions="msg.reactions"
          @reply="(m) => !lockedForMe && (replyTarget = m)"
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
          <p class="truncate" style="color: var(--mu);">{{ replyTarget.text || translate('chats.media') }}</p>
        </div>
        <button type="button" class="cursor-pointer opacity-75 hover:opacity-100" @click="replyTarget = null">
          <X :size="15" />
        </button>
      </div>

      <!-- Bandeau restriction (seuls les admins peuvent écrire, mais les réactions restent actives) -->
      <div
        v-if="isMuted"
        class="px-4 py-3 border-t text-center text-xs font-bold flex items-center justify-center gap-2"
        style="background: var(--s2); border-color: var(--bd); color: var(--yel);"
      >
        <Lock :size="14" />
        <span>{{ translate('groups.mutedUntil', { time: new Date(mutedUntil).toLocaleString(settings.uiLocale) }) }}</span>
      </div>
      <div
        v-else-if="lockedForMe"
        class="px-4 py-3 border-t text-center text-xs font-bold flex items-center justify-center gap-2"
        style="background: var(--s2); border-color: var(--bd); color: var(--mu);"
      >
        <Lock :size="14" style="color: var(--yel);" />
        <span>{{ translate('chats.adminsOnlyNotice') }}</span>
      </div>

      <!-- Barre de saisie complète (emojis PC + média 5/jour + vocal + envoi) -->
      <div v-else class="relative p-3 border-t" style="border-color: var(--bd); background: var(--s1);">
        <div v-if="emojiOpen" class="absolute bottom-[74px] left-3 z-30">
          <EmojiPicker @select="appendEmoji" />
        </div>

        <div
          v-if="activeAutocomplete?.type === '@' && groupMentionSuggestions.length"
          class="absolute bottom-[70px] left-3 right-3 z-40 max-h-56 overflow-y-auto rounded-2xl border p-1.5 shadow-xl grid gap-1"
          style="background: var(--s1); border-color: var(--bd);"
        >
          <button
            v-for="member in groupMentionSuggestions"
            :key="member.uid"
            type="button"
            class="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left cursor-pointer hover:brightness-125"
            style="background: var(--s2);"
            @mousedown.prevent="selectMention(member)"
          >
            <div v-if="member.isAll" class="w-8 h-8 rounded-full grid place-items-center" style="background: var(--cyan); color: var(--ink);">
              <Users :size="16" />
            </div>
            <AvatarBadge v-else :name="member.pseudo" :src="member.avatarUrl" :size="32" />
            <span class="text-xs font-extrabold text-white">{{ member.isAll ? '@all' : `@${member.pseudo}` }}</span>
            <span v-if="member.isAll" class="ml-auto text-[10px] font-bold" style="color: var(--mu);">
              {{ translate('groups.everyone') }}
            </span>
          </button>
        </div>

        <div
          v-else-if="activeAutocomplete?.type === '#'"
          class="absolute bottom-[70px] left-3 right-3 z-40 max-h-64 overflow-y-auto rounded-2xl border p-1.5 shadow-xl grid gap-1"
          style="background: var(--s1); border-color: var(--bd);"
        >
          <p v-if="workSearching" class="p-2 text-xs font-semibold" style="color: var(--mu);">{{ translate('common.loading') }}</p>
          <button
            v-for="work in workSuggestions"
            :key="work.id"
            type="button"
            class="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left cursor-pointer hover:brightness-125"
            style="background: var(--s2);"
            @mousedown.prevent="selectWork(work)"
          >
            <img
              v-if="work.coverImage?.medium"
              :src="work.coverImage.medium"
              :alt="work.title?.romaji || ''"
              class="w-8 h-11 rounded-md object-cover"
            />
            <div class="min-w-0">
              <span class="block truncate text-xs font-extrabold text-white">{{ work.title?.english || work.title?.romaji || work.title?.native }}</span>
              <span class="text-[10px] font-semibold" style="color: var(--mu);">{{ work.type }} · {{ work.seasonYear || '—' }}</span>
            </div>
          </button>
          <p v-if="!workSearching && !workSuggestions.length" class="p-2 text-xs font-semibold" style="color: var(--mu);">
            {{ translate('chats.noTitleMatches') }}
          </p>
        </div>

        <form class="flex items-center gap-2" @submit.prevent="handleSend">
          <button
            type="button"
            class="w-10 h-10 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
            style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
            :aria-label="translate('dm.emoji')"
            @click="emojiOpen = !emojiOpen"
          >
            <Smile :size="19" />
          </button>

          <label
            class="w-10 h-10 rounded-xl grid place-items-center shrink-0 cursor-pointer border-2"
            style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
            :title="translate('chats.mediaTitle', { count: mediaLeft })"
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
            ref="messageInput"
            v-model="messageDraft"
            type="text"
            class="oc-input py-2.5 text-sm"
            :placeholder="translate('chats.placeholder')"
            @input="refreshAutocomplete"
            @click="refreshAutocomplete"
            @keyup="refreshAutocomplete"
            @keydown="handleInputKeydown"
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
      :can-delete-for-all="canManageGroup"
      :can-report="actionTarget.authorUid !== currentUid"
      :can-ban-author="canBanCommunityUsers && actionTarget.authorUid !== currentUid"
      :can-pin="canManageGroup"
      :my-reactions="actionMyReactions"
      @close="actionTarget = null"
      @reply="(m) => !lockedForMe && (replyTarget = m)"
      @pin="handlePin"
      @copy="handleCopy"
      @remove="handleRemoveLocal"
      @remove-all="handleRemoveAll"
      @report="handleReport"
      @ban-author="handleBanAuthor"
      @react="(emoji) => handleReact(actionTarget, emoji)"
    />
  </div>
</template>
