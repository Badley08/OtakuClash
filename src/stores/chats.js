import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getDemoGroups } from '@/data/demoLoader.js'

const RETRACT_WINDOW_MS = 15000

// Store des groupes et discussions (retrait pour tous < 15s, suppression locale ensuite)
export const useChatsStore = defineStore('chats', () => {
  const groups = ref(getDemoGroups())
  const activeGroupId = ref(groups.value[0]?.id || '')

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

  function createGroup({ name, description, language = 'fr' }) {
    const group = {
      id: `grp-${Date.now()}`,
      name,
      description,
      language,
      membersCount: 1,
      messages: [],
    }
    groups.value.unshift(group)
    activeGroupId.value = group.id
    return group
  }

  return {
    groups,
    activeGroupId,
    activeGroup,
    selectGroup,
    createGroup,
    sendMessage,
    canRetractMessage,
    retractOrDeleteMessage,
  }
})
