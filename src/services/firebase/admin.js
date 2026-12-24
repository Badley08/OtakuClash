import {
  runTransaction,
  collection,
  deleteDoc,
  doc,
  addDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

// Récupère les signalements pour l'équipe de modération
export async function fetchReports(maxCount = 50) {
  const q = query(collection(firestoreDb, 'reports'), limit(maxCount))
  const snap = await getDocs(q)
  return snap.docs.map((item) => ({
    id: item.id,
    ...item.data(),
    createdAt: item.data().createdAt?.toMillis?.() || Date.now(),
  }))
}

export async function createMessageReport(payload) {
  const ref = await addDoc(collection(firestoreDb, 'reports'), {
    ...payload,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateReportStatus(reportId, status, reviewerUid) {
  await updateDoc(doc(firestoreDb, 'reports', reportId), {
    status,
    reviewerUid,
    reviewedAt: serverTimestamp(),
  })
}

export async function removeReportDoc(reportId) {
  await deleteDoc(doc(firestoreDb, 'reports', reportId))
}

// Récupère les statistiques préagrégées des modérateurs (mod_stats)
export async function fetchModStats() {
  const snap = await getDocs(collection(firestoreDb, 'mod_stats'))
  return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
}

// Met à jour le rôle d'un utilisateur (réservé aux fondateurs via firestore.rules)
export async function setUserRole(uid, role) {
  if (!['user', 'creator', 'moderator', 'admin'].includes(role)) {
    throw new Error('invalid_role')
  }
  const userRef = doc(firestoreDb, 'users', uid)
  const publicProfileRef = doc(firestoreDb, 'public_profiles', uid)
  await runTransaction(firestoreDb, async (transaction) => {
    const userSnapshot = await transaction.get(userRef)
    if (!userSnapshot.exists()) throw new Error('user_not_found')

    const user = userSnapshot.data()
    const normalizedProfile = {
      pseudo: String(user.pseudo || ''),
      pseudoLower: String(user.pseudoLower || user.pseudo || '').toLowerCase(),
      avatarUrl: String(user.avatarUrl || ''),
      bio: String(user.bio || ''),
      isPrivate: typeof user.isPrivate === 'boolean' ? user.isPrivate : user.profileMode === 'hikikomori',
    }
    const publicProfile = {
      ...normalizedProfile,
      role,
      isFounder: user.isFounderClaim === true,
      updatedAt: serverTimestamp(),
    }
    transaction.update(userRef, { ...normalizedProfile, role, updatedAt: serverTimestamp() })
    transaction.set(publicProfileRef, publicProfile)
  })
}
