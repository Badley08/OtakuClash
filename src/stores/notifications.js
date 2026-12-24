import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  deleteNotifications as deleteNotificationsRequest,
  fetchUserNotifications,
  markNotificationRead,
  markNotificationsRead,
  subscribeUserNotifications,
} from '@/services/firebase/notifications.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { useToastStore } from './toast.js'
import { translate } from '@/i18n/index.js'

// Store des notifications internes (abonnements, likes, commentaires, mentions, niveaux)
export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const loaded = ref(false)
  const loading = ref(false)
  let stopNotifications = null
  let initialSnapshotReceived = false

  const unreadCount = computed(() => items.value.filter((n) => !n.read).length)

  function stopListening() {
    stopNotifications?.()
    stopNotifications = null
    initialSnapshotReceived = false
  }

  function syncForUser(uid) {
    stopListening()
    items.value = []
    loaded.value = false
    if (!uid) {
      loaded.value = true
      return null
    }
    loading.value = true
    stopNotifications = subscribeUserNotifications(
      uid,
      (nextItems) => {
        if (initialSnapshotReceived) {
          const previousIds = new Set(items.value.map((item) => item.id))
          const newItems = nextItems.filter((item) => !previousIds.has(item.id) && !item.read)
          if (newItems.length) {
            const toast = useToastStore()
            toast.info(
              newItems.length === 1
                ? newItems[0].message || newItems[0].title
                : translate('notifications.newReceived', { count: newItems.length })
            )
          }
        }
        initialSnapshotReceived = true
        items.value = nextItems
        loaded.value = true
        loading.value = false
      },
      (error) => {
        console.error('[OtakuClash] Erreur écoute notifications :', error)
        loading.value = false
        loaded.value = true
      }
    )
    return stopNotifications
  }

  async function loadNotifications(uid = firebaseAuth.currentUser?.uid) {
    if (!uid) {
      items.value = []
      loaded.value = true
      return
    }
    loading.value = true
    try {
      items.value = await fetchUserNotifications(uid, 30)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement notifications :', error)
      items.value = []
    } finally {
      loaded.value = true
      loading.value = false
    }
  }

  async function markAsRead(notifId) {
    const target = items.value.find((item) => item.id === notifId)
    if (!target || target.read) return
    const previousRead = target.read
    target.read = true
    try {
      await markNotificationRead(notifId)
    } catch (error) {
      target.read = previousRead
      console.error('[OtakuClash] Erreur lecture notification :', error)
      throw error
    }
  }

  async function markAllAsRead() {
    const unread = items.value.filter((item) => !item.read)
    if (!unread.length) return
    unread.forEach((item) => { item.read = true })
    try {
      await markNotificationsRead(unread.map((item) => item.id))
    } catch (error) {
      unread.forEach((item) => { item.read = false })
      console.error('[OtakuClash] Erreur lecture notifications :', error)
      throw error
    }
  }

  async function deleteSelected(notifIds) {
    const ids = new Set(notifIds)
    const removed = items.value.filter((item) => ids.has(item.id))
    if (!removed.length) return
    items.value = items.value.filter((item) => !ids.has(item.id))
    try {
      await deleteNotificationsRequest(removed.map((item) => item.id))
    } catch (error) {
      items.value = [...items.value, ...removed].sort((a, b) => b.createdAt - a.createdAt)
      console.error('[OtakuClash] Erreur suppression notifications :', error)
      throw error
    }
  }

  return {
    items,
    loaded,
    loading,
    unreadCount,
    syncForUser,
    stopListening,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    deleteSelected,
  }
})
