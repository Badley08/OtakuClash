// Quota quotidien local pour les récompenses XP de bibliothèque (10/jour max, Docs/OtakuClash.md)
const MAX_DAILY_LIBRARY_XP_ACTIONS = 10

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function keyFor(uid, action) {
  return `otakuclash_lib_xp_${uid || 'anon'}_${action}_${todayKey()}`
}

export function canEarnLibraryXp(uid, action = 'progress') {
  try {
    const count = Number(localStorage.getItem(keyFor(uid, action))) || 0
    return count < MAX_DAILY_LIBRARY_XP_ACTIONS
  } catch {
    return false
  }
}

export function recordLibraryXpAction(uid, action = 'progress') {
  try {
    const next = (Number(localStorage.getItem(keyFor(uid, action))) || 0) + 1
    localStorage.setItem(keyFor(uid, action), String(next))
  } catch {
    // Ignore les erreurs de stockage local
  }
}
