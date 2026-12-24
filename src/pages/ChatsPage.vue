<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ImagePlus, LockKeyhole, MessageCircle, Plus, Search, Users } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import ChatRoom from '@/components/chat/ChatRoom.vue'
import MessagesPage from '@/pages/MessagesPage.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSocialStore } from '@/stores/social.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { fuzzySearchItems } from '@/services/search/fuzzy.js'
import { uploadMediaToCloudinary, isCloudinaryConfigured } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { translate } from '@/i18n/index.js'

const route = useRoute()
const router = useRouter()
const chatsStore = useChatsStore()
const auth = useAuthStore()
const social = useSocialStore()
const settings = useSettingsStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const activeView = ref(route.query.view === 'private' ? 'private' : 'groups')
const groupFilter = ref('all')
const searchQuery = ref('')
const creatingGroup = ref(false)
const newGroupName = ref('')
const newGroupDesc = ref('')
const newGroupRules = ref('')
const newGroupAvatar = ref(null)
const newGroupAvatarPreview = ref('')
const newGroupJoinMode = ref('open')
const onlyAdminsCanSend = ref(false)
const inviteCode = ref('')
const savingGroup = ref(false)

const currentUid = computed(() => auth.user?.uid || '')
const activeGroup = computed(() => chatsStore.activeGroup)
const filteredGroups = computed(() => {
  const candidates = chatsStore.groups.filter((group) => {
    const joined = (group.memberUids || []).includes(currentUid.value)
      || chatsStore.isAdmin(group, currentUid.value)
    return groupFilter.value === 'all'
      || (groupFilter.value === 'joined' ? joined : !joined)
  })
  return fuzzySearchItems(candidates, searchQuery.value, ['name', 'description'])
})

watch(
  () => route.query.view,
  (value) => {
    activeView.value = value === 'private' ? 'private' : 'groups'
  }
)

onMounted(async () => {
  if (!chatsStore.loaded) await chatsStore.loadRealGroups()
  if (!social.usersLoaded) social.loadRealUsers()

  const groupId = String(route.query.group || '')
  if (groupId && chatsStore.groups.some((group) => group.id === groupId)) {
    chatsStore.selectGroup(groupId)
  }
})

onBeforeUnmount(() => {
  if (newGroupAvatarPreview.value) URL.revokeObjectURL(newGroupAvatarPreview.value)
})

function setView(view) {
  activeView.value = view
  router.replace({
    name: 'chats',
    query: { ...route.query, view },
  })
}

function clearGroupSelection() {
  chatsStore.selectGroup('')
  const query = { ...route.query }
  delete query.group
  delete query.code
  router.replace({ name: 'chats', query })
}

function openGroup(group) {
  chatsStore.selectGroup(group.id)
  const query = { ...route.query, view: 'groups', group: group.id }
  if (String(route.query.group || '') !== group.id) delete query.code
  router.replace({ name: 'chats', query })
}

function openCreateGroup() {
  requireAuth(() => {
    creatingGroup.value = !creatingGroup.value
  })
}

function handleGroupAvatar(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  const check = validateMediaFile(file, 'image')
  if (!check.ok) {
    toast.error(translate('chats.mediaRejected'))
    return
  }
  if (newGroupAvatarPreview.value) URL.revokeObjectURL(newGroupAvatarPreview.value)
  newGroupAvatar.value = file
  newGroupAvatarPreview.value = URL.createObjectURL(file)
}

function createInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function submitNewGroup() {
  const name = newGroupName.value.trim()
  if (!name || savingGroup.value) return
  savingGroup.value = true
  try {
    let avatarUrl = ''
    if (newGroupAvatar.value) {
      if (!isCloudinaryConfigured()) {
        throw new Error('cloudinary_not_configured')
      }
      const uploaded = await uploadMediaToCloudinary(newGroupAvatar.value, 'image', {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.84,
      })
      avatarUrl = uploaded.url
    }

    const code = newGroupJoinMode.value === 'code'
      ? (inviteCode.value.trim() || createInviteCode())
      : ''
    await chatsStore.createGroup({
      name,
      description: newGroupDesc.value,
      rules: newGroupRules.value,
      language: settings.uiLocale,
      creatorPseudo: auth.displayName,
      creatorAvatar: auth.profile?.avatarUrl || auth.user?.photoURL || '',
      avatarUrl,
      joinMode: newGroupJoinMode.value,
      onlyAdminsCanSend: onlyAdminsCanSend.value,
      inviteCode: code,
    })
    resetGroupForm()
    creatingGroup.value = false
    toast.success(translate('chats.groupCreated'))
  } catch (error) {
    console.error('[OtakuClash] Erreur création groupe :', error)
    toast.error(error?.message === 'cloudinary_not_configured'
      ? translate('chats.groupImageUnavailable')
      : translate('chats.groupCreateFailed'))
  } finally {
    savingGroup.value = false
  }
}

