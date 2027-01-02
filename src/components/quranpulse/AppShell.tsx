'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Moon, Sun, BookMarked, ShieldCheck, Download, Upload, X, Check,
  Cloud, LogIn, LogOut, RefreshCw, Eye, Type, ExternalLink, SlidersHorizontal, Contrast, Search, Sparkles,
} from 'lucide-react'
import { useQuranPulseStore, type ActiveTab, type AppTheme } from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { PWAInstallButton, OfflineIndicator } from '@/components/quranpulse/PWAInstallBanner'
import { FirebaseSyncProvider, useFirebaseAuth } from '@/components/quranpulse/FirebaseSyncProvider'
import { QuranAudioProvider } from '@/components/quranpulse/QuranAudioProvider'
import { GlobalQuranMiniPlayer } from '@/components/quranpulse/GlobalQuranMiniPlayer'
import { CommandSearchModal } from '@/components/quranpulse/CommandSearchModal'
import { KhatamStudioModal } from '@/components/quranpulse/tabs/quran/KhatamStudioModal'
import { QuickSetupWizardModal } from '@/components/quranpulse/QuickSetupWizardModal'
import { WebMcpBridge } from '@/components/quranpulse/WebMcpBridge'
import { QuranPulseEmblem } from '@/components/quranpulse/BrandMotifs'
import { renderQpNavIcon } from '@/components/quranpulse/icons/QuranPulseIcons'
import { BESPOKE_3D_ASSETS, isLockedMobileViewport } from '@/lib/mobile-cockpit'
import { getArabicTypographySpec } from '@/lib/quran-reader-controls'
import { THEME_IDENTITIES } from '@/lib/theme-a11y'
import { jakimService } from '@/lib/jakim-service'

function TabLoadingSkeleton() {
  return (
    <div className="flex-1 px-4 py-6 lg:px-8 space-y-4" aria-busy="true" aria-label="Memuatkan paparan">
      <div className="qp-skeleton h-10 w-1/2 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="qp-skeleton h-36 w-full rounded-2xl" />
        <div className="qp-skeleton h-36 w-full rounded-2xl" />
      </div>
      <div className="qp-skeleton h-44 w-full rounded-2xl" />
    </div>
  )
}

