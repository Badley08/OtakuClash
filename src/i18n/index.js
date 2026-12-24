import { ref } from 'vue'
import { setupI18n } from '@lingui/core'
import { messages as frMessages } from '@/locales/fr/messages.js'
import { messages as enMessages } from '@/locales/en/messages.js'
import { messages as esMessages } from '@/locales/es/messages.js'

const CATALOGS = {
  fr: frMessages,
  en: enMessages,
  es: esMessages,
}

export const SUPPORTED_UI_LOCALES = [
  { code: 'fr', label: '🇫🇷 Français' },
  { code: 'en', label: '🇬🇧 English' },
  { code: 'es', label: '🇪🇸 Español' },
]

// Détecte automatiquement la langue préférée du navigateur lors de la première visite
export function detectBrowserLocale() {
  if (typeof navigator === 'undefined') return 'fr'
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language || 'fr']

  for (const raw of candidates) {
    const base = String(raw || '').toLowerCase().split('-')[0]
    if (CATALOGS[base]) return base
  }
  return 'en'
}

export const i18n = setupI18n({
  locale: detectBrowserLocale(),
  messages: CATALOGS,
})
const activeUiLocale = ref(i18n.locale)

// Active dynamiquement la langue de l'interface dans Lingui et sur le document HTML
export function setActiveUiLocale(locale) {
  const safeLocale = CATALOGS[locale] ? locale : detectBrowserLocale()
  i18n.activate(safeLocale)
  activeUiLocale.value = safeLocale
  if (typeof document !== 'undefined') {
    document.documentElement.lang = safeLocale
    document.title = i18n._('site.title')
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content', i18n._('site.description'))
  }
  return safeLocale
}

// Helper simple pour récupérer une traduction réactive
export function translate(key, values) {
  const locale = activeUiLocale.value
  return CATALOGS[locale] ? i18n._(key, values) : key
}
