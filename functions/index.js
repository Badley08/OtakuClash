const { initializeApp } = require('firebase-admin/app')
const { FieldPath, FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore')
const { getAuth } = require('firebase-admin/auth')
const { logger } = require('firebase-functions')
const { HttpsError, onCall } = require('firebase-functions/v2/https')

initializeApp()

const db = getFirestore()
const auth = getAuth()
const PAGE_SIZE = 200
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
  event_join: 2,
  daily_checkin: 1,
}

async function deleteQuery(query) {
  let deletedCount = 0
  while (true) {
    const snapshot = await query.limit(PAGE_SIZE).get()
    if (snapshot.empty) return deletedCount

    for (let start = 0; start < snapshot.docs.length; start += 20) {
      const page = snapshot.docs.slice(start, start + 20)
      await Promise.all(page.map(({ ref }) => db.recursiveDelete(ref)))
    }
    deletedCount += snapshot.size

    if (snapshot.size < PAGE_SIZE) return deletedCount
  }
}

const FOUNDER_EMAILS = new Set([
  'karlito2best@gmail.com',
  'karlluberisse1308@gmail.com',
])
const MODERATOR_ROLES = new Set(['moderator', 'admin', 'owner'])
const ADMIN_ROLES = new Set(['admin', 'owner'])

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

async function getActor(uid) {
  const [user, profile] = await Promise.all([
    auth.getUser(uid),
    db.doc(`users/${uid}`).get(),
  ])
  const role = profile.exists ? String(profile.get('role') || '') : ''
  const isFounder = user.emailVerified && FOUNDER_EMAILS.has(normalizeEmail(user.email))
  return {
    uid,
    user,
    role,
    isFounder,
    isModerator: isFounder || MODERATOR_ROLES.has(role),
    isAdmin: isFounder || ADMIN_ROLES.has(role),
  }
}

async function requireActor(request, permission) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to moderate this chat.')
  }
  const actor = await getActor(request.auth.uid)
  if (!actor[permission]) {
    throw new HttpsError('permission-denied', 'You do not have permission to moderate this chat.')
  }
  return actor
}

function assertSafeId(value, fieldName) {
  if (typeof value !== 'string' || !value.trim() || value.includes('/')) {
    throw new HttpsError('invalid-argument', `${fieldName} is invalid.`)
  }
  return value.trim()
}

async function fetchAniListMediaMetadata(mediaId) {
  const id = Number(mediaId)
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpsError('invalid-argument', 'The AniList media ID is invalid.')
  }

  let response
  try {
    response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: 'query ($id: Int!) { Media(id: $id) { id type episodes chapters } }',
        variables: { id },
      }),
      signal: AbortSignal.timeout(10000),
    })
  } catch (error) {
    logger.warn('AniList verification request failed', { mediaId, error })
    throw new HttpsError('unavailable', 'AniList could not verify this title right now.')
  }

  if (response.status === 429) {
    throw new HttpsError('resource-exhausted', 'AniList rate limit reached. Try again shortly.')
  }
  if (!response.ok) {
    throw new HttpsError('unavailable', 'AniList could not verify this title right now.')
  }

  let body
  try {
    body = await response.json()
  } catch (error) {
    logger.warn('AniList verification response was invalid', { mediaId, error })
    throw new HttpsError('unavailable', 'AniList returned an invalid response.')
  }

  const media = body?.data?.Media
  if (!media || !['ANIME', 'MANGA'].includes(media.type) || String(media.id) !== String(id)) {
    throw new HttpsError('not-found', 'This title was not found on AniList.')
  }
  return {
    type: media.type,
    maxProgress: media.type === 'ANIME' ? media.episodes : media.chapters,
  }
}

function moderationReason(value) {
  return typeof value === 'string' ? value.trim().slice(0, 500) : ''
}

function canManageGroup(actor, group) {
  return actor.isModerator
    || group.ownerUid === actor.uid
    || (Array.isArray(group.adminUids) && group.adminUids.includes(actor.uid))
}

async function requireGroupManager(request, groupId) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to moderate this chat.')
  }
  const [actor, groupSnapshot] = await Promise.all([
    getActor(request.auth.uid),
    db.doc(`groups/${groupId}`).get(),
  ])
  if (!groupSnapshot.exists) {
    throw new HttpsError('not-found', 'The group does not exist.')
  }
  const group = groupSnapshot.data()
  if (!canManageGroup(actor, group)) {
    throw new HttpsError('permission-denied', 'You do not have permission to moderate this group.')
  }
  return { actor, group, groupRef: groupSnapshot.ref }
}

async function requireActiveAccount(uid) {
  const banSnapshot = await db.doc(`community_bans/${uid}`).get()
  if (banSnapshot.exists) {
    throw new HttpsError('permission-denied', 'This account cannot access community features.')
  }
}

function groupJoinMode(group) {
  if (['open', 'code', 'approval', 'invite'].includes(group.joinMode)) return group.joinMode
  return group.inviteCode ? 'code' : 'open'
}

function groupMemberProfile(uid, profile, user) {
  return {
    uid,
    pseudo: String(profile?.pseudo || user?.displayName || 'Member').slice(0, 40),
    avatarUrl: String(profile?.avatarUrl || user?.photoURL || ''),
  }
}

