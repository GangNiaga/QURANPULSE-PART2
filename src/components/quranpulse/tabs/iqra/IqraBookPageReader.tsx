'use client'

import React, { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  Eye,
  EyeOff,
  Flag,
  CheckCircle2,
  ClipboardList,
  BookOpen,
  Award,
  Palette,
  Grid2X2,
  X,
  RotateCcw,
} from 'lucide-react'
import {
  getIqraBookPage,
  getIqraBookTheme,
  flattenPageCells,
  stepPointerIndex,
  getStuckCellsForPage,
  getPageTajwidTags,
  toArabicIndic,
  TAJWID_STYLES,
  type IqraCell,
  type IqraPaperTheme,
} from '@/lib/iqra-book-data'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'

interface IqraBookPageReaderProps {
  book: number
  page: number
  completedPages: Set<string>
  stuckCells: string[]
  ebtaPassed: number[]
  paperTheme: IqraPaperTheme
  playingAudio: string | null
  activeProfileName: string
  onBack: () => void
  onSelectPage: (page: number) => void
  onSelectBook: (book: number, page?: number) => void
  onPlayAudio: (text: string, id: string, speed?: number) => void
  onMarkComplete: () => void
  onToggleStuck: (cellId: string) => void
  onClearStuckPage: () => void
  onSetPaperTheme: (theme: IqraPaperTheme) => void
  onPassEbta: (book: number) => void
  onOpenProgressCard: (stuckCount: number) => void
  onOpenJuzAmma?: () => void
}

const PAPER_STYLES: Record<
  IqraPaperTheme,
  {
    label: string
    pageBg: string
    border: string
    outerFrame: string
    ink: string
    mutedInk: string
    boxBg: string
    cellHover: string
    cellDivider: string
    pointerBg: string
    pointerRing: string
    noteBg: string
    stuckBg: string
  }
> = {
  sepia: {
    label: 'Sepia',
    pageBg: '#FBF5E6',
    border: '#DECBA4',
    outerFrame: '#CBB183',
    ink: '#1E160D',
    mutedInk: '#6B583E',
    boxBg: '#F4E9CE',
    cellHover: '#F5EBD4',
    cellDivider: 'rgba(139, 108, 62, 0.22)',
    pointerBg: '#FEF3C7',
    pointerRing: '#B45309',
    noteBg: '#F3E7CC',
    stuckBg: 'rgba(217, 119, 6, 0.16)',
  },
  white: {
    label: 'Putih',
    pageBg: '#FFFFFF',
    border: '#CBD5E1',
    outerFrame: '#94A3B8',
    ink: '#0F172A',
    mutedInk: '#475569',
    boxBg: '#F8FAFC',
    cellHover: '#F1F5F9',
    cellDivider: 'rgba(15, 23, 42, 0.12)',
    pointerBg: '#EFF6FF',
    pointerRing: '#1D4ED8',
    noteBg: '#F8FAFC',
    stuckBg: 'rgba(217, 119, 6, 0.14)',
  },
  dark: {
    label: 'Gelap',
    pageBg: 'var(--qp-surface-solid)',
    border: 'var(--qp-border)',
    outerFrame: 'var(--qp-border-strong)',
    ink: 'var(--qp-ink)',
    mutedInk: 'var(--qp-ink-muted)',
    boxBg: 'var(--qp-surface-elevated)',
    cellHover: 'var(--qp-accent-soft)',
    cellDivider: 'var(--qp-border)',
    pointerBg: 'var(--qp-gold-bg)',
    pointerRing: 'var(--qp-gold)',
    noteBg: 'var(--qp-canvas-subtle)',
    stuckBg: 'var(--qp-terracotta-bg)',
  },
}

