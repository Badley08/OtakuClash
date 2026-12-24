import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Écoute en temps réel des messages d'un groupe via onSnapshot
export function subscribeGroupMessages(groupId, onMessages, onError) {
  const q = query(
    collection(firestoreDb, 'groups', groupId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map((item) => {
        const data = item.data()
        return {
          id: item.id,
          ...data,
          createdAt: data.createdAt?.toMillis?.() || Date.now(),
        }
      })
      onMessages(messages)
    },
    (error) => {
      if (typeof onError === 'function') onError(error)
    }
  )
}

export async function fetchGroupAccessRequests(groupId) {
  const requestQuery = query(
    collection(firestoreDb, 'groups', groupId, 'join_requests'),
    where('status', '==', 'pending')
  )
  const snapshot = await getDocs(requestQuery)
  return snapshot.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
      createdAt: item.data().createdAt?.toMillis?.() || 0,
    }))
    .sort((a, b) => a.createdAt - b.createdAt)
}

export async function fetchGroupMutedMembers(groupId) {
  const snapshot = await getDocs(collection(firestoreDb, 'groups', groupId, 'muted'))
  return snapshot.docs.map((item) => ({
    uid: item.id,
    ...item.data(),
    mutedUntil: item.data().mutedUntil?.toMillis?.() || 0,
  }))
}

export function subscribeGroupMute(groupId, uid, onMute, onError) {
  return onSnapshot(
    doc(firestoreDb, 'groups', groupId, 'muted', uid),
    (snapshot) => {
      const mutedUntil = snapshot.exists() ? snapshot.data().mutedUntil?.toMillis?.() || 0 : 0
      onMute(mutedUntil > Date.now() ? mutedUntil : 0)
    },
    (error) => {
      if (typeof onError === 'function') onError(error)
    }
  )
}

// Envoie un message texte ou média (photo/vidéo) avec réponse éventuelle
export async function sendGroupMessageDoc(groupId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'groups', groupId, 'messages'), {
    ...payload,
    retracted: false,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Retire le contenu d'un message pour tous les membres.
export async function retractGroupMessageDoc(groupId, messageId) {
  await updateDoc(doc(firestoreDb, 'groups', groupId, 'messages', messageId), {
    retracted: true,
    text: '',
    mediaUrl: '',
    mediaType: '',
  })
}

export async function deleteGroupMessageDoc(groupId, messageId) {
  await deleteDoc(doc(firestoreDb, 'groups', groupId, 'messages', messageId))
}

// Épingle ou désépingle un message en haut du groupe
export async function setGroupPinnedMessage(groupId, pinnedMessage) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), {
    pinnedMessage: pinnedMessage || null,
  })
}

// Donne le rôle d'administrateur à un membre
export async function promoteGroupAdmin(groupId, targetUid) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), {
    adminUids: arrayUnion(targetUid),
  })
}

// Retire le rôle d'administrateur à un membre
export async function demoteGroupAdmin(groupId, targetUid) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), {
    adminUids: arrayRemove(targetUid),
  })
}

// Retire un membre non-admin du groupe
export async function removeGroupMemberDoc(groupId, targetUid, updatedMembers) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), {
    memberUids: arrayRemove(targetUid),
    members: updatedMembers,
  })
}

// Met à jour les restrictions (seuls les admins écrivent) et le code d'invitation
export async function updateGroupSettingsDoc(groupId, settings) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), settings)
}

// Met à jour la carte de réactions d'un message (ajout/retrait toggle par UID)
export async function updateGroupMessageReactions(groupId, messageId, reactions) {
  await updateDoc(doc(firestoreDb, 'groups', groupId, 'messages', messageId), {
    reactions,
  })
}
