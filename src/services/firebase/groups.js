import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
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

// Envoie un message texte ou média (photo/vidéo) avec réponse éventuelle
export async function sendGroupMessageDoc(groupId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'groups', groupId, 'messages'), {
    ...payload,
    retracted: false,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Annule l'envoi d'un message pour tous (< 15s)
export async function retractGroupMessageDoc(groupId, messageId) {
  await updateDoc(doc(firestoreDb, 'groups', groupId, 'messages', messageId), {
    retracted: true,
    text: '',
    mediaUrl: '',
    mediaType: '',
  })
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

// Ajoute un membre au groupe
export async function addGroupMember(groupId, member) {
  await updateDoc(doc(firestoreDb, 'groups', groupId), {
    memberUids: arrayUnion(member.uid),
    members: arrayUnion({
      uid: member.uid,
      pseudo: member.pseudo,
      avatarUrl: member.avatarUrl || '',
    }),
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
