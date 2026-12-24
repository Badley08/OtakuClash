<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ShieldCheck, Flag, Users, BarChart3, CheckCircle2, Trash2, Ban, Undo2, Megaphone } from 'lucide-vue-next'
import CommunityRoleBadges from '@/components/common/CommunityRoleBadges.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useAdminStore } from '@/stores/admin.js'
import { useSocialStore } from '@/stores/social.js'
import { useToastStore } from '@/stores/toast.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { useFirebaseError } from '@/composables/useFirebaseError.js'
import SystemBroadcastPanel from '@/components/admin/SystemBroadcastPanel.vue'
import { translate } from '@/i18n/index.js'

// Espace d'administration et de modération (Docs/OtakuClash.md section 18)
const router = useRouter()
const auth = useAuthStore()
const admin = useAdminStore()
const social = useSocialStore()
const toast = useToastStore()
const { handleFirestoreError } = useFirebaseError()

const activeTab = ref('overview')

const canAccess = computed(() => {
  if (auth.isFounder && auth.user?.emailVerified) return true
  const role = auth.profile?.role || ''
  return ['moderator', 'admin', 'owner'].includes(role)
})
const canBanCommunityUsers = computed(() =>
  Boolean(auth.user?.emailVerified && (
    auth.isFounder || ['admin', 'owner'].includes(auth.profile?.role || '')
  ))
)
const canBanUser = (user) =>
  canBanCommunityUsers.value
  && !user.isFounder
  && user.uid !== auth.user?.uid
  && (auth.isFounder || !['admin', 'owner'].includes(user.role || ''))

onMounted(async () => {
  auth.init()
  if (!auth.ready) {
    await new Promise((resolve) => {
      const stop = watch(
        () => auth.ready,
        (ready) => {
          if (ready) {
            stop()
            resolve()
          }
        }
      )
    })
  }

  if (!canAccess.value) {
    router.replace({ name: 'error-403' })
    return
  }

  try {
    await admin.loadDashboard()
  } catch (error) {
    handleFirestoreError(error)
    return
  }
  social.loadRealUsers()
})

async function handleRoleChange(user, nextRole) {
  const ok = await admin.changeRole(user.uid, nextRole)
  if (ok) {
    user.role = nextRole
    toast.success(translate('admin.roleUpdated', { pseudo: user.pseudo, role: translate(`admin.role.${nextRole}`) }))
  }
}

