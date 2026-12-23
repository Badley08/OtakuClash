import {
  collection,
  deleteDoc,
  doc,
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
  await updateDoc(doc(firestoreDb, 'users', uid), {
    role,
    updatedAt: serverTimestamp(),
  })
}