export function IqraBookPageReader({
  book,
  page,
  completedPages,
  stuckCells,
  ebtaPassed,
  paperTheme,
  playingAudio,
  activeProfileName,
  onBack,
  onSelectPage,
  onSelectBook,
  onPlayAudio,
  onMarkComplete,
  onToggleStuck,
  onClearStuckPage,
  onSetPaperTheme,
  onPassEbta,
  onOpenProgressCard,
  onOpenJuzAmma,
}: IqraBookPageReaderProps) {
  const theme = getIqraBookTheme(book)
  const pageData = useMemo(() => getIqraBookPage(book, page), [book, page])
  const flatCells = useMemo(() => flattenPageCells(pageData), [pageData])
  const pageKey = `${book}-${page}`
  const isCompleted = completedPages.has(pageKey)
  const isEbtaBookPassed = ebtaPassed.includes(book)
  const pageTajwidTags = useMemo(() => getPageTajwidTags(pageData), [pageData])
  const stuckOnPage = useMemo(
    () => getStuckCellsForPage(pageData, stuckCells),
    [pageData, stuckCells]
  )

  // CBSA default: Rumi is HIDDEN by default (and locked off on Evaluasi pages)
  const [showRumi, setShowRumi] = useState(false)
  const [showTajwidColor, setShowTajwidColor] = useState(book >= 2)
  const [pointerIdx, setPointerIdx] = useState<number>(0)
  const [markStuckMode, setMarkStuckMode] = useState(false)
  const [showPagePicker, setShowPagePicker] = useState(false)
  const [ebtaJustPassed, setEbtaJustPassed] = useState(false)

  // Reset pointer cleanly when page changes (state-based pattern for React 19)
  const [trackedPageKey, setTrackedPageKey] = useState(pageKey)
  if (trackedPageKey !== pageKey) {
    setTrackedPageKey(pageKey)
    setPointerIdx(0)
    setEbtaJustPassed(false)
    if (pageData.isEvaluasi) {
      setShowRumi(false)
    }
  }

  // Touch swipe tracking for physical page-turning feel
  const touchStartXRef = useRef<number | null>(null)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const delta = endX - touchStartXRef.current
    touchStartXRef.current = null
    // Arabic book direction: swipe right (drag towards right) flips to next page, swipe left goes back;
    // support standard horizontal swipe threshold (>= 65px)
    if (delta > 65 && page < theme.pages) {
      onSelectPage(page + 1)
    } else if (delta < -65 && page > 1) {
      onSelectPage(page - 1)
    }
  }

  const effectiveShowRumi = pageData.isEvaluasi ? false : showRumi
  const paper = PAPER_STYLES[paperTheme]
  const isDarkPaper = paperTheme === 'dark'
  const currentCell: IqraCell | undefined = flatCells[pointerIdx] ?? flatCells[0]
  const currentCellStuck = currentCell ? stuckCells.includes(currentCell.id) : false

  const handleCellActivate = (cell: IqraCell, flatIndex: number) => {
    setPointerIdx(flatIndex)
    if (markStuckMode) {
      onToggleStuck(cell.id)
      return
    }
    onPlayAudio(cell.audioText, `cell-${cell.id}`, 0.85)
  }

  const handleStepPointer = (delta: 1 | -1) => {
    const nextIdx = stepPointerIndex(pointerIdx, flatCells.length, delta)
    setPointerIdx(nextIdx)
    const target = flatCells[nextIdx]
    if (target) {
      onPlayAudio(target.audioText, `ptr-${target.id}`, 0.85)
    }
  }

  const handlePassEbtaClick = () => {
    onPassEbta(book)
    onMarkComplete()
    setEbtaJustPassed(true)
  }

  // Map cell.id -> flat index for O(1) lookup
  const cellIndexMap = useMemo(() => {
    const map = new Map<string, number>()
    flatCells.forEach((c, i) => map.set(c.id, i))
    return map
  }, [flatCells])

  const colsCount = pageData.rows[0]?.length ?? 3

  return (
    <div className="space-y-3 pb-4" data-testid="iqra-book-reader">
      {/* Top Reader Bar — Compact & Thumb-Accessible (>=42px) */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-surface)',
            color: 'var(--qp-ink)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <ChevronLeft className="h-4 w-4" />
          Rak Buku
        </button>

        <button
          type="button"
          onClick={() => setShowPagePicker(true)}
          aria-label="Pilih muka surat"
          className="flex items-center gap-1.5 sm:gap-2 min-h-[42px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap qp-touch"
          style={{
            background: `color-mix(in srgb, ${theme.coverHex} 14%, var(--qp-surface))`,
            color: 'var(--qp-ink)',
            border: `1px solid color-mix(in srgb, ${theme.coverHex} 42%, transparent)`,
          }}
        >
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ background: theme.coverHex }}
            aria-hidden="true"
          />
          <span>{theme.title}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Ms {page}/{theme.pages}</span>
          <Grid2X2 className="h-3.5 w-3.5 opacity-80" />
        </button>

        <button
          type="button"
          onClick={onMarkComplete}
          aria-label={isCompleted ? 'Halaman selesai' : 'Tanda halaman selesai'}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] min-w-[42px] sm:px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: isCompleted ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
            color: isCompleted ? 'var(--qp-emerald)' : 'var(--qp-gold)',
            border: `1px solid ${isCompleted ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
          }}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span className="hidden sm:inline">{isCompleted ? 'Selesai' : 'Tanda Selesai'}</span>
        </button>
      </div>

      {/* CBSA & Paper Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Paper Theme Switcher */}
        <div
          className="inline-flex items-center gap-0.5 p-0.5 rounded-xl"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
          }}
          role="group"
          aria-label="Tema kertas buku"
        >
          {(['sepia', 'white', 'dark'] as IqraPaperTheme[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetPaperTheme(mode)}
              className="px-2.5 min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap qp-touch"
              style={{
                background:
                  paperTheme === mode
                    ? mode === 'sepia'
                      ? '#FBF5E6'
                      : mode === 'white'
                        ? '#FFFFFF'
                        : '#0A1F1D'
                    : 'transparent',
                color:
                  paperTheme === mode
                    ? mode === 'dark'
                      ? '#F7F1E3'
                      : '#1E160D'
                    : 'var(--qp-ink-secondary)',
                border: paperTheme === mode ? '1px solid var(--qp-border-strong)' : '1px solid transparent',
              }}
            >
              {PAPER_STYLES[mode].label}
            </button>
          ))}
        </div>

        {/* CBSA Rumi Toggle & Tajwid Color Toggle */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageData.isEvaluasi}
            onClick={() => setShowRumi((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-60 qp-touch"
            style={{
              background: effectiveShowRumi ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
              color: effectiveShowRumi ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
              border: `1px solid ${effectiveShowRumi ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
            }}
          >
            {effectiveShowRumi ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {pageData.isEvaluasi
              ? 'Rumi Dikunci'
              : effectiveShowRumi
                ? 'Rumi Aktif'
                : 'Sembunyi Rumi'}
          </button>

          {pageTajwidTags.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTajwidColor((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl text-[11px] font-semibold transition-colors whitespace-nowrap qp-touch"
              style={{
                background: showTajwidColor ? 'var(--qp-info-bg)' : 'var(--qp-surface)',
                color: showTajwidColor ? 'var(--qp-info)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${showTajwidColor ? 'var(--qp-info-border)' : 'var(--qp-border)'}`,
              }}
            >
              <Palette className="h-3.5 w-3.5" />
              Tajwid
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════ AUTHENTIC BUKU IQRA' PHYSICAL SHEET ═══════════════ */}
      <motion.section
        key={pageKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-label={`${theme.title} Halaman ${page}`}
        className="rounded-2xl overflow-hidden shadow-lg"
        style={{
          background: paper.pageBg,
          border: `1px solid ${paper.outerFrame}`,
          color: paper.ink,
        }}
      >
        {/* Top Colored Spine / Header Strip (Authentic Darul Fikir Book Color) */}
        <div
          className="px-4 py-2.5 flex items-center justify-between gap-2 text-white"
          style={{
            background: `linear-gradient(90deg, ${theme.spineHex}, ${theme.coverHex})`,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-arabic text-lg font-bold leading-none" aria-hidden="true">
              {theme.arabicNumber}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">
                {theme.title} · {pageData.titleMs}
              </div>
              <div className="text-[10px] opacity-90 truncate">
                {theme.colorNameMs} · {activeProfileName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-right">
            <div className="leading-tight">
              <div className="font-arabic text-lg font-bold leading-none">
                {toArabicIndic(page)}
              </div>
              <div className="text-[10px] opacity-90 tabular-nums">
                ms {page}
              </div>
            </div>
          </div>
        </div>

        {/* Inner Double-Border Traditional Book Sheet */}
        <div className="p-2.5 sm:p-4 space-y-2.5">
          {/* EBTA Evaluasi Banner (when on Evaluation page) */}
          {pageData.isEvaluasi && (
            <div
              className="rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2"
              style={{
                background: isDarkPaper ? 'rgba(217,119,6,0.18)' : '#FEF3C7',
                border: `1px solid ${isDarkPaper ? 'rgba(251,191,36,0.45)' : '#F59E0B'}`,
                color: isDarkPaper ? '#FDE68A' : '#78350F',
              }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Award className="h-4 w-4 shrink-0" />
                <span>
                  Mod Ujian Evaluasi (EBTA) · Rumi disembunyikan untuk uji kelancaran sebenar
                </span>
              </div>
              {isEbtaBookPassed && (
                <span className="text-[11px] font-bold">Lulus EBTA</span>
              )}
            </div>
          )}

          {/* KOTAK POKOK BAHASAN (Framed Iconic Top Box of Buku Iqra') */}
          <div
            className="rounded-xl p-2.5 sm:p-3 text-center"
            style={{
              background: paper.boxBg,
              border: `2px solid ${theme.coverHex}`,
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2 text-[11px]">
              <span
                className="font-semibold"
                style={{ color: isDarkPaper ? '#FDE68A' : theme.accentTextHex }}
              >
                Pokok Bahasan{pageData.pokokBahasan.ruleTag ? ` · ${pageData.pokokBahasan.ruleTag}` : ''}
              </span>
              <button
                type="button"
                onClick={() =>
                  onPlayAudio(
                    pageData.pokokBahasan.display.join(' ، '),
                    `pokok-${pageKey}`,
                    0.8
                  )
                }
                aria-pressed={playingAudio === `pokok-${pageKey}`}
                className="relative inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap"
                style={{
                  background:
                    playingAudio === `pokok-${pageKey}`
                      ? theme.coverHex
                      : isDarkPaper
                        ? 'rgba(255,255,255,0.1)'
                        : '#FFFFFF',
                  color:
                    playingAudio === `pokok-${pageKey}`
                      ? '#FFFFFF'
                      : isDarkPaper
                        ? '#FFFFFF'
                        : theme.accentTextHex,
                  border: `1px solid ${playingAudio === `pokok-${pageKey}` ? theme.coverHex : paper.border}`,
                }}
              >
                <AudioPulseRing
                  active={playingAudio === `pokok-${pageKey}`}
                  color={theme.coverHex}
                  rounded="lg"
                  subtle
                />
                {playingAudio === `pokok-${pageKey}` ? (
                  <AudioWaveform
                    active
                    bars={4}
                    size="xs"
                    color="#FFFFFF"
                    seed={`pokok-${pageKey}`}
                    testId="iqra-pokok-waveform"
                  />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="relative z-10">
                  {playingAudio === `pokok-${pageKey}` ? 'Memainkan...' : 'Dengar Contoh'}
                </span>
              </button>
            </div>

            <div
              dir="rtl"
              className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 py-1"
            >
              {pageData.pokokBahasan.display.map((token, idx) => {
                const tokenId = `pokok-tok-${pageKey}-${idx}`
                const isTokenPlaying = playingAudio === tokenId
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onPlayAudio(token, tokenId, 0.78)}
                    className="relative font-arabic text-3xl sm:text-4xl font-bold leading-snug px-2.5 py-1 rounded-lg transition-transform active:scale-95"
                    style={{
                      color: paper.ink,
                      background: isTokenPlaying ? paper.pointerBg : 'transparent',
                    }}
                    aria-label={`Dengar contoh ${token}`}
                    aria-pressed={isTokenPlaying}
                  >
                    <AudioPulseRing
                      active={isTokenPlaying}
                      color={theme.coverHex}
                      rounded="lg"
                      subtle
                    />
                    <span className="relative z-10">{token}</span>
                  </button>
                )
              })}
            </div>

            {effectiveShowRumi && (
              <p className="text-xs mt-1.5 font-medium" style={{ color: paper.mutedInk }}>
                {pageData.pokokBahasan.rumiHint}
              </p>
            )}
          </div>

          {/* Tajwid Legend Strip (only when Tajwid colors enabled & tags exist) */}
          {showTajwidColor && pageTajwidTags.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] px-1"
              style={{ color: paper.mutedInk }}
            >
              <span className="font-semibold">Panduan Warna:</span>
              {pageTajwidTags.map((tag) => {
                const st = TAJWID_STYLES[tag]
                return (
                  <span key={tag} className="inline-flex items-center gap-1.5 font-medium">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: isDarkPaper ? st.darkInk : st.lightInk }}
                      aria-hidden="true"
                    />
                    <span style={{ color: isDarkPaper ? st.darkInk : st.lightInk }}>
                      {st.labelMs}
                    </span>
                  </span>
                )
              })}
            </div>
          )}

          {/* 6–8 BARIS LATIHAN GRID (Authentic RTL Right-to-Left Rows) */}
          <div
            dir="rtl"
            className="rounded-xl overflow-hidden"
            style={{ border: `1px solid ${paper.cellDivider}` }}
            data-testid="iqra-rtl-grid"
          >
            {pageData.rows.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))`,
                  borderBottom:
                    rowIdx < pageData.rows.length - 1
                      ? `1px solid ${paper.cellDivider}`
                      : 'none',
                }}
              >
                {row.map((cell, colIdx) => {
                  const flatIndex = cellIndexMap.get(cell.id) ?? 0
                  const isPointed = flatIndex === pointerIdx
                  const isStuck = stuckCells.includes(cell.id)
                  const isPlaying =
                    playingAudio === `cell-${cell.id}` ||
                    playingAudio === `ptr-${cell.id}`
                  const tajwidStyle =
                    showTajwidColor && cell.tajwid
                      ? TAJWID_STYLES[cell.tajwid]
                      : null
                  const inkColor = tajwidStyle
                    ? isDarkPaper
                      ? tajwidStyle.darkInk
                      : tajwidStyle.lightInk
                    : paper.ink

                  const bg = isPointed
                    ? paper.pointerBg
                    : isStuck
                      ? paper.stuckBg
                      : tajwidStyle
                        ? tajwidStyle.tintBg
                        : 'transparent'

                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => handleCellActivate(cell, flatIndex)}
                      aria-label={`Baris ${rowIdx + 1} petak ${colIdx + 1}: ${cell.arabic}`}
                      aria-pressed={isPointed}
                      className="relative flex flex-col items-center justify-center px-1.5 py-3 sm:py-3.5 min-h-[64px] sm:min-h-[76px] transition-colors"
                      style={{
                        background: bg,
                        borderLeft:
                          colIdx < row.length - 1
                            ? `1px solid ${paper.cellDivider}`
                            : 'none',
                        boxShadow: isPointed
                          ? `inset 0 0 0 2px ${paper.pointerRing}`
                          : 'none',
                      }}
                    >
                      {/* Stuck flag marker */}
                      {isStuck && (
                        <span
                          className="absolute top-1 left-1 inline-flex items-center gap-0.5 text-[9px] font-bold px-1 py-0.5 rounded"
                          style={{
                            background: isDarkPaper ? '#92400E' : '#FEF3C7',
                            color: isDarkPaper ? '#FDE68A' : '#92400E',
                          }}
                          title="Ditanda tersangkut"
                        >
                          <Flag className="h-2.5 w-2.5" />
                        </span>
                      )}

                      {/* Playing audio pulse + mini waveform indicator */}
                      <AudioPulseRing
                        active={isPlaying}
                        color={theme.coverHex}
                        rounded="none"
                        subtle
                        testId={`iqra-cell-pulse-${cell.id}`}
                      />
                      {isPlaying && (
                        <span
                          className="absolute top-1.5 right-1.5 z-10 inline-flex items-center"
                          aria-hidden="true"
                        >
                          <AudioWaveform
                            active
                            bars={4}
                            size="xs"
                            color={theme.coverHex}
                            seed={`iqra-cell-${cell.id}`}
                            testId={`iqra-cell-waveform-${cell.id}`}
                          />
                        </span>
                      )}

                      <span
                        className={`font-arabic font-semibold text-center leading-relaxed ${
                          colsCount === 2
                            ? 'text-xl sm:text-2xl'
                            : colsCount === 4
                              ? 'text-2xl sm:text-3xl'
                              : 'text-2xl sm:text-[30px]'
                        }`}
                        style={{ color: inkColor }}
                      >
                        {cell.arabic}
                      </span>

                      {effectiveShowRumi && (
                        <span
                          dir="ltr"
                          className="text-[11px] mt-1 font-medium leading-tight text-center"
                          style={{ color: paper.mutedInk }}
                        >
                          {cell.rumi}
                        </span>
                      )}

                      {/* Digital Lidi Pointer underline bar */}
                      {isPointed && (
                        <span
                          className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-8 rounded-full"
                          style={{ background: paper.pointerRing }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>

          {/* NOTA GURU / IBU BAPA (Bottom-of-Page CBSA Pedagogy Note) */}
          <div
            className="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
            style={{
              background: paper.noteBg,
              border: `1px solid ${paper.border}`,
              color: paper.mutedInk,
            }}
          >
            <span className="font-bold" style={{ color: paper.ink }}>
              Panduan Guru / Ibu Bapa:{' '}
            </span>
            {pageData.teacherNote}
          </div>

          {/* EBTA Pass CTA (Only on Evaluasi Page) */}
          {pageData.isEvaluasi && (
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handlePassEbtaClick}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                style={{
                  background: isEbtaBookPassed || ebtaJustPassed ? '#15803D' : theme.coverHex,
                }}
              >
                <Award className="h-4 w-4" />
                {isEbtaBookPassed || ebtaJustPassed
                  ? `Lulus Evaluasi ${theme.title} (Direkodkan)`
                  : `Tanda Lulus Evaluasi ${theme.title}`}
              </button>

              {book < 6 ? (
                <button
                  type="button"
                  onClick={() => onSelectBook(book + 1, 1)}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  style={{
                    background: isDarkPaper ? 'rgba(255,255,255,0.1)' : '#FFFFFF',
                    color: paper.ink,
                    border: `1px solid ${paper.outerFrame}`,
                  }}
                >
                  Naik ke Iqra&apos; {book + 1}
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                onOpenJuzAmma && (
                  <button
                    type="button"
                    onClick={onOpenJuzAmma}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{
                      background: '#15803D',
                      color: '#FFFFFF',
                    }}
                  >
                    <BookOpen className="h-4 w-4" />
                    Terus ke Mushaf Al-Quran
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </motion.section>

      {/* ═══════════════ STICKY THUMB-ZONE PENUNJUK LIDI & PAGE NAV DOCK ═══════════════ */}
      <div
        className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] lg:static z-20 rounded-2xl p-3 space-y-2.5 shadow-lg backdrop-blur-md"
        style={{
          background: 'var(--qp-surface-solid)',
          border: '1px solid var(--qp-border-strong)',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold whitespace-nowrap" style={{ color: 'var(--qp-ink)' }}>
              Penunjuk Lidi
            </span>
            <span className="text-[11px] tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
              Petak {pointerIdx + 1}/{flatCells.length}
            </span>
            {currentCell && (
              <span
                dir="rtl"
                className="font-arabic text-base font-bold px-2 py-0.5 rounded-lg truncate"
                style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
              >
                {currentCell.arabic}
              </span>
            )}
            <AudioWaveform
              active={Boolean(playingAudio)}
              bars={8}
              size="xs"
              color="var(--qp-gold)"
              mutedColor="var(--qp-border-strong)"
              seed={`lidi-${pageKey}-${currentCell?.id || pointerIdx}`}
              testId="iqra-lidi-waveform"
              className="hidden sm:inline-flex"
            />
          </div>

          <button
            type="button"
            onClick={() => setMarkStuckMode((m) => !m)}
            className="inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 qp-touch"
            style={{
              background: markStuckMode ? 'var(--qp-terracotta-bg)' : 'var(--qp-surface-elevated)',
              color: markStuckMode ? 'var(--qp-terracotta)' : 'var(--qp-ink-secondary)',
              border: `1px solid ${markStuckMode ? 'var(--qp-terracotta-border)' : 'var(--qp-border)'}`,
            }}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            {markStuckMode ? 'Tanda: Aktif' : 'Tanda Sangkut'}
          </button>
        </div>

        {/* Ergonomic Thumb Controls: Step Next (Left in Arabic RTL reading!), Hear, Flag, Step Prev */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => handleStepPointer(1)}
            className="min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors qp-touch"
            style={{
              background: `${theme.coverHex}`,
              color: '#FFFFFF',
            }}
            aria-label="Lidi ke petak seterusnya"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Maju</span>
          </button>

          {(() => {
            const isPointerPlaying = Boolean(
              currentCell &&
                (playingAudio === `ptr-${currentCell.id}` ||
                  playingAudio === `cell-${currentCell.id}`)
            )
            return (
              <button
                type="button"
                onClick={() => {
                  if (currentCell) {
                    onPlayAudio(currentCell.audioText, `ptr-${currentCell.id}`, 0.8)
                  }
                }}
                aria-pressed={isPointerPlaying}
                className="relative min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                style={{
                  background: isPointerPlaying ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                  color: isPointerPlaying ? 'var(--qp-gold)' : 'var(--qp-ink)',
                  border: `1px solid ${isPointerPlaying ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                }}
              >
                <AudioPulseRing
                  active={isPointerPlaying}
                  color="var(--qp-gold)"
                  rounded="xl"
                  subtle
                  testId="iqra-lidi-pulse-ring"
                />
                {isPointerPlaying ? (
                  <AudioWaveform
                    active
                    bars={4}
                    size="xs"
                    color="var(--qp-gold)"
                    seed={`ptr-${currentCell?.id || 'cell'}`}
                  />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="relative z-10">{isPointerPlaying ? 'Bunyi...' : 'Dengar'}</span>
              </button>
            )
          })()}

          <button
            type="button"
            onClick={() => {
              if (currentCell) onToggleStuck(currentCell.id)
            }}
            className="min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 qp-touch"
            style={{
              background: currentCellStuck ? 'var(--qp-terracotta-bg)' : 'var(--qp-surface-elevated)',
              color: currentCellStuck ? 'var(--qp-terracotta)' : 'var(--qp-ink)',
              border: `1px solid ${currentCellStuck ? 'var(--qp-terracotta-border)' : 'var(--qp-border)'}`,
            }}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{currentCellStuck ? 'Batal' : 'Sangkut'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStepPointer(-1)}
            className="min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 qp-touch"
            style={{
              background: 'var(--qp-surface-elevated)',
              color: 'var(--qp-ink)',
              border: '1px solid var(--qp-border)',
            }}
            aria-label="Lidi ke petak sebelumnya"
          >
            <span>Undur</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Stuck-Cells Review Strip (if any flagged on this page) */}
        {stuckOnPage.length > 0 && (
          <div
            className="rounded-xl p-2.5 space-y-2"
            style={{
              background: 'var(--qp-terracotta-bg)',
              border: '1px solid var(--qp-terracotta-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold" style={{ color: 'var(--qp-gold)' }}>
                Ulangan Petak Tersangkut ({stuckOnPage.length})
              </span>
              <button
                type="button"
                onClick={onClearStuckPage}
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--qp-ink-secondary)' }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Kosongkan
              </button>
            </div>
            <div dir="rtl" className="flex flex-wrap gap-1.5">
              {stuckOnPage.map((cell) => (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => {
                    const idx = cellIndexMap.get(cell.id) ?? 0
                    setPointerIdx(idx)
                    onPlayAudio(cell.audioText, `stuck-${cell.id}`, 0.78)
                  }}
                  className="font-arabic text-lg px-2.5 py-1 rounded-lg font-semibold"
                  style={{
                    background: 'var(--qp-surface-solid)',
                    color: 'var(--qp-gold)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  {cell.arabic}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Compact Bottom Page Navigation & Kad Rekod inside the same thumb dock */}
        <div className="grid grid-cols-3 gap-1.5 pt-1" style={{ borderTop: '1px solid var(--qp-border)' }}>
          <button
            type="button"
            disabled={page >= theme.pages}
            onClick={() => onSelectPage(Math.min(theme.pages, page + 1))}
            className="min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 transition-colors qp-touch"
            style={{
              background: 'var(--qp-accent-bg)',
              color: 'var(--qp-accent)',
              border: '1px solid var(--qp-accent-border)',
            }}
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Ms {Math.min(theme.pages, page + 1)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenProgressCard(stuckOnPage.length)}
            className="min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors qp-touch"
            style={{
              background: 'var(--qp-gold-solid)',
              color: 'var(--qp-gold-ink)',
            }}
          >
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Kad Rekod</span>
          </button>

          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onSelectPage(Math.max(1, page - 1))}
            className="min-h-[44px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 transition-colors qp-touch"
            style={{
              background: 'var(--qp-surface-elevated)',
              color: 'var(--qp-ink)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <span className="truncate">Ms {Math.max(1, page - 1)}</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ═══════════════ QUICK PAGE PICKER DRAWER (ALL 32 PAGES) ═══════════════ */}
      <AnimatePresence>
        {showPagePicker && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0"
              style={{ background: 'var(--qp-modal-backdrop)' }}
              onClick={() => setShowPagePicker(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Pilih Halaman ${theme.title}`}
              className="relative w-full max-w-lg rounded-t-3xl sm:rounded-2xl px-4 pt-2 sm:p-5 max-h-[82dvh] overflow-y-auto qp-scroll"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
              }}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <div className="flex justify-center pt-1 pb-2 sm:hidden" aria-hidden="true">
                <div className="h-1.5 w-10 rounded-full" style={{ background: 'var(--qp-border-strong)' }} />
              </div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Pilih Muka Surat · {theme.title}
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    {theme.subtitle} ({theme.pages} muka surat)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPagePicker(false)}
                  aria-label="Tutup pemilih muka surat"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center"
                  style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)' }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {Array.from({ length: theme.pages }, (_, idx) => {
                  const pNum = idx + 1
                  const isCurrent = pNum === page
                  const isDone = completedPages.has(`${book}-${pNum}`)
                  const isEbta = pNum === theme.ebtaPage
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => {
                        onSelectPage(pNum)
                        setShowPagePicker(false)
                      }}
                      className="min-h-[48px] rounded-xl flex flex-col items-center justify-center text-xs font-bold tabular-nums transition-colors"
                      style={{
                        background: isCurrent
                          ? theme.coverHex
                          : isEbta
                            ? 'var(--qp-gold-bg)'
                            : isDone
                              ? 'var(--qp-emerald-bg)'
                              : 'var(--qp-surface-2)',
                        color: isCurrent
                          ? '#FFFFFF'
                          : isEbta
                            ? 'var(--qp-gold)'
                            : isDone
                              ? 'var(--qp-emerald)'
                              : 'var(--qp-ink)',
                        border: `1px solid ${
                          isCurrent
                            ? 'rgba(255,255,255,0.35)'
                            : isEbta
                              ? 'var(--qp-gold-border)'
                              : isDone
                                ? 'var(--qp-emerald-border)'
                                : 'var(--qp-border)'
                        }`,
                      }}
                    >
                      <span>{pNum}</span>
                      <span className="text-[9px] font-medium opacity-85">
                        {isEbta ? 'EBTA' : isDone ? '✓' : toArabicIndic(pNum)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