async function deleteGroupMessagesByAuthor(uid) {
  let lastDocument = null
  let deletedCount = 0

  while (true) {
    let groupsQuery = db.collection('groups')
      .orderBy(FieldPath.documentId())
      .limit(PAGE_SIZE)
    if (lastDocument) groupsQuery = groupsQuery.startAfter(lastDocument)
    const groups = await groupsQuery.get()
    if (groups.empty) return deletedCount

    for (let start = 0; start < groups.docs.length; start += 20) {
      const page = groups.docs.slice(start, start + 20)
      const counts = await Promise.all(
        page.map(async ({ ref }) => {
          const groupSnapshot = await ref.get()
          const pinnedMessage = groupSnapshot.get('pinnedMessage')
          let pinnedAuthorUid = pinnedMessage?.authorUid || ''
          if (!pinnedAuthorUid && pinnedMessage?.id) {
            const pinnedSnapshot = await ref.collection('messages').doc(pinnedMessage.id).get()
            pinnedAuthorUid = pinnedSnapshot.get('authorUid') || ''
          }
          const deletedCount = await deleteQuery(ref.collection('messages').where('authorUid', '==', uid))
          if (pinnedAuthorUid === uid) await ref.update({ pinnedMessage: null })
          return deletedCount
        })
      )
      deletedCount += counts.reduce((sum, count) => sum + count, 0)
    }

    lastDocument = groups.docs[groups.docs.length - 1]
    if (groups.size < PAGE_SIZE) return deletedCount
  }
}

async function deleteUserPostLikes(uid) {
  let lastDocument = null

  while (true) {
    let postsQuery = db.collection('posts').orderBy(FieldPath.documentId()).limit(PAGE_SIZE)
    if (lastDocument) postsQuery = postsQuery.startAfter(lastDocument)
    const posts = await postsQuery.get()
    if (posts.empty) return

    const likeRefs = posts.docs.map(({ ref }) => ref.collection('likes').doc(uid))
    for (let start = 0; start < likeRefs.length; start += 100) {
      const likes = await db.getAll(...likeRefs.slice(start, start + 100))
      const batch = db.batch()
      let hasDeletes = false
      for (const like of likes) {
        if (like.exists) {
          batch.delete(like.ref)
          hasDeletes = true
        }
      }
      if (hasDeletes) await batch.commit()
    }

    lastDocument = posts.docs[posts.docs.length - 1]
    if (posts.size < PAGE_SIZE) return
  }
}

async function removeGroupMemberships(uid) {
  const snapshot = await db.collection('groups')
    .where('memberUids', 'array-contains', uid)
    .get()

  for (const group of snapshot.docs) {
    if (group.get('ownerUid') === uid) continue

    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(group.ref)
      if (!current.exists || current.get('ownerUid') === uid) return

      const members = (current.get('members') || []).filter((member) => member.uid !== uid)
      const polls = (current.get('polls') || []).map((poll) => ({
        ...poll,
        votes: Object.fromEntries(
          Object.entries(poll.votes || {}).map(([option, voters]) => [
            option,
            Array.isArray(voters) ? voters.filter((voter) => voter !== uid) : voters,
          ])
        ),
      }))

      transaction.update(group.ref, {
        memberUids: (current.get('memberUids') || []).filter((memberUid) => memberUid !== uid),
        adminUids: (current.get('adminUids') || []).filter((adminUid) => adminUid !== uid),
        members,
        membersCount: members.length,
        polls,
      })
    })
  }
}

async function removeConversationMemberships(uid) {
  const snapshot = await db.collection('conversations')
    .where('participants', 'array-contains', uid)
    .get()

  for (const conversation of snapshot.docs) {
    await conversation.ref.update({
      participants: FieldValue.arrayRemove(uid),
      [`participantProfiles.${uid}`]: FieldValue.delete(),
      lastMessage: '',
      updatedAt: FieldValue.serverTimestamp(),
    })
  }
}

async function removeEventParticipation(uid) {
  const snapshot = await db.collection('events')
    .where('participants', 'array-contains', uid)
    .get()

  for (const event of snapshot.docs) {
    await event.ref.update({
      participants: FieldValue.arrayRemove(uid),
    })
  }
}

async function removeAccountData(uid) {
  await Promise.all([
    deleteQuery(db.collection('posts').where('authorUid', '==', uid)),
    deleteQuery(db.collection('stories').where('authorUid', '==', uid)),
    deleteQuery(db.collection('forums').where('authorUid', '==', uid)),
    deleteQuery(db.collection('groups').where('ownerUid', '==', uid)),
    deleteQuery(db.collection('events').where('creatorUid', '==', uid)),
  ])

  await Promise.all([
    deleteQuery(db.collectionGroup('comments').where('authorUid', '==', uid)),
    deleteQuery(db.collectionGroup('replies').where('authorUid', '==', uid)),
    deleteQuery(db.collectionGroup('messages').where('authorUid', '==', uid)),
    deleteQuery(db.collection('notifications').where('recipientUid', '==', uid)),
    deleteQuery(db.collection('notifications').where('senderUid', '==', uid)),
    deleteQuery(db.collection('notifications').where('actorUid', '==', uid)),
    deleteQuery(db.collection('follows').where('followerUid', '==', uid)),
    deleteQuery(db.collection('follows').where('targetUid', '==', uid)),
    deleteQuery(db.collection('follows').where('followingUid', '==', uid)),
    deleteQuery(db.collection('follows').where('followedUid', '==', uid)),
    deleteQuery(db.collectionGroup('follow_requests').where('requesterUid', '==', uid)),
    deleteQuery(db.collection('reports').where('reporterUid', '==', uid)),
    deleteQuery(db.collection('xp_transactions').where('uid', '==', uid)),
    deleteQuery(db.collectionGroup('join_requests').where('targetUid', '==', uid)),
    deleteQuery(db.collectionGroup('join_requests').where('requestedBy', '==', uid)),
    deleteUserPostLikes(uid),
  ])

  await Promise.all([
    removeGroupMemberships(uid),
    removeConversationMemberships(uid),
    removeEventParticipation(uid),
    db.recursiveDelete(db.doc(`mod_stats/${uid}`)),
    db.recursiveDelete(db.doc(`users/${uid}`)),
    db.recursiveDelete(db.doc(`public_profiles/${uid}`)),
  ])
}

