import { defineStore } from 'pinia'
import { ref } from 'vue'

// Store global d'erreurs HTTP/Firebase (403, 404, 429, 500, 502, 503)
// Les détails techniques restent uniquement dans la console navigateur.
export const useErrorStore = defineStore('error', () => {
  const errorState = ref(null) // null | '403' | '404' | '429' | '500' | '502' | '503'
  const lastRetry = ref(null)

  function setError(code, retryCallback = null) {
    errorState.value = code
    lastRetry.value = typeof retryCallback === 'function' ? retryCallback : null
  }

  function clearError() {
    errorState.value = null
    lastRetry.value = null
  }

  async function retry() {
    const fn = lastRetry.value
    clearError()
    if (fn) {
      await fn()
    }
  }

  return {
    errorState,
    lastRetry,
    setError,
    clearError,
    retry,
  }
})
