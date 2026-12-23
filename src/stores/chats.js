import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createFirestoreGroup,
  fetchGroups,
  retractFirestoreGroupMessage,
  sendFirestoreGroupMessage,
} from '@/services/firebase/firestore.js'
import { firebaseAuth } from '@/services/firebase/config.js'

const RETRACT_WINDOW_MS = 15000

// Store des groupes et discussions connecté à Firestore
export const useChatsStore = defineStore('chats', () => {
  const groups = ref([])
  const activeGroupId = ref('')
  const loaded = ref(false)

  const activeGroup = computed(
    () => groups.value.find((group) => group.id === activeGroupId.value) || groups.value[0] || null
  )

  async function loadRealGroups() {
    try {
      groups.value = await fetchGroups(30)
      if (!activeGroupId.value && groups.value.length) {
        activeGroupId.value = groups.value[0].id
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
  }

  async function createGroup({ name, description, language = 'fr' }) {
    const ownerUid = firebaseAuth.currentUser?.uid || ''
    const group = {
      id: `grp-${Date.now()}`,
      ownerUid,
      name,
      description,
      language,
      membersCount: 1,
      messages: [],
    }
    groups.value.unshift(group)
    activeGroupId.value = group.id

    try {
      group.id = await createFirestoreGroup({
        ownerUid,
        name,
        description,
        language,
      })
      activeGroupId.value = group.id
    } catch (error) {
      console.error('[OtakuClash] Erreur création groupe Firestore :', error)
    }
    return group
  }

  async function sendMessage({ authorUid, author, isFounder, text }) {
    if (!activeGroup.value) return null
    const message = {
      id: `m-${Date.now()}`,
      authorUid,
      author,
      isFounder: Boolean(isFounder),
      text: text.trim(),
      createdAt: Date.now(),
      deletedForMe: false,
      retracted: false,
    }
    activeGroup.value.messages.push(message)

    try {
      message.id = await sendFirestoreGroupMessage(activeGroup.value.id, {
        authorUid,
        author,
        isFounder: Boolean(isFounder),
        text: message.text,
      })
    } catch (error) {
      console.error('[OtakuClash] Erreur envoi message Firestore :', error)
    }
    return message
  }

  function canRetractMessage(message, currentUid) {
    if (!message || message.retracted) return false
    if (message.authorUid !== currentUid) return false
    return Date.now() - message.createdAt < RETRACT_WINDOW_MS
  }

  function retractOrDeleteMessage(messageId, currentUid) {
    if (!activeGroup.value) return null
    const target = activeGroup.value.messages.find((msg) => msg.id === messageId)
    if (!target) return null
    if (canRetractMessage(target, currentUid)) {
      target.retracted = true
      target.text = ''
      retractFirestoreGroupMessage(activeGroup.value.id, messageId).catch((error) => {
        console.error('[OtakuClash] Erreur retrait message Firestore :', error)
      })
      return 'retracted'
    }
    target.deletedForMe = true
    return 'deleted_local'
  }

  return {
    groups,
    activeGroupId,
    activeGroup,
    loaded,
    loadRealGroups,
    selectGroup,
    createGroup,
    sendMessage,
    canRetractMessage,
    retractOrDeleteMessage,
  }
})
