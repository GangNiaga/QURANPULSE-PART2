'use client'

import { useState, useRef } from 'react'
import {
  QrCode, Volume2, Headphones, Share2, MessageCircle, Check, Sparkles, Flame, Star,
  Zap, Image as ImageIcon, ChevronRight,
} from 'lucide-react'
import {
  QpQuranIcon,
  QpKhatamIcon,
  QpTasbihIcon,
  QpQiblaIcon,
  QpFahamiIcon,
  QpHadithIcon,
  QpCalendarIcon,
  QpEdgeAiIcon,
} from '@/components/quranpulse/icons/QuranPulseIcons'
import { PrayerCountdownCard } from '@/components/quranpulse/PrayerCountdownCard'
import { MobileBottomSheet } from '@/components/quranpulse/MobileBottomSheet'
import { DAILY_HIKMAH_STORIES } from '@/components/quranpulse/EditorialHikmahCard'
import { KHATAM_PRESETS } from '@/lib/khatam-planner'
import { lookupQuranWord } from '@/lib/quran-vocab'
import {
  BESPOKE_3D_ASSETS,
  HOME_DECK_TABS,
  HOME_QUICK_DOCK_ITEMS,
  IBADAH_CHECKLIST_ITEMS,
  cycleHomeDeckTab,
  getHomeDeckIndexLabel,
  summarizeIbadahChecklist,
  type HomeDeckTabId,
  type HomeQuickDockId,
} from '@/lib/mobile-cockpit'
import type { IbadahSubTab, UstazSubMode } from '@/stores/quranpulse-store'
import type { getMalaysiaSeasonalContext } from '@/lib/malaysia-seasonal'

type SeasonalContext = ReturnType<typeof getMalaysiaSeasonalContext>

interface DailyVerseInfo {
  arabic: string
  translationMs: string
  reference: string
}

interface HomeMobileCockpitProps {
  mounted: boolean
  lastReadSurah: number | null
  lastReadSurahName: string
  lastReadAyah: number
  khatamPagesCount: number
  khatamTargetDays: number
  khatamPlan: {
    pagesRead: number
    pagesPerDay: number
    pagesPerPrayer: number
    percentComplete: number
  }
  tasbihCount: number
  tasbihTarget: number
  tasbihTotal: number
  streak: number
  xp: number
  level: number
  menstruationPause: boolean
  dayOfYear: number
  dailyVerse: DailyVerseInfo | null
  hadith: { text: string; source: string }
  challenge: { title: string; xp: number }
  challengeClaimed: boolean
  seasonalCard: SeasonalContext | null
  activityData: { day: string; level: number; active: boolean }[]
  isPlayingAudio: boolean
  audioLoading: boolean
  audioError: string | null
  shareFeedback: string | null
  onPlayDailyVerse: () => void
  onShareDailyVerse: () => void
  onOpenDailyPoster: () => void
  onOpenQuickTng: () => void
  onOpenQuran: (mode: 'surah' | 'vocab') => void
  onOpenIbadah: (view: IbadahSubTab) => void
  onOpenUstaz: (mode: UstazSubMode) => void
  onAskUstaz: (prompt: string) => void
  onMarkNextKhatamPage: () => void
  onSetKhatamTargetDays: (days: number) => void
  onClaimChallenge: () => void
  onApplyHikmahXp: () => void
  onIncrementTasbih: () => void
  todayChecklistIds: readonly string[]
  onToggleChecklistItem: (itemId: string) => void
}

