<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ShieldCheck, Flag, Users, BarChart3, CheckCircle2, Trash2 } from 'lucide-vue-next'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useAdminStore } from '@/stores/admin.js'
import { useSocialStore } from '@/stores/social.js'
import { useToastStore } from '@/stores/toast.js'
import { formatRelativeTime } from '@/utils/formatters.js'

// Espace d'administration et de modération (Docs/OtakuClash.md section 18)
const router = useRouter()
const auth = useAuthStore()
const admin = useAdminStore()
const social = useSocialStore()
const toast = useToastStore()

const activeTab = ref('overview') // 'overview' | 'reports' | 'roles' | 'mod_stats'

const canAccess = computed(() => {
  if (auth.isFounder) return true
  const role = auth.profile?.role || ''
  return ['moderator', 'admin', 'owner'].includes(role)
})

onMounted(() => {
  if (!canAccess.value) {
    router.replace({ name: 'error-403' })
    return
  }
  admin.loadDashboard()
  social.loadRealUsers()
})

async function handleRoleChange(user, nextRole) {
  const ok = await admin.changeRole(user.uid, nextRole)
  if (ok) {
    user.role = nextRole
    toast.success(`Rôle de ${user.pseudo} mis à jour : ${nextRole}.`)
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
          <span>Administration & Modération</span>
        </h1>
        <p class="text-xs font-semibold" style="color: var(--mu);">
          Tableau de bord réservé à l’équipe autorisée
        </p>
      </div>
    </header>

    <div class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'overview' }" @click="activeTab = 'overview'">
        <BarChart3 :size="14" /> Vue d’ensemble
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'reports' }" @click="activeTab = 'reports'">
        <Flag :size="14" /> Signalements ({{ admin.reports.length }})
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'roles' }" @click="activeTab = 'roles'">
        <Users :size="14" /> Membres & Rôles
      </button>
      <button type="button" class="oc-chip" :class="{ 'oc-chip-active': activeTab === 'mod_stats' }" @click="activeTab = 'mod_stats'">
        <ShieldCheck :size="14" /> Stats Modération
      </button>
    </div>

    <!-- Vue d'ensemble -->
    <div v-if="activeTab === 'overview'" class="grid sm:grid-cols-3 gap-3">
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">Membres publics</p>
        <p class="text-3xl font-extrabold text-white">{{ social.users.length }}</p>
      </div>
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">Signalements</p>
        <p class="text-3xl font-extrabold" style="color: var(--red);">{{ admin.reports.length }}</p>
      </div>
      <div class="oc-card p-5 grid gap-1">
        <p class="text-xs font-bold uppercase" style="color: var(--mu);">Modérateurs suivis</p>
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
              {{ report.targetType || 'Contenu' }}
            </span>
            <span class="text-xs font-bold" style="color: var(--cyan);">
              {{ report.status || 'en attente' }}
            </span>
          </div>
          <p class="text-sm font-bold text-white">{{ report.reason || 'Signalement communautaire' }}</p>
          <p class="text-xs" style="color: var(--mu);">{{ formatRelativeTime(report.createdAt) }}</p>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" class="oc-btn oc-btn-success py-1.5 px-3 text-xs" @click="admin.resolveReport(report.id, 'resolved')">
            <CheckCircle2 :size="14" /> Traiter
          </button>
          <button type="button" class="oc-btn oc-btn-danger py-1.5 px-3 text-xs" @click="admin.deleteReport(report.id)">
            <Trash2 :size="14" />
          </button>
        </div>
      </div>

      <p v-if="!admin.reports.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        Aucun signalement en attente.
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
          <FounderBadge v-if="member.isFounder" compact />
        </div>

        <select
          v-if="auth.isFounder"
          :value="member.role || 'user'"
          class="oc-input py-1.5 px-3 text-xs w-auto"
          @change="handleRoleChange(member, $event.target.value)"
        >
          <option value="user">Utilisateur</option>
          <option value="moderator">Modérateur</option>
          <option value="admin">Administrateur</option>
        </select>
        <span v-else class="text-xs font-bold px-2.5 py-1 rounded-full" style="background: var(--s2); color: var(--cyan);">
          {{ member.role || 'user' }}
        </span>
      </div>
    </div>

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
            Inactif &gt; 7j
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center text-xs">
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.deletedPosts || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">Suppressions</p>
          </div>
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.validatedItems || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">Validations</p>
          </div>
          <div class="rounded-xl p-2" style="background: var(--s2);">
            <p class="font-extrabold text-white">{{ stat.warnings || 0 }}</p>
            <p class="text-[10px]" style="color: var(--mu);">Avertissements</p>
          </div>
        </div>
      </div>

      <p v-if="!admin.modStats.length" class="oc-card p-8 text-center text-sm font-semibold sm:col-span-2" style="color: var(--mu);">
        Aucune statistique de modération enregistrée pour le moment.
      </p>
    </div>
  </section>
</template>
