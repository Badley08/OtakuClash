import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  createEventDoc,
  fetchEvents,
  toggleEventParticipantDoc,
} from '@/services/firebase/events.js'
import { firebaseAuth } from '@/services/firebase/config.js'

// Store des événements communautaires (cosplay, quiz, séries, clubs)
export const useEventsStore = defineStore('events', () => {
  const events = ref([])
  const loaded = ref(false)

  async function loadEvents() {
    try {
      events.value = await fetchEvents(30)
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement événements :', error)
      events.value = []
    } finally {
      loaded.value = true
    }
  }

  async function createEvent({ title, description, date, category, creatorName }) {
    const creatorUid = firebaseAuth.currentUser?.uid || ''
    if (!creatorUid) throw new Error('authentication_required')
    const local = {
      id: '',
      title: title.trim(),
      description: description.trim(),
      date,
      category: category || 'communaute',
      creatorName,
      creatorUid,
      participants: creatorUid ? [creatorUid] : [],
    }
    try {
      local.id = await createEventDoc(local)
      events.value.unshift(local)
      return local
    } catch (error) {
      console.error('[OtakuClash] Erreur création événement :', error)
      throw error
    }
  }

  async function toggleParticipation(eventId) {
    const uid = firebaseAuth.currentUser?.uid
    const target = events.value.find((e) => e.id === eventId)
    if (!uid || !target) return false
    const list = Array.isArray(target.participants) ? target.participants : []
    const joining = !list.includes(uid)

    try {
      const joined = await toggleEventParticipantDoc(eventId, uid, joining)
      target.participants = joined
        ? [...new Set([...list, uid])]
        : list.filter((id) => id !== uid)
      return joined
    } catch (error) {
      console.error('[OtakuClash] Erreur participation événement :', error)
      throw error
    }
  }

  return {
    events,
    loaded,
    loadEvents,
    createEvent,
    toggleParticipation,
  }
})
