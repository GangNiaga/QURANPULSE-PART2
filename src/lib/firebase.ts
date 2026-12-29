'use client'

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore'
import firebaseConfig from '../../firebase-applet-config.json'

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

function initFirestoreDb(firebaseApp: FirebaseApp): Firestore {
  // CRITICAL: Explicitly pass firebaseConfig.firestoreDatabaseId (never default to '(default)').
  // Force long-polling so proxies, mobile carriers, and iframe previews never stall on WebChannel streams.
  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    )
  } catch {
    return getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId)
  }
}

export const db = initFirestoreDb(app)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider)
}

export async function logOut() {
  return signOut(auth)
}

let connectionTested = false

export async function testConnection() {
  if (connectionTested) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  connectionTested = true
  try {
    await getDocFromServer(doc(db, 'test', 'connection'))
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      // eslint-disable-next-line no-console
      console.error('Please check your Firebase configuration.')
    }
  }
}

if (typeof window !== 'undefined') {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.addEventListener('online', () => void testConnection(), { once: true })
  } else {
    void testConnection()
  }
}
