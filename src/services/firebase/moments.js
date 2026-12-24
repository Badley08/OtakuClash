import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  Timestamp,
  where,
} from 'firebase/firestore'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { firebaseApp, firestoreDb } from './config.js'

const functions = getFunctions(firebaseApp)

function mapMoment(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    createdAt: data.createdAt?.toMillis?.() || Date.now(),
    expiresAt: data.expiresAt?.toMillis?.() || 0,
  }
}

export async function createMoment(payload) {
  const caption = String(payload.caption || '').trim()
  if (!caption || caption.length > 140) throw new Error('invalid_moment_caption')
  const result = await httpsCallable(functions, 'createMoment')({ caption })
  return result.data.id
}

export async function deleteMomentDoc(momentId) {
  await deleteDoc(doc(firestoreDb, 'stories', momentId))
}

export function subscribeMoments(uid, onMoments, onError) {
  const publicQuery = query(
    collection(firestoreDb, 'stories'),
    where('isPrivate', '==', false),
    where('expiresAt', '>', Timestamp.fromMillis(Date.now()))
  )
  const snapshotsById = new Map()
  const unsubscribers = []
  let expiryTimer = null

  function publishActiveMoments() {
    if (expiryTimer) clearTimeout(expiryTimer)
    const now = Date.now()
    const active = Array.from(snapshotsById.values())
      .filter((moment) => moment.expiresAt > now)
      .sort((a, b) => b.createdAt - a.createdAt)
    onMoments(active)
    const nextExpiry = Math.min(...active.map((moment) => moment.expiresAt))
    if (Number.isFinite(nextExpiry)) {
      expiryTimer = setTimeout(publishActiveMoments, Math.max(0, nextExpiry - now + 10))
    }
  }

  function listenTo(sourceQuery) {
    unsubscribers.push(onSnapshot(
      sourceQuery,
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === 'removed') snapshotsById.delete(change.doc.id)
          else snapshotsById.set(change.doc.id, mapMoment(change.doc))
        }
        publishActiveMoments()
      },
      (error) => {
        if (typeof onError === 'function') onError(error)
      }
    ))
  }

  listenTo(publicQuery)
  if (uid) {
    const ownQuery = query(
      collection(firestoreDb, 'stories'),
      where('authorUid', '==', uid),
      where('expiresAt', '>', Timestamp.fromMillis(Date.now()))
    )
    listenTo(ownQuery)
  }

  return () => {
    if (expiryTimer) clearTimeout(expiryTimer)
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
