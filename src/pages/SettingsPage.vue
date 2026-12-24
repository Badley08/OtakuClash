<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, Volume2, VolumeX, Globe, FileText, ShieldAlert, AlertOctagon, Compass, Palette, Lightbulb } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { deleteOwnAccount } from '@/services/firebase/account.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { useTourStore } from '@/stores/tour.js'
import { SUPPORTED_UI_LOCALES, translate } from '@/i18n/index.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { playLevelUpSound } from '@/services/audio/sounds.js'

// Page de paramètres : langue UI, langues de contenu, sons XP et liens légaux/erreurs
const router = useRouter()
const auth = useAuthStore()
const settings = useSettingsStore()
const toast = useToastStore()
const tour = useTourStore()
const deleteAccountOpen = ref(false)
const deleteConfirmation = ref('')
const deletePassword = ref('')
const deletingAccount = ref(false)

const passwordProviderEnabled = computed(() =>
  auth.user?.providerData?.some((provider) => provider.providerId === 'password')
)
const deletionWord = computed(() => translate('account.deleteWord'))
const canDeleteAccount = computed(
  () =>
    deleteConfirmation.value === deletionWord.value
    && (!passwordProviderEnabled.value || Boolean(deletePassword.value))
)

const CONTENT_LANG_OPTIONS = ['fr', 'en', 'es', 'ja', 'de', 'pt']
const THEME_OPTIONS = ['cyan', 'violet', 'sakura', 'sunset', 'ocean']

function toggleContentLang(code) {
  const updated = settings.toggleContentLanguage(code)
  if (!updated) {
    toast.warning(translate('auth.maxContentLanguages'))
  }
}

function handleTestSound() {
  playLevelUpSound(true)
}

