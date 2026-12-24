import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { firestoreDb } from './config.js'

export async function fetchBlockedUsers(uid) {
  const snapshot = await getDocs(collection(firestoreDb, 'users', uid, 'blocked'))
  return snapshot.docs.map((item) => ({
    uid: item.id,
    ...item.data(),
  }))
}

export async function setUserBlocked(uid, targetUid, pseudo, blocked) {
  const ref = doc(firestoreDb, 'users', uid, 'blocked', targetUid)
  if (blocked) {
    await setDoc(ref, { pseudo, blockedAt: serverTimestamp() })
  } else {
    await deleteDoc(ref)
  }
}