exports.createMoment = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to publish a Moment.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const caption = typeof request.data?.caption === 'string' ? request.data.caption.trim() : ''
  if (!caption || caption.length > 140) {
    throw new HttpsError('invalid-argument', 'A Moment caption must contain 1 to 140 characters.')
  }
  const [user, profileSnapshot] = await Promise.all([
    auth.getUser(uid),
    db.doc(`users/${uid}`).get(),
  ])
  if (!profileSnapshot.exists) {
    throw new HttpsError('failed-precondition', 'Complete your profile before publishing a Moment.')
  }
  const profile = profileSnapshot.data()
  const now = Date.now()
  const reference = await db.collection('stories').add({
    authorUid: uid,
    pseudo: String(profile.pseudo || user.displayName || 'Member').slice(0, 40),
    avatarUrl: String(profile.avatarUrl || user.photoURL || ''),
    isFounder: user.emailVerified && FOUNDER_EMAILS.has(normalizeEmail(user.email)),
    isPrivate: profile.isPrivate === true,
    caption,
    createdAt: Timestamp.fromMillis(now),
    expiresAt: Timestamp.fromMillis(now + 24 * 60 * 60 * 1000),
  })

  return { id: reference.id }
})

exports.deleteOwnPost = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to delete a post.')
  await requireActiveAccount(request.auth.uid)
  const postId = assertSafeId(request.data?.postId, 'postId')
  const postRef = db.doc(`posts/${postId}`)
  const postSnapshot = await postRef.get()
  if (!postSnapshot.exists) throw new HttpsError('not-found', 'The post does not exist.')
  if (postSnapshot.get('authorUid') !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'You can only delete your own posts.')
  }
  await db.recursiveDelete(postRef)
  return { deleted: true }
})

exports.toggleEventParticipation = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to join an event.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const eventId = assertSafeId(request.data?.eventId, 'eventId')
  const shouldJoin = Boolean(request.data?.join)
  const eventRef = db.doc(`events/${eventId}`)

  return db.runTransaction(async (transaction) => {
    const eventSnapshot = await transaction.get(eventRef)
    if (!eventSnapshot.exists) throw new HttpsError('not-found', 'The event does not exist.')
    const participants = Array.isArray(eventSnapshot.get('participants'))
      ? eventSnapshot.get('participants')
      : []
    const alreadyJoined = participants.includes(uid)
    if (alreadyJoined === shouldJoin) return { joined: alreadyJoined }
    const nextParticipants = shouldJoin
      ? [...participants, uid]
      : participants.filter((participantUid) => participantUid !== uid)
    transaction.update(eventRef, { participants: nextParticipants })
    return { joined: shouldJoin }
  })
})