async function handleBanUser(user) {
  if (!window.confirm(translate('admin.banConfirm', { pseudo: user.pseudo }))) return
  try {
    const result = await admin.banCommunityUser(user.uid)
    if (!result.messageCleanupComplete || !result.authDisabled) {
      toast.warning(translate('chats.banCleanupWarning'))
    } else {
      toast.success(translate('admin.userBanned', { pseudo: user.pseudo }))
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur bannissement utilisateur :', error)
    toast.error(translate('admin.banFailed'))
  }
}

async function handleUnbanUser(user) {
  if (!window.confirm(translate('admin.unbanConfirm', { pseudo: user.pseudo || user.uid }))) return
  try {
    await admin.unbanCommunityUser(user.uid)
    toast.success(translate('admin.userUnbanned', { pseudo: user.pseudo || user.uid }))
  } catch (error) {
    console.error('[OtakuClash] Erreur levée du bannissement :', error)
    toast.error(translate('admin.unbanFailed'))
  }
}

const isInactiveMod = (stat) => {
  const last = stat?.lastActionAt?.toMillis?.() || stat?.lastActionAt || 0
  if (!last) return false
  return Date.now() - last > 7 * 24 * 3600 * 1000
}
</script>

<template>
  <section v-if="canAccess" class="oc-container oc-container-wide grid gap-5">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        @click="router.push({ name: 'profile' })"
      >
        <ArrowLeft :size="18" />
      </button>
      <div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <ShieldCheck :size="22" style="color: var(--yel);" />
          <span>{{ translate('admin.title') }}</span>
        </h1>
        <p class="text-xs font-semibold" style="color: var(--mu);">
          {{ translate('admin.subtitle') }}
        </p>
      </div>
    </header>

    <div data-tip="admin-tabs" class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'overview' }" @click="activeTab = 'overview'">
        <BarChart3 :size="14" /> {{ translate('admin.overview') }}
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'reports' }" @click="activeTab = 'reports'">
        <Flag :size="14" /> {{ translate('admin.reports') }} ({{ admin.reports.length }})
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'roles' }" @click="activeTab = 'roles'">
        <Users :size="14" /> {{ translate('admin.membersRoles') }}
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'mod_stats' }" @click="activeTab = 'mod_stats'">
        <ShieldCheck :size="14" /> {{ translate('admin.moderationStats') }}
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'bans' }" @click="activeTab = 'bans'">
        <Ban :size="14" /> {{ translate('admin.bans') }} ({{ admin.communityBans.length }})
      </button>
      <button
        v-if="canBanCommunityUsers"
        type="button"
        class="oc-chip"
        :class="{ 'oc-chip-active': activeTab === 'broadcast' }"
        @click="activeTab = 'broadcast'"
      >
        <Megaphone :size="14" /> {{ translate('admin.broadcastTab') }}
      </button>
    </div>

    <!-- Vue d'ensemble -->
    <div v-if="activeTab === 'overview'" class="grid sm:grid-cols-3 gap-3">
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">{{ translate('admin.publicMembers') }}</p>
        <p class="text-3xl font-extrabold text-white">{{ social.users.length }}</p>
      </div>
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">{{ translate('admin.reports') }}</p>
        <p class="text-3xl font-extrabold" style="color: var(--red);">{{ admin.reports.length }}</p>
      </div>
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">{{ translate('admin.trackedModerators') }}</p>
        <p class="text-3xl font-extrabold" style="color: var(--cyan);">{{ admin.modStats.length }}</p>
      </div>
    </div>

    <!-- Signalements -->
    <div v-else-if="activeTab === 'reports'" class="grid gap-3">
      <div
        v-for="report in admin.reports"
        :key="report.id"
        class="oc-card p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="grid gap-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-xs font-extrabold px-2 py-0.5 rounded-full" style="background: rgba(255,59,92,0.2); color: var(--red);">
              {{ report.targetType || translate('admin.content') }}
            </span>
            <span class="text-xs font-bold" style="color: var(--cyan);">
              {{ report.status || translate('admin.pending') }}
            </span>
          </div>
          <p class="text-sm font-bold text-white">{{ report.reason || translate('admin.communityReport') }}</p>
          <p v-if="report.targetAuthor" class="text-xs" style="color: var(--cyan);">{{ report.targetAuthor }}</p>
          <p v-if="report.messagePreview" class="text-xs break-words" style="color: var(--mu);">
            {{ report.messagePreview }}
          </p>
          <p class="text-xs" style="color: var(--mu);">{{ formatRelativeTime(report.createdAt) }}</p>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" class="oc-btn oc-btn-success py-1.5 px-3 text-xs" @click="admin.resolveReport(report.id, 'resolved')">
            <CheckCircle2 :size="14" /> {{ translate('admin.resolve') }}
          </button>
          <button type="button" class="oc-btn oc-btn-danger py-1.5 px-3 text-xs" @click="admin.deleteReport(report.id)">
            <Trash2 :size="14" />
          </button>
        </div>
      </div>

      <p v-if="!admin.reports.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        {{ translate('admin.noReports') }}
      </p>
    </div>

    <!-- Membres & Rôles -->
    <div v-else-if="activeTab === 'roles'" class="grid gap-2.5">
      <div
        v-for="member in social.users"
        :key="member.uid"
        class="oc-card p-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2">
          <span class="font-extrabold text-sm text-white">{{ member.pseudo }}</span>
          <CommunityRoleBadges :role="member.role" :is-founder="member.isFounder" compact />
        </div>

        <div class="flex items-center gap-2">
        <select
          v-if="auth.isFounder"
          :value="member.role || 'user'"
          class="oc-input py-1.5 px-3 text-xs w-auto"
          @change="handleRoleChange(member, $event.target.value)"
        >
          <option value="user">{{ translate('admin.role.user') }}</option>
          <option value="creator">{{ translate('admin.role.creator') }}</option>
          <option value="moderator">{{ translate('admin.role.moderator') }}</option>
          <option value="admin">{{ translate('admin.role.admin') }}</option>
        </select>
        <span v-else class="text-xs font-bold px-2.5 py-1 rounded-full" style="background: var(--s2); color: var(--cyan);">
          {{ translate(`admin.role.${member.role || 'user'}`) }}
        </span>
          <button
            v-if="canBanUser(member) && !admin.communityBans.some((ban) => ban.uid === member.uid)"
            type="button"
            class="oc-btn oc-btn-danger py-1.5 px-2.5 text-xs"
            :title="translate('admin.banUser')"
            @click="handleBanUser(member)"
          >
            <Ban :size="14" />
          </button>
        </div>
      </div>
    </div>

    <!-- Bannissements globaux -->
    <div v-else-if="activeTab === 'bans'" class="grid gap-2.5">
      <div
        v-for="ban in admin.communityBans"
        :key="ban.uid"
        class="oc-card p-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="grid gap-1 min-w-0">
          <p class="font-extrabold text-sm text-white truncate">{{ ban.pseudo || ban.uid }}</p>
          <p v-if="ban.reason" class="text-xs truncate" style="color: var(--mu);">{{ ban.reason }}</p>
          <p class="text-[11px]" style="color: var(--mu);">{{ formatRelativeTime(ban.bannedAt) }}</p>
        </div>
        <button
          v-if="canBanCommunityUsers"
          type="button"
          class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs"
          @click="handleUnbanUser(ban)"
        >
          <Undo2 :size="14" /> {{ translate('admin.unbanUser') }}
        </button>
      </div>
      <p v-if="!admin.communityBans.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        {{ translate('admin.noBans') }}
      </p>
    </div>

    <SystemBroadcastPanel v-else-if="activeTab === 'broadcast'" :allowed="canBanCommunityUsers" />

    <!-- Mod Stats -->
    <div v-else class="grid sm:grid-cols-2 gap-3">
      <div v-for="stat in admin.modStats" :key="stat.id" class="oc-card p-4 grid gap-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-extrabold text-white">{{ stat.pseudo || stat.id }}</span>
          <span
            v-if="isInactiveMod(stat)"
            class="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
            style="background: rgba(255,59,92,0.2); color: var(--red);"
          >
            {{ translate('admin.inactive') }}
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center text-xs">
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.deletedPosts || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">{{ translate('admin.deletions') }}</p>
          </div>
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.validatedItems || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">{{ translate('admin.validations') }}</p>
          </div>
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.warnings || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">{{ translate('admin.warnings') }}</p>
          </div>
        </div>
      </div>

      <p v-if="!admin.modStats.length" class="oc-card p-8 text-center text-sm font-semibold sm:col-span-2" style="color: var(--mu);">
        {{ translate('admin.noStats') }}
      </p>
    </div>
  </section>
</template>
