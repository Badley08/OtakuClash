import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchPublicUsers } from '@/services/firebase/firestore.js'
import {
  ensureFirestoreFollow,
  fetchFollowState,
  respondToFollowRequest,
  toggleFirestoreFollow,
  watchFollowRequests,
  watchFollowing,
  watchOutgoingFollowRequests,
} from '@/services/firebase/social.js'
import { fetchBlockedUsers, setUserBlocked } from '@/services/firebase/blocks.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { useAuthStore } from './auth.js'

const LEGACY_SOCIAL_KEY = 'otakuclash_social_v1'

export const useSocialStore = defineStore('social', () => {
  const users = ref([])
  const usersLoaded = ref(false)
  const usersError = ref(false)
  const followingUids = ref([])
  const followingPseudos = ref([])
  const followBusyUids = ref([])
  const followRequestStatuses = ref({})
  const incomingFollowRequests = ref([])
  const blockedPseudos = ref([])
  const blockedUids = ref([])
  let stopFollowing = null
  let stopFollowRequests = null
  let stopOutgoingRequests = null
  let legacyMigrationUid = ''

  async function migrateLegacyFollowing(uid) {
    if (!uid || legacyMigrationUid === uid) return
    let legacyPseudos = []
    try {
      const saved = JSON.parse(localStorage.getItem(LEGACY_SOCIAL_KEY) || '{}')
      legacyPseudos = Array.isArray(saved.followingPseudos) ? saved.followingPseudos : []
    } catch (error) {
      console.error('[OtakuClash] Erreur lecture des anciens abonnements :', error)
      return
    }
    if (!legacyPseudos.length) return

    legacyMigrationUid = uid
    try {
      if (!usersLoaded.value) await loadRealUsers()
      let allMigrated = true
      for (const pseudo of legacyPseudos) {
        const target = findUserByPseudo(pseudo)
        if (!target?.uid || target.uid === uid) {
          allMigrated = false
          continue
        }
        const auth = useAuthStore()
        await ensureFirestoreFollow({
          followerUid: uid,
          followerPseudo: auth.profile?.pseudo || firebaseAuth.currentUser?.displayName || '',
          followerAvatarUrl: auth.profile?.avatarUrl || firebaseAuth.currentUser?.photoURL || '',
          targetUid: target.uid,
          targetPseudo: target.pseudo,
          targetAvatarUrl: target.avatarUrl || '',
        })
      }
      if (allMigrated) localStorage.removeItem(LEGACY_SOCIAL_KEY)
      else legacyMigrationUid = ''
    } catch (error) {
      legacyMigrationUid = ''
      console.error('[OtakuClash] Erreur migration des abonnements :', error)
    }
  }

  async function loadRealUsers() {
    usersError.value = false
    usersLoaded.value = false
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

  function syncForUser(uid) {
    stopFollowing?.()
    stopFollowRequests?.()
    stopOutgoingRequests?.()
    stopFollowing = null
    stopFollowRequests = null
    stopOutgoingRequests = null
    followingUids.value = []
    followingPseudos.value = []
    followBusyUids.value = []
    followRequestStatuses.value = {}
    incomingFollowRequests.value = []
    if (!uid) return

    stopFollowing = watchFollowing(
      uid,
      (follows) => {
        followingUids.value = follows.map((follow) => follow.targetUid).filter(Boolean)
        followingPseudos.value = follows.map((follow) => follow.targetPseudo).filter(Boolean)
      },
      (error) => console.error('[OtakuClash] Erreur synchronisation abonnements :', error)
    )
    stopFollowRequests = watchFollowRequests(
      uid,
      (requests) => {
        incomingFollowRequests.value = requests
      },
      (error) => console.error('[OtakuClash] Erreur demandes d’abonnement :', error)
    )
    stopOutgoingRequests = watchOutgoingFollowRequests(
      uid,
      (requests) => {
        const statuses = {}
        for (const request of requests) {
          if (request.targetUid && request.status) statuses[request.targetUid] = request.status
        }
        followRequestStatuses.value = statuses
      },
      (error) => console.error('[OtakuClash] Erreur synchronisation demandes envoyées :', error)
    )
    migrateLegacyFollowing(uid)
  }

  async function loadBlockedUsers(uid) {
    if (!uid) {
      blockedPseudos.value = []
      blockedUids.value = []
      return
    }
    try {
      const blocked = await fetchBlockedUsers(uid)
      blockedPseudos.value = blocked.map((item) => item.pseudo).filter(Boolean)
      blockedUids.value = blocked.map((item) => item.uid)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement des comptes bloqués :', error)
      throw error
    }
  }

  function findUserByPseudo(pseudo) {
    const target = String(pseudo || '').toLowerCase()
    return users.value.find((user) => String(user.pseudo || '').toLowerCase() === target) || null
  }

  function findUserByUid(uid) {
    return users.value.find((user) => user.uid === uid) || null
  }

  function isFollowing(pseudo, targetUid = '') {
    if (targetUid) return followingUids.value.includes(targetUid)
    return followingPseudos.value.some(
      (item) => String(item).toLowerCase() === String(pseudo || '').toLowerCase()
    )
  }

  function getFollowRequestStatus(uid) {
    return followRequestStatuses.value[uid] || ''
  }

  async function refreshFollowState(targetUid) {
    const currentUid = firebaseAuth.currentUser?.uid
    if (!currentUid || !targetUid || currentUid === targetUid) return
    const state = await fetchFollowState(currentUid, targetUid)
    if (state.following) {
      followRequestStatuses.value[targetUid] = ''
      return
    }
    followRequestStatuses.value[targetUid] = state.requestStatus
  }

  function isSelf(pseudo, uid = '') {
    const currentUid = firebaseAuth.currentUser?.uid || ''
    if (uid && currentUid && uid === currentUid) return true
    const currentUser = findUserByUid(currentUid)
    return Boolean(
      currentUser
      && String(currentUser.pseudo || '').toLowerCase() === String(pseudo || '').toLowerCase()
    )
  }

  async function toggleFollow(pseudo, targetUid = '') {
    const currentUser = firebaseAuth.currentUser
    const auth = useAuthStore()
    const target = targetUid ? findUserByUid(targetUid) : findUserByPseudo(pseudo)
    const resolvedTargetUid = targetUid || target?.uid
    if (!currentUser || !resolvedTargetUid) throw new Error('authentication_required')
    if (isSelf(pseudo, resolvedTargetUid)) return 'self'
    if (followBusyUids.value.includes(resolvedTargetUid)) return 'busy'
    followBusyUids.value.push(resolvedTargetUid)
    try {
      const result = await toggleFirestoreFollow({
        followerUid: currentUser.uid,
        followerPseudo: auth.profile?.pseudo || currentUser.displayName || '',
        followerAvatarUrl: auth.profile?.avatarUrl || currentUser.photoURL || '',
        targetUid: resolvedTargetUid,
        targetPseudo: target?.pseudo || pseudo,
        targetAvatarUrl: target?.avatarUrl || '',
      })

      if (result === 'requested') followRequestStatuses.value[resolvedTargetUid] = 'pending'
      if (result === 'request_cancelled') followRequestStatuses.value[resolvedTargetUid] = ''
      if (result === 'followed') {
        followRequestStatuses.value[resolvedTargetUid] = ''
        if (!followingUids.value.includes(resolvedTargetUid)) followingUids.value.push(resolvedTargetUid)
        if (!followingPseudos.value.includes(target?.pseudo || pseudo)) {
          followingPseudos.value.push(target?.pseudo || pseudo)
        }
      }
      if (result === 'unfollowed') {
        followingUids.value = followingUids.value.filter((uid) => uid !== resolvedTargetUid)
        followingPseudos.value = followingPseudos.value.filter(
          (item) => String(item).toLowerCase() !== String(target?.pseudo || pseudo).toLowerCase()
        )
      }
      return result
    } finally {
      followBusyUids.value = followBusyUids.value.filter((uid) => uid !== resolvedTargetUid)
    }
  }

  async function respondToRequest(requesterUid, accept) {
    const currentUser = firebaseAuth.currentUser
    if (!currentUser) throw new Error('authentication_required')
    const auth = useAuthStore()
    await respondToFollowRequest(
      currentUser.uid,
      requesterUid,
      accept,
      auth.profile?.pseudo || currentUser.displayName || '',
      auth.profile?.avatarUrl || currentUser.photoURL || ''
    )
  }

  function isBlocked(pseudo, targetUid = '') {
    const uid = targetUid || findUserByPseudo(pseudo)?.uid || ''
    return blockedPseudos.value.includes(pseudo) || Boolean(uid && blockedUids.value.includes(uid))
  }

  async function toggleBlock(pseudo, targetUid = '') {
    if (isSelf(pseudo, targetUid)) return false
    const currentUid = firebaseAuth.currentUser?.uid || ''
    if (!currentUid || !targetUid) {
      throw new Error('Une session et un identifiant utilisateur sont requis pour bloquer ce compte.')
    }
    const wasBlocked = isBlocked(pseudo, targetUid)
    await setUserBlocked(currentUid, targetUid, pseudo, !wasBlocked)
    if (wasBlocked) {
      blockedPseudos.value = blockedPseudos.value.filter((item) => item !== pseudo)
      blockedUids.value = blockedUids.value.filter((item) => item !== targetUid)
    } else {
      if (!blockedPseudos.value.includes(pseudo)) blockedPseudos.value.push(pseudo)
      if (!blockedUids.value.includes(targetUid)) blockedUids.value.push(targetUid)
      if (followingUids.value.includes(targetUid)) {
        await toggleFirestoreFollow({
          followerUid: currentUid,
          followerPseudo: '',
          targetUid,
          targetPseudo: pseudo,
        })
        followingUids.value = followingUids.value.filter((uid) => uid !== targetUid)
        followingPseudos.value = followingPseudos.value.filter((item) => item !== pseudo)
      }
    }
    return !wasBlocked
  }

  return {
    users,
    usersLoaded,
    usersError,
    followingUids,
    followingPseudos,
    followBusyUids,
    followRequestStatuses,
    incomingFollowRequests,
    blockedPseudos,
    blockedUids,
    loadRealUsers,
    syncForUser,
    loadBlockedUsers,
    findUserByPseudo,
    findUserByUid,
    isSelf,
    isFollowing,
    getFollowRequestStatus,
    refreshFollowState,
    toggleFollow,
    respondToRequest,
    isBlocked,
    toggleBlock,
  }
})