exports.updateLibraryProgress = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to update library progress.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const mediaId = assertSafeId(request.data?.mediaId, 'mediaId')
  const progress = Number(request.data?.progress)
  if (!Number.isInteger(progress) || progress < 0) {
    throw new HttpsError('invalid-argument', 'Library progress must be a non-negative whole number.')
  }

  const metadata = await fetchAniListMediaMetadata(mediaId)
  if (!Number.isInteger(metadata.maxProgress) || metadata.maxProgress < 1) {
    throw new HttpsError('failed-precondition', 'AniList does not provide a verifiable episode or chapter count for this title.')
  }
  if (progress > metadata.maxProgress) {
    throw new HttpsError('out-of-range', 'Progress exceeds the AniList episode or chapter count.')
  }

  const entryRef = db.doc(`users/${uid}/library/${mediaId}`)
  const progressRewardRef = db.doc(`users/${uid}/library_progress_rewards/${mediaId}`)
  const userRef = db.doc(`users/${uid}`)
  const quotaRef = db.doc(`users/${uid}/library_progress_limits/current`)
  const transactionRef = db.collection('xp_transactions').doc()
  const xpPerEpisode = 5
  const twoHoursMs = 2 * 60 * 60 * 1000
  const now = Date.now()
  return db.runTransaction(async (transaction) => {
    const [entrySnapshot, progressRewardSnapshot, userSnapshot, quotaSnapshot] = await Promise.all([
      transaction.get(entryRef),
      transaction.get(progressRewardRef),
      transaction.get(userRef),
      transaction.get(quotaRef),
    ])
    if (!entrySnapshot.exists) {
      throw new HttpsError('failed-precondition', 'Add this AniList title to your library first.')
    }
    if (!userSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'The user profile does not exist.')
    }
    if (entrySnapshot.get('type') !== metadata.type) {
      throw new HttpsError('failed-precondition', 'The library title type does not match AniList.')
    }
    const currentProgress = Number(entrySnapshot.get('progress')) || 0
    const savedRewardedProgress = Number(progressRewardSnapshot.get('maxProgress'))
    const highestRewardedProgress = progressRewardSnapshot.exists && Number.isInteger(savedRewardedProgress)
      ? savedRewardedProgress
      : Math.max(currentProgress, Number(entrySnapshot.get('xpAwardedThrough')) || 0)
    const increasedBy = Math.max(0, progress - highestRewardedProgress)
    let trackedMediaIds = []
    let windowStartedAt = now
    if (quotaSnapshot.exists) {
      const savedWindowStart = quotaSnapshot.get('windowStartedAt')?.toMillis?.() || 0
      const isWindowActive = now - savedWindowStart < twoHoursMs
      if (isWindowActive) {
        windowStartedAt = savedWindowStart
        trackedMediaIds = Array.isArray(quotaSnapshot.get('mediaIds'))
          ? quotaSnapshot.get('mediaIds')
          : []
      }
    }
    const isNewTrackedTitle = increasedBy > 0 && !trackedMediaIds.includes(mediaId)
    if (isNewTrackedTitle && trackedMediaIds.length >= 5) {
      throw new HttpsError('resource-exhausted', 'You can track progress on up to five different titles every two hours.')
    }
    if (isNewTrackedTitle) trackedMediaIds = [...trackedMediaIds, mediaId]

    const awardedXp = increasedBy * xpPerEpisode
    const totalXp = Math.max(0, Number(userSnapshot.get('xp')) || 0) + awardedXp
    transaction.update(entryRef, {
      progress,
      maxProgress: metadata.maxProgress,
      progressVerifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(progressRewardRef, {
      maxProgress: Math.max(highestRewardedProgress, progress),
      updatedAt: FieldValue.serverTimestamp(),
    })
    if (increasedBy > 0) {
      transaction.set(quotaRef, {
        windowStartedAt: Timestamp.fromMillis(windowStartedAt),
        mediaIds: trackedMediaIds,
        updatedAt: FieldValue.serverTimestamp(),
      })
      transaction.update(userRef, { xp: totalXp, updatedAt: FieldValue.serverTimestamp() })
      transaction.set(transactionRef, {
        uid,
        action: 'library_progress',
        amount: awardedXp,
        resourceId: `${mediaId}_${Math.max(currentProgress, highestRewardedProgress) + 1}_${progress}`,
        createdAt: FieldValue.serverTimestamp(),
      })
    }
    return { progress, maxProgress: metadata.maxProgress, awardedXp, totalXp }
  })
})

exports.claimXpReward = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to earn XP.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const action = String(request.data?.action || '')
  const amount = XP_REWARDS[action]
  if (!amount) throw new HttpsError('invalid-argument', 'The XP action is invalid.')

  const today = new Date().toISOString().slice(0, 10)
  const dailyId = today.replace(/-/g, '')
  const userRef = db.doc(`users/${uid}`)
  const dailyRef = db.doc(`users/${uid}/xp_daily/${dailyId}`)
  let resourceId
  if (action === 'daily_checkin') {
    resourceId = dailyId
  } else {
    resourceId = assertSafeId(request.data?.resourceId, 'resourceId')
  }
  if (resourceId.length > 120 || !/^[A-Za-z0-9_-]+$/.test(resourceId)) {
    throw new HttpsError('invalid-argument', 'The XP resource identifier is invalid.')
  }
  const claimId = `${action}_${resourceId}`
  const claimRef = db.doc(`users/${uid}/xp_claims/${claimId}`)
  const transactionRef = db.collection('xp_transactions').doc()

  let sourceRef = null
  let libraryAddMetadata = null
  if (action === 'post' || action === 'quiz_correct') {
    sourceRef = db.doc(`posts/${resourceId}`)
  } else if (action === 'like') {
    sourceRef = db.doc(`posts/${resourceId}/likes/${uid}`)
  } else if (action === 'comment') {
    const postId = assertSafeId(request.data?.postId, 'postId')
    sourceRef = db.doc(`posts/${postId}/comments/${resourceId}`)
  } else if (action === 'library_add') {
    sourceRef = db.doc(`users/${uid}/library/${resourceId}`)
    libraryAddMetadata = await fetchAniListMediaMetadata(resourceId)
  } else if (action === 'event_join') {
    sourceRef = db.doc(`events/${resourceId}`)
  }

  return db.runTransaction(async (transaction) => {
    const refs = [userRef, dailyRef, claimRef]
    if (sourceRef) refs.push(sourceRef)
    const snapshots = await Promise.all(refs.map((reference) => transaction.get(reference)))
    const [userSnapshot, dailySnapshot, claimSnapshot] = snapshots
    const sourceSnapshot = sourceRef ? snapshots[3] : null
    if (!userSnapshot.exists) throw new HttpsError('failed-precondition', 'The user profile does not exist.')
    if (sourceRef && !sourceSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'The source item does not exist.')
    }
    const totalXp = Math.max(0, Number(userSnapshot.get('xp')) || 0)

    if (claimSnapshot.exists) {
      return { awarded: false, reason: 'already_claimed', totalXp }
    }

    const counts = dailySnapshot.exists ? dailySnapshot.get('counts') || {} : {}
    if ((Number(counts[action]) || 0) >= XP_DAILY_LIMITS[action]) {
      return { awarded: false, reason: 'daily_limit', totalXp }
    }

    if (action === 'post' && sourceSnapshot.get('authorUid') !== uid) {
      throw new HttpsError('permission-denied', 'Only the post author can claim this reward.')
    }
    if (action === 'quiz_correct') {
      const correctIndex = Number(sourceSnapshot.get('quiz')?.correctIndex)
      const answerIndex = Number(request.data?.answerIndex)
      if (!Number.isInteger(answerIndex) || answerIndex !== correctIndex) {
        throw new HttpsError('failed-precondition', 'This quiz answer is not correct.')
      }
    }
    if (action === 'like' && (!sourceSnapshot.exists || sourceSnapshot.get('liked') !== true)) {
      throw new HttpsError('failed-precondition', 'Like the post before claiming this reward.')
    }
    if (action === 'comment' && (!sourceSnapshot.exists || sourceSnapshot.get('authorUid') !== uid)) {
      throw new HttpsError('permission-denied', 'Only the comment author can claim this reward.')
    }
    if (action === 'library_add' && !sourceSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'Add the work to your library before claiming this reward.')
    }
    if (action === 'library_add' && sourceSnapshot.get('type') !== libraryAddMetadata.type) {
      throw new HttpsError('failed-precondition', 'The library title type does not match AniList.')
    }
    if (action === 'event_join' && (
      !sourceSnapshot.exists
      || !Array.isArray(sourceSnapshot.get('participants'))
      || !sourceSnapshot.get('participants').includes(uid)
    )) {
      throw new HttpsError('failed-precondition', 'Join the event before claiming this reward.')
    }

    const nextXp = totalXp + amount
    const nextCounts = { ...counts, [action]: (Number(counts[action]) || 0) + 1 }
    transaction.update(userRef, { xp: nextXp, updatedAt: FieldValue.serverTimestamp() })
    transaction.set(claimRef, {
      uid,
      action,
      amount,
      resourceId,
      createdAt: FieldValue.serverTimestamp(),
    })
    transaction.set(dailyRef, {
      date: today,
      counts: nextCounts,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    transaction.set(transactionRef, {
      uid,
      action,
      amount,
      resourceId,
      createdAt: FieldValue.serverTimestamp(),
    })
    return { awarded: true, amount, totalXp: nextXp }
  })
})

