'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home, BookOpen, Bot, Moon, GraduationCap,
  Sun, BookMarked, ShieldCheck, Download, Upload, X, Check,
  Cloud, LogIn, LogOut, RefreshCw, Eye, Type, ExternalLink, SlidersHorizontal, Contrast,
} from 'lucide-react'
import { useQuranPulseStore, type ActiveTab, type AppTheme } from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { PWAInstallButton, OfflineIndicator } from '@/components/quranpulse/PWAInstallBanner'
import { FirebaseSyncProvider, useFirebaseAuth } from '@/components/quranpulse/FirebaseSyncProvider'
import { WebMcpBridge } from '@/components/quranpulse/WebMcpBridge'
import { QuranPulseEmblem } from '@/components/quranpulse/BrandMotifs'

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
  icon: React.ReactNode
  isCenter?: boolean
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Utama', subtitle: 'Ringkasan harian', icon: <Home className="h-5 w-5" aria-hidden="true" /> },
  { key: 'quran', label: 'Quran', subtitle: 'Mushaf & Fahami', icon: <BookOpen className="h-5 w-5" aria-hidden="true" /> },
  { key: 'ustaz-ai', label: 'Ustaz AI', subtitle: 'Soal & Tadabbur', icon: <Bot className="h-5 w-5" aria-hidden="true" />, isCenter: true },
  { key: 'ibadah', label: 'Ibadah', subtitle: 'Solat & Amalan', icon: <Moon className="h-5 w-5" aria-hidden="true" /> },
  { key: 'iqra', label: 'Iqra', subtitle: 'Belajar 1–6', icon: <GraduationCap className="h-5 w-5" aria-hidden="true" /> },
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
      <AppShellInner />
    </FirebaseSyncProvider>
  )
}

