'use client'

import { useEffect, useState } from 'react'
import { Download, WifiOff, X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent)

    const initTimer = setTimeout(() => {
      setIsInstalled(isStandalone)
      setIsIOS(isIOSDevice)
    }, 0)

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      clearTimeout(initTimer)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const install = async () => {
    if (!deferredPrompt) return false
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setIsInstalled(true)
      setDeferredPrompt(null)
      return true
    }
    return false
  }

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  }
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall()
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  useEffect(() => {
    if (!showIOSGuide) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showIOSGuide])

  if (isInstalled) return null

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
        style={{
          background: 'var(--qp-gold-bg)',
          color: 'var(--qp-gold)',
          border: '1px solid var(--qp-gold-border)',
        }}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Pasang App</span>
      </button>
    )
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-gold-bg)',
            color: 'var(--qp-gold)',
            border: '1px solid var(--qp-gold-border)',
          }}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Pasang iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--qp-modal-backdrop)] p-0 sm:p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl px-5 pt-3 sm:pt-5 shadow-2xl"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
                paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pb-2.5 sm:hidden" aria-hidden="true">
                <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-ink-muted)' }} />
              </div>
              <div className="flex items-center justify-between mb-3">
                <h3 id="ios-install-title" className="text-sm font-bold" style={{ color: 'var(--qp-gold)' }}>
                  Pasang QuranPulse di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan pemasangan iOS"
                  className="qp-touch-target rounded-xl qp-touch"
                  style={{ color: 'var(--qp-ink-muted)' }}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <ol className="space-y-2 text-xs list-decimal pl-4" style={{ color: 'var(--qp-ink-secondary)' }}>
                <li>Ketik butang <strong>Kongsi (Share)</strong> di bar bawah Safari.</li>
                <li>Tatal ke bawah dan pilih <strong>Add to Home Screen</strong>.</li>
                <li>Ketik <strong>Add</strong> untuk akses pantas seperti aplikasi asli.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[46px] rounded-xl text-xs font-semibold qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                Faham
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  return null
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    const syncTimer = setTimeout(() => {
      setIsOnline(navigator.onLine)
    }, 0)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Non-fatal in restricted iframe contexts
        })
    }

    return () => {
      clearTimeout(syncTimer)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (isOnline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium shadow-lg"
      style={{ background: '#92400e', color: '#fffbeb' }}
    >
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      <span>Mod Luar Talian — Data simpanan peranti digunakan</span>
    </div>
  )
}
