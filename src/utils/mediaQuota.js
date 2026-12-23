// Gestion du quota quotidien d'envoi de médias (photos/vidéos) dans les chats : 5 / utilisateur / jour
export const DAILY_CHAT_MEDIA_LIMIT = 5

function getTodayKey() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function storageKey(uid) {
  return `otakuclash_chat_media_quota_${uid || 'anon'}_${getTodayKey()}`
}

export function getDailyMediaCount(uid) {
  try {
    return Number(localStorage.getItem(storageKey(uid))) || 0
  } catch {
    return 0
  }
}

export function canSendChatMedia(uid) {
  return getDailyMediaCount(uid) < DAILY_CHAT_MEDIA_LIMIT
}

export function remainingChatMedia(uid) {
  return Math.max(0, DAILY_CHAT_MEDIA_LIMIT - getDailyMediaCount(uid))
}

export function recordChatMediaSent(uid) {
  try {
    const next = getDailyMediaCount(uid) + 1
    localStorage.setItem(storageKey(uid), String(next))
    return next
  } catch {
    return 0
  }
}
