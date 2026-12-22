// Adresses autorisées pour l'affichage du badge Fondateur
// Note : la vérification autoritative côté serveur est définie dans firestore.rules
export const FOUNDER_EMAILS = Object.freeze([
  'karlito2best@gmail.com',
  'karlluberisse1308@gmail.com',
])

// Normalise une adresse email avant comparaison
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

// Vérifie si une adresse correspond à un compte fondateur
export function isFounderEmail(email) {
  if (!email) return false
  return FOUNDER_EMAILS.includes(normalizeEmail(email))
}

// Retourne le libellé de rôle principal associé à un compte
export function getFounderRoleLabel(email) {
  const normalized = normalizeEmail(email)
  if (normalized === 'karlluberisse1308@gmail.com') return 'Fondateur'
  if (normalized === 'karlito2best@gmail.com') return 'Fondateur'
  return ''
}