exports.deleteOwnAccount = onCall({ timeoutSeconds: 540 }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in before deleting your account.')
  }

  const authTime = Number(request.auth.token.auth_time)
  const ageSeconds = Date.now() / 1000 - authTime
  if (!Number.isFinite(authTime) || ageSeconds < 0 || ageSeconds > 300) {
    throw new HttpsError('failed-precondition', 'Sign in again before deleting your account.')
  }

  const uid = request.auth.uid
  try {
    await removeAccountData(uid)
    await auth.deleteUser(uid)
    return { deleted: true }
  } catch (error) {
    logger.error('Account deletion failed', { uid, error })
    throw new HttpsError('internal', 'The account data could not be completely deleted. Please retry.')
  }
})

exports.clearGroupMessages = onCall({ timeoutSeconds: 540 }, async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const { groupRef } = await requireGroupManager(request, groupId)
  const deletedMessages = await deleteQuery(groupRef.collection('messages'))
  await groupRef.update({ pinnedMessage: null })
  return { deletedMessages }
})

exports.addGroupMember = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to add a group member.')
  const actorUid = request.auth.uid
  await requireActiveAccount(actorUid)
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const { actor, groupRef } = await requireGroupManager(request, groupId)
  if (targetUid === actorUid) throw new HttpsError('failed-precondition', 'You cannot add yourself.')
  await requireActiveAccount(targetUid)
  const targetUser = await auth.getUser(targetUid)
  const targetProfileRef = db.doc(`users/${targetUid}`)
  const groupBanRef = groupRef.collection('banned').doc(targetUid)
  const communityBanRef = db.doc(`community_bans/${targetUid}`)

  return db.runTransaction(async (transaction) => {
    const [groupSnapshot, targetProfileSnapshot, groupBanSnapshot, communityBanSnapshot] = await Promise.all([
      transaction.get(groupRef),
      transaction.get(targetProfileRef),
      transaction.get(groupBanRef),
      transaction.get(communityBanRef),
    ])
    if (!groupSnapshot.exists) throw new HttpsError('not-found', 'The group does not exist.')
    const group = groupSnapshot.data()
    if (!canManageGroup(actor, group)) {
      throw new HttpsError('permission-denied', 'Your group role has changed.')
    }
    if (groupBanSnapshot.exists || communityBanSnapshot.exists) {
      throw new HttpsError('permission-denied', 'This user cannot join this group.')
    }
    const memberUids = Array.isArray(group.memberUids) ? group.memberUids : []
    if (memberUids.includes(targetUid)) return { added: false, alreadyMember: true }
    const members = Array.isArray(group.members) ? group.members : []
    const member = groupMemberProfile(
      targetUid,
      targetProfileSnapshot.exists ? targetProfileSnapshot.data() : null,
      targetUser
    )
    const nextMembers = [...members.filter((item) => item.uid !== targetUid), member]
    transaction.update(groupRef, {
      memberUids: [...memberUids, targetUid],
      members: nextMembers,
      membersCount: nextMembers.length,
    })
    return { added: true, member }
  })
})

