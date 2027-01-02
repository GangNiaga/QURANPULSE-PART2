'use client'

import React, { useMemo, useState } from 'react'
import {
  Search, BookOpen, Bookmark, Mic, X,
  Clock, Star, Trophy, Target, Grid3X3, Brain, SlidersHorizontal, Zap, BookMarked, ChevronRight, WifiOff, Users,
} from 'lucide-react'
import type { ReadingMode, FilterType } from './types'
import { MobileBottomSheet } from '@/components/quranpulse/MobileBottomSheet'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  BESPOKE_3D_ASSETS,
  POPULAR_QUICK_JUMP_SURAHS,
  parseQuranQuickJump,
} from '@/lib/mobile-cockpit'

interface QuranHeaderProps {
  readingMode: ReadingMode
  setReadingMode: (mode: ReadingMode) => void
  setView: (view: 'list' | 'reader') => void
  searchQuery: string
  setSearchQuery: (q: string) => void
  showSearch: boolean
  setShowSearch: (v: boolean) => void
  filter: FilterType
  setFilter: (f: FilterType) => void
  dailyGoal: 5 | 10 | 20 | 30
  setDailyGoal: (g: 5 | 10 | 20 | 30) => void
  dailyGoalProgress: number
  pagesReadToday: number
  versesRead: number
  totalQuranVerses: number
  khatamJuzCount: number
  streak: number
  showStatsBar: boolean
  isReaderActive?: boolean
  lastReadSurah?: number | null
  lastReadSurahName?: string
  lastReadAyah?: number
  onQuickJump?: (surahId: number, ayahNumber?: number) => void
}

const MODE_TABS: { key: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { key: 'surah', label: 'Surah', icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'juz', label: 'Juzuk', icon: <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'bookmarks', label: 'Penanda', icon: <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'hafazan', label: 'Hafazan', icon: <Brain className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'mushaf', label: 'Mushaf', icon: <BookMarked className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'vocab', label: 'Fahami', icon: <Star className="h-3.5 w-3.5" aria-hidden="true" /> },
  { key: 'recite', label: 'Baca', icon: <Mic className="h-3.5 w-3.5" aria-hidden="true" /> },
]

