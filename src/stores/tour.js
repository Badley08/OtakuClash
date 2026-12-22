import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { TOUR_STEPS } from '@/data/tourSteps.js'

const STORAGE_KEY = 'otakuclash_tour_completed_v1'

// Store d'état du Product Tour interactif
export const useTourStore = defineStore('tour', () => {
  const isOpen = ref(false)
  const stepIndex = ref(0)
  const completed = ref(localStorage.getItem(STORAGE_KEY) === 'true')

  const totalSteps = computed(() => TOUR_STEPS.length)
  const currentStep = computed(() => TOUR_STEPS[stepIndex.value] || null)
  const isFirst = computed(() => stepIndex.value === 0)
  const isLast = computed(() => stepIndex.value >= TOUR_STEPS.length - 1)

  function start(force = false) {
    if (!force && completed.value) return
    stepIndex.value = 0
    isOpen.value = true
  }

  function next() {
    if (isLast.value) {
      finish()
      return
    }
    stepIndex.value += 1
  }

  function prev() {
    if (stepIndex.value > 0) {
      stepIndex.value -= 1
    }
  }

  function finish() {
    isOpen.value = false
    completed.value = true
    try {
      localStorage.setItem(STORAGE_KEY, 'true')
    } catch {
      // Ignore si le stockage local est indisponible
    }
  }

  return {
    isOpen,
    stepIndex,
    completed,
    totalSteps,
    currentStep,
    isFirst,
    isLast,
    start,
    next,
    prev,
    finish,
  }
})
