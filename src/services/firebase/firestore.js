import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { firebaseApp, firestoreDb } from './config.js'

const functions = getFunctions(firebaseApp)

// Récupère le profil Firestore d'un utilisateur
export async function fetchUserProfile(uid) {
  const snap = await getDoc(doc(firestoreDb, 'users', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Crée ou met à jour le profil utilisateur
export async function saveUserProfile(uid, payload) {
  const ref = doc(firestoreDb, 'users', uid)
  const publicProfileRef = doc(firestoreDb, 'public_profiles', uid)
  await runTransaction(firestoreDb, async (transaction) => {
    const snapshot = await transaction.get(ref)
    const profile = { ...(snapshot.exists() ? snapshot.data() : {}), ...payload }
    const updatedAt = serverTimestamp()
    transaction.set(ref, {
      ...payload,
      pseudo: String(profile.pseudo || ''),
      pseudoLower: String(profile.pseudoLower || profile.pseudo || '').toLowerCase(),
      avatarUrl: String(profile.avatarUrl || ''),
      bio: String(profile.bio || ''),
      isPrivate: Boolean(profile.isPrivate),
      ...(profile.role ? { role: String(profile.role) } : {}),
      ...(typeof profile.isFounderClaim === 'boolean' ? { isFounderClaim: profile.isFounderClaim } : {}),
      updatedAt,
    }, { merge: true })
    transaction.set(publicProfileRef, {
      pseudo: String(profile.pseudo || ''),
      pseudoLower: String(profile.pseudoLower || profile.pseudo || '').toLowerCase(),
      avatarUrl: String(profile.avatarUrl || ''),
      bio: String(profile.bio || ''),
      isPrivate: Boolean(profile.isPrivate),
      role: String(profile.role || 'user'),
      isFounder: profile.isFounderClaim === true,
      updatedAt,
    })
  })
}

// Récupère les profils publics et les fiches minimales des comptes privés.
export async function fetchPublicUsers(maxCount = 50) {
  const [publicSnapshot, privateSnapshot] = await Promise.all([
    getDocs(query(
      collection(firestoreDb, 'users'),
      where('isPrivate', '==', false),
      limit(maxCount)
    )),
    getDocs(query(
      collection(firestoreDb, 'public_profiles'),
      where('isPrivate', '==', true),
      limit(maxCount)
    )),
  ])
  const publicUsers = publicSnapshot.docs.map((item) => ({
    uid: item.id,
    ...item.data(),
    isFounder: item.data().isFounderClaim === true,
  }))
  const privateUsers = privateSnapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))
  return [...publicUsers, ...privateUsers].filter((user) => user.pseudo)
}

export async function fetchPrivatePostsByAuthor(uid, maxCount = 25) {
  const postsQuery = query(
    collection(firestoreDb, 'posts'),
    where('authorUid', '==', uid),
    where('isPrivate', '==', true),
    limit(maxCount)
  )
  const snapshot = await getDocs(postsQuery)
  return snapshot.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
      createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
    }))
    .sort((a, b) => b.createdAt - a.createdAt)
}

export async function fetchPostById(postId) {
  const snapshot = await getDoc(doc(firestoreDb, 'posts', postId))
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    createdAt: data.createdAt?.toMillis?.() || Date.now(),
    likes: Number(data.likes) || 0,
    comments: Array.isArray(data.comments) ? data.comments : [],
  }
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

export async function countPublicPostsByHashtag(tag) {
  const normalizedTag = String(tag || '').replace(/^#/, '').trim().toLowerCase()
  if (!/^[\p{L}\p{N}_]+$/u.test(normalizedTag)) {
    throw new Error('invalid_hashtag')
  }
  const matchingPosts = query(
    collection(firestoreDb, 'posts'),
    where('isPrivate', '==', false),
    where('hashtags', 'array-contains', normalizedTag)
  )
  const snapshot = await getCountFromServer(matchingPosts)
  return snapshot.data().count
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

export async function deleteFirestorePost(postId) {
  const result = await httpsCallable(functions, 'deleteOwnPost')({ postId })
  return result.data.deleted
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

// Retire le contenu d'un message de groupe pour tous les membres.
export async function retractFirestoreGroupMessage(groupId, messageId) {
  const ref = doc(firestoreDb, 'groups', groupId, 'messages', messageId)
  await updateDoc(ref, {
    retracted: true,
    text: '',
    mediaUrl: '',
    mediaType: '',
  })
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
