<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  X,
  Shield,
  ShieldOff,
  UserPlus,
  Crown,
  Lock,
  Ban,
  Trash2,
  Check,
  Copy,
  VolumeX,
  Volume2,
  LogOut,
  ImagePlus,
} from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useSocialStore } from '@/stores/social.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { uploadMediaToCloudinary, isCloudinaryConfigured } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { translate } from '@/i18n/index.js'

// Panneau d'informations du groupe façon WhatsApp (rôles admin, expulsion bloquée pour admins, invitation)
const emit = defineEmits(['close'])

const chats = useChatsStore()
const social = useSocialStore()
const auth = useAuthStore()
const toast = useToastStore()

const inviteQuery = ref('')
const codeDraft = ref('')
const bannedMembers = ref([])
const accessRequests = ref([])
const mutedMembers = ref([])
const profileEditing = ref(false)
const descriptionDraft = ref('')
const rulesDraft = ref('')
const avatarFile = ref(null)
const avatarPreview = ref('')
const joinModeDraft = ref('open')
const muteDurationMinutes = ref(60)
const sharedMedia = computed(() => chats.liveMessages.filter((message) => message.mediaUrl).slice(-12).reverse())
const sharedLinks = computed(() => chats.liveMessages.flatMap((message) => {
  const links = String(message.text || '').match(/https?:\/\/[^\s]+/g) || []
  return links.map((url) => ({ id: `${message.id}-${url}`, url, author: message.author }))
}).slice(-12).reverse())

const currentUid = computed(() => auth.user?.uid || '')
const group = computed(() => chats.activeGroup)
const iAmOwner = computed(() => chats.isOwner(group.value, currentUid.value))
const canManage = computed(() => chats.canManageGroup(group.value, currentUid.value))
const isMember = computed(() => canManage.value || (group.value?.memberUids || []).includes(currentUid.value))

