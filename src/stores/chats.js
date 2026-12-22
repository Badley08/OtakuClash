import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SEED_GROUPS } from '@/data/seed.js'

const RETRACT_WINDOW_MS = 15000

// Store des groupes et discussions (retrait pour tous < 15s, suppression locale ensuite)
export const useChatsStore = defineStore('chats', () => {
  const groups = ref(SEED_GROUPS.map((group) => ({ ...group, messages: [...group.messages] })))
  const activeGroupId = ref(SEED_GROUPS[0]?.id || '')

  const activeGroup = computed(
    () => groups.value.find((group) => group.id === activeGroupId.value) || groups.value[0] || null
  )

  function selectGroup(groupId) {
    activeGroupId.value = groupId
  }

  function sendMessage({ authorUid, author, isFounder, text }) {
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
      return 'retracted'
    }
    target.deletedForMe = true
    return 'deleted_local'
  }

  return {
    groups,
    activeGroupId,
    activeGroup,
    selectGroup,
    sendMessage,
    canRetractMessage,
    retractOrDeleteMessage,
  }
})
