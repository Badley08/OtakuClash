import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  buildConversationId,
  ensureConversationDoc,
  fetchUserConversations,
  retractDmMessageDoc,
  sendDmMessageDoc,
  subscribeDmMessages,
} from '@/services/firebase/dm.js'
import { firebaseAuth } from '@/services/firebase/config.js'

const RETRACT_WINDOW_MS = 15000

// Store de messagerie privée 1-à-1 en temps réel
export const useDmStore = defineStore('dm', () => {
  const conversations = ref([])
  const activeConversationId = ref('')
  const liveMessages = ref([])
  const deletedLocalIds = ref([])
  const loaded = ref(false)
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
    try {
      conversations.value = await fetchUserConversations(uid)
      if (!activeConversationId.value && conversations.value.length) {
        selectConversation(conversations.value[0].id)
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement conversations :', error)
      conversations.value = []
    } finally {
      loaded.value = true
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

    const exists = conversations.value.some((c) => c.id === convId)
    if (!exists) {
      conversations.value.unshift(convData)
    }
    selectConversation(convId)

    try {
      await ensureConversationDoc(convId, {
        participants: convData.participants,
        participantProfiles: convData.participantProfiles,
      })
    } catch (error) {
      console.error('[OtakuClash] Erreur création conversation :', error)
    }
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
      liveMessages.value.push({
        id: `dm-${Date.now()}`,
        ...payload,
        createdAt: Date.now(),
        retracted: false,
      })
    }
  }

  function canRetract(message, currentUid) {
    if (!message || message.retracted || message.authorUid !== currentUid) return false
    return Date.now() - message.createdAt < RETRACT_WINDOW_MS
  }

  async function removeMessage(message, currentUid) {
    if (!activeConversationId.value || !message) return null
    if (canRetract(message, currentUid)) {
      try {
        await retractDmMessageDoc(activeConversationId.value, message.id)
      } catch (error) {
        console.error('[OtakuClash] Erreur retrait message privé :', error)
      }
      return 'retracted'
    }
    if (!deletedLocalIds.value.includes(message.id)) {
      deletedLocalIds.value.push(message.id)
    }
    return 'deleted_local'
  }

  return {
    conversations,
    activeConversationId,
    activeConversation,
    liveMessages,
    deletedLocalIds,
    loaded,
    loadConversations,
    selectConversation,
    openWithUser,
    sendMessage,
    canRetract,
    removeMessage,
    stopListener,
  }
})
