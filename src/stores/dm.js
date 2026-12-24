import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  buildConversationId,
  deleteDmMessageDoc,
  ensureConversationDoc,
  fetchUserConversations,
  retractDmMessageDoc,
  sendDmMessageDoc,
  subscribeDmMessages,
} from '@/services/firebase/dm.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { createMessageReport } from '@/services/firebase/admin.js'

// Store de messagerie privée 1-à-1 en temps réel
export const useDmStore = defineStore('dm', () => {
  const conversations = ref([])
  const activeConversationId = ref('')
  const liveMessages = ref([])
  const deletedLocalIds = ref([])
  const loaded = ref(false)
  const loading = ref(false)
  let unsubscribe = null

  const activeConversation = computed(
    () => conversations.value.find((c) => c.id === activeConversationId.value) || null
  )

  function stopListener() {
    if (typeof unsubscribe === 'function') {
      unsubscribe()
      unsubscribe = null
    }
  }

  function selectConversation(convId) {
    stopListener()
    activeConversationId.value = convId
    liveMessages.value = []
    if (!convId) return
    unsubscribe = subscribeDmMessages(
      convId,
      (messages) => {
        liveMessages.value = messages
      },
      (error) => {
        console.error('[OtakuClash] Erreur flux messages privés :', error)
      }
    )
  }

  async function loadConversations(uid = firebaseAuth.currentUser?.uid) {
    if (!uid) {
      conversations.value = []
      loaded.value = true
      return
    }
    if (loading.value) return
    loading.value = true
    try {
      conversations.value = await fetchUserConversations(uid)
      if (activeConversationId.value && conversations.value.some((conversation) => conversation.id === activeConversationId.value)) {
        selectConversation(activeConversationId.value)
      } else if (activeConversationId.value) {
        activeConversationId.value = ''
        stopListener()
        liveMessages.value = []
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement conversations :', error)
      conversations.value = []
    } finally {
      loaded.value = true
      loading.value = false
    }
  }

  async function openWithUser(currentUser, targetUser) {
    if (!currentUser?.uid || !targetUser?.uid || currentUser.uid === targetUser.uid) return null
    const convId = buildConversationId(currentUser.uid, targetUser.uid)
    const convData = {
      id: convId,
      participants: [currentUser.uid, targetUser.uid],
      participantProfiles: {
        [currentUser.uid]: {
          pseudo: currentUser.pseudo || 'Moi',
          avatarUrl: currentUser.avatarUrl || '',
        },
        [targetUser.uid]: {
          pseudo: targetUser.pseudo || 'Membre',
          avatarUrl: targetUser.avatarUrl || '',
        },
      },
      lastMessage: '',
      updatedAt: Date.now(),
    }

    await ensureConversationDoc(convId, {
      participants: convData.participants,
      participantProfiles: convData.participantProfiles,
    })
    const exists = conversations.value.some((c) => c.id === convId)
    if (!exists) conversations.value.unshift(convData)
    selectConversation(convId)
    return convId
  }

  async function sendMessage({ authorUid, author, text, mediaUrl = '', mediaType = '' }) {
    if (!activeConversationId.value) return
    const payload = {
      authorUid,
      author,
      text: String(text || '').trim(),
      mediaUrl,
      mediaType,
    }
    try {
      await sendDmMessageDoc(activeConversationId.value, payload)
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi message privé :', error)
      throw error
    }
  }

  function canRetract(message, currentUid) {
    return Boolean(message && !message.retracted && message.authorUid === currentUid)
  }

  async function removeMessage(message) {
    if (!message) return null
    if (!deletedLocalIds.value.includes(message.id)) {
      deletedLocalIds.value.push(message.id)
    }
    return 'deleted_local'
  }

  async function removeMessageForEveryone(message, currentUid, canModerate = false) {
    const convId = activeConversationId.value
    if (!convId || !message) return false
    try {
      if (canRetract(message, currentUid)) {
        await retractDmMessageDoc(convId, message.id)
      } else if (canModerate) {
        await deleteDmMessageDoc(convId, message.id)
      } else {
        return false
      }
      const conversation = conversations.value.find((item) => item.id === convId)
      if (conversation?.lastMessageId === message.id) {
        conversation.lastMessage = ''
        conversation.lastMessageId = ''
      }
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur suppression globale message privé :', error)
      throw error
    }
  }

  async function reportMessage(message, reporterUid) {
    const conversation = activeConversation.value
    if (!conversation || !message?.id || !reporterUid) return false
    const targetUid = message.authorUid || (conversation.participants || []).find((uid) => uid !== reporterUid) || ''
    try {
      await createMessageReport({
        targetType: 'dm_message',
        targetId: message.id,
        targetUid,
        targetAuthor: message.author || '',
        messagePreview: String(message.text || (message.mediaType ? `[${message.mediaType}]` : '')).slice(0, 500),
        conversationId: conversation.id,
        reporterUid,
        reason: 'Reported private message',
      })
      return true
    } catch (error) {
      console.error('[OtakuClash] Erreur signalement message privé :', error)
      return false
    }
  }

  return {
    conversations,
    activeConversationId,
    activeConversation,
    liveMessages,
    deletedLocalIds,
    loaded,
    loading,
    loadConversations,
    selectConversation,
    openWithUser,
    sendMessage,
    canRetract,
    removeMessage,
    removeMessageForEveryone,
    reportMessage,
    stopListener,
  }
})
