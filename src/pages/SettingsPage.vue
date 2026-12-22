<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, Volume2, VolumeX, Globe, FileText, ShieldAlert, AlertOctagon, Compass } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { useTourStore } from '@/stores/tour.js'
import { SUPPORTED_UI_LOCALES, translate } from '@/i18n/index.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { playLevelUpSound } from '@/services/audio/sounds.js'

// Page de paramètres : langue UI, langues de contenu, sons XP et liens légaux/erreurs
const router = useRouter()
const settings = useSettingsStore()
const toast = useToastStore()
const tour = useTourStore()

const CONTENT_LANG_OPTIONS = ['fr', 'en', 'es', 'ja', 'de', 'pt']

function toggleContentLang(code) {
  const updated = settings.toggleContentLanguage(code)
  if (!updated) {
    toast.warning('3 langues de contenu maximum.')
  }
}

function handleTestSound() {
  playLevelUpSound(true)
}
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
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

    <!-- Sons de montée de niveau -->
    <div class="oc-card p-5 flex flex-wrap items-center justify-between gap-4">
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
          aria-label="Activer les sons de montée de niveau"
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
        <button type="button" class="oc-chip" @click="router.push({ name: 'error-502' })">502</button>
      </div>
    </div>

    <!-- Relancer le Product Tour -->
    <div class="oc-card p-5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-sm font-extrabold text-white">
        <Compass :size="17" style="color: var(--cyan);" />
        <span>{{ translate('tour.restart') }}</span>
      </div>
      <button type="button" class="oc-btn oc-btn-cyan py-2 px-4 text-xs" @click="tour.start(true)">
        Démarrer
      </button>
    </div>
  </section>
</template>
