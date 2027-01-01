'use client'

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
import type { User } from 'firebase/auth'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

const SESSION_HINT_KEY = 'qp_firebase_session_hint'

type FirebaseRuntime = {
  onAuthStateChanged: typeof import('firebase/auth').onAuthStateChanged
  auth: typeof import('@/lib/firebase').auth
  signInWithGoogle: typeof import('@/lib/firebase').signInWithGoogle
  logOut: typeof import('@/lib/firebase').logOut
  buildProfilePayload: typeof import('@/lib/firebase-sync').buildProfilePayload
  clearSyncCache: typeof import('@/lib/firebase-sync').clearSyncCache
  pullUserCloudState: typeof import('@/lib/firebase-sync').pullUserCloudState
  pushUserCloudState: typeof import('@/lib/firebase-sync').pushUserCloudState
}

let cachedRuntimePromise: Promise<FirebaseRuntime> | null = null

async function loadFirebaseRuntime(): Promise<FirebaseRuntime> {
  if (!cachedRuntimePromise) {
    cachedRuntimePromise = Promise.all([
      import('firebase/auth'),
      import('@/lib/firebase'),
      import('@/lib/firebase-sync'),
    ]).then(([authMod, fbMod, syncMod]) => ({
      onAuthStateChanged: authMod.onAuthStateChanged,
      auth: fbMod.auth,
      signInWithGoogle: fbMod.signInWithGoogle,
      logOut: fbMod.logOut,
      buildProfilePayload: syncMod.buildProfilePayload,
      clearSyncCache: syncMod.clearSyncCache,
      pullUserCloudState: syncMod.pullUserCloudState,
      pushUserCloudState: syncMod.pushUserCloudState,
    }))
  }
  return cachedRuntimePromise
}

interface FirebaseAuthContextValue {
  user: User | null
  authReady: boolean
  syncing: boolean
  syncError: string | null
  lastSyncedAt: string | null
  signIn: () => Promise<void>
  signOutUser: () => Promise<void>
  syncNow: () => Promise<void>
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  user: null,
  authReady: false,
  syncing: false,
  syncError: null,
  lastSyncedAt: null,
  signIn: async () => {},
  signOutUser: async () => {},
  syncNow: async () => {},
})

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext)
}

class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Ralat tidak dijangka.' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--qp-canvas)', color: 'var(--qp-ink)' }}>
          <div className="max-w-md rounded-2xl p-5 text-center space-y-3" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-gold-border)' }}>
            <h2 className="text-base font-bold" style={{ color: 'var(--qp-gold)' }}>Ralat Segerak Awan</h2>
            <p className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl text-xs font-semibold"
              style={{ background: 'var(--qp-gold)', color: 'var(--qp-canvas)' }}
            >
              Cuba Semula
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function getTimeLabel(): string {
  return new Intl.DateTimeFormat('ms-MY', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

function extractSyncableRefSignature(): unknown[] {
  const s = useQuranPulseStore.getState()
  return [
    s.userName,
    s.prayerZone,
    s.prayerLogs,
    s.ibadahChecklistLogs,
    s.tadabburJournal,
    s.childProfiles,
    s.wakafPledges,
    s.iqraProgressRecords,
    s.khatamPages,
    s.khatamTargetDays,
    s.bookmarkedVerses,
    s.bookmarkedSurahs,
    s.lastReadSurah,
    s.lastReadAyah,
    s.appTheme,
    s.arabicFontSize,
    s.quranReciter,
    s.menstruationPause,
    s.seniorMode,
    s.tasbihCount,
    s.tasbihTarget,
  ]
}

function hasSyncableRefsChanged(prev: unknown[] | null, next: unknown[]): boolean {
  if (!prev || prev.length !== next.length) return true
  for (let i = 0; i < next.length; i++) {
    if (prev[i] !== next[i]) return true
  }
  return false
}

function computeSyncFingerprint(
  uid: string,
  buildProfilePayload: FirebaseRuntime['buildProfilePayload']
): string {
  const s = useQuranPulseStore.getState()
  return JSON.stringify({
    p: buildProfilePayload(uid, 'Pengguna'),
    j: s.tadabburJournal.slice(0, 15).map((e) => e.id),
    c: s.childProfiles.slice(0, 10).map((c) => `${c.id}:${c.iqraBook}:${c.completedPages.length}`),
    l: Object.entries(s.prayerLogs)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7),
    cl: Object.entries(s.ibadahChecklistLogs)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7),
    w: s.wakafPledges.slice(0, 25).map((w) => `${w.id}:${w.status}`),
    iq: s.iqraProgressRecords.slice(0, 25).map((r) => `${r.id}:${r.status}`),
  })
}

