<script setup>
import { computed, ref, watch } from 'vue'
import { X, Mail, Lock, Sparkles, ArrowLeft, ArrowRight, User, Globe, Languages, Upload } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { useTourStore } from '@/stores/tour.js'
import { useFirebaseError } from '@/composables/useFirebaseError.js'
import { SUPPORTED_UI_LOCALES, translate } from '@/i18n/index.js'
import { isValidEmail, isValidPseudo, MAX_CONTENT_LANGUAGES, validateMediaFile } from '@/utils/validation.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import AvatarBadge from '@/components/common/AvatarBadge.vue'

// Modale progressive : une seule étape affichée à la fois (connexion, inscription et onboarding)
const auth = useAuthStore()
const settings = useSettingsStore()
const toast = useToastStore()
const tour = useTourStore()
const { handleAuthError } = useFirebaseError()

// Étapes Auth : 1 = Choix (Google ou Email), 2 = Email, 3 = Mot de passe
const authStep = ref(1)
// Étapes Onboarding : 1 = Pseudo, 2 = Photo de profil, 3 = Langue UI, 4 = Langues de contenu
const onboardingStep = ref(1)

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
      authStep.value = 1
      onboardingStep.value = 1
      selectedUiLang.value = settings.uiLocale
      selectedContentLangs.value = [...settings.contentLanguages]
      pseudo.value = auth.profile?.pseudo || auth.user?.displayName?.replace(/\s+/g, '_') || ''
      avatarUrl.value = auth.profile?.avatarUrl || auth.user?.photoURL || ''
    }
  }
)

watch(
  () => auth.modalMode,
  (mode) => {
    if (mode === 'onboarding') {
      onboardingStep.value = 1
    } else {
      authStep.value = 1
    }
  }
)

const totalSteps = computed(() => (auth.modalMode === 'onboarding' ? 4 : 3))
const currentStepNumber = computed(() =>
  auth.modalMode === 'onboarding' ? onboardingStep.value : authStep.value
)
const progressPercent = computed(() =>
  Math.round((currentStepNumber.value / totalSteps.value) * 100)
)

function goBack() {
  if (auth.modalMode === 'onboarding') {
    if (onboardingStep.value > 1) onboardingStep.value -= 1
  } else {
    if (authStep.value > 1) authStep.value -= 1
  }
}

function toggleLang(code) {
  const index = selectedContentLangs.value.indexOf(code)
  if (index >= 0) {
    selectedContentLangs.value.splice(index, 1)
    return
  }
  if (selectedContentLangs.value.length >= MAX_CONTENT_LANGUAGES) {
    toast.warning(translate('auth.maxContentLanguages'))
    return
  }
  selectedContentLangs.value.push(code)
}

async function handleAvatarUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const check = validateMediaFile(file, 'image')
  if (!check.ok) {
    toast.error(translate('auth.avatarRejected'))
    event.target.value = ''
    return
  }
  busy.value = true
  try {
    const result = await uploadMediaToCloudinary(file, 'image', { maxWidth: 512, maxHeight: 512, quality: 0.84 })
    avatarUrl.value = result.url
    toast.success(translate('auth.photoReady'))
  } catch (error) {
    console.error('[OtakuClash] Erreur upload avatar :', error)
    toast.error(error?.message === 'cloudinary_not_configured'
      ? translate('media.hostingUnavailable')
      : translate('err.502Desc'))
  } finally {
    busy.value = false
  }
}

async function handleGoogle() {
  busy.value = true
  try {
    await auth.signInGoogle()
    if (auth.modalMode !== 'onboarding') {
      toast.success(translate('auth.signInSuccess'))
      tour.start(false)
    }
  } catch (error) {
    handleAuthError(error)
  } finally {
    busy.value = false
  }
}

function nextFromEmail() {
  if (!isValidEmail(email.value)) {
    toast.warning(translate('auth.invalidEmail'))
    return
  }
  authStep.value = 3
}

async function handleEmailSubmit() {
  if (password.value.length < 6) {
    toast.warning(translate('err.authWeakPassword'))
    return
  }

  busy.value = true
  try {
    if (auth.modalMode === 'signup') {
      await auth.signUpEmail(email.value, password.value)
      onboardingStep.value = 1
      toast.success(translate('auth.accountCreated'))
    } else {
      await auth.signInEmail(email.value, password.value)
      toast.success(translate('auth.signInSuccess'))
      tour.start(false)
    }
  } catch (error) {
    handleAuthError(error)
  } finally {
    busy.value = false
  }
}

