import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  fetchUserNotifications,
  markNotificationRead,
} from '@/services/firebase/notifications.js'
import { firebaseAuth } from '@/services/firebase/config.js'

// Store des notifications internes (abonnements, likes, commentaires, mentions, niveaux)
export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const loaded = ref(false)
  const loading = ref(false)

  const unreadCount = computed(() => items.value.filter((n) => !n.read).length)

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
    target.read = true
    try {
      await markNotificationRead(notifId)
    } catch (error) {
      console.error('[OtakuClash] Erreur lecture notification :', error)
    }
  }

  async function markAllAsRead() {
    const unread = items.value.filter((item) => !item.read)
    for (const notif of unread) {
      await markAsRead(notif.id)
    }
  }

  return {
    items,
    loaded,
    loading,
    unreadCount,
    loadNotifications,
    markAsRead,
    markAllAsRead,
  }
})
