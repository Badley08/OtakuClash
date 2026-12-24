import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Identifiant déterministe pour une conversation 1-à-1 entre deux comptes
export function buildConversationId(uidA, uidB) {
  return [String(uidA), String(uidB)].sort().join('__')
}

// Récupère les conversations privées d'un utilisateur
export async function fetchUserConversations(uid) {
  const q = query(
    collection(firestoreDb, 'conversations'),
    where('participants', 'array-contains', uid),
    limit(30)
  )
  const snap = await getDocs(q)
  return snap.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
      updatedAt: item.data().updatedAt?.toMillis?.() || Date.now(),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

// Crée ou met à jour l'en-tête d'une conversation privée
export async function ensureConversationDoc(convId, payload) {
  await setDoc(
    doc(firestoreDb, 'conversations', convId),
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
}

// Écoute temps réel des messages privés d'une conversation
export function subscribeDmMessages(convId, onMessages, onError) {
  const q = query(
    collection(firestoreDb, 'conversations', convId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  )
  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
      }))
      onMessages(messages)
    },
    (error) => {
      if (typeof onError === 'function') onError(error)
    }
  )
}

// Envoie un message privé (texte ou média)
export async function sendDmMessageDoc(convId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'conversations', convId, 'messages'), {
    ...payload,
    retracted: false,
    createdAt: serverTimestamp(),
  })
  await setDoc(
    doc(firestoreDb, 'conversations', convId),
    {
      lastMessage: payload.text || (payload.mediaType === 'video' ? 'Vidéo' : 'Photo'),
      lastMessageId: ref.id,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
  return ref.id
}

// Retire le contenu du message pour les deux participants.
export async function retractDmMessageDoc(convId, messageId) {
  const messageRef = doc(firestoreDb, 'conversations', convId, 'messages', messageId)
  const conversationRef = doc(firestoreDb, 'conversations', convId)
  await runTransaction(firestoreDb, async (transaction) => {
    const [messageSnapshot, conversationSnapshot] = await Promise.all([
      transaction.get(messageRef),
      transaction.get(conversationRef),
    ])
    if (!messageSnapshot.exists) throw new Error('message_not_found')
    transaction.update(messageRef, {
      retracted: true,
      text: '',
      mediaUrl: '',
      mediaType: '',
    })
    if (conversationSnapshot.exists && conversationSnapshot.get('lastMessageId') === messageId) {
      transaction.update(conversationRef, {
        lastMessage: '',
        lastMessageId: '',
        updatedAt: serverTimestamp(),
      })
    }
  })
}

export async function deleteDmMessageDoc(convId, messageId) {
  const messageRef = doc(firestoreDb, 'conversations', convId, 'messages', messageId)
  const conversationRef = doc(firestoreDb, 'conversations', convId)
  await runTransaction(firestoreDb, async (transaction) => {
    const [messageSnapshot, conversationSnapshot] = await Promise.all([
      transaction.get(messageRef),
      transaction.get(conversationRef),
    ])
    if (!messageSnapshot.exists) return
    transaction.delete(messageRef)
    if (conversationSnapshot.exists && conversationSnapshot.get('lastMessageId') === messageId) {
      transaction.update(conversationRef, {
        lastMessage: '',
        lastMessageId: '',
        updatedAt: serverTimestamp(),
      })
    }
  })
}
