import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { firebaseApp, firestoreDb } from './config.js'

const functions = getFunctions(firebaseApp)

async function callModerationFunction(name, data) {
  const result = await httpsCallable(functions, name)(data)
  return result.data
}

export async function clearGroupMessages(groupId) {
  return callModerationFunction('clearGroupMessages', { groupId })
}

export async function addGroupMember(groupId, targetUid) {
  return callModerationFunction('addGroupMember', { groupId, targetUid })
}

export async function joinGroup(groupId, code = '') {
  return callModerationFunction('joinGroup', { groupId, code })
}

export async function requestGroupAccess(groupId, targetUid = '') {
  return callModerationFunction('requestGroupAccess', { groupId, targetUid })
}

export async function reviewGroupAccessRequest(groupId, targetUid, decision) {
  return callModerationFunction('reviewGroupAccessRequest', { groupId, targetUid, decision })
}

export async function muteGroupMember(groupId, targetUid, durationMinutes) {
  return callModerationFunction('muteGroupMember', { groupId, targetUid, durationMinutes })
}

export async function unmuteGroupMember(groupId, targetUid) {
  return callModerationFunction('unmuteGroupMember', { groupId, targetUid })
}

export async function leaveGroup(groupId) {
  return callModerationFunction('leaveGroup', { groupId })
}

export async function banGroupMember(groupId, targetUid, reason = '') {
  return callModerationFunction('banGroupMember', { groupId, targetUid, reason })
}

export async function unbanGroupMember(groupId, targetUid) {
  return callModerationFunction('unbanGroupMember', { groupId, targetUid })
}

export async function fetchGroupBans(groupId) {
  const snapshot = await getDocs(collection(firestoreDb, 'groups', groupId, 'banned'))
  return snapshot.docs.map((item) => ({
    uid: item.id,
    ...item.data(),
    bannedAt: item.data().bannedAt?.toMillis?.() || Date.now(),
  }))
}

export async function isGroupMemberBanned(groupId, uid) {
  const snapshot = await getDoc(doc(firestoreDb, 'groups', groupId, 'banned', uid))
  return snapshot.exists()
}

export async function banCommunityUser(targetUid, reason = '') {
  return callModerationFunction('banCommunityUser', { targetUid, reason })
}

export async function unbanCommunityUser(targetUid) {
  return callModerationFunction('unbanCommunityUser', { targetUid })
}

export async function fetchCommunityBans() {
  const snapshot = await getDocs(query(
    collection(firestoreDb, 'community_bans'),
    orderBy('bannedAt', 'desc'),
    limit(100)
  ))
  return snapshot.docs.map((item) => ({
    uid: item.id,
    ...item.data(),
    bannedAt: item.data().bannedAt?.toMillis?.() || Date.now(),
  }))
}
