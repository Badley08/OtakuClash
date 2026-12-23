import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createFirestoreGroup,
  fetchGroups,
} from '@/services/firebase/firestore.js'
import {
  addGroupMember,
  demoteGroupAdmin,
  promoteGroupAdmin,
  removeGroupMemberDoc,
  retractGroupMessageDoc,
  sendGroupMessageDoc,
  setGroupPinnedMessage,
  subscribeGroupMessages,
  updateGroupMessageReactions,
  updateGroupSettingsDoc,
} from '@/services/firebase/groups.js'
import { firebaseAuth } from '@/services/firebase/config.js'

const RETRACT_WINDOW_MS = 15000

// Store des groupes style WhatsApp : temps réel onSnapshot, rôles admin, épinglage et médias
export const useChatsStore = defineStore('chats', () => {
  const groups = ref([])
  const activeGroupId = ref('')
  const liveMessages = ref([])
  const deletedLocalIds = ref([])
  const loaded = ref(false)
  let unsubscribeMessages = null

  const activeGroup = computed(
    () => groups.value.find((group) => group.id === activeGroupId.value) || groups.value[0] || null
  )

  function stopMessagesListener() {
    if (typeof unsubscribeMessages === 'function') {
      unsubscribeMessages()
      unsubscribeMessages = null
    }
  }

  function startMessagesListener(groupId) {
    stopMessagesListener()
    liveMessages.value = []
    if (!groupId) return
    unsubscribeMessages = subscribeGroupMessages(
      groupId,
      (messages) => {
        liveMessages.value = messages
      },
      (error) => {
        console.error('[OtakuClash] Erreur flux temps réel groupe :', error)
      }
    )
  }

  async function loadRealGroups() {
    try {
      const remote = await fetchGroups(30)
      groups.value = remote.map((group) => ({
        ...group,
        adminUids: Array.isArray(group.adminUids)
          ? group.adminUids
          : group.ownerUid
            ? [group.ownerUid]
            : [],
        memberUids: Array.isArray(group.memberUids)
          ? group.memberUids
          : group.ownerUid
            ? [group.ownerUid]
            : [],
        members: Array.isArray(group.members) ? group.members : [],
        pinnedMessage: group.pinnedMessage || null,
        polls: Array.isArray(group.polls) ? group.polls : [],
        onlyAdminsCanSend: Boolean(group.onlyAdminsCanSend),
        inviteCode: String(group.inviteCode || ''),
      }))
      if (!activeGroupId.value && groups.value.length) {
        selectGroup(groups.value[0].id)
      } else if (activeGroupId.value) {
        startMessagesListener(activeGroupId.value)
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement groupes :', error)
      groups.value = []
    } finally {
      loaded.value = true
    }
  }

  function selectGroup(groupId) {
    activeGroupId.value = groupId
    startMessagesListener(groupId)
  }

  function isOwner(group, uid) {
    return Boolean(group && uid && group.ownerUid === uid)
  }

  function isAdmin(group, uid) {
    if (!group || !uid) return false
    return group.ownerUid === uid || (group.adminUids || []).includes(uid)
  }

  async function createGroup({
    name,
    description,
    language = 'fr',
    creatorPseudo = 'Créateur',
    creatorAvatar = '',
    onlyAdminsCanSend = false,
    inviteCode = '',
  }) {
    const ownerUid = firebaseAuth.currentUser?.uid || ''
    const creatorEntry = { uid: ownerUid, pseudo: creatorPseudo, avatarUrl: creatorAvatar }
    const groupData = {
      ownerUid,
      adminUids: ownerUid ? [ownerUid] : [],
      memberUids: ownerUid ? [ownerUid] : [],
      members: ownerUid ? [creatorEntry] : [],
      pinnedMessage: null,
      onlyAdminsCanSend: Boolean(onlyAdminsCanSend),
      inviteCode: String(inviteCode || '').trim(),
      name,
      description,
      language,
      membersCount: 1,
    }
    const localGroup = { id: `grp-${Date.now()}`, ...groupData }
    groups.value.unshift(localGroup)
    activeGroupId.value = localGroup.id

    try {
      const realId = await createFirestoreGroup(groupData)
      localGroup.id = realId
      selectGroup(realId)
    } catch (error) {
      console.error('[OtakuClash] Erreur création groupe Firestore :', error)
    }
    return localGroup
  }

  async function sendMessage({ authorUid, author, isFounder, text, mediaUrl = '', mediaType = '', replyTo = null }) {
    if (!activeGroup.value) return null
    const payload = {
      authorUid,
      author,
      isFounder: Boolean(isFounder),
      text: String(text || '').trim(),
      mediaUrl,
      mediaType,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            author: replyTo.author,
            text: replyTo.text || (replyTo.mediaType === 'video' ? 'Vidéo' : 'Photo'),
          }
        : null,
    }
    try {
      return await sendGroupMessageDoc(activeGroup.value.id, payload)
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi message Firestore :', error)
      liveMessages.value.push({
        id: `m-${Date.now()}`,
        ...payload,
        createdAt: Date.now(),
        retracted: false,
      })
      return null
    }
  }

  function canRetractMessage(message, currentUid) {
    if (!message || message.retracted) return false
    if (message.authorUid !== currentUid) return false
    return Date.now() - message.createdAt < RETRACT_WINDOW_MS
  }

  async function retractForEveryone(message, currentUid) {
    if (!activeGroup.value || !message || message.retracted) return false
    const allowed = canRetractMessage(message, currentUid) || isAdmin(activeGroup.value, currentUid)
    if (!allowed) return false
    message.retracted = true
    message.text = ''
    message.mediaUrl = ''
    message.mediaType = ''
    try {
      await retractGroupMessageDoc(activeGroup.value.id, message.id)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression pour tous :', error)
      return false
    }
  }

  async function deleteMessageLocally(message) {
    if (!message) return
    if (!deletedLocalIds.value.includes(message.id)) {
      deletedLocalIds.value.push(message.id)
    }
  }

  async function retractOrDeleteMessage(message, currentUid) {
    if (!activeGroup.value || !message) return null
    if (canRetractMessage(message, currentUid)) {
      await retractForEveryone(message, currentUid)
      return 'retracted'
    }
    await deleteMessageLocally(message)
    return 'deleted_local'
  }

  // Ajout / retrait toggleable d'une réaction par UID utilisateur
  async function toggleReaction(message, emoji, uid) {
    if (!activeGroup.value || !message || !uid) return
    const next = {}
    const current = message.reactions || {}
    for (const [key, val] of Object.entries(current)) {
      next[key] = Array.isArray(val) ? [...val] : []
    }
    const list = next[emoji] || []
    const idx = list.indexOf(uid)
    if (idx >= 0) {
      list.splice(idx, 1)
    } else {
      list.push(uid)
    }
    if (list.length === 0) {
      delete next[emoji]
    } else {
      next[emoji] = list
    }
    message.reactions = next

    try {
      await updateGroupMessageReactions(activeGroup.value.id, message.id, next)
    } catch (error) {
      console.error('[OtakuClash] Erreur réaction message :', error)
    }
  }

  async function updateSettings(patch) {
    const group = activeGroup.value
    if (!group) return false
    Object.assign(group, patch)
    try {
      await updateGroupSettingsDoc(group.id, patch)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur paramètres groupe :', error)
      return false
    }
  }

  async function joinWithInviteCode(code, member) {
    const group = activeGroup.value
    if (!group) return { ok: false, reason: 'no_group' }
    if (group.inviteCode && String(code || '').trim() !== group.inviteCode) {
      return { ok: false, reason: 'invalid_code' }
    }
    const ok = await inviteMember(member)
    return { ok: true, added: ok }
  }

  async function togglePinMessage(message) {
    const group = activeGroup.value
    if (!group) return
    const nextPinned =
      group.pinnedMessage?.id === message?.id
        ? null
        : {
            id: message.id,
            author: message.author,
            text: message.text || (message.mediaType === 'video' ? 'Vidéo' : 'Photo'),
          }
    group.pinnedMessage = nextPinned
    try {
      await setGroupPinnedMessage(group.id, nextPinned)
    } catch (error) {
      console.error('[OtakuClash] Erreur épinglage message :', error)
    }
  }

  async function promoteMember(memberUid) {
    const group = activeGroup.value
    if (!group) return false
    if (!group.adminUids.includes(memberUid)) {
      group.adminUids.push(memberUid)
    }
    try {
      await promoteGroupAdmin(group.id, memberUid)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur promotion admin :', error)
      return false
    }
  }

  async function demoteMember(memberUid) {
    const group = activeGroup.value
    if (!group || memberUid === group.ownerUid) return false
    group.adminUids = group.adminUids.filter((id) => id !== memberUid)
    try {
      await demoteGroupAdmin(group.id, memberUid)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur retrait admin :', error)
      return false
    }
  }

  async function inviteMember(member) {
    const group = activeGroup.value
    if (!group || !member?.uid) return false
    if (group.memberUids.includes(member.uid)) return false
    group.memberUids.push(member.uid)
    group.members.push({
      uid: member.uid,
      pseudo: member.pseudo,
      avatarUrl: member.avatarUrl || '',
    })
    group.membersCount = group.members.length
    try {
      await addGroupMember(group.id, member)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur invitation membre :', error)
      return false
    }
  }

  // Impossible de virer le créateur ou un administrateur
  async function kickMember(memberUid) {
    const group = activeGroup.value
    if (!group) return { ok: false, reason: 'no_group' }
    if (memberUid === group.ownerUid || group.adminUids.includes(memberUid)) {
      return { ok: false, reason: 'is_admin' }
    }
    const updatedMembers = (group.members || []).filter((m) => m.uid !== memberUid)
    group.members = updatedMembers
    group.memberUids = group.memberUids.filter((id) => id !== memberUid)
    group.membersCount = updatedMembers.length
    try {
      await removeGroupMemberDoc(group.id, memberUid, updatedMembers)
      return { ok: true }
    } catch (error) {
      console.error('[OtakuClash] Erreur retrait membre :', error)
      return { ok: false, reason: 'network' }
    }
  }

  async function createPoll({ question, options, author }) {
    const group = activeGroup.value
    if (!group) return
    const poll = {
      id: `poll-${Date.now()}`,
      question,
      options,
      author,
      votes: {},
      createdAt: Date.now(),
    }
    const nextPolls = [poll, ...(group.polls || [])]
    group.polls = nextPolls
    try {
      await updateGroupSettingsDoc(group.id, { polls: nextPolls })
    } catch (error) {
      console.error('[OtakuClash] Erreur création sondage :', error)
    }
  }

  async function votePoll(pollId, optionIndex, uid) {
    const group = activeGroup.value
    if (!group || !uid) return
    const poll = (group.polls || []).find((p) => p.id === pollId)
    if (!poll) return
    const nextVotes = {}
    for (const [k, v] of Object.entries(poll.votes || {})) {
      nextVotes[k] = Array.isArray(v) ? v.filter((id) => id !== uid) : []
    }
    nextVotes[optionIndex] = [...(nextVotes[optionIndex] || []), uid]
    poll.votes = nextVotes
    try {
      await updateGroupSettingsDoc(group.id, { polls: group.polls })
    } catch (error) {
      console.error('[OtakuClash] Erreur vote sondage :', error)
    }
  }

  async function deletePoll(pollId) {
    const group = activeGroup.value
    if (!group) return
    group.polls = (group.polls || []).filter((p) => p.id !== pollId)
    try {
      await updateGroupSettingsDoc(group.id, { polls: group.polls })
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression sondage :', error)
    }
  }

  return {
    groups,
    activeGroupId,
    activeGroup,
    liveMessages,
    deletedLocalIds,
    loaded,
    loadRealGroups,
    selectGroup,
    stopMessagesListener,
    isOwner,
    isAdmin,
    createGroup,
    sendMessage,
    canRetractMessage,
    retractForEveryone,
    deleteMessageLocally,
    retractOrDeleteMessage,
    toggleReaction,
    updateSettings,
    joinWithInviteCode,
    createPoll,
    votePoll,
    deletePoll,
    togglePinMessage,
    promoteMember,
    demoteMember,
    inviteMember,
    kickMember,
  }
})
