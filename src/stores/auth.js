import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { isFounderEmail, getFounderRoleLabel } from '@/utils/founders.js'
import {
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  subscribeAuthState,
} from '@/services/firebase/auth.js'
import { fetchUserProfile, saveUserProfile } from '@/services/firebase/firestore.js'
import { useSettingsStore } from './settings.js'
import { useXpStore } from './xp.js'

// Store d'authentification (mode invité ouvert par défaut, connexion requise pour interagir)
export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const profile = ref(null)
  const ready = ref(false)
  const modalOpen = ref(false)
  const modalMode = ref('login') // 'login' | 'signup' | 'onboarding'
  const initialized = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value))
  const isFounder = computed(() => isFounderEmail(user.value?.email))
  const founderLabel = computed(() => getFounderRoleLabel(user.value?.email))
  const displayName = computed(() => profile.value?.pseudo || user.value?.displayName || 'Invité')

  function openAuthModal(mode = 'login') {
    modalMode.value = mode
    modalOpen.value = true
  }

  function closeAuthModal() {
    modalOpen.value = false
  }

  async function hydrateProfile(firebaseUser) {
    if (!firebaseUser) {
      profile.value = null
      return
    }
    try {
      const existing = await fetchUserProfile(firebaseUser.uid)
      if (existing) {
        const normalizedPrivate =
          typeof existing.isPrivate === 'boolean'
            ? existing.isPrivate
            : existing.profileMode === 'hikikomori'
        profile.value = {
          ...existing,
          isPrivate: normalizedPrivate,
          pseudoLower: existing.pseudoLower || String(existing.pseudo || '').toLowerCase(),
        }
        // Synchronise les champs manquants des anciens profils pour qu'ils soient trouvables dans la recherche
        if (typeof existing.isPrivate !== 'boolean' || !existing.pseudoLower) {
          saveUserProfile(firebaseUser.uid, {
            isPrivate: normalizedPrivate,
            pseudoLower: profile.value.pseudoLower,
          }).catch((error) => {
            console.error('[OtakuClash] Erreur synchronisation profil :', error)
          })
        }
        const settings = useSettingsStore()
        const xpStore = useXpStore()
        if (existing.uiLocale) settings.setUiLocale(existing.uiLocale)
        if (Array.isArray(existing.contentLanguages)) settings.setContentLanguages(existing.contentLanguages)
        if (existing.profileMode) settings.setProfileMode(existing.profileMode)
        xpStore.setServerXp(existing.xp || 0)
      } else {
        useXpStore().setServerXp(0)
        modalMode.value = 'onboarding'
        modalOpen.value = true
      }
    } catch {
      // Permet de continuer la prévisualisation même si Firestore refuse avant déploiement des règles
      profile.value = {
        pseudo: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Otaku',
        avatarUrl: firebaseUser.photoURL || '',
        bio: '',
        uiLocale: useSettingsStore().uiLocale,
        contentLanguages: useSettingsStore().contentLanguages,
      }
    }
  }

  function init() {
    if (initialized.value) return
    initialized.value = true
    subscribeAuthState(async (firebaseUser) => {
      user.value = firebaseUser
      await hydrateProfile(firebaseUser)
      ready.value = true
    })
  }

  async function signInGoogle() {
    const firebaseUser = await loginWithGoogle()
    user.value = firebaseUser
    await hydrateProfile(firebaseUser)
    if (!profile.value?.pseudo) {
      modalMode.value = 'onboarding'
    } else {
      modalOpen.value = false
    }
  }

  async function signInEmail(email, password) {
    const firebaseUser = await loginWithEmail(email, password)
    user.value = firebaseUser
    await hydrateProfile(firebaseUser)
    modalOpen.value = false
  }

  async function signUpEmail(email, password) {
    const firebaseUser = await registerWithEmail(email, password)
    user.value = firebaseUser
    modalMode.value = 'onboarding'
    modalOpen.value = true
  }

  async function updateProfileMode(mode) {
    const settings = useSettingsStore()
    const isPrivate = mode === 'hikikomori'
    settings.setProfileMode(mode)

    if (profile.value) {
      profile.value = {
        ...profile.value,
        profileMode: mode,
        isPrivate,
      }
    }

    if (user.value?.uid) {
      try {
        await saveUserProfile(user.value.uid, {
          profileMode: mode,
          isPrivate,
        })
      } catch (error) {
        console.error('[OtakuClash] Erreur sauvegarde profileMode :', error)
        throw error
      }
    }
  }

  async function completeOnboarding({ pseudo, avatarUrl, uiLocale, contentLanguages }) {
    const settings = useSettingsStore()
    settings.setUiLocale(uiLocale)
    settings.setContentLanguages(contentLanguages)

    const payload = {
      pseudo,
      pseudoLower: pseudo.toLowerCase(),
      avatarUrl: avatarUrl || user.value?.photoURL || '',
      email: user.value?.email || '',
      uiLocale,
      contentLanguages,
      profileMode: settings.profileMode,
      isPrivate: settings.profileMode === 'hikikomori',
      isFounderClaim: isFounderEmail(user.value?.email),
      onboardingCompleted: true,
    }

    profile.value = { ...profile.value, ...payload }

    if (user.value?.uid) {
      try {
        await saveUserProfile(user.value.uid, payload)
      } catch (error) {
        console.error('[OtakuClash] Erreur onboarding Firestore :', error)
      }
    }
    modalOpen.value = false
  }

  async function signOut() {
    await logoutUser()
    user.value = null
    profile.value = null
  }

  return {
    user,
    profile,
    ready,
    modalOpen,
    modalMode,
    isAuthenticated,
    isFounder,
    founderLabel,
    displayName,
    init,
    openAuthModal,
    closeAuthModal,
    signInGoogle,
    signInEmail,
    signUpEmail,
    completeOnboarding,
    updateProfileMode,
    signOut,
  }
})
