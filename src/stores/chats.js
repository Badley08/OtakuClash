import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createFirestoreGroup,
  fetchGroups,
} from '@/services/firebase/firestore.js'
import {
  deleteGroupMessageDoc,
  demoteGroupAdmin,
  promoteGroupAdmin,
  removeGroupMemberDoc,
  retractGroupMessageDoc,
  sendGroupMessageDoc,
  setGroupPinnedMessage,
  subscribeGroupMessages,
  updateGroupMessageReactions,
  updateGroupSettingsDoc,
  fetchGroupAccessRequests,
  fetchGroupMutedMembers,
} from '@/services/firebase/groups.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { useAuthStore } from '@/stores/auth.js'
import {
  banGroupMember as banGroupMemberRequest,
  addGroupMember as addGroupMemberRequest,
  clearGroupMessages as clearGroupMessagesRequest,
  fetchGroupBans,
  joinGroup as joinGroupRequest,
  leaveGroup as leaveGroupRequest,
  muteGroupMember as muteGroupMemberRequest,
  requestGroupAccess as requestGroupAccessRequest,
  reviewGroupAccessRequest as reviewGroupAccessRequestCall,
  unmuteGroupMember as unmuteGroupMemberRequest,
  unbanGroupMember as unbanGroupMemberRequest,
} from '@/services/firebase/moderation.js'
import { createMessageReport } from '@/services/firebase/admin.js'