exports.joinGroup = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to join a group.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const code = typeof request.data?.code === 'string' ? request.data.code.trim() : ''
  const groupRef = db.doc(`groups/${groupId}`)
  const userRef = db.doc(`users/${uid}`)
  const groupBanRef = groupRef.collection('banned').doc(uid)
  const communityBanRef = db.doc(`community_bans/${uid}`)

  return db.runTransaction(async (transaction) => {
    const [groupSnapshot, userSnapshot, groupBanSnapshot, communityBanSnapshot] = await Promise.all([
      transaction.get(groupRef),
      transaction.get(userRef),
      transaction.get(groupBanRef),
      transaction.get(communityBanRef),
    ])
    if (!groupSnapshot.exists) throw new HttpsError('not-found', 'The group does not exist.')
    if (communityBanSnapshot.exists) throw new HttpsError('permission-denied', 'This account cannot join groups.')
    if (groupBanSnapshot.exists) throw new HttpsError('permission-denied', 'This account is banned from the group.')

    const group = groupSnapshot.data()
    const joinMode = groupJoinMode(group)
    const memberUids = Array.isArray(group.memberUids) ? group.memberUids : []
    if (memberUids.includes(uid)) return { joined: true, alreadyMember: true }

    if (joinMode === 'code' && (!group.inviteCode || code !== group.inviteCode)) {
      throw new HttpsError('permission-denied', 'The invitation code is invalid.')
    }
    if (!['open', 'code'].includes(joinMode)) {
      throw new HttpsError('failed-precondition', 'This group requires an approved invitation.')
    }

    const user = await auth.getUser(uid)
    const member = groupMemberProfile(uid, userSnapshot.exists ? userSnapshot.data() : null, user)
    const members = Array.isArray(group.members) ? group.members : []
    const nextMembers = [...members.filter((item) => item.uid !== uid), member]
    transaction.update(groupRef, {
      memberUids: [...memberUids, uid],
      members: nextMembers,
      membersCount: nextMembers.length,
    })
    return { joined: true, member }
  })
})

exports.requestGroupAccess = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to request group access.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid || uid, 'targetUid')
  const groupRef = db.doc(`groups/${groupId}`)
  const requestRef = groupRef.collection('join_requests').doc(targetUid)
  const targetUserRef = db.doc(`users/${targetUid}`)
  const targetAuthUser = await auth.getUser(targetUid)
  const targetGroupBanRef = groupRef.collection('banned').doc(targetUid)
  const targetCommunityBanRef = db.doc(`community_bans/${targetUid}`)

  return db.runTransaction(async (transaction) => {
    const [groupSnapshot, requestSnapshot, targetProfileSnapshot, groupBanSnapshot, communityBanSnapshot] = await Promise.all([
      transaction.get(groupRef),
      transaction.get(requestRef),
      transaction.get(targetUserRef),
      transaction.get(targetGroupBanRef),
      transaction.get(targetCommunityBanRef),
    ])
    if (!groupSnapshot.exists) throw new HttpsError('not-found', 'The group does not exist.')
    const group = groupSnapshot.data()
    const memberUids = Array.isArray(group.memberUids) ? group.memberUids : []
    if (memberUids.includes(targetUid)) throw new HttpsError('already-exists', 'This user is already a group member.')
    if (groupBanSnapshot.exists || communityBanSnapshot.exists) {
      throw new HttpsError('permission-denied', 'This user cannot join this group.')
    }

    let type
    if (targetUid === uid) {
      if (groupJoinMode(group) !== 'approval') {
        throw new HttpsError('failed-precondition', 'This group does not accept join requests.')
      }
      type = 'join'
    } else {
      if (!memberUids.includes(uid)) {
        throw new HttpsError('permission-denied', 'Only a group member can suggest an invitation.')
      }
      if (!['invite', 'approval'].includes(groupJoinMode(group))) {
        throw new HttpsError('failed-precondition', 'This group does not accept member invitations.')
      }
      type = 'member_invite'
    }

    if (requestSnapshot.exists && requestSnapshot.get('status') === 'pending') {
      return { requested: false, pending: true }
    }

    const targetProfile = groupMemberProfile(
      targetUid,
      targetProfileSnapshot.exists ? targetProfileSnapshot.data() : null,
      targetAuthUser
    )
    transaction.set(requestRef, {
      type,
      targetUid,
      targetPseudo: targetProfile.pseudo,
      targetAvatarUrl: targetProfile.avatarUrl,
      requestedBy: uid,
      requesterPseudo: String(request.auth.token.name || ''),
      status: 'pending',
      createdAt: FieldValue.serverTimestamp(),
      reviewedAt: null,
      reviewedBy: '',
    })
    return { requested: true, pending: true }
  })
})

