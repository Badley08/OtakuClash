import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Vérifie la session avant toute interaction (like, commentaire, post, chat, quiz)
export function useAuthGuard() {
  const auth = useAuthStore()
  const toast = useToastStore()

  function requireAuth(actionCallback) {
    if (auth.isAuthenticated) {
      if (typeof actionCallback === 'function') {
        actionCallback()
      }
      return true
    }
    toast.warning(translate('toast.loginRequired'))
    auth.openAuthModal('login')
    return false
  }

  return {
    requireAuth,
  }
}
