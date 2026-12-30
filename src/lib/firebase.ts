'use client'

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import {
  getFirestore,
  initializeFirestore,
  setLogLevel,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore'
import firebaseConfig from '../../firebase-applet-config.json'

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

if (typeof window !== 'undefined') {
  // Prevent @firebase/firestore's internal 10s network-timeout console.error spam from
  // triggering Next.js dev error overlays on offline or proxy-restricted networks.
  // Real Firestore errors are still thrown and reported via handleFirestoreError.
  setLogLevel('silent')
}

function initFirestoreDb(firebaseApp: FirebaseApp): Firestore {
  // CRITICAL: Explicitly pass firebaseConfig.firestoreDatabaseId (never default to '(default)').
  if (typeof window === 'undefined') {
    return getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId)
  }

  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalAutoDetectLongPolling: true,
        experimentalLongPollingOptions: {
          timeoutSeconds: 20,
        },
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

function isOfflineFirestoreError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const code = (error as { code?: string }).code
  return (
    code === 'unavailable' ||
    error.message.includes('the client is offline') ||
    error.message.includes('Could not reach Cloud Firestore backend')
  )
}

let connectionTested = false

export async function testConnection() {
  if (connectionTested) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  connectionTested = true

  const probe = () => getDocFromServer(doc(db, 'test', 'connection'))

  try {
    await probe()
  } catch (error) {
    if (!isOfflineFirestoreError(error)) {
      // Expected PERMISSION_DENIED on /test/connection confirms Firestore backend is reachable.
      return
    }

    // Retry once after allowing auto-detected long-polling fallback to settle.
    await new Promise((resolve) => setTimeout(resolve, 2000))
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return

    try {
      await probe()
    } catch (retryError) {
      if (isOfflineFirestoreError(retryError)) {
        // Use console.warn (not console.error) so transient offline/VPN/proxy environments
        // do not trigger a blocking Next.js error overlay while offline-first mode works normally.
        // eslint-disable-next-line no-console
        console.warn(
          'Cloud Firestore tidak dapat dihubungi buat masa ini (mod luar talian aktif). Sila semak sambungan internet atau konfigurasi Firebase anda.'
        )
      }
    }
  }
}

if (typeof window !== 'undefined') {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.addEventListener('online', () => void testConnection(), { once: true })
  } else {
    window.setTimeout(() => void testConnection(), 150)
  }
}