exports.reviewGroupAccessRequest = onCall(async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const decision = request.data?.decision
  if (!['approve', 'deny'].includes(decision)) {
    throw new HttpsError('invalid-argument', 'The request decision is invalid.')
  }
  const { actor, groupRef } = await requireGroupManager(request, groupId)
  const requestRef = groupRef.collection('join_requests').doc(targetUid)
  const userRef = db.doc(`users/${targetUid}`)
  const userAuth = await auth.getUser(targetUid)
  await requireActiveAccount(targetUid)

  return db.runTransaction(async (transaction) => {
    const [groupSnapshot, requestSnapshot, userSnapshot, groupBanSnapshot] = await Promise.all([
      transaction.get(groupRef),
      transaction.get(requestRef),
      transaction.get(userRef),
      transaction.get(groupRef.collection('banned').doc(targetUid)),
    ])
    if (!groupSnapshot.exists || !requestSnapshot.exists) {
      throw new HttpsError('not-found', 'The group request does not exist.')
    }
    const group = groupSnapshot.data()
    const accessRequest = requestSnapshot.data()
    if (!canManageGroup(actor, group)) {
      throw new HttpsError('permission-denied', 'Your group role has changed.')
    }
    if (accessRequest.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'This request has already been reviewed.')
    }
    if (decision === 'approve') {
      if (groupBanSnapshot.exists) {
        throw new HttpsError('permission-denied', 'This user is banned from the group.')
      }
      const memberUids = Array.isArray(group.memberUids) ? group.memberUids : []
      const members = Array.isArray(group.members) ? group.members : []
      if (!memberUids.includes(targetUid)) {
        const member = groupMemberProfile(
          targetUid,
          userSnapshot.exists ? userSnapshot.data() : null,
          userAuth
        )
        const nextMembers = [...members.filter((item) => item.uid !== targetUid), member]
        transaction.update(groupRef, {
          memberUids: [...memberUids, targetUid],
          members: nextMembers,
          membersCount: nextMembers.length,
        })
      }
    }
    transaction.update(requestRef, {
      status: decision === 'approve' ? 'approved' : 'denied',
      reviewedBy: actor.uid,
      reviewedAt: FieldValue.serverTimestamp(),
    })
    return { reviewed: true, decision }
  })
})

exports.muteGroupMember = onCall(async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const durationMinutes = Number(request.data?.durationMinutes)
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 10080) {
    throw new HttpsError('invalid-argument', 'Mute duration must be between 1 minute and 7 days.')
  }
  const { actor, group, groupRef } = await requireGroupManager(request, groupId)
  if (targetUid === group.ownerUid || targetUid === actor.uid) {
    throw new HttpsError('failed-precondition', 'This member cannot be muted.')
  }
  if (!(group.memberUids || []).includes(targetUid)) {
    throw new HttpsError('not-found', 'This user is not a group member.')
  }
  if ((group.adminUids || []).includes(targetUid) && !actor.isModerator) {
    throw new HttpsError('permission-denied', 'Only a global moderator can mute a group admin.')
  }
  await groupRef.collection('muted').doc(targetUid).set({
    uid: targetUid,
    mutedBy: actor.uid,
    mutedUntil: Timestamp.fromMillis(Date.now() + durationMinutes * 60 * 1000),
  })
  return { muted: true, durationMinutes }
})

exports.unmuteGroupMember = onCall(async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const { actor, groupRef, group } = await requireGroupManager(request, groupId)
  if ((group.adminUids || []).includes(targetUid) && !actor.isModerator) {
    throw new HttpsError('permission-denied', 'Only a global moderator can unmute a group admin.')
  }
  await groupRef.collection('muted').doc(targetUid).delete()
  return { unmuted: true }
})

exports.leaveGroup = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to leave a group.')
  const uid = request.auth.uid
  await requireActiveAccount(uid)
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const groupRef = db.doc(`groups/${groupId}`)
  const mutedRef = groupRef.collection('muted').doc(uid)

  return db.runTransaction(async (transaction) => {
    const groupSnapshot = await transaction.get(groupRef)
    if (!groupSnapshot.exists) throw new HttpsError('not-found', 'The group does not exist.')
    const group = groupSnapshot.data()
    if (group.ownerUid === uid) {
      throw new HttpsError('failed-precondition', 'The group owner cannot leave without transferring ownership.')
    }
    const members = (group.members || []).filter((member) => member.uid !== uid)
    transaction.update(groupRef, {
      memberUids: (group.memberUids || []).filter((memberUid) => memberUid !== uid),
      adminUids: (group.adminUids || []).filter((adminUid) => adminUid !== uid),
      members,
      membersCount: members.length,
    })
    transaction.delete(mutedRef)
    return { left: true }
  })
})

