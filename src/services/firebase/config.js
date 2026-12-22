import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Configuration publique Firebase du client web
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDWgZcFD0zgAClhegrmJ4inLE_Esx04lu0',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'otakuclash-7c495.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'otakuclash-7c495',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'otakuclash-7c495.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '860769634118',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:860769634118:web:588d4beeed5a219f3b8747',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-2SZ5JVQ3T5',
}

export const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
export const firebaseAuth = getAuth(firebaseApp)
export const firestoreDb = getFirestore(firebaseApp)
