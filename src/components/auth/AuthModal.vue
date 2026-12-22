<script setup>
import { ref, watch } from 'vue'
import { X, Mail, Lock, Sparkles } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { SUPPORTED_UI_LOCALES, translate } from '@/i18n/index.js'
import { isValidEmail, isValidPseudo, MAX_CONTENT_LANGUAGES } from '@/utils/validation.js'
import { getLanguageLabel } from '@/utils/formatters.js'

// Modale d'authentification (Email + Google) suivie de l'onboarding complet
const auth = useAuthStore()
const settings = useSettingsStore()
const toast = useToastStore()

const email = ref('')
const password = ref('')
const pseudo = ref('')
const avatarUrl = ref('')
const selectedUiLang = ref(settings.uiLocale)
const selectedContentLangs = ref([...settings.contentLanguages])
const busy = ref(false)

const CONTENT_LANG_OPTIONS = ['fr', 'en', 'es', 'ja', 'de', 'pt']

watch(
  () => auth.modalOpen,
  (isOpen) => {
    if (isOpen) {
      selectedUiLang.value = settings.uiLocale
      selectedContentLangs.value = [...settings.contentLanguages]
      pseudo.value = auth.profile?.pseudo || auth.user?.displayName?.replace(/\s+/g, '_') || ''
      avatarUrl.value = auth.profile?.avatarUrl || auth.user?.photoURL || ''
    }
  }
)

function toggleLang(code) {
  const index = selectedContentLangs.value.indexOf(code)
  if (index >= 0) {
    selectedContentLangs.value.splice(index, 1)
    return
  }
  if (selectedContentLangs.value.length >= MAX_CONTENT_LANGUAGES) {
    toast.warning('3 langues de contenu maximum.')
    return
  }
  selectedContentLangs.value.push(code)
}

async function handleGoogle() {
  busy.value = true
  try {
    await auth.signInGoogle()
    if (auth.modalMode !== 'onboarding') {
      toast.success('Connexion réussie.')
    }
  } catch (error) {
    toast.error(error?.message || 'Connexion Google impossible.')
  } finally {
    busy.value = false
  }
}

async function handleEmailSubmit() {
  if (!isValidEmail(email.value)) {
    toast.warning('Adresse email invalide.')
    return
  }
  if (password.value.length < 6) {
    toast.warning('Le mot de passe doit contenir au moins 6 caractères.')
    return
  }

  busy.value = true
  try {
    if (auth.modalMode === 'signup') {
      await auth.signUpEmail(email.value, password.value)
      toast.success('Compte créé. Personnalise ton profil.')
    } else {
      await auth.signInEmail(email.value, password.value)
      toast.success('Connexion réussie.')
    }
  } catch (error) {
    toast.error(error?.message || 'Authentification impossible.')
  } finally {
    busy.value = false
  }
}