// Store des groupes style WhatsApp : temps réel onSnapshot, rôles admin, épinglage et médias
export const useChatsStore = defineStore('chats', () => {
  const auth = useAuthStore()
  const groups = ref([])
  const activeGroupId = ref('')
  const liveMessages = ref([])
  const deletedLocalIds = ref([])
  const loaded = ref(false)
  const loading = ref(false)
  let unsubscribeMessages = null

  const activeGroup = computed(
    () => groups.value.find((group) => group.id === activeGroupId.value) || null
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
    if (loading.value) return
    loading.value = true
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
        joinMode: group.joinMode || (group.inviteCode ? 'code' : 'open'),
        rules: String(group.rules || ''),
        avatarUrl: String(group.avatarUrl || ''),
      }))
      if (activeGroupId.value && groups.value.some((group) => group.id === activeGroupId.value)) {
        selectGroup(activeGroupId.value)
      } else {
        activeGroupId.value = ''
        stopMessagesListener()
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement groupes :', error)
      groups.value = []
    } finally {
      loaded.value = true
      loading.value = false
    }
  }

  function selectGroup(groupId) {
    activeGroupId.value = groupId
    const group = groups.value.find((item) => item.id === groupId)
    const uid = firebaseAuth.currentUser?.uid || ''
    const canRead = group && (
      isGlobalModerator(uid)
      || isAdmin(group, uid)
      || (group.memberUids || []).includes(uid)
    )
    if (canRead) {
      startMessagesListener(groupId)
    } else {
      stopMessagesListener()
      liveMessages.value = []
    }
  }

  function isOwner(group, uid) {
    return Boolean(group && uid && group.ownerUid === uid)
  }

  function isAdmin(group, uid) {
    if (!group || !uid) return false
    return group.ownerUid === uid || (group.adminUids || []).includes(uid)
  }

  function isGlobalModerator(uid) {
    if (!uid || uid !== auth.user?.uid) return false
    return (auth.isFounder && auth.user?.emailVerified)
      || ['moderator', 'admin', 'owner'].includes(auth.profile?.role || '')
  }

  function canManageGroup(group, uid) {
    return isAdmin(group, uid) || isGlobalModerator(uid)
  }

  async function createGroup({
    name,
    description,
    language = 'en',
    creatorPseudo = '',
    creatorAvatar = '',
    avatarUrl = '',
    rules = '',
    joinMode = 'open',
    onlyAdminsCanSend = false,
    inviteCode = '',
  }) {
    const ownerUid = firebaseAuth.currentUser?.uid || ''
    if (!ownerUid) throw new Error('An authenticated user is required to create a group.')
    const creatorEntry = { uid: ownerUid, pseudo: creatorPseudo, avatarUrl: creatorAvatar }
    const groupData = {
      ownerUid,
      adminUids: ownerUid ? [ownerUid] : [],
      memberUids: ownerUid ? [ownerUid] : [],
      members: ownerUid ? [creatorEntry] : [],
      pinnedMessage: null,
      onlyAdminsCanSend: Boolean(onlyAdminsCanSend),
      joinMode,
      inviteCode: joinMode === 'code' ? String(inviteCode || '').trim() : '',
      avatarUrl,
      name: String(name || '').trim(),
      description: String(description || '').trim(),
      rules: String(rules || '').trim(),
      language,
      membersCount: 1,
    }
    try {
      const realId = await createFirestoreGroup(groupData)
      const localGroup = { id: realId, ...groupData }
      groups.value.unshift(localGroup)
      selectGroup(realId)
      return localGroup
    } catch (error) {
      console.error('[OtakuClash] Erreur création groupe Firestore :', error)
      throw error
    }
  }

  async function sendMessage({
    authorUid,
    author,
    isFounder,
    text,
    mediaUrl = '',
    mediaType = '',
    replyTo = null,
    mentions = [],
    mentionAll = false,
  }) {
    if (!activeGroup.value) return null
    const members = new Set(activeGroup.value.memberUids || [])
    const payload = {
      authorUid,
      author,
      isFounder: Boolean(isFounder),
      text: String(text || '').trim(),
      mediaUrl,
      mediaType,
      mentions: Array.isArray(mentions)
        ? [...new Set(mentions.filter((uid) => typeof uid === 'string' && members.has(uid)))].slice(0, 50)
        : [],
      mentionAll: Boolean(mentionAll),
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
      throw error
    }
  }

  function canRetractMessage(message, currentUid) {
    if (!message || message.retracted) return false
    return message.authorUid === currentUid
  }

  async function removeMessageForEveryone(message, currentUid) {
    const group = activeGroup.value
    if (!group || !message || message.retracted) return false
    const canManage = canManageGroup(group, currentUid)
    const canRetract = canRetractMessage(message, currentUid)
    if (!canManage && !canRetract) return false
    try {
      if (canRetract && !canManage) {
        await retractGroupMessageDoc(group.id, message.id)
      } else {
        if (group.pinnedMessage?.id === message.id) {
          await updateGroupSettingsDoc(group.id, { pinnedMessage: null })
          group.pinnedMessage = null
        }
        await deleteGroupMessageDoc(group.id, message.id)
      }
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression du message :', error)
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
      await removeMessageForEveryone(message, currentUid)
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
    try {
      await updateGroupSettingsDoc(group.id, patch)
      Object.assign(group, patch)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur paramètres groupe :', error)
      return false
    }
  }

  async function clearMessages() {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return false
    try {
      await clearGroupMessagesRequest(group.id)
      liveMessages.value = []
      group.pinnedMessage = null
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression de l’historique du groupe :', error)
      return false
    }
  }

  async function banMember(memberUid, reason = '') {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid) || !memberUid) return false
    try {
      const result = await banGroupMemberRequest(group.id, memberUid, reason)
      group.members = (group.members || []).filter((member) => member.uid !== memberUid)
      group.memberUids = (group.memberUids || []).filter((uid) => uid !== memberUid)
      group.adminUids = (group.adminUids || []).filter((uid) => uid !== memberUid)
      group.membersCount = group.members.length
      return result
    } catch (error) {
      console.error('[OtakuClash] Erreur bannissement membre du groupe :', error)
      return false
    }
  }

  async function unbanMember(memberUid) {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid) || !memberUid) return false
    try {
      await unbanGroupMemberRequest(group.id, memberUid)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur levée de bannissement du groupe :', error)
      return false
    }
  }

  async function getBannedMembers() {
    if (!activeGroup.value || !canManageGroup(activeGroup.value, auth.user?.uid)) return []
    try {
      return await fetchGroupBans(activeGroup.value.id)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement des bannissements du groupe :', error)
      return []
    }
  }

  async function reportMessage(message, reporterUid) {
    const group = activeGroup.value
    if (!group || !message?.id || !reporterUid) return false
    try {
      await createMessageReport({
        targetType: 'group_message',
        targetId: message.id,
        targetUid: message.authorUid || '',
        targetAuthor: message.author || '',
        messagePreview: String(message.text || (message.mediaType ? `[${message.mediaType}]` : '')).slice(0, 500),
        groupId: group.id,
        reporterUid,
        reason: 'Reported message',
      })
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur signalement message :', error)
      return false
    }
  }

  async function joinSelectedGroup(code = '') {
    const group = activeGroup.value
    if (!group) return { ok: false, reason: 'no_group' }
    try {
      const result = await joinGroupRequest(group.id, String(code || '').trim())
      if (result.member) {
        if (!group.memberUids.includes(result.member.uid)) group.memberUids.push(result.member.uid)
        if (!group.members.some((member) => member.uid === result.member.uid)) group.members.push(result.member)
        group.membersCount = group.members.length
      }
      selectGroup(group.id)
      return { ok: true, ...result }
    } catch (error) {
      console.error('[OtakuClash] Erreur pour rejoindre le groupe :', error)
      throw error
    }
  }

  async function requestGroupAccess(targetUid = '') {
    const group = activeGroup.value
    if (!group) return false
    try {
      return await requestGroupAccessRequest(group.id, targetUid)
    } catch (error) {
      console.error('[OtakuClash] Erreur demande d’accès au groupe :', error)
      throw error
    }
  }

  async function getGroupAccessRequests() {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return []
    try {
      return await fetchGroupAccessRequests(group.id)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement des demandes du groupe :', error)
      throw error
    }
  }

  async function reviewGroupAccessRequest(targetUid, decision) {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return false
    try {
      const result = await reviewGroupAccessRequestCall(group.id, targetUid, decision)
      if (decision === 'approve') await loadRealGroups()
      return result.reviewed
    } catch (error) {
      console.error('[OtakuClash] Erreur traitement demande du groupe :', error)
      throw error
    }
  }

  async function getGroupMutedMembers() {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return []
    try {
      return await fetchGroupMutedMembers(group.id)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement des membres en sourdine :', error)
      throw error
    }
  }

  async function muteMember(memberUid, durationMinutes) {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return false
    try {
      await muteGroupMemberRequest(group.id, memberUid, durationMinutes)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur mise en sourdine du membre :', error)
      throw error
    }
  }

  async function unmuteMember(memberUid) {
    const group = activeGroup.value
    if (!group || !canManageGroup(group, auth.user?.uid)) return false
    try {
      await unmuteGroupMemberRequest(group.id, memberUid)
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur réactivation du membre :', error)
      throw error
    }
  }

  async function leaveActiveGroup() {
    const group = activeGroup.value
    if (!group) return false
    try {
      await leaveGroupRequest(group.id)
      group.memberUids = group.memberUids.filter((uid) => uid !== auth.user?.uid)
      group.members = group.members.filter((member) => member.uid !== auth.user?.uid)
      group.adminUids = group.adminUids.filter((uid) => uid !== auth.user?.uid)
      group.membersCount = group.members.length
      activeGroupId.value = ''
      stopMessagesListener()
      liveMessages.value = []
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur pour quitter le groupe :', error)
      throw error
    }
  }

  async function togglePinMessage(message) {
    const group = activeGroup.value
    if (!group) return
    const nextPinned =
      group.pinnedMessage?.id === message?.id
        ? null
        : {
            id: message.id,
            authorUid: message.authorUid || '',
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
    try {
      const result = await addGroupMemberRequest(group.id, member.uid)
      const newMember = result.member || member
      if (!group.memberUids.includes(member.uid)) group.memberUids.push(member.uid)
      if (!group.members.some((item) => item.uid === member.uid)) {
        group.members.push(newMember)
      }
      group.membersCount = group.members.length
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
    loading,
    loadRealGroups,
    selectGroup,
    stopMessagesListener,
    isOwner,
    isAdmin,
    isGlobalModerator,
    canManageGroup,
    createGroup,
    sendMessage,
    canRetractMessage,
    removeMessageForEveryone,
    deleteMessageLocally,
    retractOrDeleteMessage,
    toggleReaction,
    updateSettings,
    clearMessages,
    banMember,
    unbanMember,
    getBannedMembers,
    reportMessage,
    joinSelectedGroup,
    requestGroupAccess,
    getGroupAccessRequests,
    reviewGroupAccessRequest,
    getGroupMutedMembers,
    muteMember,
    unmuteMember,
    leaveActiveGroup,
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