function resetGroupForm() {
  if (newGroupAvatarPreview.value) URL.revokeObjectURL(newGroupAvatarPreview.value)
  newGroupName.value = ''
  newGroupDesc.value = ''
  newGroupRules.value = ''
  newGroupAvatar.value = null
  newGroupAvatarPreview.value = ''
  newGroupJoinMode.value = 'open'
  onlyAdminsCanSend.value = false
  inviteCode.value = ''
}
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-4">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <MessageCircle :size="22" style="color: var(--cyan);" />
        <h1 class="text-2xl font-extrabold text-white">{{ translate('chats.title') }}</h1>
      </div>
      <button
        v-if="activeView === 'groups'"
        type="button"
        class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs"
        @click="openCreateGroup"
      >
        <Plus :size="15" />
        <span>{{ translate('chats.newGroup') }}</span>
      </button>
    </header>

    <nav data-tip="chats-separate" class="grid grid-cols-2 gap-2 rounded-2xl p-1.5" style="background: var(--s1); border: 1px solid var(--bd);">
      <button
        type="button"
        class="oc-btn justify-center py-2.5 text-sm"
        :class="activeView === 'groups' ? 'oc-btn-cyan' : 'oc-btn-ghost'"
        @click="setView('groups')"
      >
        <Users :size="16" />
        {{ translate('chats.groupsTab') }}
      </button>
      <button
        type="button"
        class="oc-btn justify-center py-2.5 text-sm"
        :class="activeView === 'private' ? 'oc-btn-cyan' : 'oc-btn-ghost'"
        @click="setView('private')"
      >
        <MessageCircle :size="16" />
        {{ translate('chats.privateTab') }}
      </button>
    </nav>

    <form
      v-if="activeView === 'groups' && creatingGroup"
      class="oc-card p-4 grid gap-3"
      @submit.prevent="submitNewGroup"
    >
      <input v-model="newGroupName" type="text" class="oc-input text-sm" :placeholder="translate('chats.groupName')" maxlength="60" required />
      <input v-model="newGroupDesc" type="text" class="oc-input text-sm" :placeholder="translate('chats.groupDescriptionOptional')" maxlength="180" />
      <textarea v-model="newGroupRules" rows="3" class="oc-input resize-y text-sm" :placeholder="translate('groups.rulesOptional')" maxlength="2000" />

      <div class="grid sm:grid-cols-2 gap-3">
        <label class="flex items-center gap-3 rounded-xl p-3 border cursor-pointer" style="background: var(--s2); border-color: var(--bd);">
          <span class="w-12 h-12 rounded-full overflow-hidden grid place-items-center shrink-0" style="background: var(--bg); color: var(--cyan);">
            <img v-if="newGroupAvatarPreview" :src="newGroupAvatarPreview" :alt="translate('groups.photo')" class="w-full h-full object-cover" />
            <ImagePlus v-else :size="20" />
          </span>
          <span class="text-xs font-bold text-white">{{ translate('groups.photoOptional') }}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="handleGroupAvatar" />
        </label>

        <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
          <span>{{ translate('groups.joinMode') }}</span>
          <select v-model="newGroupJoinMode" class="oc-input py-2 text-sm text-white">
            <option value="open">{{ translate('groups.joinOpen') }}</option>
            <option value="code">{{ translate('groups.joinCode') }}</option>
            <option value="approval">{{ translate('groups.joinApproval') }}</option>
            <option value="invite">{{ translate('groups.joinMemberInvite') }}</option>
          </select>
        </label>
      </div>

      <input
        v-if="newGroupJoinMode === 'code'"
        v-model="inviteCode"
        type="text"
        class="oc-input text-sm"
        :placeholder="translate('chats.inviteCodeOptional')"
        maxlength="64"
      />
      <label class="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
        <input v-model="onlyAdminsCanSend" type="checkbox" class="checkbox checkbox-info checkbox-sm" />
        <span>{{ translate('chats.adminsOnly') }}</span>
      </label>
      <div class="flex gap-2">
        <button type="submit" class="oc-btn oc-btn-cyan text-sm" :disabled="savingGroup">
          {{ savingGroup ? translate('common.loading') : translate('chats.createGroup') }}
        </button>
        <button type="button" class="oc-btn oc-btn-ghost text-sm" @click="resetGroupForm(); creatingGroup = false">
          {{ translate('common.cancel') }}
        </button>
      </div>
    </form>

    <MessagesPage v-if="activeView === 'private'" embedded />

    <ComicLoader
      v-else-if="chatsStore.loading && !chatsStore.loaded"
      :label="translate('loading.groups')"
    />

    <div v-else class="grid md:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
      <aside
        class="oc-card p-3 grid gap-3"
        :class="activeGroup ? 'hidden md:grid' : 'grid'"
      >
        <div data-tip="groups-filter" class="flex gap-1 p-1 rounded-xl" style="background: var(--bg);">
          <button
            v-for="filter in ['all', 'joined', 'discover']"
            :key="filter"
            type="button"
            class="flex-1 rounded-lg px-2 py-2 text-[11px] font-extrabold cursor-pointer"
            :style="groupFilter === filter ? 'background: var(--s2); color: var(--cyan);' : 'color: var(--mu);'"
            @click="groupFilter = filter"
          >
            {{ translate(`groups.filter.${filter}`) }}
          </button>
        </div>

        <div data-tip="groups-search" class="relative">
          <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2" style="color: var(--mu);" />
          <input v-model="searchQuery" type="search" class="oc-input py-2 pl-8 text-xs" :placeholder="translate('chats.searchGroups')" />
        </div>

        <button
          v-for="group in filteredGroups"
          :key="group.id"
          type="button"
          class="w-full text-left p-3 rounded-xl border-2 transition cursor-pointer flex items-center gap-3"
          :style="
            chatsStore.activeGroupId === group.id
              ? 'background: var(--s2); border-color: var(--cyan);'
              : 'background: transparent; border-color: var(--bd);'
          "
          @click="openGroup(group)"
        >
          <AvatarBadge :name="group.name" :src="group.avatarUrl" :size="42" />
          <div class="min-w-0 flex-1 grid gap-1">
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-sm text-white truncate">{{ group.name }}</span>
              <LockKeyhole v-if="group.joinMode !== 'open'" :size="12" class="shrink-0" style="color: var(--yel);" />
            </div>
            <span class="text-xs truncate" style="color: var(--mu);">
              {{ group.description || translate('groups.noDescription') }}
            </span>
            <span class="text-[10px] font-bold" style="color: var(--cyan);">
              {{ (group.memberUids || []).includes(currentUid) ? translate('groups.joined') : translate('groups.memberCount', { count: group.membersCount || 0 }) }}
            </span>
          </div>
        </button>

        <p v-if="!filteredGroups.length" class="text-xs text-center py-5" style="color: var(--mu);">
          {{ chatsStore.groups.length ? translate('chats.noGroupsMatch') : translate('chats.noGroups') }}
        </p>
      </aside>

      <ChatRoom
        v-if="activeGroup"
        :invite-code="String(route.query.code || '')"
        @back="clearGroupSelection"
      />
      <div v-else class="oc-card min-h-[440px] hidden md:flex items-center justify-center p-8 text-center">
        <div class="grid justify-items-center gap-3 max-w-sm">
          <MessageCircle :size="36" style="color: var(--cyan);" />
          <h2 class="font-extrabold text-white">{{ translate('chats.selectGroupTitle') }}</h2>
          <p class="text-sm" style="color: var(--mu);">{{ translate('chats.selectGroupDescription') }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
