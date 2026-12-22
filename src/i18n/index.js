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
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
]

export const i18n = setupI18n({
  locale: 'fr',
  messages: CATALOGS,
})

// Active dynamiquement la langue de l'interface dans Lingui et sur le document HTML
export function setActiveUiLocale(locale) {
  const safeLocale = CATALOGS[locale] ? locale : 'fr'
  i18n.activate(safeLocale)
  if (typeof document !== 'undefined') {
    document.documentElement.lang = safeLocale
  }
  return safeLocale
}

// Helper simple pour récupérer une traduction réactive
export function translate(key) {
  return i18n._(key)
}
