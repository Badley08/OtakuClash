import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { firestoreDb } from './config.js'
import { firebaseApp } from './config.js'

const functions = getFunctions(firebaseApp)

// Récupère les événements communautaires
export async function fetchEvents(maxCount = 30) {
  const q = query(collection(firestoreDb, 'events'), limit(maxCount))
  const snap = await getDocs(q)
  return snap.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
      createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
    }))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
}

export async function createEventDoc(payload) {
  const eventData = { ...payload }
  delete eventData.id
  const ref = await addDoc(collection(firestoreDb, 'events'), {
    ...eventData,
    participants: eventData.creatorUid ? [eventData.creatorUid] : [],
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function toggleEventParticipantDoc(eventId, uid, join) {
  const result = await httpsCallable(functions, 'toggleEventParticipation')({ eventId, join })
  return result.data.joined
}
