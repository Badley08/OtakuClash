import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Récupère les notifications d'un utilisateur connecté (tri côté client sans index composite requis)
export async function fetchUserNotifications(uid, maxCount = 30) {
  const q = query(
    collection(firestoreDb, 'notifications'),
    where('recipientUid', '==', uid),
    limit(maxCount)
  )
  const snap = await getDocs(q)
  return snap.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
      createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
    }))
    .sort((a, b) => b.createdAt - a.createdAt)
}

// Marque une notification comme lue
export async function markNotificationRead(notifId) {
  await updateDoc(doc(firestoreDb, 'notifications', notifId), {
    read: true,
  })
}

// Crée une notification dans Firestore
export async function createNotification(payload) {
  const ref = await addDoc(collection(firestoreDb, 'notifications'), {
    ...payload,
    read: false,
    createdAt: serverTimestamp(),
  })
  return ref.id
}
