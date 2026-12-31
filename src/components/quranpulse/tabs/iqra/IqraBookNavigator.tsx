'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Layers,
  Award,
  ClipboardList,
} from 'lucide-react'
import { IQRA_BOOK_THEMES } from '@/lib/iqra-book-data'
import { QURAN_VERSES_PER_BOOK } from './types'

interface IqraBookNavigatorProps {
  bookProgress: (bookId: number) => number
  bookCompletedCount?: (bookId: number) => number
  ebtaPassedBooks?: number[]
  currentBookId?: number
  currentPage?: number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  setView: (view: 'books' | 'reader' | 'letters' | 'tajwid' | 'combined') => void
  onOpenProgressCard?: () => void
}

export function IqraBookNavigator({
  bookProgress,
  bookCompletedCount,
  ebtaPassedBooks = [],
  currentBookId = 1,
  currentPage = 1,
  setIqraBook,
  setIqraPage,
  setView,
  onOpenProgressCard,
}: IqraBookNavigatorProps) {
  const [showCombined, setShowCombined] = useState(false)

  const handleBookTap = (bookId: number) => {
    setIqraBook(bookId)
    if (bookId !== currentBookId) {
      setIqraPage(1)
    }
    setView('reader')
  }

  const handleOpenEbta = (bookId: number, ebtaPage: number, e: React.MouseEvent) => {
    e.stopPropagation()
    setIqraBook(bookId)
    setIqraPage(ebtaPage)
    setView('reader')
  }

  if (showCombined) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold"
            style={{
              background: 'var(--qp-surface)',
              color: 'var(--qp-ink)',
              border: '1px solid var(--qp-border)',
            }}
            onClick={() => setShowCombined(false)}
          >
            ← Kembali ke Rak Buku
          </button>
          <span className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
            Sukatan Penuh Iqra&apos; 1–6
          </span>
        </div>

        <div className="space-y-3">
          {IQRA_BOOK_THEMES.map((book, idx) => {
            const prog = bookProgress(book.id)
            const passed = ebtaPassedBooks.includes(book.id)
            return (
              <motion.div
                key={book.id}
                className="rounded-2xl overflow-hidden"
                style={{
                  background: 'var(--qp-surface)',
                  border: `1px solid color-mix(in srgb, ${book.coverHex} 38%, transparent)`,
                }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <div
                  className="px-4 py-2.5 flex items-center justify-between text-white"
                  style={{
                    background: `linear-gradient(90deg, ${book.spineHex}, ${book.coverHex})`,
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-arabic text-xl font-bold">{book.arabicNumber}</span>
                    <div>
                      <div className="text-xs font-bold">{book.title} · {book.colorNameMs}</div>
                      <div className="text-[10px] opacity-90">{book.subtitle}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums">
                    {passed ? 'Lulus EBTA' : `${prog}%`}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5">
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                    {book.focus}
                  </p>

                  <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    <span>{book.pages} muka surat · Evaluasi ms {book.ebtaPage}</span>
                    <button
                      type="button"
                      onClick={() => handleBookTap(book.id)}
                      className="font-bold text-xs underline underline-offset-2"
                      style={{ color: 'var(--qp-gold)' }}
                    >
                      Buka {book.title} →
                    </button>
                  </div>

                  {QURAN_VERSES_PER_BOOK[book.id] && (
                    <div
                      className="rounded-xl p-2.5 text-right"
                      style={{
                        background: 'var(--qp-surface-2)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      <p dir="rtl" className="font-arabic text-base leading-loose" style={{ color: 'var(--qp-ink)' }}>
                        {QURAN_VERSES_PER_BOOK[book.id][0].verse}
                      </p>
                      <p className="text-[10px] text-left mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                        {QURAN_VERSES_PER_BOOK[book.id][0].surah}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    )
  }

  const activeTheme = IQRA_BOOK_THEMES.find((b) => b.id === currentBookId) ?? IQRA_BOOK_THEMES[0]

  return (
    <div className="space-y-3">
      {/* Quick Continue Active Book Banner */}
      <div
        className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
        style={{
          background: `linear-gradient(135deg, ${activeTheme.spineHex}E6, ${activeTheme.coverHex}CC)`,
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-11 w-11 rounded-xl flex items-center justify-center font-arabic text-2xl font-bold text-white shrink-0"
            style={{ background: 'rgba(0,0,0,0.22)' }}
          >
            {activeTheme.arabicNumber}
          </div>
          <div className="min-w-0 text-white">
            <div className="text-xs font-bold truncate">
              Sambung {activeTheme.title} · Muka {currentPage}/{activeTheme.pages}
            </div>
            <div className="text-[11px] opacity-90 truncate">
              {activeTheme.subtitle}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setView('reader')}
          className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-transform active:scale-95"
          style={{ background: '#FBF5E6', color: '#1E160D' }}
        >
          Buka Buku
        </button>
      </div>

      {/* Section Header + Actions */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} />
          <h3 className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
            Siri Buku Iqra&apos; 1–6<span className="hidden sm:inline"> (Rasm Uthmani)</span>
          </h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenProgressCard && (
            <button
              type="button"
              onClick={onOpenProgressCard}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-xl text-[11px] font-semibold whitespace-nowrap"
              style={{
                background: 'var(--qp-gold-bg)',
                color: 'var(--qp-gold)',
                border: '1px solid var(--qp-gold-border)',
              }}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Kad Rekod
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCombined(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-xl text-[11px] font-semibold whitespace-nowrap"
            style={{
              background: 'var(--qp-surface)',
              color: 'var(--qp-ink-secondary)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            Sukatan
          </button>
        </div>
      </div>

      {/* Authentic 6-Book Malaysian Darul Fikir Cover Grid */}
      <div
        className="grid grid-cols-2 lg:grid-cols-3 gap-3"
        data-testid="iqra-book-grid"
      >
        {IQRA_BOOK_THEMES.map((book, i) => {
          const prog = bookProgress(book.id)
          const doneCount = bookCompletedCount ? bookCompletedCount(book.id) : Math.round((prog / 100) * book.pages)
          const passedEbta = ebtaPassedBooks.includes(book.id)
          const isActive = book.id === currentBookId

          return (
            <motion.div
              key={book.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.035 }}
              className="rounded-2xl overflow-hidden flex flex-col"
              style={{
                background: 'var(--qp-surface)',
                border: isActive
                  ? '1.5px solid var(--qp-gold-solid)'
                  : `1px solid ${book.coverHex}55`,
              }}
            >
              {/* Physical Book Cover Top */}
              <button
                type="button"
                onClick={() => handleBookTap(book.id)}
                className="w-full text-left flex-1 flex flex-col group"
                aria-label={`Buka ${book.title} ${book.colorNameMs} - ${book.subtitle}`}
              >
                <div
                  className="px-3.5 py-3 flex items-start justify-between gap-2 text-white relative"
                  style={{
                    background: `linear-gradient(135deg, ${book.spineHex} 0%, ${book.coverHex} 100%)`,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold opacity-90">
                      {book.colorNameMs}
                    </div>
                    <div className="text-base font-extrabold tracking-tight leading-tight mt-0.5">
                      {book.title}
                    </div>
                  </div>

                  <div
                    className="h-9 w-9 rounded-xl flex items-center justify-center font-arabic text-xl font-bold shrink-0"
                    style={{
                      background: 'rgba(255,255,255,0.18)',
                      border: '1px solid rgba(255,255,255,0.28)',
                    }}
                  >
                    {book.arabicNumber}
                  </div>
                </div>

                {/* Book Cover Details */}
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                      {book.subtitle}
                    </div>
                    <div className="text-[10px] mt-1 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                      {book.level} · {doneCount}/{book.pages} ms
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ background: 'var(--qp-surface-2)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(prog > 0 ? 6 : 0, prog)}%`,
                          background: passedEbta ? 'var(--qp-emerald)' : book.coverHex,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px]">
                      {passedEbta ? (
                        <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--qp-emerald)' }}>
                          <CheckCircle2 className="h-3 w-3" />
                          Lulus EBTA
                        </span>
                      ) : (
                        <span className="font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>
                          {prog > 0 ? `${prog}% selesai` : 'Mula baca'}
                        </span>
                      )}
                      <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" style={{ color: 'var(--qp-ink-muted)' }} />
                    </div>
                  </div>
                </div>
              </button>

              {/* Direct EBTA Quick Jump Strip */}
              <button
                type="button"
                onClick={(e) => handleOpenEbta(book.id, book.ebtaPage, e)}
                className="w-full px-3 py-2 text-[10px] font-semibold flex items-center justify-between transition-colors"
                style={{
                  background: 'var(--qp-surface-2)',
                  borderTop: '1px solid var(--qp-border)',
                  color: passedEbta ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3 w-3" />
                  Ujian EBTA (Ms {book.ebtaPage})
                </span>
                <span>{passedEbta ? 'Lulus' : 'Uji →'}</span>
              </button>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
