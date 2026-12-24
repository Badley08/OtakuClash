import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { firestoreDb } from './config.js'

function getFollowRef(followerUid, targetUid) {
  return doc(firestoreDb, 'follows', `${followerUid}_${targetUid}`)
}

function getRequestRef(targetUid, requesterUid) {
  return doc(firestoreDb, 'users', targetUid, 'follow_requests', requesterUid)
}

export function watchFollowing(uid, onChange, onError) {
  const followingQuery = query(
    collection(firestoreDb, 'follows'),
    where('followerUid', '==', uid)
  )
  return onSnapshot(
    followingQuery,
    (snapshot) => onChange(snapshot.docs.map((item) => item.data())),
    onError
  )
}

export function watchFollowRequests(uid, onChange, onError) {
  const requestsQuery = query(
    collection(firestoreDb, 'users', uid, 'follow_requests'),
    where('status', '==', 'pending')
  )
  return onSnapshot(
    requestsQuery,
    (snapshot) => onChange(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))),
    onError
  )
}

export function watchOutgoingFollowRequests(uid, onChange, onError) {
  const requestsQuery = query(
    collectionGroup(firestoreDb, 'follow_requests'),
    where('requesterUid', '==', uid)
  )
  return onSnapshot(
    requestsQuery,
    (snapshot) => onChange(snapshot.docs.map((item) => item.data())),
    onError
  )
}

export function watchFollowerCount(uid, onChange, onError) {
  const followersQuery = query(
    collection(firestoreDb, 'follows'),
    where('targetUid', '==', uid)
  )
  return onSnapshot(followersQuery, (snapshot) => onChange(snapshot.size), onError)
}

export function watchFollowingCount(uid, onChange, onError) {
  const followingQuery = query(
    collection(firestoreDb, 'follows'),
    where('followerUid', '==', uid)
  )
  return onSnapshot(followingQuery, (snapshot) => onChange(snapshot.size), onError)
}

export async function fetchFollowState(followerUid, targetUid) {
  const [followSnapshot, requestSnapshot] = await Promise.all([
    getDoc(getFollowRef(followerUid, targetUid)),
    getDoc(getRequestRef(targetUid, followerUid)),
  ])
  return {
    following: followSnapshot.exists(),
    requestStatus: requestSnapshot.exists() ? requestSnapshot.get('status') : '',
  }
}

export async function toggleFirestoreFollow({
  followerUid,
  followerPseudo,
  followerAvatarUrl = '',
  targetUid,
  targetPseudo,
  targetAvatarUrl = '',
}) {
  const targetProfileRef = doc(firestoreDb, 'public_profiles', targetUid)
  const targetProfileSnapshot = await getDoc(targetProfileRef)
  let isPrivate
  if (targetProfileSnapshot.exists()) {
    isPrivate = targetProfileSnapshot.get('isPrivate') === true
  } else {
    const legacyProfile = await getDoc(doc(firestoreDb, 'users', targetUid))
    if (!legacyProfile.exists()) throw new Error('profile_not_found')
    isPrivate = legacyProfile.get('isPrivate') === true
  }
  const followRef = getFollowRef(followerUid, targetUid)
  const requestRef = getRequestRef(targetUid, followerUid)

  return runTransaction(firestoreDb, async (transaction) => {
    const [followSnapshot, requestSnapshot] = await Promise.all([
      transaction.get(followRef),
      transaction.get(requestRef),
    ])

    if (followSnapshot.exists()) {
      transaction.delete(followRef)
      return 'unfollowed'
    }

    if (isPrivate) {
      const status = requestSnapshot.exists() ? requestSnapshot.get('status') : ''
      if (status === 'pending') {
        transaction.delete(requestRef)
        return 'request_cancelled'
      }
      if (status !== 'accepted') {
        if (requestSnapshot.exists() && status === 'rejected') {
          transaction.update(requestRef, {
            status: 'pending',
            createdAt: serverTimestamp(),
          })
        } else {
          transaction.set(requestRef, {
            requesterUid: followerUid,
            requesterPseudo: followerPseudo,
            requesterAvatarUrl: followerAvatarUrl,
            targetUid,
            status: 'pending',
            createdAt: serverTimestamp(),
          })
        }
        return 'requested'
      }
    }

    if (requestSnapshot.exists() && requestSnapshot.get('status') === 'pending') {
      transaction.delete(requestRef)
    }
    transaction.set(followRef, {
      followerUid,
      followerPseudo,
      targetUid,
      targetPseudo,
      targetAvatarUrl,
      createdAt: serverTimestamp(),
    })
    return 'followed'
  })
}
export async function ensureFirestoreFollow(data) {
  const { followerUid, targetUid, followerPseudo, followerAvatarUrl = '', targetPseudo, targetAvatarUrl = '' } = data
  const targetProfile = await getDoc(doc(firestoreDb, 'public_profiles', targetUid))
  let isPrivate
  if (targetProfile.exists()) {
    isPrivate = targetProfile.get('isPrivate') === true
  } else {
    const legacyProfile = await getDoc(doc(firestoreDb, 'users', targetUid))
    if (!legacyProfile.exists()) throw new Error('profile_not_found')
    isPrivate = legacyProfile.get('isPrivate') === true
  }
  const followRef = getFollowRef(followerUid, targetUid)
  const requestRef = getRequestRef(targetUid, followerUid)

  return runTransaction(firestoreDb, async (transaction) => {
    const [followSnapshot, requestSnapshot] = await Promise.all([
      transaction.get(followRef),
      transaction.get(requestRef),
    ])
    const requestStatus = requestSnapshot.exists() ? requestSnapshot.get('status') : ''
    if (followSnapshot.exists() || requestStatus === 'pending') return 'existing'

    if (isPrivate && requestStatus !== 'accepted') {
      if (requestStatus === 'rejected') {
        transaction.update(requestRef, {
          status: 'pending',
          createdAt: serverTimestamp(),
        })
      } else {
        transaction.set(requestRef, {
          requesterUid: followerUid,
          requesterPseudo: followerPseudo,
          requesterAvatarUrl: followerAvatarUrl,
          targetUid,
          status: 'pending',
          createdAt: serverTimestamp(),
        })
      }
      return 'requested'
    }

    if (requestSnapshot.exists() && requestSnapshot.get('status') === 'pending') {
      transaction.delete(requestRef)
    }
    transaction.set(followRef, {
      followerUid,
      followerPseudo,
      targetUid,
      targetPseudo,
      targetAvatarUrl,
      createdAt: serverTimestamp(),
    })
    return 'followed'
  })
}

export async function respondToFollowRequest(targetUid, requesterUid, accept, targetPseudo, targetAvatarUrl = '') {
  const requestRef = getRequestRef(targetUid, requesterUid)
  const followRef = getFollowRef(requesterUid, targetUid)

  return runTransaction(firestoreDb, async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef)
    if (!requestSnapshot.exists() || requestSnapshot.get('status') !== 'pending') {
      throw new Error('follow_request_not_pending')
    }

    if (accept) {
      transaction.set(followRef, {
        followerUid: requesterUid,
        followerPseudo: requestSnapshot.get('requesterPseudo') || '',
        targetUid,
        targetPseudo,
        targetAvatarUrl,
        createdAt: serverTimestamp(),
      })
    }
    transaction.update(requestRef, {
      status: accept ? 'accepted' : 'rejected',
      updatedAt: serverTimestamp(),
    })
  })
}