export function HomeMobileCockpit({
  mounted,
  lastReadSurah,
  lastReadSurahName,
  lastReadAyah,
  khatamTargetDays,
  khatamPlan,
  tasbihCount,
  tasbihTarget,
  tasbihTotal,
  streak,
  xp,
  level,
  menstruationPause,
  dayOfYear,
  dailyVerse,
  hadith,
  challenge,
  challengeClaimed,
  seasonalCard,
  activityData,
  isPlayingAudio,
  audioLoading,
  audioError,
  shareFeedback,
  onPlayDailyVerse,
  onShareDailyVerse,
  onOpenDailyPoster,
  onOpenQuickTng,
  onOpenQuran,
  onOpenIbadah,
  onOpenUstaz,
  onAskUstaz,
  onMarkNextKhatamPage,
  onSetKhatamTargetDays,
  onClaimChallenge,
  onApplyHikmahXp,
  onIncrementTasbih,
  todayChecklistIds,
  onToggleChecklistItem,
}: HomeMobileCockpitProps) {
  const [activeDeck, setActiveDeck] = useState<HomeDeckTabId>('ayat')
  const [showKhatamSheet, setShowKhatamSheet] = useState(false)
  const [showWordSheet, setShowWordSheet] = useState(false)
  const [hikmahApplied, setHikmahApplied] = useState(false)
  const touchStartXRef = useRef<number | null>(null)
  const checklistSummary = summarizeIbadahChecklist(todayChecklistIds)

  const hikmahStory =
    DAILY_HIKMAH_STORIES[
      ((dayOfYear % DAILY_HIKMAH_STORIES.length) + DAILY_HIKMAH_STORIES.length) %
        DAILY_HIKMAH_STORIES.length
    ]

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const delta = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (Math.abs(delta) < 42) return
    setActiveDeck((prev) => cycleHomeDeckTab(prev, delta < 0 ? 1 : -1))
  }

  return (
    <div
      data-testid="home-mobile-cockpit"
      className="flex flex-1 min-h-0 flex-col justify-between gap-2 px-3 py-2 overflow-hidden [@media(max-height:750px)]:overflow-y-auto [@media(max-height:750px)]:justify-start lg:hidden qp-scroll"
    >
      {/* ZONE 1: Compact Celestial Prayer Arc Hero */}
      <div className="shrink-0">
        <PrayerCountdownCard mounted={mounted} />
      </div>

      {/* ZONE 2: 2x2 Thumb Focus Grid */}
      <section aria-label="Fokus harian pantas" className="grid grid-cols-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onOpenQuran('surah')}
          className="qp-card rounded-2xl px-3 py-2.5 min-h-[64px] text-left flex flex-col justify-between qp-touch"
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--qp-accent)' }}>
              <QpQuranIcon size={15} className="h-4 w-4 shrink-0" active />
              <span>Sambung Baca</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              {lastReadSurah ? lastReadSurahName : 'Al-Fatihah'}
            </div>
            <div className="text-[10.5px] tabular-nums truncate" style={{ color: 'var(--qp-ink-muted)' }}>
              Ayat {lastReadAyah || 1}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowKhatamSheet(true)}
          aria-label={`Buka Perancang Khatam (${khatamPlan.percentComplete}% selesai)`}
          className="qp-card rounded-2xl px-3 py-2.5 min-h-[64px] text-left flex flex-col justify-between qp-touch"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--qp-gold)' }}>
              <QpKhatamIcon size={15} className="h-4 w-4 shrink-0" />
              <span>Khatam</span>
            </span>
            <span className="text-[11px] font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
              {khatamPlan.percentComplete}%
            </span>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold tabular-nums truncate" style={{ color: 'var(--qp-ink)' }}>
              {khatamPlan.pagesRead}/604 · {khatamPlan.pagesPerDay}/hari
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.max(4, khatamPlan.percentComplete)}%`, background: 'var(--qp-gold-solid)' }}
              />
            </div>
          </div>
        </button>

        <div
          className="qp-card rounded-2xl p-1.5 min-h-[64px] flex items-stretch gap-1.5"
          style={{ borderColor: 'var(--qp-terracotta-border)' }}
        >
          <button
            type="button"
            onClick={() => onOpenIbadah('tasbih')}
            aria-label={`Buka Tasbih Digital (${tasbihCount} daripada ${tasbihTarget}, jumlah ${tasbihTotal})`}
            className="flex-1 min-w-0 rounded-xl px-1.5 py-1 text-left flex flex-col justify-between qp-touch"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--qp-terracotta)' }}>
              <QpTasbihIcon size={15} className="h-4 w-4 shrink-0" />
              <span>Tasbih</span>
            </span>
            <div className="min-w-0">
              <div
                data-testid="home-tasbih-count"
                className="text-xs font-bold tabular-nums truncate"
                style={{ color: 'var(--qp-ink)' }}
              >
                {tasbihCount}/{tasbihTarget}
              </div>
              <div className="text-[10px] tabular-nums truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                Jumlah {tasbihTotal.toLocaleString('en-US')}
              </div>
            </div>
          </button>

          <button
            type="button"
            data-testid="home-quick-zikir-btn"
            onClick={() => {
              onIncrementTasbih()
              if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10)
            }}
            aria-label="Tambah 1 zikir pantas dari skrin utama"
            className="min-w-[44px] px-2 rounded-xl flex flex-col items-center justify-center font-display font-bold leading-none transition-transform active:scale-95 qp-touch shrink-0"
            style={{
              background: 'var(--qp-terracotta-bg)',
              color: 'var(--qp-terracotta)',
              border: '1px solid var(--qp-terracotta-border)',
            }}
          >
            <span className="text-sm">+1</span>
            <span className="text-[9px] font-sans font-semibold mt-0.5">Zikir</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenIbadah('qibla')}
          className="qp-card rounded-2xl px-3 py-2.5 min-h-[64px] text-left flex flex-col justify-between qp-touch"
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--qp-emerald)' }}>
              <QpQiblaIcon size={15} className="h-4 w-4 shrink-0" />
              <span>Kiblat &amp; Doa</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              292° · Al-Mathurat
            </div>
            <div className="text-[10.5px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
              Kompas &amp; amalan
            </div>
          </div>
        </button>
      </section>

      {/* ZONE 3: Unified Editorial Daily Inspiration Deck (fills remaining flexible middle space) */}
      <section
        aria-label="Kad inspirasi harian"
        data-testid="home-daily-deck"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="qp-card relative flex flex-1 min-h-0 [@media(max-height:750px)]:min-h-[210px] [@media(max-height:750px)]:flex-none flex-col rounded-2xl overflow-hidden"
      >
        {/* Inset Segmented Control Header (calm, uniform across all 4 themes) */}
        <div
          role="tablist"
          aria-label="Pilih kad harian"
          className="grid grid-cols-4 gap-1 p-1 shrink-0"
          style={{
            background: 'var(--qp-canvas-subtle)',
            borderBottom: '1px solid var(--qp-border)',
          }}
        >
          {HOME_DECK_TABS.map((tab) => {
            const active = activeDeck === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveDeck(tab.id)}
                className="min-h-[40px] rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 qp-touch"
                style={{
                  background: active ? 'var(--qp-surface)' : 'transparent',
                  color: active ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
                  border: active ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                  boxShadow: active ? '0 2px 6px -2px rgba(0, 0, 0, 0.2)' : 'none',
                }}
              >
                {tab.shortLabel}
              </button>
            )
          })}
        </div>

        {/* Active Deck Editorial Body + Unified Hairline Action Bar */}
        <div className="flex flex-1 min-h-0 flex-col justify-between overflow-hidden">
          {activeDeck === 'ayat' && (
            <>
              <div className="flex flex-1 min-h-0 flex-col justify-between px-3.5 pt-2.5 pb-2 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11px] shrink-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                    <span className="font-bold truncate" style={{ color: 'var(--qp-gold)' }}>
                      {dailyVerse ? dailyVerse.reference : 'Memuat...'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenDailyPoster}
                      disabled={!dailyVerse}
                      aria-label="Jana poster ayat 1080p"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 -my-1.5 text-[11px] font-semibold transition-opacity hover:opacity-80 qp-touch"
                      style={{ color: 'var(--qp-accent)' }}
                    >
                      <ImageIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Poster</span>
                    </button>
                    <span
                      className="text-[10.5px] font-medium tabular-nums"
                      style={{ color: 'var(--qp-ink-muted)' }}
                    >
                      {getHomeDeckIndexLabel(activeDeck)}
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-h-0 flex flex-col justify-center gap-2 py-1 overflow-hidden">
                  {dailyVerse ? (
                    <>
                      <p
                        className="text-right font-arabic text-[20px] sm:text-[22px] leading-[1.9] line-clamp-2"
                        style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                        lang="ar"
                      >
                        {dailyVerse.arabic}
                      </p>
                      <p
                        className="text-[12px] leading-relaxed line-clamp-2"
                        style={{ color: 'var(--qp-ink-secondary)' }}
                      >
                        {dailyVerse.translationMs}
                      </p>
                    </>
                  ) : (
                    <div className="qp-skeleton h-14 w-full rounded-xl" />
                  )}
                  {audioError && (
                    <p role="alert" className="text-[11px] font-medium truncate" style={{ color: 'var(--qp-rose)' }}>
                      {audioError}
                    </p>
                  )}
                </div>
              </div>

              {/* Unified Hairline Action Toolbar (replaces 4 rainbow pills) */}
              <div
                className="grid grid-cols-4 shrink-0"
                style={{
                  background: 'var(--qp-canvas-subtle)',
                  borderTop: '1px solid var(--qp-border)',
                }}
              >
                <button
                  type="button"
                  onClick={onPlayDailyVerse}
                  disabled={audioLoading || !dailyVerse}
                  className="min-h-[40px] px-1 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors qp-touch"
                  style={{
                    background: isPlayingAudio ? 'var(--qp-gold-solid)' : 'transparent',
                    color: isPlayingAudio ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                    borderRight: '1px solid var(--qp-border)',
                  }}
                >
                  {isPlayingAudio ? (
                    <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                  )}
                  <span>{isPlayingAudio ? 'Henti' : 'Dengar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWordSheet(true)}
                  disabled={!dailyVerse}
                  className="min-h-[40px] px-1 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors qp-touch"
                  style={{
                    color: 'var(--qp-ink-secondary)',
                    borderRight: '1px solid var(--qp-border)',
                  }}
                >
                  <QpFahamiIcon size={14} className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} />
                  <span>Kalimah</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!dailyVerse) return
                    onAskUstaz(
                      `Tolong jelaskan tafsir ringkas dan pengajaran tadabbur untuk ayat ${dailyVerse.reference}: "${dailyVerse.arabic}" (${dailyVerse.translationMs})`
                    )
                  }}
                  className="min-h-[40px] px-1 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors qp-touch"
                  style={{
                    color: 'var(--qp-ink-secondary)',
                    borderRight: '1px solid var(--qp-border)',
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                  <span>Tadabbur</span>
                </button>
                <button
                  type="button"
                  onClick={onShareDailyVerse}
                  className="min-h-[40px] px-1 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors qp-touch"
                  style={{ color: shareFeedback ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)' }}
                >
                  {shareFeedback ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  )}
                  <span>{shareFeedback || 'Kongsi'}</span>
                </button>
              </div>
            </>
          )}

          {activeDeck === 'hikmah' && (
            <>
              <div className="flex flex-1 min-h-0 flex-col justify-between px-3.5 pt-2.5 pb-2 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11px] shrink-0">
                  <span className="font-bold truncate" style={{ color: 'var(--qp-gold)' }}>
                    {hikmahStory.figure} · {hikmahStory.theme}
                  </span>
                  <span className="text-[10.5px] tabular-nums shrink-0" style={{ color: 'var(--qp-ink-muted)' }}>
                    {hikmahStory.epithet} · {getHomeDeckIndexLabel(activeDeck)}
                  </span>
                </div>

                <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5 py-1 overflow-hidden">
                  <p
                    className="text-right font-arabic text-[19px] leading-[1.85] line-clamp-2"
                    style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                    lang="ar"
                  >
                    {hikmahStory.arabic}
                  </p>
                  <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: 'var(--qp-ink-secondary)' }}>
                    &ldquo;{hikmahStory.translationMs}&rdquo;
                  </p>
                </div>
              </div>

              <div
                className="grid grid-cols-2 shrink-0"
                style={{
                  background: 'var(--qp-canvas-subtle)',
                  borderTop: '1px solid var(--qp-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!hikmahApplied) {
                      setHikmahApplied(true)
                      onApplyHikmahXp()
                    }
                  }}
                  aria-pressed={hikmahApplied}
                  className="min-h-[40px] px-2 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{
                    background: hikmahApplied ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                    color: hikmahApplied ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                    borderRight: '1px solid var(--qp-border)',
                  }}
                >
                  {hikmahApplied ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                  <span>{hikmahApplied ? 'Diamalkan · +20 XP' : 'Amalkan Hari Ini'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskUstaz(
                      `Ceritakan pengajaran ringkas dan cara mengamalkan hikmah ${hikmahStory.figure} ${hikmahStory.epithet}: "${hikmahStory.translationMs}".`
                    )
                  }
                  className="min-h-[40px] px-2 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{ color: 'var(--qp-ink-secondary)' }}
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                  <span>Tadabbur AI</span>
                </button>
              </div>
            </>
          )}

          {activeDeck === 'hadis' && (
            <>
              <div className="flex flex-1 min-h-0 flex-col justify-between px-3.5 pt-2.5 pb-2 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11px] shrink-0">
                  <span className="font-bold truncate" style={{ color: 'var(--qp-emerald)' }}>
                    {hadith.source}
                  </span>
                  <span className="text-[10.5px] tabular-nums shrink-0" style={{ color: 'var(--qp-ink-muted)' }}>
                    myHadith · {getHomeDeckIndexLabel(activeDeck)}
                  </span>
                </div>

                <div className="flex-1 min-h-0 flex flex-col justify-center py-1 overflow-hidden">
                  <p className="text-[13.5px] font-medium leading-relaxed italic line-clamp-3" style={{ color: 'var(--qp-ink)' }}>
                    &ldquo;{hadith.text}&rdquo;
                  </p>
                </div>
              </div>

              <div
                className="grid grid-cols-2 shrink-0"
                style={{
                  background: 'var(--qp-canvas-subtle)',
                  borderTop: '1px solid var(--qp-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onOpenIbadah('hadith')}
                  className="min-h-[40px] px-2 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{
                    color: 'var(--qp-emerald)',
                    borderRight: '1px solid var(--qp-border)',
                  }}
                >
                  <QpHadithIcon size={14} className="h-3.5 w-3.5 shrink-0" />
                  <span>Lihat Semua Hadis</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskUstaz(`Jelaskan syarah ringkas hadis ini: "${hadith.text}" (${hadith.source}).`)
                  }
                  className="min-h-[40px] px-2 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{ color: 'var(--qp-ink-secondary)' }}
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                  <span>Syarah AI</span>
                </button>
              </div>
            </>
          )}

          {activeDeck === 'sunnah' && (
            <>
              <div className="flex flex-1 min-h-0 flex-col justify-between px-3.5 pt-2.5 pb-2 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11px] shrink-0">
                  <span className="inline-flex items-center gap-1 font-bold truncate" style={{ color: 'var(--qp-emerald)' }}>
                    <QpCalendarIcon size={14} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{seasonalCard?.badge || 'Amalan Sunnah Malaysia'}</span>
                  </span>
                  <span className="font-semibold tabular-nums shrink-0" style={{ color: 'var(--qp-gold)' }}>
                    {challengeClaimed ? 'Selesai' : `+${challenge.xp} XP`} · {getHomeDeckIndexLabel(activeDeck)}
                  </span>
                </div>

                <div className="flex-1 min-h-0 flex flex-col justify-center gap-1 py-1 overflow-hidden">
                  <div className="text-[13.5px] font-bold leading-snug line-clamp-1" style={{ color: 'var(--qp-ink)' }}>
                    {seasonalCard?.title || challenge.title}
                  </div>
                  <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: 'var(--qp-ink-secondary)' }}>
                    {seasonalCard?.fridayNote || seasonalCard?.subtitle || `Cabaran hari ini: ${challenge.title}`}
                  </p>
                </div>
              </div>

              <div
                className={`grid shrink-0 ${seasonalCard?.actions?.[0] ? 'grid-cols-2' : 'grid-cols-1'}`}
                style={{
                  background: 'var(--qp-canvas-subtle)',
                  borderTop: '1px solid var(--qp-border)',
                }}
              >
                <button
                  type="button"
                  onClick={onClaimChallenge}
                  aria-pressed={challengeClaimed}
                  className="min-h-[40px] px-2 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{
                    background: challengeClaimed ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                    color: challengeClaimed ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                    borderRight: seasonalCard?.actions?.[0] ? '1px solid var(--qp-border)' : 'none',
                  }}
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{challengeClaimed ? 'Cabaran Dituntut ✓' : `Tuntut +${challenge.xp} XP`}</span>
                </button>
                {seasonalCard?.actions?.[0] && (
                  <button
                    type="button"
                    onClick={() => {
                      const act = seasonalCard.actions[0]
                      if (act.target.type === 'quran') onOpenQuran('surah')
                      else onOpenIbadah(act.target.view)
                    }}
                    className="min-h-[40px] px-2 text-[11.5px] font-semibold truncate whitespace-nowrap qp-touch"
                    style={{ color: 'var(--qp-ink-secondary)' }}
                  >
                    {seasonalCard.actions[0].label}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ZONE 4: Unified 4-Tool Thumb-Zone Command Dock (1 cohesive theme-harmonized bar, zero clashing blue slabs) */}
      <div
        data-testid="home-quick-dock"
        role="group"
        aria-label="Pintasan alat utama"
        className="qp-card grid grid-cols-4 gap-1 rounded-2xl p-1 shrink-0"
      >
        {HOME_QUICK_DOCK_ITEMS.map((item) => {
          const isFeatured = item.accent === 'featured-gold'
          const iconColor =
            item.accent === 'emerald'
              ? 'var(--qp-emerald)'
              : item.accent === 'accent'
                ? 'var(--qp-accent)'
                : 'var(--qp-gold)'

          const handleDockClick = (id: HomeQuickDockId) => {
            if (id === 'fahami') onOpenQuran('vocab')
            else if (id === 'wakaf-qr') onOpenQuickTng()
            else if (id === 'hadith') onOpenIbadah('hadith')
            else onOpenUstaz('edge-studio')
          }

          return (
            <button
              key={item.id}
              type="button"
              data-quick-dock={item.id}
              aria-label={item.ariaLabel}
              onClick={() => handleDockClick(item.id)}
              className="min-h-[48px] rounded-xl px-1 py-1 flex flex-col items-center justify-center gap-1 transition-all duration-200 active:scale-[0.97] qp-touch"
              style={{
                background: isFeatured ? 'var(--qp-gold-bg)' : 'transparent',
                border: isFeatured ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                color: isFeatured ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
              }}
            >
              {item.id === 'fahami' && (
                <QpFahamiIcon size={17} className="h-[17px] w-[17px] shrink-0" style={{ color: iconColor }} />
              )}
              {item.id === 'wakaf-qr' && (
                <QrCode className="h-[17px] w-[17px] shrink-0" style={{ color: iconColor }} aria-hidden="true" />
              )}
              {item.id === 'hadith' && (
                <QpHadithIcon size={17} className="h-[17px] w-[17px] shrink-0" style={{ color: iconColor }} />
              )}
              {item.id === 'edge-ai' && (
                <QpEdgeAiIcon size={17} className="h-[17px] w-[17px] shrink-0" style={{ color: iconColor }} />
              )}
              <span
                className="text-[10.5px] font-semibold leading-none whitespace-nowrap"
                style={{ color: isFeatured ? 'var(--qp-gold)' : 'var(--qp-ink)' }}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* BOTTOM SHEET 1: Perancang Khatam, Senarai Semak Ibadah & Aktiviti Mingguan */}
      <MobileBottomSheet
        open={showKhatamSheet}
        onClose={() => setShowKhatamSheet(false)}
        title="Khatam & Semak Ibadah"
        subtitle={`${khatamPlan.pagesRead}/604 muka · Amalan ${checklistSummary.completed}/${checklistSummary.total}`}
        icon={
          <img
            src={BESPOKE_3D_ASSETS.khatamEmblem}
            alt=""
            width={40}
            height={40}
            referrerPolicy="no-referrer"
            className="h-10 w-10 object-contain drop-shadow-md"
          />
        }
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkNextKhatamPage}
              className="flex-1 min-h-[46px] rounded-xl text-xs font-bold qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              +1 Muka Dibaca (+10 XP)
            </button>
            <button
              type="button"
              onClick={() => {
                setShowKhatamSheet(false)
                onOpenQuran('surah')
              }}
              className="min-h-[46px] px-4 rounded-xl text-xs font-semibold qp-touch"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            >
              Buka Mushaf
            </button>
          </div>
        }
      >
        {/* Target Presets */}
        <div>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--qp-ink)' }}>
            Sasaran Tempoh Khatam
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tempoh sasaran khatam">
            {KHATAM_PRESETS.map((preset) => {
              const active = khatamTargetDays === preset.days
              return (
                <button
                  key={preset.days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSetKhatamTargetDays(preset.days)}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Khatam Progress Bar */}
        <div
          className="rounded-xl p-3.5 space-y-2"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span style={{ color: 'var(--qp-ink-secondary)' }}>Kemajuan Keseluruhan</span>
            <span className="font-bold" style={{ color: 'var(--qp-gold)' }}>
              {khatamPlan.pagesRead}/604 ({khatamPlan.percentComplete}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-canvas)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.max(2, khatamPlan.percentComplete)}%`, background: 'var(--qp-gold-solid)' }}
            />
          </div>
        </div>

        {/* Senarai Semak Ibadah Harian (Qalby-inspired) */}
        <div
          data-testid="mobile-ibadah-checklist"
          className="rounded-xl p-3.5 space-y-2.5"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                Senarai Semak Ibadah Harian
              </div>
              <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                Tandakan amalan harian anda hari ini
              </div>
            </div>
            <span
              data-testid="ibadah-checklist-counter"
              className="px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums shrink-0"
              style={{
                background: checklistSummary.completed === checklistSummary.total ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                color: checklistSummary.completed === checklistSummary.total ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                border: `1px solid ${checklistSummary.completed === checklistSummary.total ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
              }}
            >
              {checklistSummary.completed}/{checklistSummary.total}
            </span>
          </div>

          <div className="space-y-1.5">
            {IBADAH_CHECKLIST_ITEMS.map((item) => {
              const checked = todayChecklistIds.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleChecklistItem(item.id)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors qp-touch"
                  style={{
                    background: checked ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                    border: `1px solid ${checked ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-5 w-5 rounded-md flex items-center justify-center shrink-0 transition-colors"
                      style={{
                        background: checked ? 'var(--qp-emerald)' : 'transparent',
                        border: `1.5px solid ${checked ? 'var(--qp-emerald)' : 'var(--qp-border-strong)'}`,
                        color: '#ffffff',
                      }}
                    >
                      {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                    <span
                      className={`text-xs font-semibold truncate ${checked ? 'line-through opacity-75' : ''}`}
                      style={{ color: 'var(--qp-ink)' }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-bold shrink-0 tabular-nums"
                    style={{ color: checked ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
                  >
                    {checked ? 'Selesai' : `+${item.xp} XP`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Streak & XP */}
        <div className="grid grid-cols-2 gap-2.5 qp-hide-in-senior">
          <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {streak.toLocaleString('en-US')}
              </span>
              <Flame className="h-5 w-5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
              {menstruationPause ? 'Streak Terlindung' : 'Hari Berturut-turut'}
            </div>
          </div>

          <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {xp.toLocaleString('en-US')}
              </span>
              <Star className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            </div>
            <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
              XP · Tahap {level}
            </div>
          </div>
        </div>

        {/* Weekly Activity Chart */}
        <div
          className="rounded-xl p-3.5 qp-hide-in-senior"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-xs font-bold mb-2.5" style={{ color: 'var(--qp-ink)' }}>
            Aktiviti Mingguan
          </div>
          <div className="grid grid-cols-7 gap-1.5 items-end">
            {activityData.map((day, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div
                  className="w-full max-w-[30px] rounded-md"
                  style={{
                    height: `${Math.max(10, day.level * 10)}px`,
                    background:
                      day.level === 0
                        ? 'var(--qp-canvas)'
                        : day.level === 4
                          ? 'var(--qp-gold-solid)'
                          : 'var(--qp-accent-strong)',
                  }}
                />
                <span className="text-[10.5px] font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                  {day.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </MobileBottomSheet>

      {/* BOTTOM SHEET 2: Maksud Kalimah & Poster Ayat Hari Ini */}
      <MobileBottomSheet
        open={showWordSheet}
        onClose={() => setShowWordSheet(false)}
        title="Maksud Kalimah"
        subtitle={dailyVerse?.reference || 'Fahami Solat'}
        icon={<QpFahamiIcon size={20} className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} />}
        footer={
          <button
            type="button"
            onClick={() => {
              setShowWordSheet(false)
              onOpenDailyPoster()
            }}
            className="w-full min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 qp-touch"
            style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)', border: '1px solid var(--qp-emerald-border)' }}
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span>Jana Poster Ayat 1080p</span>
          </button>
        }
      >
        {dailyVerse && (
          <>
            <p
              className="text-right font-arabic text-2xl leading-[2.1]"
              style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
              lang="ar"
            >
              {dailyVerse.arabic}
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
              {dailyVerse.translationMs}
            </p>
            <div className="flex flex-wrap gap-2 pt-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
              {dailyVerse.arabic.split(/\s+/).filter(Boolean).map((word, i) => {
                const match = lookupQuranWord(word)
                return (
                  <div
                    key={i}
                    className="px-3 py-2 rounded-xl text-center"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="font-arabic text-lg" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                      {word}
                    </div>
                    <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>
                      {match ? match.meaningMs : 'Kalimah Arab'}
                    </div>
                    {match && (
                      <div className="text-[10.5px]" style={{ color: 'var(--qp-ink-muted)' }}>
                        {match.transliteration}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </MobileBottomSheet>
    </div>
  )
}