exports.banGroupMember = onCall({ timeoutSeconds: 540 }, async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const { actor, groupRef } = await requireGroupManager(request, groupId)
  if (targetUid === actor.uid) {
    throw new HttpsError('failed-precondition', 'You cannot ban yourself from this group.')
  }

  const targetProfileSnapshot = await db.doc(`users/${targetUid}`).get()
  const targetRole = targetProfileSnapshot.exists ? String(targetProfileSnapshot.get('role') || '') : ''
  const groupSnapshot = await groupRef.get()
  const group = groupSnapshot.data()
  const targetIsGroupAdmin = group.adminUids?.includes?.(targetUid)
  const targetIsGroupOwner = group.ownerUid === targetUid
  if (
    targetIsGroupOwner
    || (targetIsGroupAdmin && !actor.isModerator)
    || (['admin', 'owner'].includes(targetRole) && !actor.isFounder)
  ) {
    throw new HttpsError('permission-denied', 'This member cannot be banned by your role.')
  }

  const banRef = groupRef.collection('banned').doc(targetUid)
  await db.runTransaction(async (transaction) => {
    const current = await transaction.get(groupRef)
    if (!current.exists) {
      throw new HttpsError('not-found', 'The group does not exist.')
    }
    const data = current.data()
    if (!canManageGroup(actor, data)) {
      throw new HttpsError('permission-denied', 'Your group moderation role has changed.')
    }
    if (data.ownerUid === targetUid) {
      throw new HttpsError('permission-denied', 'The group owner cannot be banned.')
    }
    if (data.adminUids?.includes?.(targetUid) && !actor.isModerator) {
      throw new HttpsError('permission-denied', 'Only a global moderator can ban a group admin.')
    }
    const members = (data.members || []).filter((member) => member.uid !== targetUid)
    transaction.update(groupRef, {
      memberUids: (data.memberUids || []).filter((uid) => uid !== targetUid),
      adminUids: (data.adminUids || []).filter((uid) => uid !== targetUid),
      members,
      membersCount: members.length,
    })
    transaction.set(banRef, {
      uid: targetUid,
      pseudo: targetProfileSnapshot.exists ? String(targetProfileSnapshot.get('pseudo') || '') : '',
      reason: moderationReason(request.data?.reason),
      bannedBy: actor.uid,
      bannedAt: FieldValue.serverTimestamp(),
    })
  })

  const pinnedMessage = group.pinnedMessage
  let pinnedAuthorUid = pinnedMessage?.authorUid || ''
  if (!pinnedAuthorUid && pinnedMessage?.id) {
    const pinnedSnapshot = await groupRef.collection('messages').doc(pinnedMessage.id).get()
    pinnedAuthorUid = pinnedSnapshot.get('authorUid') || ''
  }

  let deletedMessages = 0
  let messageCleanupComplete = true
  try {
    deletedMessages = await deleteQuery(groupRef.collection('messages').where('authorUid', '==', targetUid))
  } catch (error) {
    messageCleanupComplete = false
    logger.error('Banned group member message cleanup failed', { groupId, targetUid, error })
  }
  if (pinnedAuthorUid === targetUid) {
    await groupRef.update({ pinnedMessage: null })
  }
  return { banned: true, deletedMessages, messageCleanupComplete }
})

exports.unbanGroupMember = onCall(async (request) => {
  const groupId = assertSafeId(request.data?.groupId, 'groupId')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const { groupRef } = await requireGroupManager(request, groupId)
  await groupRef.collection('banned').doc(targetUid).delete()
  return { unbanned: true }
})

exports.banCommunityUser = onCall({ timeoutSeconds: 540 }, async (request) => {
  const actor = await requireActor(request, 'isAdmin')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  if (targetUid === actor.uid) {
    throw new HttpsError('failed-precondition', 'You cannot ban your own account.')
  }

  const [targetUser, targetProfile] = await Promise.all([
    auth.getUser(targetUid).catch((error) => {
      if (error.code === 'auth/user-not-found') {
        throw new HttpsError('not-found', 'The account does not exist.')
      }
      throw error
    }),
    db.doc(`users/${targetUid}`).get(),
  ])
  const targetRole = targetProfile.exists ? String(targetProfile.get('role') || '') : ''
  if (FOUNDER_EMAILS.has(normalizeEmail(targetUser.email))) {
    throw new HttpsError('permission-denied', 'Founder accounts cannot be banned.')
  }
  if (ADMIN_ROLES.has(targetRole) && !actor.isFounder) {
    throw new HttpsError('permission-denied', 'Only a founder can ban an admin.')
  }
  if (targetRole === 'owner' && !actor.isFounder) {
    throw new HttpsError('permission-denied', 'Only a founder can ban an owner.')
  }

  const banRef = db.doc(`community_bans/${targetUid}`)
  await banRef.set({
    uid: targetUid,
    pseudo: targetProfile.exists ? String(targetProfile.get('pseudo') || targetUser.displayName || '') : targetUser.displayName || '',
    email: targetUser.email || '',
    reason: moderationReason(request.data?.reason),
    bannedBy: actor.uid,
    bannedAt: FieldValue.serverTimestamp(),
    previouslyDisabled: targetUser.disabled,
  })

  let authDisabled = targetUser.disabled
  try {
    await auth.updateUser(targetUid, { disabled: true })
    authDisabled = true
  } catch (error) {
    logger.error('Unable to disable banned account; Firestore access remains blocked', { targetUid, error })
  }

  let deletedMessages = 0
  let messageCleanupComplete = true
  try {
    deletedMessages = await deleteGroupMessagesByAuthor(targetUid)
  } catch (error) {
    messageCleanupComplete = false
    logger.error('Banned account chat cleanup failed', { targetUid, error })
  }

  return {
    banned: true,
    pseudo: targetProfile.exists ? String(targetProfile.get('pseudo') || targetUser.displayName || '') : targetUser.displayName || '',
    reason: moderationReason(request.data?.reason),
    authDisabled,
    deletedMessages,
    messageCleanupComplete,
  }
})

exports.unbanCommunityUser = onCall(async (request) => {
  await requireActor(request, 'isAdmin')
  const targetUid = assertSafeId(request.data?.targetUid, 'targetUid')
  const banRef = db.doc(`community_bans/${targetUid}`)
  const banSnapshot = await banRef.get()
  if (!banSnapshot.exists) return { unbanned: false }

  const previouslyDisabled = Boolean(banSnapshot.get('previouslyDisabled'))
  if (!previouslyDisabled) {
    await auth.updateUser(targetUid, { disabled: false })
  }
  await banRef.delete()
  return { unbanned: true, authEnabled: !previouslyDisabled }
})