function nextOnboardingStep() {
  if (onboardingStep.value === 1) {
    if (!isValidPseudo(pseudo.value)) {
      toast.warning(translate('auth.invalidUsername'))
      return
    }
  }
  if (onboardingStep.value === 3) {
    settings.setUiLocale(selectedUiLang.value)
  }
  if (onboardingStep.value < 4) {
    onboardingStep.value += 1
  }
}

async function handleOnboardingFinish() {
  busy.value = true
  try {
    await auth.completeOnboarding({
      pseudo: pseudo.value.trim(),
      avatarUrl: avatarUrl.value.trim(),
      uiLocale: selectedUiLang.value,
      contentLanguages: selectedContentLangs.value,
    })
    toast.success(translate('auth.profileReady'))
    // Lancement automatique du Product Tour après inscription complète
    setTimeout(() => {
      tour.start(true)
    }, 300)
  } catch (error) {
    toast.error(error?.message || translate('auth.profileFailed'))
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
      style="background: rgba(3, 6, 21, 0.84); backdrop-filter: blur(8px);"
      @click.self="auth.closeAuthModal()"
    >
      <div class="oc-card w-full max-w-md max-h-[90vh] overflow-y-auto p-6 grid gap-5 oc-animate-pop">
        <!-- En-tête + bouton retour + fermer -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <button
              v-if="currentStepNumber > 1"
              type="button"
              class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer shrink-0"
              style="background: var(--s2); border: 2px solid var(--bd);"
              :aria-label="translate('common.back')"
              @click="goBack"
            >
              <ArrowLeft :size="16" />
            </button>
            <div class="min-w-0">
              <h2 class="text-lg font-extrabold text-white truncate">
                <span v-if="auth.modalMode === 'onboarding'">{{ translate('auth.titleOnboarding') }}</span>
                <span v-else-if="auth.modalMode === 'signup'">{{ translate('auth.titleSignup') }}</span>
                <span v-else>{{ translate('auth.titleLogin') }}</span>
              </h2>
              <p class="text-[11px] font-bold" style="color: var(--cyan);">
                        {{ translate('auth.step', { current: currentStepNumber, total: totalSteps }) }}
              </p>
            </div>
          </div>

          <button
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer shrink-0"
            style="background: var(--s2); border: 2px solid var(--bd);"
            :aria-label="translate('common.close')"
            @click="auth.closeAuthModal()"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Barre de progression douce -->
        <div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--s2);">
          <div
            class="h-full rounded-full transition-all duration-300 ease-out"
            :style="{
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, var(--blue), var(--cyan))',
            }"
          ></div>
        </div>

        <!-- PARCOURS CONNEXION / INSCRIPTION ÉTAPE PAR ÉTAPE -->
        <template v-if="auth.modalMode !== 'onboarding'">
          <!-- Étape 1 : Choix de la méthode -->
          <div v-if="authStep === 1" class="grid gap-3 oc-animate-in">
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
              <span>{{ translate('common.or') }}</span>
              <span class="h-px flex-1" style="background: var(--bd);"></span>
            </div>

            <button
              type="button"
              class="oc-btn oc-btn-ghost w-full"
              @click="authStep = 2"
            >
              <Mail :size="17" />
              <span>{{ translate('auth.continueWithEmail') }}</span>
            </button>

            <p class="text-center text-xs font-semibold pt-2" style="color: var(--mu);">
              <template v-if="auth.modalMode === 'login'">
                {{ translate('auth.noAccount') }}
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
                {{ translate('auth.alreadyRegistered') }}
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
          </div>

          <!-- Étape 2 : Email uniquement -->
          <form v-else-if="authStep === 2" class="grid gap-4 oc-animate-in" @submit.prevent="nextFromEmail">
            <label class="grid gap-2 text-sm font-bold text-white">
              <span class="flex items-center gap-2">
                <Mail :size="16" style="color: var(--cyan);" />
                {{ translate('auth.email') }}
              </span>
              <input
                v-model="email"
                type="email"
                class="oc-input"
                :placeholder="translate('auth.emailPlaceholder')"
                required
                autofocus
                autocomplete="email"
              />
            </label>

            <button type="submit" class="oc-btn oc-btn-cyan w-full">
              <span>{{ translate('common.continue') }}</span>
              <ArrowRight :size="16" />
            </button>
          </form>

          <!-- Étape 3 : Mot de passe uniquement -->
          <form v-else class="grid gap-4 oc-animate-in" @submit.prevent="handleEmailSubmit">
            <p class="text-xs font-semibold px-3 py-2 rounded-xl" style="background: var(--s2); color: var(--mu);">
              {{ translate('auth.accountLabel') }} <span class="text-white font-bold">{{ email }}</span>
            </p>

            <label class="grid gap-2 text-sm font-bold text-white">
              <span class="flex items-center gap-2">
                <Lock :size="16" style="color: var(--cyan);" />
                {{ translate('auth.password') }}
              </span>
              <input
                v-model="password"
                type="password"
                class="oc-input"
                :placeholder="translate('auth.passwordHint')"
                required
                autofocus
                autocomplete="current-password"
              />
            </label>

            <button type="submit" class="oc-btn oc-btn-cyan w-full" :disabled="busy">
              {{ auth.modalMode === 'signup' ? translate('common.signup') : translate('common.login') }}
            </button>
          </form>
        </template>

        <!-- PARCOURS ONBOARDING ÉTAPE PAR ÉTAPE -->
        <template v-else>
          <!-- Étape 1 : Pseudo -->
          <form v-if="onboardingStep === 1" class="grid gap-4 oc-animate-in" @submit.prevent="nextOnboardingStep">
            <label class="grid gap-2 text-sm font-bold text-white">
              <span class="flex items-center gap-2">
                <User :size="16" style="color: var(--cyan);" />
                {{ translate('auth.chooseUsername') }}
              </span>
              <input
                v-model="pseudo"
                type="text"
                class="oc-input"
                :placeholder="translate('auth.usernameExample')"
                required
                autofocus
              />
            </label>
            <p class="text-xs" style="color: var(--mu);">
              {{ translate('auth.usernameHint') }}
            </p>
            <button type="submit" class="oc-btn oc-btn-cyan w-full">
              <span>{{ translate('common.continue') }}</span>
              <ArrowRight :size="16" />
            </button>
          </form>

          <!-- Étape 2 : Photo de profil (compression + upload direct Cloudinary) -->
          <form v-else-if="onboardingStep === 2" class="grid gap-4 oc-animate-in" @submit.prevent="nextOnboardingStep">
            <div class="flex flex-col items-center gap-3 py-2">
              <AvatarBadge :name="pseudo || 'Otaku'" :src="avatarUrl" :size="84" />
              <p class="text-xs font-semibold text-center" style="color: var(--mu);">
                {{ translate('auth.avatarIntro') }}
              </p>

              <label class="oc-btn oc-btn-ghost text-xs cursor-pointer">
                <Upload :size="15" />
                <span>{{ busy ? translate('ig.compressing') : translate('ig.uploadPhoto') }}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  class="hidden"
                  :disabled="busy"
                  @change="handleAvatarUpload"
                />
              </label>
            </div>

            <button type="submit" class="oc-btn oc-btn-cyan w-full" :disabled="busy">
              <span>{{ translate('common.continue') }}</span>
              <ArrowRight :size="16" />
            </button>
          </form>

          <!-- Étape 3 : Langue de l'interface -->
          <div v-else-if="onboardingStep === 3" class="grid gap-4 oc-animate-in">
            <div class="grid gap-2">
              <span class="flex items-center gap-2 text-sm font-bold text-white">
                <Globe :size="16" style="color: var(--cyan);" />
                {{ translate('auth.uiLang') }}
              </span>
              <div class="grid gap-2">
                <button
                  v-for="loc in SUPPORTED_UI_LOCALES"
                  :key="loc.code"
                  type="button"
                  class="w-full text-left px-4 py-3 rounded-xl border-2 font-bold text-sm cursor-pointer transition"
                  :style="
                    selectedUiLang === loc.code
                      ? 'background: var(--s2); border-color: var(--cyan); color: var(--cyan);'
                      : 'background: var(--bg); border-color: var(--bd); color: var(--tx);'
                  "
                  @click="selectedUiLang = loc.code; settings.setUiLocale(loc.code)"
                >
                  {{ loc.label }}
                </button>
              </div>
            </div>

            <button type="button" class="oc-btn oc-btn-cyan w-full" @click="nextOnboardingStep">
              <span>{{ translate('common.continue') }}</span>
              <ArrowRight :size="16" />
            </button>
          </div>

          <!-- Étape 4 : Langues de contenu -->
          <div v-else class="grid gap-4 oc-animate-in">
            <div class="grid gap-2">
              <span class="flex items-center gap-2 text-sm font-bold text-white">
                <Languages :size="16" style="color: var(--cyan);" />
                {{ translate('auth.contentLangs') }}
              </span>
              <p class="text-xs" style="color: var(--mu);">
                {{ translate('auth.contentLangsHint') }}
              </p>
              <div class="flex flex-wrap gap-2 pt-1">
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

            <button type="button" class="oc-btn oc-btn-cyan w-full" :disabled="busy" @click="handleOnboardingFinish">
              <span>{{ translate('auth.finishOnboarding') }}</span>
            </button>
          </div>
        </template>
      </div>
    </div>
  </Transition>
</template>
