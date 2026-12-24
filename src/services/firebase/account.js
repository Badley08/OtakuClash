import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
} from 'firebase/auth'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { firebaseApp, firebaseAuth } from './config.js'

const functions = getFunctions(firebaseApp)

function clearLocalAccountData(uid) {
  try {
    const keys = [
      'otakuclash_saved_posts_v1',
      'otakuclash_social_v1',
      'otakuclash_settings_v1',
    ]
    const uidPrefixes = [
      `otakuclash_chat_media_quota_${uid}_`,
      `otakuclash_lib_xp_${uid}_`,
    ]

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (key && uidPrefixes.some((prefix) => key.startsWith(prefix))) {
        keys.push(key)
      }
    }

    let cleared = true
    for (const key of keys) {
      try {
        localStorage.removeItem(key)
      } catch (error) {
        console.error('[OtakuClash] Échec du nettoyage des données locales :', error)
        cleared = false
      }
    }
    return cleared
  } catch (error) {
    console.error('[OtakuClash] Échec du nettoyage des données locales :', error)
    return false
  }
}

export async function deleteOwnAccount(password = '') {
  const user = firebaseAuth.currentUser
  if (!user) {
    throw new Error('Aucun compte connecté à supprimer.')
  }

  const providers = user.providerData.map((provider) => provider.providerId)
  if (providers.includes('password')) {
    if (!password) {
      const error = new Error('Le mot de passe est requis.')
      error.code = 'auth/missing-password'
      throw error
    }
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password)
    )
  } else if (providers.includes('google.com')) {
    await reauthenticateWithPopup(user, new GoogleAuthProvider())
  } else {
    const error = new Error('Reconnecte-toi avant de supprimer ton compte.')
    error.code = 'auth/requires-recent-login'
    throw error
  }

  await user.getIdToken(true)
  await httpsCallable(functions, 'deleteOwnAccount')()

  const localDataCleared = clearLocalAccountData(user.uid)
  await signOut(firebaseAuth)
  return { localDataCleared }
}