async function handleDeleteAccount() {
  if (!canDeleteAccount.value || deletingAccount.value) return

  deletingAccount.value = true
  try {
    const result = await deleteOwnAccount(deletePassword.value)
    if (result.localDataCleared) {
      toast.success(translate('account.deleted'))
    } else {
      toast.warning(translate('account.deletedLocalWarning'))
    }
    await router.replace({ name: 'home' })
  } catch (error) {
    console.error('[OtakuClash] Erreur suppression compte :', error)
    if (error?.code === 'auth/wrong-password' || error?.code === 'auth/invalid-credential') {
      toast.error(translate('account.invalidPassword'))
    } else if (error?.code === 'functions/failed-precondition' || error?.code === 'auth/requires-recent-login') {
      toast.error(translate('account.reauthenticate'))
    } else {
      toast.error(translate('account.deleteFailed'))
    }
  } finally {
    deletingAccount.value = false
  }
}
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        :aria-label="translate('common.back')"
        @click="router.push({ name: 'profile' })"
      >
        <ArrowLeft :size="18" />
      </button>
      <h1 class="text-2xl font-extrabold text-white">{{ translate('settings.title') }}</h1>
    </header>

    <!-- Langues -->
    <div class="oc-card p-5 grid gap-4">
      <div class="grid gap-1.5">
        <label class="text-sm font-extrabold text-white flex items-center gap-2">
          <Globe :size="16" style="color: var(--cyan);" />
          {{ translate('settings.uiLang') }}
        </label>
        <select
          data-tip="settings-ui-language"
          :value="settings.uiLocale"
          class="oc-input"
          @change="settings.setUiLocale($event.target.value); toast.success(translate('toast.saved'))"
        >
          <option v-for="loc in SUPPORTED_UI_LOCALES" :key="loc.code" :value="loc.code">
            {{ loc.label }}
          </option>
        </select>
      </div>

      <div class="grid gap-2">
        <span class="text-sm font-extrabold text-white">{{ translate('settings.contentLangs') }}</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="code in CONTENT_LANG_OPTIONS"
            :key="code"
            type="button"
            class="oc-chip"
            :class="{ 'oc-chip-active': settings.contentLanguages.includes(code) }"
            @click="toggleContentLang(code)"
          >
            {{ getLanguageLabel(code) }}
          </button>
        </div>
      </div>
    </div>

    <div class="oc-card p-5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <Lightbulb :size="19" style="color: var(--yel);" class="mt-0.5 shrink-0" />
        <div>
          <h2 class="text-sm font-extrabold text-white">{{ translate('settings.tipsAlways') }}</h2>
          <p class="text-xs" style="color: var(--mu);">{{ translate('settings.tipsAlwaysDesc') }}</p>
        </div>
      </div>
      <input
        type="checkbox"
        class="toggle toggle-info"
        :checked="settings.showTipsAlways"
        :aria-label="translate('settings.tipsAlways')"
        @change="settings.setShowTipsAlways($event.target.checked); toast.success(translate('toast.saved'))"
      />
    </div>

    <!-- Thèmes inspirés de la palette du splash screen -->
    <div data-tip="settings-theme" class="oc-card p-5 grid gap-3">
      <div class="grid gap-1">
        <h2 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Palette :size="16" style="color: var(--cyan);" />
          {{ translate('settings.theme') }}
        </h2>
        <p class="text-xs" style="color: var(--mu);">{{ translate('settings.themeDesc') }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="option in THEME_OPTIONS"
          :key="option"
          type="button"
          class="oc-chip"
          :class="{ 'oc-chip-active': settings.theme === option }"
          :aria-pressed="settings.theme === option"
          @click="settings.setTheme(option); toast.success(translate('toast.saved'))"
        >
          <span
            class="w-3 h-3 rounded-full border border-white/30"
            :style="{ background: { cyan: '#00e5ff', violet: '#b58cff', sakura: '#ff83a4', sunset: '#ffd443', ocean: '#00b7c9' }[option] }"
          ></span>
          {{ translate(`settings.theme.${option}`) }}
        </button>
      </div>
    </div>

    <!-- Sons de montée de niveau -->
    <div data-tip="settings-sounds" class="oc-card p-5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-start gap-3">
        <Volume2 v-if="settings.levelSoundsEnabled" :size="20" style="color: var(--cyan);" class="mt-0.5 shrink-0" />
        <VolumeX v-else :size="20" style="color: var(--mu);" class="mt-0.5 shrink-0" />
        <div>
          <h2 class="text-sm font-extrabold text-white">{{ translate('settings.sounds') }}</h2>
          <p class="text-xs" style="color: var(--mu);">{{ translate('settings.soundsDesc') }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs" @click="handleTestSound">
          {{ translate('settings.testSound') }}
        </button>
        <input
          v-model="settings.levelSoundsEnabled"
          type="checkbox"
          class="toggle toggle-info"
          :aria-label="translate('settings.soundToggleAria')"
        />
      </div>
    </div>

    <!-- Informations légales -->
    <div class="oc-card p-5 grid gap-3">
      <h2 class="text-sm font-extrabold text-white flex items-center gap-2">
        <FileText :size="16" style="color: var(--cyan);" />
        {{ translate('settings.legal') }}
      </h2>
      <div class="grid sm:grid-cols-2 gap-2.5">
        <button type="button" class="oc-btn oc-btn-ghost justify-start text-xs" @click="router.push({ name: 'privacy' })">
          <FileText :size="15" />
          <span>{{ translate('settings.privacy') }}</span>
        </button>
        <button type="button" class="oc-btn oc-btn-ghost justify-start text-xs" @click="router.push({ name: 'dmca' })">
          <ShieldAlert :size="15" />
          <span>{{ translate('settings.dmca') }}</span>
        </button>
      </div>
    </div>

    <!-- Aperçu des pages d'erreur -->
    <div class="oc-card p-5 grid gap-3">
      <h2 class="text-sm font-extrabold text-white flex items-center gap-2">
        <AlertOctagon :size="16" style="color: var(--yel);" />
        {{ translate('settings.errorPages') }}
      </h2>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-404' })">404</button>
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-403' })">403</button>
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-429' })">429</button>
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-500' })">500</button>
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-502' })">502</button>
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-503' })">503</button>
      </div>
    </div>

    <section v-if="auth.isAuthenticated" class="oc-card p-5 grid gap-3 border-2" style="border-color: var(--red);">
      <div class="grid gap-1">
        <h2 class="text-sm font-extrabold text-white">{{ translate('account.dangerZone') }}</h2>
        <p class="text-xs" style="color: var(--mu);">{{ translate('account.deleteDescription') }}</p>
      </div>
      <button
        v-if="!deleteAccountOpen"
        type="button"
        class="oc-btn oc-btn-danger justify-self-start py-2 px-3 text-xs"
        @click="deleteAccountOpen = true"
      >
        {{ translate('account.delete') }}
      </button>
      <form v-else class="grid gap-3" @submit.prevent="handleDeleteAccount">
        <p class="text-xs font-bold" style="color: var(--red);">{{ translate('account.deleteWarning') }}</p>
        <label class="grid gap-1 text-xs font-bold text-white">
          <span>{{ translate('account.confirmLabel', { word: deletionWord }) }}</span>
          <input v-model="deleteConfirmation" type="text" class="oc-input" autocomplete="off" required />
        </label>
        <label v-if="passwordProviderEnabled" class="grid gap-1 text-xs font-bold text-white">
          <span>{{ translate('account.currentPassword') }}</span>
          <input v-model="deletePassword" type="password" class="oc-input" autocomplete="current-password" required />
        </label>
        <p v-else class="text-xs" style="color: var(--mu);">{{ translate('account.googleReauth') }}</p>
        <div class="flex flex-wrap gap-2">
          <button type="submit" class="oc-btn oc-btn-danger py-2 px-3 text-xs" :disabled="!canDeleteAccount || deletingAccount">
            {{ deletingAccount ? translate('common.loading') : translate('account.confirmDelete') }}
          </button>
          <button
            type="button"
            class="oc-btn oc-btn-ghost py-2 px-3 text-xs"
            :disabled="deletingAccount"
            @click="deleteAccountOpen = false; deleteConfirmation = ''; deletePassword = ''"
          >
            {{ translate('common.cancel') }}
          </button>
        </div>
      </form>
    </section>

    <!-- Relancer le Product Tour -->
    <div class="oc-card p-5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-sm font-extrabold text-white">
        <Compass :size="17" style="color: var(--cyan);" />
        <span>{{ translate('tour.restart') }}</span>
      </div>
      <button type="button" class="oc-btn oc-btn-cyan py-2 px-4 text-xs" @click="tour.start(true)">
        {{ translate('common.start') }}
      </button>
    </div>
  </section>
</template>
