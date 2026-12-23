import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Récupère les discussions récentes des forums
export async function fetchForumTopics(maxCount = 30) {
  const q = query(
    collection(firestoreDb, 'forums'),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  )
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
    createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
    replies: [],
  }))
}

// Crée un nouveau sujet dans les forums
export async function createForumTopic(payload) {
  const ref = await addDoc(collection(firestoreDb, 'forums'), {
    ...payload,
    repliesCount: 0,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Récupère les réponses d'un sujet
export async function fetchForumReplies(topicId) {
  const q = query(
    collection(firestoreDb, 'forums', topicId, 'replies'),
    orderBy('createdAt', 'asc'),
    limit(50)
  )
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
    createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
  }))
}

// Ajoute une réponse à un sujet
export async function addForumReply(topicId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'forums', topicId, 'replies'), {
    ...payload,
    createdAt: serverTimestamp(),
  })
  return ref.id
}