export function FirebaseSyncProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)

  const runtimeRef = useRef<FirebaseRuntime | null>(null)
  const authUnsubRef = useRef<(() => void) | null>(null)
  const hydratingRef = useRef(false)
  const lastFingerprintRef = useRef<string>('')
  const lastRefsRef = useRef<unknown[] | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runSync = useCallback(async (activeUser: User) => {
    const rt = runtimeRef.current ?? (await loadFirebaseRuntime())
    runtimeRef.current = rt
    setSyncing(true)
    setSyncError(null)
    try {
      await rt.pushUserCloudState(activeUser)
      lastRefsRef.current = extractSyncableRefSignature()
      lastFingerprintRef.current = computeSyncFingerprint(activeUser.uid, rt.buildProfilePayload)
      setLastSyncedAt(getTimeLabel())
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyegerak data awan.'
      if (msg.includes('Quota exceeded')) {
        setSyncError('Had kuota harian Firestore telah dicapai. Kuota akan ditetapkan semula esok.')
      } else {
        setSyncError('Segerak awan tergendala sementara. Data tempatan anda kekal selamat.')
      }
    } finally {
      setSyncing(false)
    }
  }, [])

  const attachAuthListener = useCallback(async (): Promise<FirebaseRuntime> => {
    const rt = runtimeRef.current ?? (await loadFirebaseRuntime())
    runtimeRef.current = rt

    if (!authUnsubRef.current) {
      authUnsubRef.current = rt.onAuthStateChanged(rt.auth, async (nextUser) => {
        setUser(nextUser)
        setAuthReady(true)

        if (!nextUser) {
          lastFingerprintRef.current = ''
          lastRefsRef.current = null
          rt.clearSyncCache()
          try {
            window.localStorage.removeItem(SESSION_HINT_KEY)
          } catch {
            // Ignore storage errors
          }
          return
        }

        try {
          window.localStorage.setItem(SESSION_HINT_KEY, '1')
        } catch {
          // Ignore storage errors
        }

        if (nextUser.displayName) {
          const currentName = useQuranPulseStore.getState().userName
          if (!currentName || currentName === 'Pengguna') {
            useQuranPulseStore.getState().setUserName(nextUser.displayName.slice(0, 80))
          }
        }

        hydratingRef.current = true
        setSyncing(true)
        setSyncError(null)
        try {
          const hadCloudProfile = await rt.pullUserCloudState(nextUser)
          if (!hadCloudProfile) {
            await rt.pushUserCloudState(nextUser)
          }
          lastRefsRef.current = extractSyncableRefSignature()
          lastFingerprintRef.current = computeSyncFingerprint(nextUser.uid, rt.buildProfilePayload)
          setLastSyncedAt(getTimeLabel())
        } catch (err) {
          const msg = err instanceof Error ? err.message : ''
          if (msg.includes('Quota exceeded')) {
            setSyncError('Had kuota harian Firestore telah dicapai.')
          } else {
            setSyncError('Tidak dapat memuatkan data awan buat masa ini.')
          }
        } finally {
          hydratingRef.current = false
          setSyncing(false)
        }
      })
    }

    return rt
  }, [])

  // Only load Firebase SDK on mount if user previously signed in on this browser.
  // Guest/offline users avoid downloading ~720KB of Firebase SDK JS completely.
  useEffect(() => {
    let active = true
    let hasSessionHint = false
    try {
      hasSessionHint = window.localStorage.getItem(SESSION_HINT_KEY) === '1'
    } catch {
      hasSessionHint = false
    }

    if (!hasSessionHint) {
      Promise.resolve().then(() => {
        if (active) setAuthReady(true)
      })
      return () => {
        active = false
      }
    }

    void attachAuthListener().catch(() => {
      if (active) setAuthReady(true)
    })

    return () => {
      active = false
      if (authUnsubRef.current) {
        authUnsubRef.current()
        authUnsubRef.current = null
      }
    }
  }, [attachAuthListener])

  // Debounced auto-sync on Zustand mutations (fast reference guard skips UI-only changes)
  useEffect(() => {
    if (!authReady || !user || !runtimeRef.current) return
    const rt = runtimeRef.current

    const unsubStore = useQuranPulseStore.subscribe(() => {
      if (hydratingRef.current) return
      const nextRefs = extractSyncableRefSignature()
      if (!hasSyncableRefsChanged(lastRefsRef.current, nextRefs)) return
      lastRefsRef.current = nextRefs

      const nextFp = computeSyncFingerprint(user.uid, rt.buildProfilePayload)
      if (nextFp === lastFingerprintRef.current) return

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = setTimeout(() => {
        void runSync(user)
      }, 2500)
    })

    return () => {
      unsubStore()
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [authReady, user, runSync])

  const signIn = useCallback(async () => {
    setSyncError(null)
    try {
      const rt = await attachAuthListener()
      await rt.signInWithGoogle()
      try {
        window.localStorage.setItem(SESSION_HINT_KEY, '1')
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setSyncError('Log masuk Google gagal. Sila benarkan tetingkap pop-up pelayar anda.')
      }
    }
  }, [attachAuthListener])

  const signOutUser = useCallback(async () => {
    setSyncError(null)
    try {
      window.localStorage.removeItem(SESSION_HINT_KEY)
    } catch {
      // Ignore storage errors
    }
    const rt = runtimeRef.current
    if (rt) {
      await rt.logOut()
    }
    setUser(null)
    setLastSyncedAt(null)
  }, [])

  const syncNow = useCallback(async () => {
    if (!user) return
    await runSync(user)
  }, [user, runSync])

  return (
    <FirebaseErrorBoundary>
      <FirebaseAuthContext.Provider
        value={{
          user,
          authReady,
          syncing,
          syncError,
          lastSyncedAt,
          signIn,
          signOutUser,
          syncNow,
        }}
      >
        {children}
      </FirebaseAuthContext.Provider>
    </FirebaseErrorBoundary>
  )
}
