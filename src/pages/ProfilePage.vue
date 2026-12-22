<script setup>
import { useRouter } from 'vue-router'
import { Settings, LogOut, LogIn, Shield, Award, Sparkles } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Page de profil : badge Fondateur, progression XP, trois familles de rangs et modes spéciaux
const router = useRouter()
const auth = useAuthStore()
const xpStore = useXpStore()
const settings = useSettingsStore()
const toast = useToastStore()

const PROFILE_MODES = [
  { id: 'standard', label: 'Standard' },
  { id: 'hikikomori', label: 'Hikikomori' },
  { id: 'yandere', label: 'Yandere' },
]

async function handleSignOut() {
  try {
    await auth.signOut()
    toast.info('Déconnexion effectuée.')
  } catch {
    toast.error('Impossible de vous déconnecter.')
  }
}

function testLevelUp() {
  xpStore.awardXp(xpStore.levelInfo.requiredXp, 'Test de niveau')
}
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-extrabold text-white">{{ translate('profile.title') }}</h1>
      <button type="button" class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs" @click="router.push({ name: 'settings' })">
        <Settings :size="16" />
        <span>{{ translate('profile.settings') }}</span>
      </button>
    </header>

    <!-- Carte principale du profil -->
    <div class="oc-card p-6 grid gap-5">
      <div class="flex flex-wrap items-center gap-4">
        <AvatarBadge
          :name="auth.displayName"
          :src="auth.profile?.avatarUrl || auth.user?.photoURL || ''"
          :size="68"
        />
        <div class="flex-1 min-w-[180px] grid gap-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-xl font-extrabold text-white">{{ auth.displayName }}</h2>
            <FounderBadge v-if="auth.isFounder" />
          </div>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ auth.user?.email || 'Mode visiteur — connecte-toi pour sauvegarder ton profil.' }}
          </p>
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span
              v-for="lang in settings.contentLanguages"
              :key="lang"
              class="px-2 py-0.5 rounded-full text-[11px] font-bold"
              style="background: var(--s2); color: var(--cyan);"
            >
              {{ getLanguageLabel(lang) }}
            </span>
          </div>
        </div>

        <button
          v-if="auth.isAuthenticated"
          type="button"
          class="oc-btn oc-btn-danger py-2 px-3.5 text-xs"
          @click="handleSignOut"
        >
          <LogOut :size="15" />
          <span>{{ translate('common.logout') }}</span>
        </button>
        <button
          v-else
          type="button"
          class="oc-btn oc-btn-cyan py-2.5 px-4 text-xs"
          @click="auth.openAuthModal('login')"
        >
          <LogIn :size="15" />
          <span>{{ translate('common.login') }}</span>
        </button>
      </div>

      <!-- Barre de progression XP -->
      <div class="rounded-2xl p-4 border-2 grid gap-2" style="background: var(--s2); border-color: var(--bd);">
        <div class="flex items-center justify-between text-xs font-extrabold">
          <span class="text-white flex items-center gap-1.5">
            <Sparkles :size="14" style="color: var(--cyan);" />
            Niveau {{ xpStore.levelInfo.level }}
          </span>
          <span style="color: var(--cyan);">
            {{ xpStore.levelInfo.currentXp }} / {{ xpStore.levelInfo.requiredXp }} XP
          </span>
        </div>
        <div class="w-full h-3 rounded-full overflow-hidden" style="background: var(--bg);">
          <div
            class="h-full rounded-full transition-all duration-300"
            :style="{
              width: `${xpStore.levelInfo.progressPercent}%`,
              background: 'linear-gradient(90deg, var(--blue), var(--cyan))',
            }"
          ></div>
        </div>
        <div class="flex justify-end pt-1">
          <button type="button" class="text-[11px] font-extrabold underline cursor-pointer" style="color: var(--cyan);" @click="testLevelUp">
            Simuler une montée de niveau
          </button>
        </div>
      </div>

      <!-- Trois familles de rangs -->
      <div class="grid gap-2">
        <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Award :size="16" style="color: var(--yel);" />
          {{ translate('profile.ranks') }}
        </h3>
        <div class="grid grid-cols-3 gap-2.5">
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Lettres</p>
            <p class="text-lg font-extrabold" style="color: var(--cyan);">{{ xpStore.ranks.letter }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Compétitif</p>
            <p class="text-sm font-extrabold text-white mt-1">{{ xpStore.ranks.competitive }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">RPG</p>
            <p class="text-sm font-extrabold" style="color: var(--yel);">{{ xpStore.ranks.rpg }}</p>
          </div>
        </div>
      </div>

      <!-- Mode spécial de profil -->
      <div class="grid gap-2">
        <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Shield :size="16" style="color: var(--cyan);" />
          {{ translate('profile.mode') }}
        </h3>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="mode in PROFILE_MODES"
            :key="mode.id"
            type="button"
            class="oc-chip"
            :class="{ 'oc-chip-active': settings.profileMode === mode.id }"
            @click="settings.setProfileMode(mode.id)"
          >
            {{ mode.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
