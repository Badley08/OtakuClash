import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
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

// Récupère les profils publics réels depuis Firestore (filtre isPrivate == false requis par les règles)
export async function fetchPublicUsers(maxCount = 50) {
  const q = query(
    collection(firestoreDb, 'users'),
    where('isPrivate', '==', false),
    limit(maxCount)
  )
  const snap = await getDocs(q)
  return snap.docs
    .map((item) => ({ uid: item.id, ...item.data() }))
    .filter((user) => user.pseudo)
}

// Récupère les publications publiques récentes (tri côté client pour éviter un index composite bloquant)
export async function fetchRecentPosts(maxCount = 25) {
  const q = query(
    collection(firestoreDb, 'posts'),
    where('isPrivate', '==', false),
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

// Publie un nouveau contenu dans Firestore
export async function createFirestorePost(payload) {
  const ref = await addDoc(collection(firestoreDb, 'posts'), {
    ...payload,
    isPrivate: Boolean(payload.isPrivate),
    likes: 0,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Met à jour un like utilisateur dans la sous-collection likes
export async function setPostLike(postId, uid, liked) {
  const ref = doc(firestoreDb, 'posts', postId, 'likes', uid)
  await setDoc(ref, { liked: Boolean(liked), updatedAt: serverTimestamp() })
}

// Ajoute un commentaire dans la sous-collection comments
export async function addPostComment(postId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'posts', postId, 'comments'), {
    ...payload,
    likes: 0,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Récupère les groupes communautaires réels
export async function fetchGroups(maxCount = 30) {
  const q = query(collection(firestoreDb, 'groups'), limit(maxCount))
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
    messages: [],
  }))
}

// Crée un groupe réel dans Firestore
export async function createFirestoreGroup(payload) {
  const ref = await addDoc(collection(firestoreDb, 'groups'), {
    ...payload,
    membersCount: 1,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Envoie un message réel dans un groupe
export async function sendFirestoreGroupMessage(groupId, payload) {
  const ref = await addDoc(collection(firestoreDb, 'groups', groupId, 'messages'), {
    ...payload,
    retracted: false,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

// Retrait rapide d'un message (< 15s) côté Firestore
export async function retractFirestoreGroupMessage(groupId, messageId) {
  const ref = doc(firestoreDb, 'groups', groupId, 'messages', messageId)
  await updateDoc(ref, { retracted: true, text: '' })
}

// --- Bibliothèque personnelle AniList (users/{uid}/library/{mediaId}) ---

export async function fetchUserLibrary(uid) {
  const snap = await getDocs(collection(firestoreDb, 'users', uid, 'library'))
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
    updatedAt: item.data().updatedAt?.toMillis?.() || Date.now(),
  }))
}

export async function saveLibraryEntry(uid, mediaId, payload) {
  const ref = doc(firestoreDb, 'users', uid, 'library', String(mediaId))
  await setDoc(
    ref,
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
}

export async function deleteLibraryEntry(uid, mediaId) {
  const ref = doc(firestoreDb, 'users', uid, 'library', String(mediaId))
  await deleteDoc(ref)
}
