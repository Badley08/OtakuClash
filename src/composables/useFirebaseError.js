import { useErrorStore } from '@/stores/error.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Traduction des codes d'erreur Firebase Auth en clés lisibles pour l'utilisateur
const AUTH_ERROR_KEYS = {
  'auth/invalid-credential': 'err.authInvalid',
  'auth/wrong-password': 'err.authInvalid',
  'auth/user-not-found': 'err.authInvalid',
  'auth/email-already-in-use': 'err.authEmailUsed',
  'auth/weak-password': 'err.authWeakPassword',
  'auth/too-many-requests': 'err.429Desc',
  'auth/popup-closed-by-user': 'err.authCancelled',
  'auth/network-request-failed': 'err.502Desc',
}

// Composable centralisant la gestion des erreurs Firebase côté client
export function useFirebaseError() {
  const errorStore = useErrorStore()
  const toast = useToastStore()

  // Intercepte une erreur Firestore/Storage/réseau et affiche le bon état
  function handleFirestoreError(error, options = {}) {
    console.error('[OtakuClash] Erreur service :', error)
    const code = error?.code || ''
    const { showPage = true, retry = null } = options

    if (code === 'not-found' || code === 'storage/object-not-found') {
      if (showPage) errorStore.setError('404', retry)
      else toast.error(translate('err.404Title'))
      return '404'
    }

    if (code === 'permission-denied' || code === 'unauthenticated') {
      if (showPage) errorStore.setError('403', retry)
      else toast.error(translate('err.403Title'))
      return '403'
    }

    if (code === 'resource-exhausted') {
      if (showPage) errorStore.setError('429', retry)
      else toast.warning(translate('err.429Desc'))
      return '429'
    }

    if (code === 'internal') {
      if (showPage) errorStore.setError('500', retry)
      else toast.error(translate('err.500Desc'))
      return '500'
    }

    if (code === 'unavailable') {
      if (showPage) errorStore.setError('503', retry)
      else toast.error(translate('err.503Desc'))
      return '503'
    }

    if (showPage) errorStore.setError('502', retry)
    else toast.error(translate('err.502Desc'))
    return '502'
  }

  // Intercepte une erreur Firebase Auth sans exposer le message brut
  function handleAuthError(error) {
    console.error('[OtakuClash] Erreur auth :', error)
    const key = AUTH_ERROR_KEYS[error?.code] || 'err.authGeneric'
    toast.error(translate(key))
    return key
  }

  return {
    handleFirestoreError,
    handleAuthError,
    clearError: errorStore.clearError,
  }
}