export function QuranHeader({
  readingMode,
  setReadingMode,
  setView,
  searchQuery,
  setSearchQuery,
  setShowSearch,
  filter,
  setFilter,
  dailyGoal,
  setDailyGoal,
  dailyGoalProgress,
  pagesReadToday,
  versesRead,
  totalQuranVerses,
  khatamJuzCount,
  streak,
  showStatsBar,
  isReaderActive = false,
  lastReadSurah = null,
  lastReadSurahName = 'Al-Fatihah',
  lastReadAyah = 1,
  onQuickJump,
}: QuranHeaderProps) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [statsSheetOpen, setStatsSheetOpen] = useState(false)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false)
  const [quickJumpQuery, setQuickJumpQuery] = useState('')
  const openKhatamStudio = useQuranPulseStore((s) => s.openKhatamStudio)

  const quickJumpMatch = useMemo(
    () => parseQuranQuickJump(quickJumpQuery, SURAH_LIST),
    [quickJumpQuery]
  )

  const handleExecuteQuickJump = (surahId: number, ayahNumber = 1) => {
    onQuickJump?.(surahId, ayahNumber)
    setQuickJumpOpen(false)
    setQuickJumpQuery('')
  }

  const goalPct = Math.min((dailyGoalProgress / dailyGoal) * 100, 100)
  const khatamPct = Math.round((versesRead / totalQuranVerses) * 100)

  // Auto-hide header chrome when inside full-screen Surah verse reader on mobile
  if (isReaderActive && readingMode === 'surah') {
    return null
  }

  return (
    <div className="shrink-0">
      {/* Full-Width 1-Row Mode Bar on Mobile (zero mid-word clipping on 360–390px phones) */}
      <div className="flex items-center gap-1.5 mb-2">
        <div className="relative flex-1 min-w-0">
          <div
            role="tablist"
            aria-label="Mod bacaan Al-Quran"
            className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pr-7 lg:pr-0"
          >
            {MODE_TABS.map((tab) => {
              const active = readingMode === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className="flex min-h-[42px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                    color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                  onClick={() => {
                    setReadingMode(tab.key)
                    setView('list')
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
          <div
            aria-hidden="true"
            data-testid="quran-tablist-fade"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 lg:hidden"
            style={{ background: 'linear-gradient(to left, var(--qp-canvas), transparent)' }}
          />
        </div>

        {/* When not on Surah mode (no Sambung Bacaan banner), keep a single compact Search icon */}
        {!showStatsBar && (
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-expanded={mobileSearchOpen}
            aria-label={mobileSearchOpen ? 'Tutup carian Al-Quran' : 'Buka carian Al-Quran'}
            className="flex lg:hidden min-h-[42px] min-w-[42px] rounded-xl items-center justify-center shrink-0 qp-touch"
            style={{
              background: mobileSearchOpen || searchQuery ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
              color: mobileSearchOpen || searchQuery ? 'var(--qp-accent)' : 'var(--qp-ink)',
              border: `1px solid ${mobileSearchOpen || searchQuery ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
            }}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Compact Sambung Baca + Mobile Search, Filter & Quick Jump Controls */}
      {showStatsBar && onQuickJump && (
        <div
          data-testid="quran-resume-banner"
          className="qp-card mb-2 rounded-2xl p-2 sm:p-2.5 flex items-center justify-between gap-1.5 sm:gap-2"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <button
            type="button"
            onClick={() => handleExecuteQuickJump(lastReadSurah || 1, lastReadAyah || 1)}
            className="flex flex-1 min-w-0 items-center gap-1.5 sm:gap-2 text-left rounded-xl px-0.5 sm:px-1 py-0.5 qp-touch"
          >
            <img
              src={BESPOKE_3D_ASSETS.quickJump}
              alt=""
              width={32}
              height={32}
              referrerPolicy="no-referrer"
              className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 object-contain drop-shadow-md"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wide" style={{ color: 'var(--qp-gold)' }}>
                Sambung Baca
              </div>
              <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                {lastReadSurah ? lastReadSurahName : 'Al-Fatihah'} · Ayat {lastReadAyah || 1}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-expanded={mobileSearchOpen}
              aria-label={mobileSearchOpen ? 'Tutup carian Al-Quran' : 'Buka carian Al-Quran'}
              className="flex lg:hidden min-h-[42px] min-w-[42px] rounded-xl items-center justify-center qp-touch"
              style={{
                background: mobileSearchOpen || searchQuery ? 'var(--qp-accent-bg)' : 'var(--qp-surface-elevated)',
                color: mobileSearchOpen || searchQuery ? 'var(--qp-accent)' : 'var(--qp-ink)',
                border: `1px solid ${mobileSearchOpen || searchQuery ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
              }}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setStatsSheetOpen(true)}
              aria-label="Buka sasaran harian, statistik khatam dan tapisan surah"
              className="flex lg:hidden min-h-[42px] min-w-[42px] rounded-xl items-center justify-center qp-touch"
              style={{
                background: filter !== 'all' ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                color: filter !== 'all' ? 'var(--qp-gold)' : 'var(--qp-ink)',
                border: `1px solid ${filter !== 'all' ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
              }}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="quran-quick-jump-banner-btn"
              onClick={() => setQuickJumpOpen(true)}
              aria-label="Buka Lompat Pantas Surah dan Ayat"
              className="min-h-[42px] px-2.5 sm:px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 qp-touch"
              style={{
                background: 'var(--qp-gold-solid)',
                color: 'var(--qp-gold-ink)',
              }}
            >
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Lompat</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Studio Khatam, Offline Packs & Halaqah 30 Juz Strip */}
      {showStatsBar && (
        <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto no-scrollbar sm:grid sm:grid-cols-3">
          <button
            type="button"
            data-testid="quran-open-khatam-solat"
            onClick={() => openKhatamStudio('solat')}
            className="min-h-[40px] shrink-0 rounded-xl px-3 text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
            style={{
              background: 'var(--qp-gold-bg)',
              color: 'var(--qp-gold)',
              border: '1px solid var(--qp-gold-border)',
            }}
          >
            <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Jadual Solat</span>
          </button>
          <button
            type="button"
            data-testid="quran-open-offline-packs"
            onClick={() => openKhatamStudio('offline')}
            className="min-h-[40px] shrink-0 rounded-xl px-3 text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
            style={{
              background: 'var(--qp-emerald-bg)',
              color: 'var(--qp-emerald)',
              border: '1px solid var(--qp-emerald-border)',
            }}
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Pek Offline</span>
          </button>
          <button
            type="button"
            data-testid="quran-open-halaqah"
            onClick={() => openKhatamStudio('halaqah')}
            className="min-h-[40px] shrink-0 rounded-xl px-3 text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
            style={{
              background: 'var(--qp-accent-bg)',
              color: 'var(--qp-accent)',
              border: '1px solid var(--qp-accent-border)',
            }}
          >
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Halaqah 30J</span>
          </button>
        </div>
      )}

      {/* Search Bar (always visible on desktop, expandable on mobile for maximum Surah list height) */}
      <div className={`${mobileSearchOpen || searchQuery ? 'block' : 'hidden lg:block'} relative mb-2.5`}>
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
          style={{ color: 'var(--qp-ink-muted)' }}
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Cari ayat, surah atau terjemahan"
          placeholder="Cari ayat, surah, terjemahan..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (e.target.value.length >= 2) setShowSearch(true)
          }}
          onFocus={() => {
            if (searchQuery.length >= 2) setShowSearch(true)
          }}
          className="w-full min-h-[44px] rounded-xl pl-10 pr-24 py-2 text-sm"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
            color: 'var(--qp-ink)',
          }}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <button
            type="button"
            aria-label="Cari ayat dengan suara"
            className="qp-touch-target rounded-lg qp-touch"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}
            onClick={async () => {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
                const mediaRecorder = new MediaRecorder(stream)
                const chunks: BlobPart[] = []
                mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
                mediaRecorder.onstop = async () => {
                  const blob = new Blob(chunks, { type: 'audio/webm' })
                  const reader = new FileReader()
                  reader.onloadend = async () => {
                    const base64 = (reader.result as string).split(',')[1]
                    try {
                      const res = await fetch('/api/asr', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ audioBase64: base64 }),
                      })
                      const data = await res.json()
                      if (data.success && data.text) setSearchQuery(data.text)
                    } catch {
                      /* ignore */
                    }
                  }
                  reader.readAsDataURL(blob)
                  stream.getTracks().forEach((t) => t.stop())
                }
                mediaRecorder.start()
                setTimeout(() => mediaRecorder.stop(), 5000)
              } catch {
                /* mic not available */
              }
            }}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
          </button>
          {searchQuery && (
            <button
              type="button"
              aria-label="Kosongkan carian"
              className="qp-touch-target rounded-lg"
              style={{ color: 'var(--qp-ink-muted)' }}
              onClick={() => {
                setSearchQuery('')
                setShowSearch(false)
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Stats & Filter Bar (>= lg) */}
      {showStatsBar && (
        <div className="hidden lg:block space-y-2.5 mb-3">
          <div className="qp-card rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <Target className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Sasaran Harian
                </span>
              </div>
              <div className="flex items-center gap-1" role="group" aria-label="Pilih sasaran muka surat harian">
                {([5, 10, 20, 30] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={dailyGoal === g}
                    className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg text-xs font-semibold tabular-nums transition-colors"
                    style={{
                      background: dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                      color: dailyGoal === g ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                      border: `1px solid ${dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                    }}
                    onClick={() => setDailyGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${goalPct}%`, background: 'var(--qp-gold-solid)' }}
              />
            </div>
            <div className="flex justify-between mt-1.5 text-xs tabular-nums">
              <span style={{ color: 'var(--qp-ink-muted)' }}>
                {dailyGoalProgress}/{dailyGoal} muka
              </span>
              <span
                className="font-semibold"
                style={{ color: dailyGoalProgress >= dailyGoal ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
              >
                {dailyGoalProgress >= dailyGoal ? 'Tercapai!' : `${Math.round(goalPct)}%`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Trophy className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Khatam</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${khatamPct}%`, background: 'var(--qp-gold-solid)' }} />
              </div>
              <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                {khatamJuzCount}/30 Juz · {khatamPct}%
              </div>
            </div>

            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Star className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>Hari Ini</span>
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>{pagesReadToday}</div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>muka dibaca</div>
            </div>

            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Streak</span>
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>{streak} hari</div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>berturut-turut</div>
            </div>
          </div>

          <div className="flex gap-2" role="group" aria-label="Tapis jenis surah">
            {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                    color: active ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                  }}
                  onClick={() => setFilter(f)}
                >
                  {f === 'all' ? 'Semua' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet: Sasaran Harian, Statistik & Tapisan Surah */}
      <MobileBottomSheet
        open={statsSheetOpen}
        onClose={() => setStatsSheetOpen(false)}
        title="Sasaran & Tapisan Al-Quran"
        subtitle={`${dailyGoalProgress}/${dailyGoal} muka hari ini · ${khatamJuzCount}/30 Juz`}
        icon={<Target className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
      >
        {/* Filter Jenis Surah */}
        <div>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--qp-ink)' }}>
            Tapis Jenis Surah
          </div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tapis jenis surah mudah alih">
            {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  className="min-h-[44px] rounded-xl text-xs font-semibold transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                  onClick={() => setFilter(f)}
                >
                  {f === 'all' ? 'Semua' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
                </button>
              )
            })}
          </div>
        </div>

        {/* Sasaran Harian */}
        <div
          className="rounded-2xl p-3.5 space-y-2.5"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
              Sasaran Harian (Muka)
            </span>
            <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
              {Math.round(goalPct)}%
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([5, 10, 20, 30] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={dailyGoal === g}
                onClick={() => setDailyGoal(g)}
                className="min-h-[44px] rounded-xl text-xs font-bold tabular-nums qp-touch"
                style={{
                  background: dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                  color: dailyGoal === g ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-canvas)' }}>
            <div className="h-full rounded-full" style={{ width: `${goalPct}%`, background: 'var(--qp-gold-solid)' }} />
          </div>
        </div>

        {/* 3 Compact KPIs */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl p-3 text-center" style={{ background: 'var(--qp-surface-elevated)' }}>
            <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>{khatamPct}%</div>
            <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>{khatamJuzCount}/30 Juz</div>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ background: 'var(--qp-surface-elevated)' }}>
            <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>{pagesReadToday}</div>
            <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>Hari Ini</div>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ background: 'var(--qp-surface-elevated)' }}>
            <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>{streak}h</div>
            <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>Streak</div>
          </div>
        </div>
      </MobileBottomSheet>

      {/* Bottom Sheet: Lompat Pantas (Quick Jump Surah & Ayat) */}
      <MobileBottomSheet
        open={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
        title="Lompat Pantas Al-Quran"
        subtitle="Taip nombor Surah:Ayat (cth: 2:255) atau nama Surah"
        icon={
          <img
            src={BESPOKE_3D_ASSETS.quickJump}
            alt=""
            width={44}
            height={44}
            referrerPolicy="no-referrer"
            className="h-11 w-11 object-contain drop-shadow-md"
          />
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (quickJumpMatch) {
              handleExecuteQuickJump(quickJumpMatch.surahId, quickJumpMatch.ayahNumber)
            }
          }}
          className="space-y-2.5"
        >
          <div className="flex gap-2">
            <input
              type="text"
              data-testid="quick-jump-input"
              aria-label="Masukkan surah dan ayat untuk lompat pantas"
              placeholder="cth: 18:10, 2:255, Yasin..."
              value={quickJumpQuery}
              onChange={(e) => setQuickJumpQuery(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl px-3.5 text-sm"
              style={{
                background: 'var(--qp-surface-elevated)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
              }}
            />
            <button
              type="submit"
              disabled={!quickJumpMatch}
              className="min-h-[44px] px-4 rounded-xl text-xs font-bold disabled:opacity-45 qp-touch shrink-0"
              style={{
                background: 'var(--qp-gold-solid)',
                color: 'var(--qp-gold-ink)',
              }}
            >
              Pergi
            </button>
          </div>

          {quickJumpMatch ? (
            <button
              type="button"
              onClick={() => handleExecuteQuickJump(quickJumpMatch.surahId, quickJumpMatch.ayahNumber)}
              className="w-full min-h-[46px] rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-left qp-touch"
              style={{
                background: 'var(--qp-gold-bg)',
                border: '1px solid var(--qp-gold-border)',
                color: 'var(--qp-gold)',
              }}
            >
              <span className="text-xs font-bold">
                Buka Surah {quickJumpMatch.surahId}. {quickJumpMatch.surahNameMs} · Ayat {quickJumpMatch.ayahNumber}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ) : quickJumpQuery.trim().length > 0 ? (
            <p className="text-xs" style={{ color: 'var(--qp-rose)' }}>
              Tiada padanan ditemui. Cuba format &ldquo;2:255&rdquo; atau nama seperti &ldquo;Al-Kahfi&rdquo;.
            </p>
          ) : null}
        </form>

        <div>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--qp-ink)' }}>
            Surah &amp; Ayat Pilihan Malaysia
          </div>
          <div className="grid grid-cols-2 gap-2">
            {POPULAR_QUICK_JUMP_SURAHS.map((preset) => (
              <button
                key={`${preset.surahId}-${preset.ayahNumber}`}
                type="button"
                onClick={() => handleExecuteQuickJump(preset.surahId, preset.ayahNumber)}
                className="rounded-xl p-3 text-left min-h-[54px] flex flex-col justify-center qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                  {preset.label}
                </span>
                <span className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                  {preset.subtitle}
                </span>
              </button>
            ))}
          </div>
        </div>
      </MobileBottomSheet>
    </div>
  )
}
