'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Gauge,
  Headphones,
  Moon,
  Radio,
  Repeat,
  Sparkles,
  Type,
  Volume2,
  X,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import {
  ARABIC_FONT_SPECS,
  PLAYBACK_SPEED_OPTIONS,
  QURAN_RECITERS,
  SLEEP_TIMER_OPTIONS,
  TRANSLATION_FONT_SPECS,
  formatSleepTimerRemaining,
  getArabicTypographySpec,
  getTranslationTypographySpec,
  type ArabicFontSizeKey,
  type QuranReciterId,
  type QuranRepeatMode,
  type TranslationFontSizeKey,
} from '@/lib/quran-reader-controls'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

interface QuranReaderSettingsSheetProps {
  open: boolean
  onClose: () => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showEnTranslation: boolean
  setShowEnTranslation?: (v: boolean) => void
  reciter: QuranReciterId
  setReciter: (r: QuranReciterId) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: QuranRepeatMode
  setRepeatMode: (m: QuranRepeatMode) => void
  sleepTimerMinutes: number
  sleepRemainingSec: number | null
  setSleepTimerMinutes: (minutes: number) => void
  // Optional mobile-first reader mode toggles (keeps phone reader header 1 clean row)
  isVoiceFollowing?: boolean
  onToggleVoiceFollow?: () => void
  hideVerses?: boolean
  onToggleHideVerses?: () => void
  showWordByWord?: boolean
  onToggleWordByWord?: () => void
  showTajwid?: boolean
  onToggleTajwid?: () => void
}

const ARABIC_SIZE_KEYS: ArabicFontSizeKey[] = ['small', 'medium', 'large', 'x-large']
const TRANSLATION_SIZE_KEYS: TranslationFontSizeKey[] = ['small', 'medium', 'large']
const REPEAT_OPTIONS: Array<{ id: QuranRepeatMode; label: string }> = [
  { id: 'none', label: 'Tiada' },
  { id: 'single', label: '1 Ayat' },
  { id: 'surah', label: 'Surah' },
  { id: 'continuous', label: 'Sambung' },
]