function AppShellInner() {
  // Atomic Zustand selectors prevent re-renders from unrelated state updates
  const activeTab = useQuranPulseStore((s) => s.activeTab)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const appTheme = useQuranPulseStore((s) => s.appTheme)
  const setAppTheme = useQuranPulseStore((s) => s.setAppTheme)
  const seniorMode = useQuranPulseStore((s) => s.seniorMode)
  const setSeniorMode = useQuranPulseStore((s) => s.setSeniorMode)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)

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
  }, [])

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
      case 'quran': return <div className="qp-legacy-scope flex flex-1 flex-col"><QuranTab /></div>
      case 'ustaz-ai': return <div className="flex flex-1 flex-col min-h-0"><UstazAITab /></div>
      case 'ibadah': return <div className="qp-legacy-scope flex flex-1 flex-col"><IbadahTab /></div>
      case 'iqra': return <div className="qp-legacy-scope flex flex-1 flex-col"><IqraTab /></div>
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

  // Reset scroll to top on tab switch so mobile views always open at header
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [activeTab])

  const selectTab = (key: ActiveTab) => {
    setActiveTab(key)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(3)
    }
  }

  return (
    <div
      className={`${themeClass} min-h-[100dvh] w-full overflow-x-clip transition-colors duration-200`}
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

      {/* Responsive Frame: Desktop Left Sidebar + Fluid Content | Mobile Single-Column + Bottom Nav */}
      <div className="qp-shell-inner mx-auto flex min-h-[100dvh] w-full max-w-[1440px]">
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
                    <span className="shrink-0">{tab.icon}</span>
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
        <div className="relative flex flex-1 min-w-0 flex-col">
          {/* Mobile / Tablet Compact 2-Zone Qaasid Top Bar (< lg) — non-sticky so fixed mobile chrome stays <= 9% */}
          <header
            className="flex lg:hidden items-center justify-between gap-2 px-3.5 sm:px-5 py-2.5"
            style={{ borderBottom: '1px solid var(--qp-border)' }}
          >
            {/* Left Zone: Bespoke Emblem + Brand Wordmark */}
            <button
              type="button"
              onClick={() => selectTab('home')}
              className="inline-flex min-h-[44px] items-center gap-2 text-left shrink-0 qp-touch"
              aria-label="Kembali ke laman Utama QuranPulse"
            >
              <QuranPulseEmblem size={30} className="shrink-0" />
              <span className="leading-none">
                <span className="block font-display text-base font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                  Quran<span style={{ color: 'var(--qp-gold)' }}>Pulse</span>
                </span>
                {user && (
                  <span className="block text-[10px] font-semibold mt-0.5" style={{ color: 'var(--qp-emerald)' }}>
                    {syncing ? 'Menyegerak...' : `${user.displayName?.split(' ')[0] || 'Akaun'} · Awan`}
                  </span>
                )}
              </span>
            </button>

            {/* Right Zone: Theme Cycle + Settings/Cloud Dialog + PWA Install */}
            <div className="flex items-center gap-1.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={cycleTheme}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
                aria-label={`Tukar tema paparan (kini ${currentThemeInfo.label})`}
              >
                {appTheme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : appTheme === 'sepia' ? (
                  <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                ) : appTheme === 'contrast' ? (
                  <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{currentThemeInfo.label}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
                aria-label="Buka tetapan, Mod Warga Emas, privasi dan segerak awan"
              >
                {user ? (
                  <Cloud className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                ) : (
                  <SlidersHorizontal className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                )}
                <span>Tetapan</span>
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col w-full max-w-5xl mx-auto pb-24 lg:pb-8 focus:outline-none">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                className="flex flex-1 flex-col"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {renderTab()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Accessible Privacy, Cloud Sync & Backup Dialog */}
      <AnimatePresence>
        {showPrivacyModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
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
              className="w-full max-w-md rounded-2xl p-5 shadow-2xl"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
              }}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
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

              <div className="max-h-[75vh] overflow-y-auto space-y-3.5 pr-0.5 qp-scroll">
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

                  {/* Theme Selector inside Settings Modal (accessible on mobile too) */}
                  <div className="pt-2.5 space-y-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <span className="text-xs font-bold block">Tema Paparan (Gelap / Sepia / Terang / Kontras)</span>
                    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pilih tema paparan dalam tetapan">
                      {THEME_CYCLE.map((t) => {
                        const active = appTheme === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => selectTheme(t.id)}
                            className="min-h-[44px] px-1.5 rounded-lg text-[11px] font-semibold qp-touch"
                            style={{
                              background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                              color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                              border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            {t.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Live Arabic Font Size Preview */}
                  <div className="pt-2.5 space-y-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Type className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                        <span>Saiz Tulisan Arab (Pratonton Langsung)</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pilih saiz tulisan Arab">
                      {(
                        [
                          { id: 'small', label: 'Kecil', px: '20px' },
                          { id: 'medium', label: 'Sederhana', px: '26px' },
                          { id: 'large', label: 'Besar', px: '32px' },
                          { id: 'x-large', label: 'Sangat Besar', px: '38px' },
                        ] as const
                      ).map((opt) => {
                        const active = arabicFontSize === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setArabicFontSize(opt.id)}
                            className="min-h-[44px] px-1.5 rounded-lg text-[11px] font-semibold qp-touch"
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
                        fontSize:
                          arabicFontSize === 'small'
                            ? '20px'
                            : arabicFontSize === 'medium'
                              ? '26px'
                              : arabicFontSize === 'large'
                                ? '32px'
                                : '38px',
                        direction: 'rtl',
                        color: 'var(--qp-ink)',
                      }}
                      lang="ar"
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </div>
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
                    100% bebas iklan, tiada penjejakan pihak ketiga, dan data anda dilindungi oleh peraturan keselamatan Firestore khusus untuk akaun anda sahaja.
                  </p>
                  <Link
                    href="/privacy"
                    onClick={() => setShowPrivacyModal(false)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold underline"
                    style={{ color: 'var(--qp-emerald)' }}
                  >
                    <span>Baca Polisi Privasi &amp; Ketelusan Penuh (/privacy)</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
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
                {tab.icon}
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
