import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchPublicUsers } from '@/services/firebase/firestore.js'

import { firebaseAuth } from '@/services/firebase/config.js'

const SOCIAL_KEY = 'otakuclash_social_v1'

function loadState() {
  try {
    const raw = localStorage.getItem(SOCIAL_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

// Store social basé uniquement sur les vrais utilisateurs Firestore (aucun faux compte injecté)
export const useSocialStore = defineStore('social', () => {
  const saved = loadState()

  const users = ref([])
  const usersLoaded = ref(false)
  const usersError = ref(false)
  const stories = ref([])
  const followingPseudos = ref(Array.isArray(saved.followingPseudos) ? saved.followingPseudos : [])
  const blockedPseudos = ref(Array.isArray(saved.blockedPseudos) ? saved.blockedPseudos : [])
  const activeStory = ref(null)

  function persist() {
    try {
      localStorage.setItem(
        SOCIAL_KEY,
        JSON.stringify({
          followingPseudos: followingPseudos.value,
          blockedPseudos: blockedPseudos.value,
        })
      )
    } catch {
      // Ignore les erreurs de stockage local
    }
  }

  async function loadRealUsers() {
    usersError.value = false
    try {
      users.value = await fetchPublicUsers(50)
      usersLoaded.value = true
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement utilisateurs :', error)
      users.value = []
      usersError.value = true
      usersLoaded.value = true
    }
  }

  function findUserByPseudo(pseudo) {
    const target = String(pseudo || '').toLowerCase()
    return users.value.find((user) => String(user.pseudo || '').toLowerCase() === target) || null
  }

  function isFollowing(pseudo) {
    return followingPseudos.value.includes(pseudo)
  }

  function isSelf(pseudo, uid = '') {
    const currentUid = firebaseAuth.currentUser?.uid || ''
    if (uid && currentUid && uid === currentUid) return true
    const currentUser = users.value.find((u) => u.uid === currentUid)
    if (currentUser && String(currentUser.pseudo || '').toLowerCase() === String(pseudo || '').toLowerCase()) {
      return true
    }
    return false
  }

  function toggleFollow(pseudo, targetUid = '') {
    // Impossible de s'abonner à soi-même
    if (isSelf(pseudo, targetUid)) return false
    if (isFollowing(pseudo)) {
      followingPseudos.value = followingPseudos.value.filter((item) => item !== pseudo)
      const user = findUserByPseudo(pseudo)
      if (user && user.followers > 0) user.followers -= 1
    } else {
      followingPseudos.value.push(pseudo)
      const user = findUserByPseudo(pseudo)
      if (user) user.followers = (user.followers || 0) + 1
    }
    persist()
    return isFollowing(pseudo)
  }

  function isBlocked(pseudo) {
    return blockedPseudos.value.includes(pseudo)
  }

  function toggleBlock(pseudo, targetUid = '') {
    // Impossible de se bloquer soi-même
    if (isSelf(pseudo, targetUid)) return false
    if (isBlocked(pseudo)) {
      blockedPseudos.value = blockedPseudos.value.filter((item) => item !== pseudo)
    } else {
      blockedPseudos.value.push(pseudo)
      followingPseudos.value = followingPseudos.value.filter((item) => item !== pseudo)
    }
    persist()
    return isBlocked(pseudo)
  }

  function addStory({ pseudo, avatarUrl, isFounder, caption, imageUrl = '' }) {
    stories.value.unshift({
      id: `story-${Date.now()}`,
      pseudo,
      avatarUrl: avatarUrl || '',
      isFounder: Boolean(isFounder),
      caption: caption.trim(),
      imageUrl,
      gradient: 'linear-gradient(135deg, #1F6BFF 0%, #00E5FF 100%)',
      createdAt: Date.now(),
    })
  }

  return {
    users,
    usersLoaded,
    usersError,
    stories,
    followingPseudos,
    blockedPseudos,
    activeStory,
    loadRealUsers,
    findUserByPseudo,
    isSelf,
    isFollowing,
    toggleFollow,
    isBlocked,
    toggleBlock,
    addStory,
  }
})