export function QuranReaderSettingsSheet({
  open,
  onClose,
  showTranslation,
  setShowTranslation,
  showEnTranslation,
  setShowEnTranslation,
  reciter,
  setReciter,
  playbackSpeed,
  setPlaybackSpeed,
  repeatMode,
  setRepeatMode,
  sleepTimerMinutes,
  sleepRemainingSec,
  setSleepTimerMinutes,
  isVoiceFollowing = false,
  onToggleVoiceFollow,
  hideVerses = false,
  onToggleHideVerses,
  showWordByWord = false,
  onToggleWordByWord,
  showTajwid = false,
  onToggleTajwid,
}: QuranReaderSettingsSheetProps) {
  const { arabicFontSize, setArabicFontSize, fontSize, setFontSize, seniorMode } = useQuranPulseStore(
    useShallow((s) => ({
      arabicFontSize: s.arabicFontSize,
      setArabicFontSize: s.setArabicFontSize,
      fontSize: s.fontSize,
      setFontSize: s.setFontSize,
      seniorMode: s.seniorMode,
    }))
  )

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const arabicSpec = getArabicTypographySpec(arabicFontSize, seniorMode)
  const translationSpec = getTranslationTypographySpec(fontSize, seniorMode)
  const sleepBadge = formatSleepTimerRemaining(sleepRemainingSec)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 backdrop-blur-xs"
            style={{ background: 'var(--qp-modal-backdrop)' }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reader-settings-title"
            data-testid="quran-reader-settings-sheet"
            className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl px-4 pt-2 sm:p-5 shadow-2xl max-h-[86dvh] flex flex-col"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-border-strong)',
              color: 'var(--qp-ink)',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            }}
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag affordance */}
            <div className="flex justify-center pt-1 pb-2 sm:hidden shrink-0" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full" style={{ background: 'var(--qp-border-strong)' }} />
            </div>

            {/* Sheet Header */}
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 shrink-0" style={{ borderBottom: '1px solid var(--qp-border)' }}>
              <div className="flex items-center gap-2">
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center"
                  style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                >
                  <Type className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="reader-settings-title" className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Paparan &amp; Audio Mushaf
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Saiz tulisan, Qari, kelajuan &amp; pemasa tidur
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup tetapan paparan dan audio"
                className="qp-touch-target rounded-xl"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Controls Body */}
            <div className="overflow-y-auto qp-scroll space-y-4 pr-0.5">
              {/* Live Typography Preview */}
              <div
                className="rounded-2xl p-3.5"
                style={{
                  background: 'var(--qp-surface)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <p
                  className="text-right font-arabic transition-all"
                  style={{
                    fontSize: `${arabicSpec.fontSizePx}px`,
                    lineHeight: arabicSpec.lineHeight,
                    color: 'var(--qp-ink)',
                    direction: 'rtl',
                  }}
                  lang="ar"
                >
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                </p>
                {showTranslation && (
                  <p
                    className="mt-1.5 transition-all"
                    style={{
                      fontSize: `${translationSpec.fontSizePx}px`,
                      lineHeight: translationSpec.lineHeight,
                      color: 'var(--qp-ink-secondary)',
                    }}
                  >
                    Dengan nama Allah, Yang Maha Pemurah, lagi Maha Mengasihani.
                  </p>
                )}
              </div>

              {/* Section 1: Arabic Font Size */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: 'var(--qp-ink)' }}>Saiz Tulisan Arab</span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--qp-gold)' }}>
                    {arabicSpec.label} ({arabicSpec.fontSizePx}px)
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pilih saiz tulisan Arab">
                  {ARABIC_SIZE_KEYS.map((key) => {
                    const spec = ARABIC_FONT_SPECS[key]
                    const active = arabicFontSize === key
                    return (
                      <button
                        key={key}
                        type="button"
                        data-testid={`arabic-size-${key}`}
                        aria-pressed={active}
                        onClick={() => setArabicFontSize(key)}
                        className="min-h-[42px] px-1.5 rounded-xl text-[11px] font-semibold transition-colors qp-touch"
                        style={{
                          background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                          color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {spec.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Section 2: Translation Font Size & Language Toggles */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: 'var(--qp-ink)' }}>Terjemahan &amp; Saiz Teks</span>
                  <span className="tabular-nums font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                    {translationSpec.label}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Pilih saiz teks terjemahan">
                  {TRANSLATION_SIZE_KEYS.map((key) => {
                    const spec = TRANSLATION_FONT_SPECS[key]
                    const active = fontSize === key
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFontSize(key)}
                        className="min-h-[40px] rounded-xl text-xs font-semibold transition-colors qp-touch"
                        style={{
                          background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                          color: active ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {spec.label}
                      </button>
                    )
                  })}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    aria-pressed={showTranslation}
                    onClick={() => setShowTranslation(!showTranslation)}
                    className="min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between qp-touch"
                    style={{
                      background: showTranslation ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                      color: showTranslation ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      border: `1px solid ${showTranslation ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                    }}
                  >
                    <span>Bahasa Melayu</span>
                    {showTranslation && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                  {setShowEnTranslation && (
                    <button
                      type="button"
                      data-testid="reader-en-toggle"
                      aria-pressed={showEnTranslation}
                      onClick={() => setShowEnTranslation(!showEnTranslation)}
                      className="min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between qp-touch"
                      style={{
                        background: showEnTranslation ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                        color: showEnTranslation ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                        border: `1px solid ${showEnTranslation ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                      }}
                    >
                      <span>English (EN)</span>
                      {showEnTranslation && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Section 2b: Interactive Reading Modes (accessible on mobile from 1 sheet) */}
              {(onToggleVoiceFollow || onToggleHideVerses || onToggleWordByWord || onToggleTajwid) && (
                <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Mod Bacaan &amp; Hafazan
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {onToggleVoiceFollow && (
                      <button
                        type="button"
                        aria-pressed={isVoiceFollowing}
                        onClick={onToggleVoiceFollow}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 qp-touch"
                        style={{
                          background: isVoiceFollowing ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: isVoiceFollowing ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${isVoiceFollowing ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {isVoiceFollowing ? (
                          <Radio className="h-4 w-4 animate-pulse shrink-0" aria-hidden="true" />
                        ) : (
                          <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{isVoiceFollowing ? 'Ikut Suara Aktif' : 'Ikut Suara'}</span>
                      </button>
                    )}
                    {onToggleHideVerses && (
                      <button
                        type="button"
                        aria-pressed={hideVerses}
                        onClick={onToggleHideVerses}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 qp-touch"
                        style={{
                          background: hideVerses ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: hideVerses ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${hideVerses ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {hideVerses ? (
                          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{hideVerses ? 'Tunjuk Ayat' : 'Mod Hafazan'}</span>
                      </button>
                    )}
                    {onToggleWordByWord && (
                      <button
                        type="button"
                        aria-pressed={showWordByWord}
                        onClick={onToggleWordByWord}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 qp-touch"
                        style={{
                          background: showWordByWord ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: showWordByWord ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${showWordByWord ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">Perkataan</span>
                      </button>
                    )}
                    {onToggleTajwid && (
                      <button
                        type="button"
                        aria-pressed={showTajwid}
                        onClick={onToggleTajwid}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 qp-touch"
                        style={{
                          background: showTajwid ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: showTajwid ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${showTajwid ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">Warna Tajwid</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Section 3: Qari Selector */}
              <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                  <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Qari Pilihan (Audio Murattal)</span>
                </div>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih Qari bacaan Al-Quran">
                  {QURAN_RECITERS.map((item) => {
                    const active = reciter === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`reciter-${item.id}`}
                        aria-pressed={active}
                        onClick={() => setReciter(item.id)}
                        className="min-h-[54px] px-3 py-2 rounded-xl text-left flex flex-col justify-center transition-colors qp-touch"
                        style={{
                          background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: active ? 'var(--qp-gold)' : 'var(--qp-ink)',
                          border: `1.5px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                        }}
                      >
                        <span className="text-xs font-bold truncate w-full">{item.nameMs}</span>
                        <span className="text-[10.5px] truncate w-full" style={{ color: 'var(--qp-ink-muted)' }}>
                          {item.style}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Section 4: Playback Speed & Repeat Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    <Gauge className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                    <span>Kelajuan</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1" role="group" aria-label="Kelajuan bacaan">
                    {PLAYBACK_SPEED_OPTIONS.map((spd) => {
                      const active = playbackSpeed === spd
                      return (
                        <button
                          key={spd}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPlaybackSpeed(spd)}
                          className="min-h-[40px] rounded-xl text-xs font-bold tabular-nums qp-touch"
                          style={{
                            background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                            color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                            border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                          }}
                        >
                          {spd}x
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    <Repeat className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                    <span>Ulangan</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1" role="group" aria-label="Mod ulangan bacaan">
                    {REPEAT_OPTIONS.map((opt) => {
                      const active = repeatMode === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setRepeatMode(opt.id)}
                          className="min-h-[40px] px-1 rounded-xl text-[11px] font-semibold qp-touch"
                          style={{
                            background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                            color: active ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                            border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                          }}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Section 5: Sleep Timer */}
              <div className="space-y-1.5 pb-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
                    <Moon className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                    <span>Pemasa Tidur (Auto-Jeda)</span>
                  </span>
                  {sleepBadge && (
                    <span className="font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                      Baki {sleepBadge}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Pilih pemasa tidur audio">
                  {SLEEP_TIMER_OPTIONS.map((mins) => {
                    const active = sleepTimerMinutes === mins
                    return (
                      <button
                        key={mins}
                        type="button"
                        data-testid={`sleep-timer-${mins}`}
                        aria-pressed={active}
                        onClick={() => setSleepTimerMinutes(mins)}
                        className="min-h-[40px] rounded-xl text-xs font-semibold tabular-nums qp-touch"
                        style={{
                          background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          color: active ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {mins === 0 ? 'Tutup' : `${mins}m`}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
