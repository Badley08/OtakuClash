// Fonctions utilitaires de formatage des dates, nombres et textes

export function formatRelativeTime(timestamp, locale = 'fr') {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp || Date.now())
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)

  if (diffSeconds < 60) {
    if (locale === 'en') return 'just now'
    if (locale === 'es') return 'ahora'
    return "à l'instant"
  }

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]

  for (const [unit, seconds] of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return rtf.format(-Math.floor(diffSeconds / seconds), unit)
    }
  }
  return rtf.format(0, 'minute')
}

export function formatCompactNumber(value, locale = 'fr') {
  return new Intl.NumberFormat(locale, { notation: 'compact' }).format(Number(value) || 0)
}

export function getInitials(name) {
  const clean = String(name || 'OC').trim()
  const parts = clean.split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}

export function getLanguageLabel(code) {
  const labels = {
    fr: '🇫🇷 Français',
    en: '🇬🇧 English',
    es: '🇪🇸 Español',
    ja: '🇯🇵 日本語',
    de: '🇩🇪 Deutsch',
    pt: '🇵🇹 Português',
  }
  return labels[code] || String(code || '').toUpperCase()
}
