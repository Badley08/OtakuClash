import {
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import { firebaseAuth, firestoreDb } from './config.js'
import { fetchAniListMediaById } from '@/services/anilist/client.js'

const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000
const PROGRESS_WINDOW_MS = 2 * 60 * 60 * 1000
const MAX_TITLES_PER_WINDOW = 5
const MAX_PROGRESS_PER_DAY = 100
const XP_PER_EPISODE_OR_CHAPTER = 5

function getTimestampMillis(timestamp) {
  return timestamp?.toMillis?.() || 0
}

export async function updateLibraryProgress(mediaId, progress) {
  const uid = firebaseAuth.currentUser?.uid
  if (!uid) throw new Error('authentication_required')

  const normalizedMediaId = String(mediaId || '')
  const nextProgress = Number(progress)
  if (!/^\d+$/.test(normalizedMediaId) || !Number.isInteger(nextProgress) || nextProgress < 0) {
    throw new Error('invalid_library_progress')
  }
  const mediaMetadata = await fetchAniListMediaById(normalizedMediaId)
  if (!mediaMetadata.maxProgress) throw new Error('progress_count_unavailable')

  const userRef = doc(firestoreDb, 'users', uid)
  const entryRef = doc(firestoreDb, 'users', uid, 'library', normalizedMediaId)
  const rewardRef = doc(firestoreDb, 'users', uid, 'library_progress_rewards', normalizedMediaId)
  const quotaRef = doc(firestoreDb, 'users', uid, 'library_progress_limits', 'current')
  const stateRef = doc(firestoreDb, 'users', uid, 'xp_state', 'current')

  return runTransaction(firestoreDb, async (transaction) => {
    const [
      userSnapshot,
      entrySnapshot,
      rewardSnapshot,
      quotaSnapshot,
      stateSnapshot,
    ] = await Promise.all([
      transaction.get(userRef),
      transaction.get(entryRef),
      transaction.get(rewardRef),
      transaction.get(quotaRef),
      transaction.get(stateRef),
    ])

    if (!userSnapshot.exists()) throw new Error('user_profile_not_found')
    if (!entrySnapshot.exists()) throw new Error('library_entry_not_found')

    const entry = entrySnapshot.data()
    const currentProgress = Number(entry.progress) || 0
    const maxProgress = Number(entry.maxProgress) || 0
    if (!Number.isInteger(maxProgress) || maxProgress <= 0) {
      throw new Error('progress_count_unavailable')
    }
    if (entry.type !== mediaMetadata.type || maxProgress !== mediaMetadata.maxProgress) {
      throw new Error('progress_count_mismatch')
    }
    if (nextProgress > maxProgress) throw new Error('progress_exceeds_total')
    if (nextProgress < currentProgress) throw new Error('progress_cannot_decrease')
    if (nextProgress === currentProgress) {
      return {
        progress: currentProgress,
        maxProgress,
        awardedXp: 0,
        totalXp: Math.max(0, Number(userSnapshot.get('xp')) || 0),
      }
    }

    const reward = rewardSnapshot.exists() ? rewardSnapshot.data() : null
    const rewardedThrough = Math.max(
      currentProgress,
      Number(reward?.maxProgress) || 0
    )
    const progressDelta = Math.max(0, nextProgress - rewardedThrough)
    const totalXp = Math.max(0, Number(userSnapshot.get('xp')) || 0)

    if (progressDelta === 0) {
      transaction.update(entryRef, {
        progress: nextProgress,
        progressVerifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return { progress: nextProgress, maxProgress, awardedXp: 0, totalXp }
    }

    const claimId = `library_progress_${normalizedMediaId}_${nextProgress}`
    const claimRef = doc(firestoreDb, 'users', uid, 'xp_claims', claimId)
    const claimSnapshot = await transaction.get(claimRef)
    if (claimSnapshot.exists()) throw new Error('progress_already_claimed')

    const now = Date.now()
    const quota = quotaSnapshot.exists() ? quotaSnapshot.data() : null
    const quotaStart = getTimestampMillis(quota?.windowStartedAt)
    const quotaActive = quotaStart > 0 && now - quotaStart < PROGRESS_WINDOW_MS
    const previousMediaIds = quotaActive && Array.isArray(quota?.mediaIds)
      ? quota.mediaIds
      : []
    const mediaIds = previousMediaIds.includes(normalizedMediaId)
      ? previousMediaIds
      : [...previousMediaIds, normalizedMediaId]
    if (mediaIds.length > MAX_TITLES_PER_WINDOW) {
      throw new Error('progress_title_limit')
    }

    const state = stateSnapshot.exists() ? stateSnapshot.data() : null
    const dailyStart = getTimestampMillis(state?.windowStartedAt)
    const dailyWindowActive = dailyStart > 0 && now - dailyStart < DAILY_WINDOW_MS
    const previousCounts = dailyWindowActive && state?.counts && typeof state.counts === 'object'
      ? state.counts
      : {}
    const nextDailyCount = (Number(previousCounts.library_progress) || 0) + progressDelta
    if (nextDailyCount > MAX_PROGRESS_PER_DAY) throw new Error('progress_daily_limit')

    const amount = progressDelta * XP_PER_EPISODE_OR_CHAPTER
    const nextCounts = { ...previousCounts, library_progress: nextDailyCount }
    const timestamp = serverTimestamp()

    transaction.update(userRef, {
      xp: totalXp + amount,
      lastXpClaimId: claimId,
      updatedAt: timestamp,
    })
    transaction.set(claimRef, {
      uid,
      action: 'library_progress',
      amount,
      resourceId: normalizedMediaId,
      mediaId: normalizedMediaId,
      progressFrom: rewardedThrough,
      progressTo: nextProgress,
      progressDelta,
      createdAt: timestamp,
    })
    transaction.set(stateRef, {
      windowStartedAt: dailyWindowActive ? state.windowStartedAt : timestamp,
      counts: nextCounts,
      lastClaimId: claimId,
      lastAction: 'library_progress',
      updatedAt: timestamp,
      ...(state?.lastCheckInAt ? { lastCheckInAt: state.lastCheckInAt } : {}),
    })
    transaction.set(rewardRef, {
      maxProgress: nextProgress,
      updatedAt: timestamp,
    })
    transaction.set(quotaRef, {
      windowStartedAt: quotaActive ? quota.windowStartedAt : timestamp,
      mediaIds,
      lastClaimId: claimId,
      lastMediaId: normalizedMediaId,
      updatedAt: timestamp,
    })
    transaction.update(entryRef, {
      progress: nextProgress,
      progressVerifiedAt: timestamp,
      updatedAt: timestamp,
    })

    return {
      progress: nextProgress,
      maxProgress,
      awardedXp: amount,
      totalXp: totalXp + amount,
    }
  })
}