const QuranTab = dynamic(
  () => import('@/components/quranpulse/tabs/QuranTab').then((m) => m.QuranTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const UstazAITab = dynamic(
  () => import('@/components/quranpulse/tabs/UstazAITab').then((m) => m.UstazAITab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const IbadahTab = dynamic(
  () => import('@/components/quranpulse/tabs/IbadahTab').then((m) => m.IbadahTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const IqraTab = dynamic(
  () => import('@/components/quranpulse/tabs/IqraTab').then((m) => m.IqraTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)

interface TabConfig {
  key: ActiveTab
  label: string
  subtitle: string
  isCenter?: boolean
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Utama', subtitle: 'Ringkasan harian' },
  { key: 'quran', label: 'Quran', subtitle: 'Mushaf & Fahami' },
  { key: 'ustaz-ai', label: 'Ustaz AI', subtitle: 'Soal & Tadabbur', isCenter: true },
  { key: 'ibadah', label: 'Ibadah', subtitle: 'Solat & Amalan' },
  { key: 'iqra', label: 'Iqra', subtitle: 'Belajar 1–6' },
]

const THEME_CYCLE: { id: AppTheme; label: string }[] = [
  { id: 'dark', label: 'Gelap' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'light', label: 'Terang' },
  { id: 'contrast', label: 'Kontras' },
]

export function AppShell() {
  return (
    <FirebaseSyncProvider>
      <QuranAudioProvider>
        <AppShellInner />
      </QuranAudioProvider>
    </FirebaseSyncProvider>
  )
}

function AppShellInner() {
  // Atomic Zustand selectors prevent re-renders from unrelated state updates
  const activeTab = useQuranPulseStore((s) => s.activeTab)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const ibadahView = useQuranPulseStore((s) => s.ibadahView)
  const setIbadahView = useQuranPulseStore((s) => s.setIbadahView)
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const appTheme = useQuranPulseStore((s) => s.appTheme)
  const setAppTheme = useQuranPulseStore((s) => s.setAppTheme)
  const seniorMode = useQuranPulseStore((s) => s.seniorMode)
  const setSeniorMode = useQuranPulseStore((s) => s.setSeniorMode)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)
  const setCommandPaletteOpen = useQuranPulseStore((s) => s.setCommandPaletteOpen)
  const setQuickSetupOpen = useQuranPulseStore((s) => s.setQuickSetupOpen)

  const [mounted, setMounted] = useState(false)
  const { user, authReady, syncing, syncError, lastSyncedAt, signIn, signOutUser, syncNow } = useFirebaseAuth()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [backupNotice, setBackupNotice] = useState<string | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const closeModalBtnRef = useRef<HTMLButtonElement>(null)
  const modalDialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const announceStatus = (message: string) => {
    setLiveAnnouncement('')
    window.setTimeout(() => setLiveAnnouncement(message), 20)
  }

  // Rehydrate persisted localStorage state strictly after React hydration
  useEffect(() => {
    void useQuranPulseStore.persist.rehydrate()
    const timer = setTimeout(() => {
      setMounted(true)
      try {
        const params = new URLSearchParams(window.location.search)
        if (params.get('setup') === '1') {
          setQuickSetupOpen(true)
        }
      } catch {
        // Ignore URL parsing errors
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [setQuickSetupOpen])

  // Sync theme & Senior Mode classes to <html> so Tailwind dark:* and root tokens always stay aligned
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'qp-theme-dark', 'qp-theme-sepia', 'qp-theme-light', 'qp-theme-contrast')
    if (appTheme === 'light') {
      root.classList.add('qp-theme-light')
    } else if (appTheme === 'sepia') {
      root.classList.add('qp-theme-sepia')
    } else if (appTheme === 'contrast') {
      root.classList.add('dark', 'qp-theme-contrast')
    } else {
      root.classList.add('dark', 'qp-theme-dark')
    }
    root.classList.toggle('qp-senior-mode', seniorMode)
  }, [appTheme, seniorMode])

  // Modal keyboard accessibility: trap Tab focus, dismiss on Escape, restore focus to trigger on close
  useEffect(() => {
    if (!showPrivacyModal) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    closeModalBtnRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPrivacyModal(false)
        return
      }
      if (e.key === 'Tab' && modalDialogRef.current) {
        const focusables = Array.from(
          modalDialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [showPrivacyModal])

  const selectTheme = (id: AppTheme) => {
    const info = THEME_CYCLE.find((t) => t.id === id)
    setAppTheme(id)
    if (info) announceStatus(`Tema paparan ditukar kepada ${info.label}.`)
  }

  const cycleTheme = () => {
    const idx = THEME_CYCLE.findIndex((t) => t.id === appTheme)
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]
    selectTheme(next.id)
  }

  const handleExportBackup = () => {
    try {
      const raw = window.localStorage.getItem('quranpulse-storage') || '{}'
      const blob = new Blob([raw], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `quranpulse-sandaran-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setBackupNotice('Sandaran berjaya dimuat turun!')
      setTimeout(() => setBackupNotice(null), 3000)
    } catch {
      setBackupNotice('Gagal mengeksport sandaran.')
    }
  }

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result || '')
        const parsed = JSON.parse(text)
        if (!parsed || typeof parsed !== 'object' || !('state' in parsed)) {
          setBackupNotice('Format fail sandaran tidak sah.')
          return
        }
        window.localStorage.setItem('quranpulse-storage', JSON.stringify(parsed))
        void useQuranPulseStore.persist.rehydrate()
        setBackupNotice('Sandaran dipulihkan dengan jayanya!')
        setTimeout(() => setBackupNotice(null), 3000)
      } catch {
        setBackupNotice('Gagal membaca fail sandaran.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'home': return <HomeTab />
      case 'quran': return <div className="flex flex-1 flex-col min-h-0 overflow-hidden"><QuranTab /></div>
      case 'ustaz-ai': return <div className="flex flex-1 flex-col min-h-0 overflow-hidden"><UstazAITab /></div>
      case 'ibadah': return <div className="flex flex-1 flex-col min-h-0 overflow-hidden"><IbadahTab /></div>
      case 'iqra': return <div className="flex flex-1 flex-col min-h-0"><IqraTab /></div>
      default: return <HomeTab />
    }
  }

  const themeClass =
    appTheme === 'light'
      ? 'qp-theme-light'
      : appTheme === 'sepia'
        ? 'qp-theme-sepia'
        : appTheme === 'contrast'
          ? 'qp-theme-contrast'
          : 'qp-theme-dark'
  const currentThemeInfo = THEME_CYCLE.find((t) => t.id === appTheme) || THEME_CYCLE[0]
  const lockedMobile = isLockedMobileViewport(activeTab, ibadahView)

  const compactHijriLabel = (() => {
    if (!mounted) return ''
    const h = jakimService.gregorianToHijri(new Date())
    return `${h.day} ${h.monthNameMs} ${h.year}H`
  })()

  // Reset scroll to top on tab switch so mobile views always open at header
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [activeTab])

  const selectTab = (key: ActiveTab) => {
    if (key === 'ibadah') {
      setIbadahView('hub')
    }
    setActiveTab(key)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(3)
    }
  }

  return (
    <div
      className={`${themeClass} ${lockedMobile ? 'h-[100dvh] overflow-hidden lg:h-auto lg:min-h-[100dvh] lg:overflow-visible' : 'min-h-[100dvh]'} w-full overflow-x-clip transition-colors duration-200`}
      style={{ background: 'var(--qp-canvas)', color: 'var(--qp-ink)' }}
    >
      {/* WCAG 2.4.1 Skip to Main Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-xl focus:px-4 focus:text-xs focus:font-bold focus:shadow-lg"
        style={{
          background: 'var(--qp-gold-solid)',
          color: 'var(--qp-gold-ink)',
        }}
      >
        Langkau ke kandungan utama
      </a>

      {/* Polite screen-reader announcer for theme & accessibility state changes */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      <OfflineIndicator />
      <WebMcpBridge />

      {/* Responsive Frame: Desktop Left Sidebar + Fluid Content | Mobile 100dvh Zero-Scroll Cockpit + Bottom Nav */}
      <div className={`qp-shell-inner mx-auto flex ${lockedMobile ? 'h-full lg:min-h-[100dvh]' : 'min-h-[100dvh]'} w-full max-w-[1440px]`}>
        {/* Desktop Sidebar Navigation (>= lg) */}
        <aside
          aria-label="Navigasi utama desktop"
          className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:sticky lg:top-0 lg:h-[100dvh] lg:px-4 lg:py-5"
          style={{
            background: 'var(--qp-canvas-subtle)',
            borderRight: '1px solid var(--qp-border)',
          }}
        >
          <div className="space-y-6">
            {/* Brand Wordmark */}
            <div className="px-1.5">
              <button
                type="button"
                onClick={() => selectTab('home')}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-1 text-left qp-touch"
              >
                <QuranPulseEmblem size={36} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block font-display text-xl font-bold tracking-tight leading-none" style={{ color: 'var(--qp-ink)' }}>
                    Quran<span style={{ color: 'var(--qp-gold)' }}>Pulse</span>
                  </span>
                  <span className="block text-[11px] font-medium mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                    Teman Mengaji Malaysia
                  </span>
                </span>
              </button>
            </div>

            {/* Universal Command Search Trigger */}
            <button
              type="button"
              data-testid="desktop-command-search-btn"
              onClick={() => setCommandPaletteOpen(true)}
              className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-xl px-3 text-xs font-semibold transition-colors qp-touch"
              style={{
                background: 'var(--qp-surface)',
                color: 'var(--qp-ink-secondary)',
                border: '1px solid var(--qp-border)',
              }}
              aria-label="Buka carian pantas seluruh QuranPulse"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="truncate">Cari Surah &amp; Alat...</span>
              </span>
              <kbd
                className="text-[10px] font-mono px-1.5 py-0.5 rounded-md shrink-0"
                style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink-muted)' }}
              >
                ⌘K
              </kbd>
            </button>

            {/* Primary Links */}
            <nav className="space-y-1" aria-label="Menu tab utama">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => selectTab(tab.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className="w-full min-h-[46px] flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors qp-touch"
                    style={{
                      background: isActive ? 'var(--qp-accent-bg)' : 'transparent',
                      color: isActive ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      border: isActive ? '1px solid var(--qp-border-strong)' : '1px solid transparent',
                    }}
                  >
                    <span className="shrink-0">
                      {renderQpNavIcon(tab.key, { size: 20, active: isActive, className: 'h-5 w-5' })}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block text-sm font-semibold truncate"
                        style={{ color: isActive ? 'var(--qp-ink)' : 'var(--qp-ink-secondary)' }}
                      >
                        {tab.label}
                      </span>
                      <span className="block text-xs truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                        {tab.subtitle}
                      </span>
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Desktop Sidebar Utility Footer */}
          <div className="space-y-2.5 pt-4" style={{ borderTop: '1px solid var(--qp-border)' }}>
            {/* Theme Selector (4 Themes: Gelap, Sepia, Terang, Kontras Tinggi — all >= 44px touch target) */}
            <div
              className="grid grid-cols-2 gap-1 rounded-xl p-1"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
              role="group"
              aria-label="Pilih tema paparan"
            >
              {THEME_CYCLE.map((t) => {
                const active = appTheme === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTheme(t.id)}
                    aria-pressed={active}
                    className="min-h-[44px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    style={{
                      background: active ? 'var(--qp-gold-solid)' : 'transparent',
                      color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-muted)',
                    }}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            {/* Mod Warga Emas (Senior Mode) Quick Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !seniorMode
                setSeniorMode(next)
                announceStatus(next ? 'Mod Warga Emas diaktifkan.' : 'Mod Warga Emas dimatikan.')
              }}
              aria-pressed={seniorMode}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors qp-touch"
              style={{
                background: seniorMode ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                color: seniorMode ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                border: `1px solid ${seniorMode ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
              }}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Mod Warga Emas</span>
              </span>
              <span className="text-[11px] font-bold">{seniorMode ? 'AKTIF' : 'OFF'}</span>
            </button>

            {/* Cloud Sync & Privacy Card */}
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors qp-touch"
              style={{
                background: 'var(--qp-emerald-bg)',
                color: 'var(--qp-emerald)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <span className="flex items-center gap-2 min-w-0">
                {user ? <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="truncate">
                  {user
                    ? syncing
                      ? 'Menyegerak...'
                      : `${user.displayName?.split(' ')[0] || 'Akaun'} · Awan`
                    : 'Privasi & Awan'}
                </span>
              </span>
            </button>

            {authReady && !user && (
              <button
                type="button"
                onClick={() => void signIn()}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors qp-touch"
                style={{
                  background: 'var(--qp-accent-bg)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-accent-border)',
                }}
              >
                <LogIn className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>Log Masuk Google</span>
              </button>
            )}
          </div>
        </aside>

        {/* Right / Main Workspace Column */}
        <div className={`relative flex flex-1 min-w-0 flex-col ${lockedMobile ? 'h-full min-h-0 overflow-hidden lg:h-auto lg:overflow-visible' : ''}`}>
          {/* Mobile / Tablet Compact 1-Row Top Bar (~52px, non-sticky so fixed mobile chrome stays <= 8%) */}
          <header
            className="flex lg:hidden items-center justify-between gap-2 px-3 pb-1 shrink-0"
            style={{
              borderBottom: '1px solid var(--qp-border)',
              background: 'var(--qp-canvas)',
              paddingTop: 'max(4px, env(safe-area-inset-top))',
            }}
          >
            {/* Left Zone: Bespoke Emblem + Brand Wordmark + Compact Hijri/Zone */}
            <button
              type="button"
              onClick={() => selectTab('home')}
              className="inline-flex min-h-[44px] items-center gap-2 text-left min-w-0 qp-touch"
              aria-label="Kembali ke laman Utama QuranPulse"
            >
              <QuranPulseEmblem size={26} className="shrink-0" />
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[15px] font-bold tracking-tight truncate" style={{ color: 'var(--qp-ink)' }}>
                  Quran<span style={{ color: 'var(--qp-gold)' }}>Pulse</span>
                </span>
                <span className="block text-[10.5px] font-medium truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                  {user && syncing
                    ? 'Menyegerak awan...'
                    : compactHijriLabel
                      ? `${compactHijriLabel} · ${selectedZone}`
                      : `Zon ${selectedZone}`}
                </span>
              </span>
            </button>

            {/* Right Zone: PWA Install + Command Search + Compact 44px Theme Toggle + Settings Trigger */}
            <div className="flex items-center gap-1 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                data-testid="mobile-command-search-btn"
                onClick={() => setCommandPaletteOpen(true)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-accent)',
                  border: '1px solid var(--qp-border)',
                }}
                aria-label="Carian pantas seluruh QuranPulse"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={cycleTheme}
                className="inline-flex min-h-[44px] min-w-[44px] sm:px-2.5 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
                aria-label={`Tukar tema paparan (kini ${currentThemeInfo.label})`}
                title={`Tema: ${currentThemeInfo.label}`}
              >
                {appTheme === 'dark' ? (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                ) : appTheme === 'sepia' ? (
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                ) : appTheme === 'contrast' ? (
                  <Contrast className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{currentThemeInfo.label}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="inline-flex min-h-[44px] min-w-[44px] sm:px-2.5 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
                aria-label="Buka tetapan, Mod Warga Emas, privasi dan segerak awan"
                title="Tetapan"
              >
                {user ? (
                  <Cloud className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                ) : (
                  <SlidersHorizontal className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Tetapan</span>
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main
            id="main-content"
            tabIndex={-1}
            className={`flex flex-1 min-h-0 flex-col w-full max-w-5xl mx-auto ${
              lockedMobile ? 'overflow-hidden pb-[60px] lg:overflow-visible lg:pb-8' : 'pb-20 lg:pb-8'
            } focus:outline-none`}
          >
            <motion.div
              key={activeTab}
              className={`flex flex-1 min-h-0 flex-col ${lockedMobile ? 'overflow-hidden lg:overflow-visible' : ''}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderTab()}
            </motion.div>
          </main>
        </div>
      </div>

      {/* Accessible Privacy, Cloud Sync & Backup Bottom Sheet (mobile) / Dialog (desktop) */}
      <AnimatePresence>
        {showPrivacyModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm"
            style={{ background: 'var(--qp-modal-backdrop)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setShowPrivacyModal(false)}
          >
            <motion.div
              ref={modalDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="privacy-modal-title"
              className="w-full max-w-md rounded-t-3xl sm:rounded-2xl px-4 pt-2 sm:p-5 shadow-2xl flex flex-col max-h-[88dvh]"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
                paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
              }}
              initial={{ y: 36, opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile drag affordance handle */}
              <div className="flex justify-center pt-1 pb-2 sm:hidden shrink-0" aria-hidden="true">
                <div className="h-1.5 w-10 rounded-full" style={{ background: 'var(--qp-border-strong)' }} />
              </div>

              <div className="flex items-center justify-between mb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                  <h2 id="privacy-modal-title" className="text-base font-bold">
                    Tetapan, Privasi &amp; Sandaran
                  </h2>
                </div>
                <button
                  ref={closeModalBtnRef}
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  aria-label="Tutup dialog tetapan dan privasi"
                  className="qp-touch-target rounded-xl"
                  style={{ color: 'var(--qp-ink-muted)' }}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-3.5 pr-0.5 qp-scroll">
                {/* Mod Warga Emas + Live Arabic Font Size Preview */}
                <div
                  className="rounded-xl p-3.5 space-y-3"
                  style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <Eye className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                        <span>Mod Warga Emas (Senior Mode)</span>
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                        Besarkan tulisan, kontras tinggi &amp; sembunyikan lencana XP.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={seniorMode}
                      onClick={() => {
                        const next = !seniorMode
                        setSeniorMode(next)
                        announceStatus(next ? 'Mod Warga Emas diaktifkan.' : 'Mod Warga Emas dimatikan.')
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold shrink-0 qp-touch"
                      style={{
                        background: seniorMode ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                        color: seniorMode ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                        border: `1px solid ${seniorMode ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                      }}
                    >
                      {seniorMode ? 'Aktif' : 'Tutup'}
                    </button>
                  </div>

                  {/* Theme Selector inside Settings Modal — shows 3D Day/Night Medallion, Color Swatches + Typography Identity */}
                  <div className="pt-2.5 space-y-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <div className="flex items-center gap-2.5">
                      <img
                        src={BESPOKE_3D_ASSETS.themeMedallion}
                        alt="Lambang Tema Siang dan Malam"
                        data-testid="theme-3d-medallion"
                        width={44}
                        height={44}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 shrink-0 object-contain drop-shadow-md"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold block">Tema Warna &amp; Fon Seragam</span>
                        <span className="text-[10.5px] font-medium block truncate" style={{ color: 'var(--qp-accent)' }}>
                          {THEME_IDENTITIES[appTheme].fontSummary}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Pilih tema paparan dalam tetapan">
                      {THEME_CYCLE.map((t) => {
                        const active = appTheme === t.id
                        const identity = THEME_IDENTITIES[t.id]
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => selectTheme(t.id)}
                            className="min-h-[54px] px-2.5 py-2 rounded-xl text-left flex flex-col justify-between gap-1 qp-touch"
                            style={{
                              background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                              color: 'var(--qp-ink)',
                              border: `1.5px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            <div className="flex items-center justify-between gap-1.5 w-full">
                              <span className="text-xs font-bold truncate" style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>
                                {identity.label}
                              </span>
                              <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
                                {identity.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="h-3 w-3 rounded-full border"
                                    style={{ background: hex, borderColor: 'var(--qp-border-strong)' }}
                                  />
                                ))}
                              </span>
                            </div>
                            <span className="text-[10px] truncate w-full" style={{ color: 'var(--qp-ink-muted)' }}>
                              {identity.fontSummary}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Live Arabic Font Size Preview — unified single source of truth via getArabicTypographySpec */}
                  <div className="pt-2.5 space-y-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Type className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                        <span>Saiz Tulisan Arab (Pratonton Langsung)</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                        {getArabicTypographySpec(arabicFontSize, seniorMode).fontSizePx}px
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pilih saiz tulisan Arab">
                      {(
                        [
                          { id: 'small', label: 'Kecil' },
                          { id: 'medium', label: 'Sederhana' },
                          { id: 'large', label: 'Besar' },
                          { id: 'x-large', label: 'Sangat Besar' },
                        ] as const
                      ).map((opt) => {
                        const active = arabicFontSize === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setArabicFontSize(opt.id)}
                            className="min-h-[44px] px-1 rounded-lg text-[10px] leading-tight font-semibold qp-touch"
                            style={{
                              background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                              color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                              border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                    <div
                      className="rounded-xl px-3 py-2.5 text-center font-arabic"
                      style={{
                        background: 'var(--qp-surface)',
                        border: '1px solid var(--qp-border)',
                        fontSize: `${getArabicTypographySpec(arabicFontSize, seniorMode).fontSizePx}px`,
                        lineHeight: getArabicTypographySpec(arabicFontSize, seniorMode).lineHeight,
                        direction: 'rtl',
                        color: 'var(--qp-ink)',
                      }}
                      lang="ar"
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPrivacyModal(false)
                        setQuickSetupOpen(true)
                      }}
                      className="w-full min-h-[42px] rounded-xl px-3 text-xs font-bold flex items-center justify-center gap-1.5 qp-touch"
                      style={{
                        background: 'var(--qp-accent-bg)',
                        color: 'var(--qp-accent)',
                        border: '1px solid var(--qp-accent-border)',
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Jalankan Tetapan Pantas Malaysia (20 Saat)</span>
                    </button>
                  </div>
                </div>

                <div
                  className="rounded-xl p-3.5 text-xs space-y-2"
                  style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}
                >
                  <p className="font-semibold" style={{ color: 'var(--qp-emerald)' }}>
                    Janji Privasi QuranPulse (PDPA 2024 · 0 Iklan)
                  </p>
                  <p className="leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                    100% bebas iklan, tiada penjejakan pihak ketiga. QuranPulse ialah inisiatif bebas (bukan aplikasi rasmi JAKIM) dengan waktu solat e-Solat JAKIM &amp; rujukan Mazhab Syafie.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    <Link
                      href="/privacy"
                      onClick={() => setShowPrivacyModal(false)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold underline"
                      style={{ color: 'var(--qp-emerald)' }}
                    >
                      <span>Polisi Privasi (/privacy)</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <a
                      href="https://www.islam.gov.my"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold underline"
                      style={{ color: 'var(--qp-accent)' }}
                    >
                      <span>e-Solat JAKIM</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

              {/* Firebase Cloud Sync Section */}
              <div
                className="rounded-xl p-3.5 mb-3.5 space-y-2.5"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                    <span className="text-xs font-bold">Segerak Awan (Firebase)</span>
                  </div>
                  {lastSyncedAt && (
                    <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                      Segerak: {lastSyncedAt}
                    </span>
                  )}
                </div>

                {user ? (
                  <div className="space-y-2.5">
                    <div className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
                      Log masuk sebagai <span className="font-semibold" style={{ color: 'var(--qp-ink)' }}>{user.displayName || user.email}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void syncNow()}
                        disabled={syncing}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold disabled:opacity-50 qp-touch"
                        style={{
                          background: 'var(--qp-gold-bg)',
                          color: 'var(--qp-gold)',
                          border: '1px solid var(--qp-gold-border)',
                        }}
                      >
                        <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <span>{syncing ? 'Menyegerak...' : 'Segerak Kini'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOutUser()}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold qp-touch"
                        style={{
                          background: 'var(--qp-rose-bg)',
                          color: 'var(--qp-rose)',
                          border: '1px solid var(--qp-rose-border)',
                        }}
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Log Keluar</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                      Log masuk Google untuk simpan kemajuan Khatam, Rekod Solat, Jurnal Tadabbur &amp; Profil Anak secara automatik merentas peranti.
                    </p>
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                      style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Log Masuk Dengan Google</span>
                    </button>
                  </div>
                )}

                {syncError && (
                  <p role="alert" className="text-xs" style={{ color: 'var(--qp-rose)' }}>
                    {syncError}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: 'var(--qp-gold-bg)',
                    color: 'var(--qp-gold)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Muat Turun Sandaran Offline (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: 'var(--qp-accent-bg)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-accent-border)',
                  }}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Pulihkan Daripada Fail Sandaran</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </div>

              {backupNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-3 flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--qp-emerald)' }}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{backupNotice}</span>
                </div>
              )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Cross-Tab Quran Audio Mini-Player & Global Productivity Modals */}
      <GlobalQuranMiniPlayer />
      <CommandSearchModal />
      <KhatamStudioModal />
      <QuickSetupWizardModal />

      {/* Mobile / Tablet Fixed Bottom Navigation (< lg) — matte Qaasid bar with top terracotta/gold indicator */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden"
        style={{
          background: 'var(--qp-surface-nav)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--qp-border)',
        }}
      >
        <div
          className="mx-auto grid max-w-xl grid-cols-5 items-center px-1"
          style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => selectTab(tab.key)}
                aria-current={isActive ? 'page' : undefined}
                className="relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 pt-2 pb-1 transition-colors qp-touch"
                style={{
                  color: isActive ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
                }}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b-full"
                    style={{ background: 'var(--qp-terracotta)' }}
                  />
                )}
                {renderQpNavIcon(tab.key, { size: 21, active: isActive, className: 'h-[21px] w-[21px]' })}
                <span className="text-[11px] font-semibold leading-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
