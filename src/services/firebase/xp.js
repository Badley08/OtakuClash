import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { firebaseAuth, firestoreDb } from './config.js'

const XP_REWARDS = {
  post: 10,
  quiz_correct: 10,
  like: 2,
  comment: 3,
  library_add: 5,
  event_join: 20,
  daily_checkin: 5,
}

const XP_DAILY_LIMITS = {
  post: 5,
  quiz_correct: 10,
  like: 10,
  comment: 5,
  library_add: 5,
  library_progress: 100,
  event_join: 2,
  daily_checkin: 1,
}

const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000

export async function fetchTodayXpClaims(uid, now = new Date()) {
  if (!uid) throw new Error('authentication_required')
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const claimsQuery = query(
    collection(firestoreDb, 'users', uid, 'xp_claims'),
    where('createdAt', '>=', Timestamp.fromDate(dayStart)),
    orderBy('createdAt', 'desc'),
    limit(200)
  )
  const snapshot = await getDocs(claimsQuery)
  return snapshot.docs.map((claim) => claim.data())
}

function getClaimDetails(action, details) {
  if (action === 'daily_checkin') {
    const resourceId = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    return { claimId: `${action}_${resourceId}`, resourceId }
  }
  const resourceId = String(details.resourceId || '').trim()
  if (!resourceId || resourceId.includes('/')) throw new Error('invalid_xp_resource')

  if (action === 'comment') {
    const postId = String(details.postId || '').trim()
    if (!postId || postId.includes('/')) throw new Error('invalid_xp_resource')
    return { claimId: `${action}_${postId}_${resourceId}`, resourceId, postId }
  }

  if (!XP_REWARDS[action] || action === 'library_progress') {
    throw new Error('invalid_xp_action')
  }
  return { claimId: `${action}_${resourceId}`, resourceId }
}

function getSourceReference(action, details, uid) {
  if (action === 'post' || action === 'quiz_correct' || action === 'like' || action === 'event_join') {
    const collectionName = action === 'event_join' ? 'events' : 'posts'
    const path = action === 'like'
      ? `posts/${details.resourceId}/likes/${uid}`
      : `${collectionName}/${details.resourceId}`
    return doc(firestoreDb, path)
  }
  if (action === 'comment') {
    return doc(firestoreDb, 'posts', details.postId, 'comments', details.resourceId)
  }
  if (action === 'library_add') {
    return doc(firestoreDb, 'users', uid, 'library', details.resourceId)
  }
  return null
}

function isClaimSourceValid(action, snapshot, details, uid) {
  if (!snapshot) return action === 'daily_checkin'
  if (!snapshot.exists()) return false
  const data = snapshot.data()
  if (action === 'post') return data.authorUid === uid
  if (action === 'quiz_correct') {
    return Number(details.answerIndex) === Number(data.quiz?.correctIndex)
  }
  if (action === 'like') return data.liked === true
  if (action === 'comment') return data.authorUid === uid
  if (action === 'library_add') return ['ANIME', 'MANGA'].includes(data.type)
  if (action === 'event_join') {
    return Array.isArray(data.participants) && data.participants.includes(uid)
  }
  return action === 'daily_checkin'
}

export async function claimXpReward(action, details = {}) {
  const uid = firebaseAuth.currentUser?.uid
  if (!uid) throw new Error('authentication_required')
  const amount = XP_REWARDS[action]
  if (!amount) throw new Error('invalid_xp_action')
  const claimDetails = getClaimDetails(action, details)
  const userRef = doc(firestoreDb, 'users', uid)
  const claimRef = doc(firestoreDb, 'users', uid, 'xp_claims', claimDetails.claimId)
  const stateRef = doc(firestoreDb, 'users', uid, 'xp_state', 'current')
  const sourceRef = getSourceReference(action, { ...details, ...claimDetails }, uid)

  return runTransaction(firestoreDb, async (transaction) => {
    const [userSnapshot, claimSnapshot, stateSnapshot, sourceSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(claimRef),
      transaction.get(stateRef),
      sourceRef ? transaction.get(sourceRef) : Promise.resolve(null),
    ])
    if (!userSnapshot.exists()) throw new Error('user_profile_not_found')

    const totalXp = Math.max(0, Number(userSnapshot.get('xp')) || 0)
    if (claimSnapshot.exists()) {
      return { awarded: false, reason: 'already_claimed', totalXp }
    }
    if (!isClaimSourceValid(action, sourceSnapshot, details, uid)) {
      throw new Error('xp_source_not_eligible')
    }

    const now = Date.now()
    const state = stateSnapshot.exists() ? stateSnapshot.data() : {}
    const windowStart = state.windowStartedAt?.toMillis?.() || 0
    const windowActive = windowStart > 0 && now - windowStart < DAILY_WINDOW_MS
    const counts = windowActive && state.counts && typeof state.counts === 'object'
      ? state.counts
      : {}
    if (
      action !== 'daily_checkin'
      && (Number(counts[action]) || 0) >= XP_DAILY_LIMITS[action]
    ) {
      return { awarded: false, reason: 'daily_limit', totalXp }
    }
    if (
      action === 'daily_checkin'
      && state.lastCheckInAt?.toMillis?.()
      && now - state.lastCheckInAt.toMillis() < DAILY_WINDOW_MS
    ) {
      return { awarded: false, reason: 'already_claimed', totalXp }
    }

    const nextXp = totalXp + amount
    const nextCounts = {
      ...counts,
      [action]: action === 'daily_checkin' ? 1 : (Number(counts[action]) || 0) + 1,
    }
    transaction.update(userRef, {
      xp: nextXp,
      lastXpClaimId: claimDetails.claimId,
      updatedAt: serverTimestamp(),
    })
    transaction.set(claimRef, {
      uid,
      action,
      amount,
      resourceId: claimDetails.resourceId,
      ...(claimDetails.postId ? { postId: claimDetails.postId } : {}),
      ...(action === 'quiz_correct' ? { answerIndex: Number(details.answerIndex) } : {}),
      createdAt: serverTimestamp(),
    })
    transaction.set(stateRef, {
      windowStartedAt: windowActive ? state.windowStartedAt : serverTimestamp(),
      counts: nextCounts,
      lastClaimId: claimDetails.claimId,
      lastAction: action,
      updatedAt: serverTimestamp(),
      ...(state.lastCheckInAt ? { lastCheckInAt: state.lastCheckInAt } : {}),
      ...(action === 'daily_checkin' ? { lastCheckInAt: serverTimestamp() } : {}),
    })
    return { awarded: true, amount, totalXp: nextXp }
  })
}
