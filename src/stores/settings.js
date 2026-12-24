import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { detectBrowserLocale, setActiveUiLocale } from '@/i18n/index.js'
import { MAX_CONTENT_LANGUAGES } from '@/utils/validation.js'

const STORAGE_KEY = 'otakuclash_settings_v1'
const THEMES = ['cyan', 'violet', 'sakura', 'sunset', 'ocean']

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

// Store des préférences utilisateur (langue UI, langues de contenu, sons, mode de profil)
export const useSettingsStore = defineStore('settings', () => {
  const saved = loadSavedSettings()

  const uiLocale = ref(saved.uiLocale || detectBrowserLocale())
  const contentLanguages = ref(Array.isArray(saved.contentLanguages) ? saved.contentLanguages.slice(0, MAX_CONTENT_LANGUAGES) : [])
  const levelSoundsEnabled = ref(saved.levelSoundsEnabled !== false)
  const profileMode = ref(saved.profileMode || 'standard')
  const theme = ref(THEMES.includes(saved.theme) ? saved.theme : 'cyan')
  const showTipsAlways = ref(saved.showTipsAlways === true)

  setActiveUiLocale(uiLocale.value)
  applyProfileMode(profileMode.value)
  applyTheme(theme.value)

  function applyProfileMode(mode) {
    if (typeof document === 'undefined') return
    if (mode === 'yandere' || mode === 'hikikomori') {
      document.documentElement.setAttribute('data-profile-mode', mode)
    } else {
      document.documentElement.removeAttribute('data-profile-mode')
    }
  }

  function applyTheme(value) {
    if (typeof document === 'undefined') return
    if (value === 'cyan') {
      document.documentElement.removeAttribute('data-theme')
    } else if (THEMES.includes(value)) {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

  function setUiLocale(locale) {
    uiLocale.value = setActiveUiLocale(locale)
  }

  function toggleContentLanguage(code) {
    const current = [...contentLanguages.value]
    const index = current.indexOf(code)
    if (index >= 0) {
      current.splice(index, 1)
      contentLanguages.value = current
      return true
    }
    if (current.length >= MAX_CONTENT_LANGUAGES) {
      return false
    }
    current.push(code)
    contentLanguages.value = current
    return true
  }

  function setContentLanguages(codes) {
    contentLanguages.value = Array.from(new Set(codes)).slice(0, MAX_CONTENT_LANGUAGES)
  }

  function setProfileMode(mode) {
    profileMode.value = mode
    applyProfileMode(mode)
  }

  function setTheme(value) {
    if (!THEMES.includes(value)) return
    theme.value = value
    applyTheme(value)
  }

  watch(
    [uiLocale, contentLanguages, levelSoundsEnabled, profileMode, theme, showTipsAlways],
    () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            uiLocale: uiLocale.value,
            contentLanguages: contentLanguages.value,
            levelSoundsEnabled: levelSoundsEnabled.value,
            profileMode: profileMode.value,
            theme: theme.value,
            showTipsAlways: showTipsAlways.value,
          })
        )
      } catch {
        // Ignore si le stockage local est indisponible
      }
    },
    { deep: true }
  )

  return {
    uiLocale,
    contentLanguages,
    levelSoundsEnabled,
    profileMode,
    theme,
    showTipsAlways,
    setUiLocale,
    toggleContentLanguage,
    setContentLanguages,
    setProfileMode,
    setTheme,
    setShowTipsAlways(value) {
      showTipsAlways.value = Boolean(value)
    },
  }
})
