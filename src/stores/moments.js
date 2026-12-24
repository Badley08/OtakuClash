import { defineStore } from 'pinia'
import { ref } from 'vue'
import { createMoment, deleteMomentDoc, subscribeMoments } from '@/services/firebase/moments.js'

export const useMomentsStore = defineStore('moments', () => {
  const moments = ref([])
  const activeMoment = ref(null)
  const loaded = ref(false)
  let unsubscribe = null
  let listeningUid = ''

  function loadMoments(uid = '') {
    if (unsubscribe && listeningUid === uid) return
    if (typeof unsubscribe === 'function') unsubscribe()
    moments.value = []
    loaded.value = false
    listeningUid = uid
    unsubscribe = subscribeMoments(
      uid,
      (nextMoments) => {
        moments.value = nextMoments
        if (activeMoment.value) {
          activeMoment.value = nextMoments.find((moment) => moment.id === activeMoment.value.id) || null
        }
        loaded.value = true
      },
      (error) => {
        console.error('[OtakuClash] Erreur chargement des Moments :', error)
        loaded.value = true
      }
    )
  }

  async function publishMoment(payload) {
    if (!payload.authorUid) throw new Error('authentication_required')
    return createMoment(payload)
  }

  async function deleteMoment(momentId) {
    const moment = moments.value.find((item) => item.id === momentId)
    if (!moment || moment.authorUid !== listeningUid) return false
    await deleteMomentDoc(momentId)
    moments.value = moments.value.filter((item) => item.id !== momentId)
    if (activeMoment.value?.id === momentId) activeMoment.value = null
    return true
  }

  function openMoment(moment) {
    activeMoment.value = moment
  }

  function closeMoment() {
    activeMoment.value = null
  }

  function stopListening() {
    if (typeof unsubscribe === 'function') unsubscribe()
    unsubscribe = null
    listeningUid = ''
  }

  return {
    moments,
    activeMoment,
    loaded,
    loadMoments,
    publishMoment,
    deleteMoment,
    openMoment,
    closeMoment,
    stopListening,
  }
})