async function handleOnboardingSubmit() {
  if (!isValidPseudo(pseudo.value)) {
    toast.warning('Pseudo invalide (3 à 24 caractères : lettres, chiffres, _, ., -).')
    return
  }
  busy.value = true
  try {
    await auth.completeOnboarding({
      pseudo: pseudo.value.trim(),
      avatarUrl: avatarUrl.value.trim(),
      uiLocale: selectedUiLang.value,
      contentLanguages: selectedContentLangs.value,
    })
    toast.success('Profil prêt ! Bienvenue sur OtakuClash.')
  } catch (error) {
    toast.error(error?.message || 'Impossible de finaliser le profil.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Transition name="oc-modal">
    <div
      v-if="auth.modalOpen"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
      @click.self="auth.closeAuthModal()"
    >
      <div class="oc-card w-full max-w-md max-h-[90vh] overflow-y-auto p-6 grid gap-5 oc-animate-pop">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-xl font-extrabold text-white">
            <span v-if="auth.modalMode === 'onboarding'">{{ translate('auth.titleOnboarding') }}</span>
            <span v-else-if="auth.modalMode === 'signup'">{{ translate('auth.titleSignup') }}</span>
            <span v-else>{{ translate('auth.titleLogin') }}</span>
          </h2>
          <button
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer"
            style="background: var(--s2); border: 2px solid var(--bd);"
            @click="auth.closeAuthModal()"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Étape 1 : Connexion ou inscription -->
        <template v-if="auth.modalMode !== 'onboarding'">
          <button
            type="button"
            class="oc-btn oc-btn-cyan w-full"
            :disabled="busy"
            @click="handleGoogle"
          >
            <Sparkles :size="17" />
            <span>{{ translate('auth.google') }}</span>
          </button>

          <div class="flex items-center gap-3 text-xs font-bold uppercase" style="color: var(--mu);">
            <span class="h-px flex-1" style="background: var(--bd);"></span>
            <span>ou</span>
            <span class="h-px flex-1" style="background: var(--bd);"></span>
          </div>

          <form class="grid gap-3" @submit.prevent="handleEmailSubmit">
            <label class="grid gap-1.5 text-xs font-bold" style="color: var(--mu);">
              <span class="flex items-center gap-1.5"><Mail :size="13" /> {{ translate('auth.email') }}</span>
              <input v-model="email" type="email" class="oc-input" required autocomplete="email" />
            </label>

            <label class="grid gap-1.5 text-xs font-bold" style="color: var(--mu);">
              <span class="flex items-center gap-1.5"><Lock :size="13" /> {{ translate('auth.password') }}</span>
              <input v-model="password" type="password" class="oc-input" required autocomplete="current-password" />
            </label>

            <button type="submit" class="oc-btn w-full mt-1" :disabled="busy">
              {{ auth.modalMode === 'signup' ? translate('common.signup') : translate('common.login') }}
            </button>
          </form>

          <p class="text-center text-xs font-semibold" style="color: var(--mu);">
            <template v-if="auth.modalMode === 'login'">
              Pas encore de compte ?
              <button
                type="button"
                class="font-extrabold underline cursor-pointer ml-1"
                style="color: var(--cyan);"
                @click="auth.modalMode = 'signup'"
              >
                {{ translate('common.signup') }}
              </button>
            </template>
            <template v-else>
              Déjà inscrit ?
              <button
                type="button"
                class="font-extrabold underline cursor-pointer ml-1"
                style="color: var(--cyan);"
                @click="auth.modalMode = 'login'"
              >
                {{ translate('common.login') }}
              </button>
            </template>
          </p>
        </template>

        <!-- Étape 2 : Onboarding (pseudo, photo, langue UI, langues de contenu) -->
        <form v-else class="grid gap-4" @submit.prevent="handleOnboardingSubmit">
          <label class="grid gap-1.5 text-xs font-bold" style="color: var(--mu);">
            <span>{{ translate('auth.pseudo') }}</span>
            <input v-model="pseudo" type="text" class="oc-input" placeholder="Ex: Sora_Otaku" required />
          </label>

          <label class="grid gap-1.5 text-xs font-bold" style="color: var(--mu);">
            <span>{{ translate('auth.avatarUrl') }}</span>
            <input v-model="avatarUrl" type="url" class="oc-input" placeholder="https://..." />
          </label>

          <label class="grid gap-1.5 text-xs font-bold" style="color: var(--mu);">
            <span>{{ translate('auth.uiLang') }}</span>
            <select v-model="selectedUiLang" class="oc-input">
              <option v-for="loc in SUPPORTED_UI_LOCALES" :key="loc.code" :value="loc.code">
                {{ loc.label }}
              </option>
            </select>
          </label>

          <div class="grid gap-2">
            <span class="text-xs font-bold" style="color: var(--mu);">
              {{ translate('auth.contentLangs') }}
            </span>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="code in CONTENT_LANG_OPTIONS"
                :key="code"
                type="button"
                class="oc-chip"
                :class="{ 'oc-chip-active': selectedContentLangs.includes(code) }"
                @click="toggleLang(code)"
              >
                {{ getLanguageLabel(code) }}
              </button>
            </div>
          </div>

          <button type="submit" class="oc-btn oc-btn-cyan w-full" :disabled="busy">
            {{ translate('auth.finishOnboarding') }}
          </button>
        </form>
      </div>
    </div>
  </Transition>
</template>
