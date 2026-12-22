import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Récupère le profil Firestore d'un utilisateur
export async function fetchUserProfile(uid) {
  const snap = await getDoc(doc(firestoreDb, 'users', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Crée ou met à jour le profil utilisateur
export async function saveUserProfile(uid, payload) {
  const ref = doc(firestoreDb, 'users', uid)
  await setDoc(
    ref,
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
}

// Récupère les publications récentes avec pagination légère
export async function fetchRecentPosts(maxCount = 20) {
  const q = query(
    collection(firestoreDb, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  )
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
}

// Publie un nouveau contenu dans Firestore
export async function createFirestorePost(payload) {
  const ref = await addDoc(collection(firestoreDb, 'posts'), {
    ...payload,
    createdAt: serverTimestamp(),
  })
  return ref.id
}
