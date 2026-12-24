import {
  addDoc,
  collection,
  documentId,
  getDocs,
  doc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  writeBatch,
  updateDoc,
  where,
  onSnapshot,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

const BROADCAST_PAGE_SIZE = 450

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

export function subscribeUserNotifications(uid, onChange, onError, maxCount = 50) {
  const notificationsQuery = query(
    collection(firestoreDb, 'notifications'),
    where('recipientUid', '==', uid),
    limit(maxCount)
  )
  return onSnapshot(
    notificationsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({
          id: item.id,
          ...item.data(),
          createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
        }))
        .sort((a, b) => b.createdAt - a.createdAt)
      onChange(items)
    },
    onError
  )
}

// Marque une notification comme lue
export async function markNotificationRead(notifId) {
  await updateDoc(doc(firestoreDb, 'notifications', notifId), {
    read: true,
  })
}

export async function markNotificationsRead(notifIds) {
  for (let start = 0; start < notifIds.length; start += BROADCAST_PAGE_SIZE) {
    const batch = writeBatch(firestoreDb)
    for (const id of notifIds.slice(start, start + BROADCAST_PAGE_SIZE)) {
      batch.update(doc(firestoreDb, 'notifications', id), { read: true })
    }
    await batch.commit()
  }
}

export async function deleteNotifications(notifIds) {
  for (let start = 0; start < notifIds.length; start += BROADCAST_PAGE_SIZE) {
    const batch = writeBatch(firestoreDb)
    for (const id of notifIds.slice(start, start + BROADCAST_PAGE_SIZE)) {
      batch.delete(doc(firestoreDb, 'notifications', id))
    }
    await batch.commit()
  }
}

export async function broadcastSystemNotification({ senderUid, title, message, type }) {
  const cleanTitle = String(title || '').trim()
  const cleanMessage = String(message || '').trim()
  if (!senderUid || !cleanTitle || !cleanMessage || cleanTitle.length > 100 || cleanMessage.length > 1000) {
    throw new Error('invalid_notification')
  }
  if (!['announcement', 'update', 'alert', 'ban', 'maintenance'].includes(type)) {
    throw new Error('invalid_notification_type')
  }

  let cursor = null
  let recipientCount = 0
  while (true) {
    const usersQuery = query(
      collection(firestoreDb, 'users'),
      orderBy(documentId()),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(BROADCAST_PAGE_SIZE)
    )
    const users = await getDocs(usersQuery)
    if (users.empty) break

    const batch = writeBatch(firestoreDb)
    for (const user of users.docs) {
      const notificationRef = doc(collection(firestoreDb, 'notifications'))
      batch.set(notificationRef, {
        recipientUid: user.id,
        senderUid,
        title: cleanTitle,
        message: cleanMessage,
        type,
        read: false,
        createdAt: serverTimestamp(),
      })
    }
    await batch.commit()
    recipientCount += users.size
    cursor = users.docs[users.docs.length - 1]
    if (users.size < BROADCAST_PAGE_SIZE) break
  }
  return recipientCount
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
