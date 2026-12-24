import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { firebaseAuth } from './config.js'

const googleProvider = new GoogleAuthProvider()

// Connexion avec Google
export async function loginWithGoogle() {
  const credential = await signInWithPopup(firebaseAuth, googleProvider)
  return credential.user
}

// Connexion par email et mot de passe
export async function loginWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password)
  return credential.user
}

// Création de compte par email et mot de passe
export async function registerWithEmail(email, password, displayName = '') {
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
  if (displayName) {
    await updateProfile(credential.user, { displayName })
  }
  return credential.user
}

// Déconnexion de l'utilisateur courant
export async function logoutUser() {
  await signOut(firebaseAuth)
}

// Abonnement aux changements d'état d'authentification
export function subscribeAuthState(callback) {
  return onAuthStateChanged(firebaseAuth, callback)
}

// Envoie l'e-mail de vérification officiel Firebase au compte connecté
export async function sendVerificationEmail() {
  if (!firebaseAuth.currentUser) return false
  await sendEmailVerification(firebaseAuth.currentUser)
  return true
}

// Rafraîchit le statut emailVerified de l'utilisateur courant
export async function reloadCurrentUser() {
  if (!firebaseAuth.currentUser) return null
  await reload(firebaseAuth.currentUser)
  return firebaseAuth.currentUser
}