watch(
  () => [group.value?.id, canManage.value],
  async ([groupId, allowed]) => {
    if (!groupId) {
      codeDraft.value = ''
      bannedMembers.value = []
      accessRequests.value = []
      mutedMembers.value = []
      return
    }
    codeDraft.value = String(group.value?.inviteCode || '')
    descriptionDraft.value = String(group.value?.description || '')
    rulesDraft.value = String(group.value?.rules || '')
    joinModeDraft.value = group.value?.joinMode || (group.value?.inviteCode ? 'code' : 'open')
    if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
    avatarPreview.value = ''
    avatarFile.value = null
    if (allowed) {
      try {
        const [bans, requests, muted] = await Promise.all([
          chats.getBannedMembers(),
          chats.getGroupAccessRequests(),
          chats.getGroupMutedMembers(),
        ])
        if (group.value?.id === groupId) {
          bannedMembers.value = bans
          accessRequests.value = requests
          mutedMembers.value = muted.filter((item) => item.mutedUntil > Date.now())
        }
      } catch (error) {
        console.error('[OtakuClash] Erreur chargement des informations de groupe :', error)
        toast.error(translate('groups.infoLoadFailed'))
      }
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
})

async function toggleOnlyAdmins() {
  if (!group.value || !canManage.value) return
  const next = !group.value.onlyAdminsCanSend
  const ok = await chats.updateSettings({ onlyAdminsCanSend: next })
  if (ok) {
    toast.success(
      next
        ? translate('groups.adminsOnlyEnabled')
        : translate('groups.allCanWrite')
    )
  }
}

async function saveInviteCode() {
  if (!canManage.value) return
  const joinMode = joinModeDraft.value
  const code = joinMode === 'code' ? (codeDraft.value.trim() || generateInviteCode()) : ''
  const ok = await chats.updateSettings({ joinMode, inviteCode: code })
  if (ok) {
    codeDraft.value = code
    toast.success(translate('groups.joinSettingsSaved'))
  }
}

function generateInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function handleAvatarSelect(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  const result = validateMediaFile(file, 'image')
  if (!result.ok) {
    toast.error(translate('chats.mediaRejected'))
    return
  }
  if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
  avatarFile.value = file
  avatarPreview.value = URL.createObjectURL(file)
}

async function saveGroupProfile() {
  if (!canManage.value || !group.value) return
  try {
    let avatarUrl = group.value.avatarUrl || ''
    if (avatarFile.value) {
      if (!isCloudinaryConfigured()) throw new Error('cloudinary_not_configured')
      const uploaded = await uploadMediaToCloudinary(avatarFile.value, 'image', {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.84,
      })
      avatarUrl = uploaded.url
    }
    const ok = await chats.updateSettings({
      description: descriptionDraft.value.trim(),
      rules: rulesDraft.value.trim(),
      avatarUrl,
    })
    if (!ok) throw new Error('group_profile_save_failed')
    profileEditing.value = false
    if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
    avatarPreview.value = ''
    avatarFile.value = null
    toast.success(translate('groups.profileSaved'))
  } catch (error) {
    console.error('[OtakuClash] Erreur sauvegarde du profil de groupe :', error)
    toast.error(error?.message === 'cloudinary_not_configured'
      ? translate('chats.groupImageUnavailable')
      : translate('groups.profileSaveFailed'))
  }
}

async function copyInviteLink() {
  if (!group.value) return
  const url = new URL('/chats', window.location.origin)
  url.searchParams.set('group', group.value.id)
  if (joinModeDraft.value === 'code' && codeDraft.value.trim()) {
    url.searchParams.set('code', codeDraft.value.trim())
  }
  try {
    await navigator.clipboard.writeText(url.toString())
    toast.success(translate('groups.inviteLinkCopied'))
  } catch (error) {
    console.error('[OtakuClash] Erreur copie du lien du groupe :', error)
    toast.error(translate('groups.inviteLinkFailed'))
  }
}

function findMutedMember(uid) {
  return mutedMembers.value.find((member) => member.uid === uid)
}

async function handleMute(member) {
  try {
    await chats.muteMember(member.uid, Number(muteDurationMinutes.value))
    mutedMembers.value = await chats.getGroupMutedMembers()
    mutedMembers.value = mutedMembers.value.filter((item) => item.mutedUntil > Date.now())
    toast.success(translate('groups.memberMuted', { pseudo: member.pseudo }))
  } catch (error) {
    console.error('[OtakuClash] Erreur mise en sourdine :', error)
    toast.error(translate('groups.muteFailed'))
  }
}

async function handleUnmute(member) {
  try {
    await chats.unmuteMember(member.uid)
    mutedMembers.value = mutedMembers.value.filter((item) => item.uid !== member.uid)
    toast.success(translate('groups.memberUnmuted', { pseudo: member.pseudo || member.uid }))
  } catch (error) {
    console.error('[OtakuClash] Erreur réactivation :', error)
    toast.error(translate('groups.unmuteFailed'))
  }
}

async function handleRequestReview(accessRequest, decision) {
  try {
    await chats.reviewGroupAccessRequest(accessRequest.targetUid, decision)
    accessRequests.value = accessRequests.value.filter((item) => item.id !== accessRequest.id)
    toast.success(translate(decision === 'approve' ? 'groups.requestApproved' : 'groups.requestDenied', {
      pseudo: accessRequest.targetPseudo,
    }))
  } catch (error) {
    console.error('[OtakuClash] Erreur traitement de la demande :', error)
    toast.error(translate('groups.requestReviewFailed'))
  }
}

async function handleLeaveGroup() {
  if (!window.confirm(translate('groups.leaveConfirm'))) return
  try {
    await chats.leaveActiveGroup()
    emit('close')
    toast.success(translate('groups.left'))
  } catch (error) {
    console.error('[OtakuClash] Erreur pour quitter le groupe :', error)
    toast.error(translate(error.code === 'functions/failed-precondition'
      ? 'groups.ownerCannotLeave'
      : 'groups.leaveFailed'))
  }
}

const inviteCandidates = computed(() => {
  const existing = new Set(group.value?.memberUids || [])
  const q = inviteQuery.value.trim().toLowerCase()
  return social.users
    .filter((u) => u.uid && !existing.has(u.uid))
    .filter((u) => !q || String(u.pseudo || '').toLowerCase().includes(q))
    .slice(0, 5)
})

async function handlePromote(member) {
  const ok = await chats.promoteMember(member.uid)
  if (ok) toast.success(translate('groups.promoted', { pseudo: member.pseudo }))
}

async function handleDemote(member) {
  const ok = await chats.demoteMember(member.uid)
  if (ok) toast.info(translate('groups.demoted', { pseudo: member.pseudo }))
}

async function handleBanMember(member) {
  if (!window.confirm(translate('groups.banConfirm', { pseudo: member.pseudo }))) return
  const result = await chats.banMember(member.uid)
  if (result) {
    toast[result.messageCleanupComplete ? 'success' : 'warning'](
      result.messageCleanupComplete
        ? translate('groups.memberBanned', { pseudo: member.pseudo })
        : translate('chats.banCleanupWarning')
    )
    bannedMembers.value = await chats.getBannedMembers()
  } else {
    toast.error(translate('groups.banFailed'))
  }
}

async function handleUnbanMember(member) {
  const ok = await chats.unbanMember(member.uid)
  if (ok) {
    toast.success(translate('groups.memberUnbanned', { pseudo: member.pseudo || member.uid }))
    bannedMembers.value = await chats.getBannedMembers()
  } else {
    toast.error(translate('groups.unbanFailed'))
  }
}

async function handleClearMessages() {
  if (!window.confirm(translate('groups.clearConfirm'))) return
  const ok = await chats.clearMessages()
  if (ok) toast.success(translate('groups.messagesCleared'))
  else toast.error(translate('groups.clearFailed'))
}

async function handleInvite(member) {
  try {
    if (canManage.value) {
      const ok = await chats.inviteMember(member)
      if (ok) toast.success(translate('groups.added', { pseudo: member.pseudo }))
    } else {
      await chats.requestGroupAccess(member.uid)
      toast.success(translate('groups.inviteSuggested', { pseudo: member.pseudo }))
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur invitation du membre :', error)
    toast.error(translate('groups.inviteFailed'))
  }
}
</script>

<template>
  <div
    v-if="group"
    class="fixed inset-0 z-[110] flex items-center justify-center p-4"
    style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
    @click.self="emit('close')"
  >
    <div class="oc-card w-full max-w-md max-h-[85vh] overflow-y-auto p-5 grid gap-4 oc-animate-pop">
      <header class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3 min-w-0">
          <AvatarBadge :name="group.name" :src="group.avatarUrl || ''" :size="48" />
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-white truncate">{{ group.name }}</h2>
            <p class="text-xs font-semibold truncate" style="color: var(--mu);">
              {{ group.description || translate('groups.noDescription') }}
            </p>
          </div>
        </div>
        <div class="flex gap-1 shrink-0">
          <button
            v-if="canManage"
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer border-2"
            style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
            :title="translate('groups.editProfile')"
            @click="profileEditing = !profileEditing"
          >
            <ImagePlus :size="15" />
          </button>
          <button
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer border-2"
            style="background: var(--s2); border-color: var(--bd);"
            :aria-label="translate('common.close')"
            @click="emit('close')"
          >
            <X :size="16" />
          </button>
        </div>
      </header>

      <form v-if="profileEditing && canManage" class="grid gap-2.5 rounded-xl p-3" style="background: var(--s2);" @submit.prevent="saveGroupProfile">
        <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
          {{ translate('groups.photoOptional') }}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" @change="handleAvatarSelect" />
        </label>
        <textarea v-model="descriptionDraft" rows="2" class="oc-input resize-y text-sm" :placeholder="translate('chats.groupDescriptionOptional')" maxlength="180" />
        <textarea v-model="rulesDraft" rows="4" class="oc-input resize-y text-sm" :placeholder="translate('groups.rulesOptional')" maxlength="2000" />
        <div class="flex gap-2">
          <button type="submit" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs">{{ translate('common.save') }}</button>
          <button type="button" class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs" @click="profileEditing = false">{{ translate('common.cancel') }}</button>
        </div>
      </form>

      <div v-else-if="group.rules" class="rounded-xl p-3 text-xs whitespace-pre-line" style="background: var(--s2); color: var(--mu);">
        <h3 class="font-extrabold mb-1" style="color: var(--cyan);">{{ translate('groups.rules') }}</h3>
        {{ group.rules }}
      </div>

      <div v-if="sharedMedia.length || sharedLinks.length" class="grid gap-2 pt-2 border-t" style="border-color: var(--bd);">
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">{{ translate('groups.sharedContent') }}</h3>
        <div v-if="sharedMedia.length" class="flex gap-2 overflow-x-auto">
          <a
            v-for="message in sharedMedia"
            :key="message.id"
            :href="message.mediaUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="w-16 h-16 rounded-lg overflow-hidden shrink-0 grid place-items-center"
            style="background: var(--s2);"
          >
            <img v-if="message.mediaType === 'image'" :src="message.mediaUrl" :alt="translate('chats.media')" class="w-full h-full object-cover" />
            <span v-else class="text-[10px] font-bold" style="color: var(--mu);">{{ translate('chats.media') }}</span>
          </a>
        </div>
        <a
          v-for="link in sharedLinks"
          :key="link.id"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          class="text-xs font-semibold truncate underline"
          style="color: var(--cyan);"
        >{{ link.url }}</a>
      </div>

      <button
        v-if="isMember && ['open', 'code'].includes(joinModeDraft)"
        type="button"
        class="oc-btn oc-btn-ghost w-full justify-center py-2 text-xs"
        @click="copyInviteLink"
      >
        <Copy :size="14" />
        {{ translate('groups.copyInviteLink') }}
      </button>

      <!-- Liste des membres -->
      <div class="grid gap-2">
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">
          {{ translate('groups.members', { count: group.members?.length || 1 }) }}
        </h3>
        <label v-if="canManage" class="flex items-center gap-2 text-[11px] font-bold" style="color: var(--mu);">
          {{ translate('groups.muteDuration') }}
          <select v-model.number="muteDurationMinutes" class="oc-input py-1.5 text-xs w-auto">
            <option :value="60">{{ translate('groups.oneHour') }}</option>
            <option :value="1440">{{ translate('groups.oneDay') }}</option>
            <option :value="10080">{{ translate('groups.sevenDays') }}</option>
          </select>
        </label>

        <div
          v-for="member in group.members"
          :key="member.uid"
          class="flex items-center justify-between gap-2 p-2.5 rounded-xl border"
          style="background: var(--s2); border-color: var(--bd);"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <AvatarBadge :name="member.pseudo" :src="member.avatarUrl || ''" :size="34" />
            <div class="min-w-0">
              <p class="text-sm font-extrabold text-white truncate">{{ member.pseudo }}</p>
              <p class="text-[10px] font-bold flex items-center gap-1" style="color: var(--cyan);">
                <Crown v-if="chats.isOwner(group, member.uid)" :size="10" style="color: var(--yel);" />
                <span v-if="chats.isOwner(group, member.uid)" style="color: var(--yel);">{{ translate('groups.owner') }}</span>
                <span v-else-if="chats.isAdmin(group, member.uid)">{{ translate('groups.admin') }}</span>
                <span v-else style="color: var(--mu);">{{ translate('groups.member') }}</span>
              </p>
              <p v-if="findMutedMember(member.uid)" class="text-[10px] font-semibold" style="color: var(--yel);">
                {{ translate('groups.mutedUntil', { time: new Date(findMutedMember(member.uid).mutedUntil).toLocaleString() }) }}
              </p>
            </div>
          </div>

          <div
            v-if="canManage && member.uid !== currentUid && !chats.isOwner(group, member.uid)"
            class="flex items-center gap-1 shrink-0"
          >
            <button
              v-if="!chats.isAdmin(group, member.uid) || chats.isGlobalModerator(currentUid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              :style="findMutedMember(member.uid) ? 'background: var(--bg); color: var(--yel);' : 'background: var(--bg); color: var(--cyan);'"
              :title="translate(findMutedMember(member.uid) ? 'groups.unmute' : 'groups.mute')"
              @click="findMutedMember(member.uid) ? handleUnmute(member) : handleMute(member)"
            >
              <Volume2 v-if="findMutedMember(member.uid)" :size="14" />
              <VolumeX v-else :size="14" />
            </button>

            <button
              v-if="iAmOwner && !chats.isAdmin(group, member.uid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--cyan);"
              :title="translate('groups.promote')"
              @click="handlePromote(member)"
            >
              <Shield :size="14" />
            </button>

            <button
              v-if="iAmOwner && chats.isAdmin(group, member.uid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--yel);"
              :title="translate('groups.demote')"
              @click="handleDemote(member)"
            >
              <ShieldOff :size="14" />
            </button>

            <!-- Impossible de virer un admin -->
            <button
              v-if="!chats.isAdmin(group, member.uid) || chats.isGlobalModerator(currentUid)"
              type="button"
              class="p-1.5 rounded-lg cursor-pointer"
              style="background: var(--bg); color: var(--red);"
              :title="translate('groups.ban')"
              @click="handleBanMember(member)"
            >
              <Ban :size="14" />
            </button>
          </div>
        </div>
      </div>

      <!-- Paramètres & restrictions WhatsApp (admins) -->
      <div v-if="canManage" class="grid gap-3 pt-2 border-t" style="border-color: var(--bd);">
        <h3 class="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5" style="color: var(--cyan);">
          <Lock :size="12" />
          {{ translate('groups.restrictions') }}
        </h3>

        <label class="flex items-center justify-between gap-3 text-xs font-bold text-white cursor-pointer">
          <span>{{ translate('groups.adminsOnly') }}</span>
          <input
            type="checkbox"
            class="toggle toggle-info toggle-sm"
            :checked="group.onlyAdminsCanSend"
            @change="toggleOnlyAdmins"
          />
        </label>

        <form class="grid gap-2" @submit.prevent="saveInviteCode">
          <select v-model="joinModeDraft" class="oc-input py-2 text-xs">
            <option value="open">{{ translate('groups.joinOpen') }}</option>
            <option value="code">{{ translate('groups.joinCode') }}</option>
            <option value="approval">{{ translate('groups.joinApproval') }}</option>
            <option value="invite">{{ translate('groups.joinMemberInvite') }}</option>
          </select>
          <div v-if="joinModeDraft === 'code'" class="flex items-center gap-2">
            <input v-model="codeDraft" type="text" class="oc-input py-1.5 text-xs" :placeholder="translate('groups.inviteCode')" maxlength="64" />
            <button type="button" class="oc-btn oc-btn-ghost p-2 shrink-0" :title="translate('groups.copyInviteLink')" @click="copyInviteLink">
              <Copy :size="14" />
            </button>
          </div>
          <div class="flex gap-2">
            <button type="submit" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs shrink-0">
              {{ translate('common.save') }}
            </button>
            <button type="button" class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs" @click="copyInviteLink">
              <Copy :size="13" /> {{ translate('groups.copyInviteLink') }}
            </button>
          </div>
        </form>
      </div>

      <div v-if="canManage && accessRequests.length" class="grid gap-2 pt-2 border-t" style="border-color: var(--bd);">
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">{{ translate('groups.pendingRequests') }}</h3>
        <div v-for="accessRequest in accessRequests" :key="accessRequest.id" class="flex items-center justify-between gap-2 rounded-xl p-2.5" style="background: var(--s2);">
          <div class="min-w-0">
            <p class="text-xs font-extrabold text-white truncate">{{ accessRequest.targetPseudo }}</p>
            <p class="text-[10px]" style="color: var(--mu);">{{ translate(accessRequest.type === 'join' ? 'groups.joinRequest' : 'groups.memberInviteRequest') }}</p>
          </div>
          <div class="flex gap-1 shrink-0">
            <button type="button" class="p-1.5 rounded-lg cursor-pointer" style="background: var(--bg); color: var(--grn);" :title="translate('groups.approve')" @click="handleRequestReview(accessRequest, 'approve')">
              <Check :size="14" />
            </button>
            <button type="button" class="p-1.5 rounded-lg cursor-pointer" style="background: var(--bg); color: var(--red);" :title="translate('groups.deny')" @click="handleRequestReview(accessRequest, 'deny')">
              <X :size="14" />
            </button>
          </div>
        </div>
      </div>

      <!-- Admins add directly; members can propose an invite for admin approval. -->
      <div
        v-if="isMember && (canManage || ['invite', 'approval'].includes(joinModeDraft))"
        class="grid gap-2 pt-2 border-t"
        style="border-color: var(--bd);"
      >
        <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">
          {{ translate('groups.addMember') }}
        </h3>
        <input v-model="inviteQuery" type="search" class="oc-input py-2 text-xs" :placeholder="translate('groups.searchPlaceholder')" />
        <div v-if="inviteCandidates.length" class="grid gap-1.5">
          <div
            v-for="cand in inviteCandidates"
            :key="cand.uid"
            class="flex items-center justify-between gap-2 p-2 rounded-xl"
            style="background: var(--bg);"
          >
            <span class="text-xs font-bold text-white truncate">{{ cand.pseudo }}</span>
            <button type="button" class="oc-btn oc-btn-cyan py-1 px-2.5 text-[11px]" @click="handleInvite(cand)">
              <UserPlus :size="12" />
              <span>{{ translate(canManage ? 'groups.add' : 'groups.suggestInvite') }}</span>
            </button>
          </div>

          <button
            v-if="!iAmOwner && isMember"
            type="button"
            class="oc-btn oc-btn-ghost w-full justify-center py-2 text-xs"
            style="color: var(--red);"
            @click="handleLeaveGroup"
          >
            <LogOut :size="14" />
            {{ translate('groups.leave') }}
          </button>

        </div>
      </div>

      <div v-if="canManage" class="grid gap-2 pt-2 border-t" style="border-color: var(--bd);">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--red);">
            {{ translate('groups.bannedMembers') }}
          </h3>
          <button type="button" class="oc-btn oc-btn-danger py-1.5 px-2.5 text-[11px]" @click="handleClearMessages">
            <Trash2 :size="12" />
            <span>{{ translate('groups.clearMessages') }}</span>
          </button>
        </div>
        <div v-if="bannedMembers.length" class="grid gap-1.5">
          <div
            v-for="member in bannedMembers"
            :key="member.uid"
            class="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
            style="background: var(--s2);"
          >
            <div class="min-w-0">
              <p class="text-xs font-bold text-white truncate">{{ member.pseudo || member.uid }}</p>
              <p v-if="member.reason" class="text-[10px] truncate" style="color: var(--mu);">{{ member.reason }}</p>
            </div>
            <button type="button" class="oc-btn oc-btn-ghost py-1 px-2 text-[11px]" @click="handleUnbanMember(member)">
              {{ translate('groups.unban') }}
            </button>
          </div>
        </div>
        <p v-else class="text-xs" style="color: var(--mu);">{{ translate('groups.noBannedMembers') }}</p>
      </div>
    </div>
  </div>
</template>
