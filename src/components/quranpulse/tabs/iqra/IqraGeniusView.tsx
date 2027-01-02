'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, ChevronRight, Pause, Volume2, Star, CheckCircle,
  Award, Layers, Eye, Sparkles,
} from 'lucide-react'
import {
  IQRA_BOOKS, TAJWID_COLORS, HARAKAT_COLORS,
  QALQALAH_DETAIL, MAD_DETAIL,
} from './types'
import { IQRA_PAGE_CONTENT, getIqraBookPages } from './iqra-pages'

interface IqraGeniusViewProps {
  bookProgress: (bookId: number) => number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  playAudio: (text: string, id: string) => void
}

// === Tafsir Huruf Fungsi Data ===
const HURUF_FUNGSI = [
  { category: 'Qalqalah', letters: 'ق ط ب ج د', color: 'var(--qp-rose)', desc: 'Bunyi pantulan — berdenting' },
  { category: 'Mad', letters: 'ا و ي', color: 'var(--qp-info)', desc: 'Huruf elongasi — bunyi panjang' },
  { category: 'Halqi (Tekak)', letters: 'أ ه ع ح غ خ', color: '#9ca3af', desc: 'Keluar dari tekak — 6 huruf' },
  { category: 'Lisan (Lidah)', letters: 'ت ث ج د ذ ر ز س ش ص ض ط ظ ل ن', color: 'var(--qp-accent)', desc: 'Keluar dari lidah — 14 huruf' },
  { category: 'Syafawi (Bibir)', letters: 'ب م و ف', color: 'var(--qp-emerald)', desc: 'Keluar dari bibir — 4 huruf' },
  { category: 'Tebal (Tafkhim)', letters: 'خ ص ض ط ظ ق غ', color: 'var(--qp-gold)', desc: 'Bunyi tebal — mulut penuh' },
  { category: 'Al-Qamariyyah', letters: 'ا ب ج ح خ ع غ ف ق ك م ه و ي', color: 'var(--qp-purple)', desc: 'Huruf bulan — dibaca jelas' },
  { category: 'As-Syamsiyyah', letters: 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن', color: 'var(--qp-gold)', desc: 'Huruf matahari — dimasukkan' },
]

export function IqraGeniusView({ bookProgress, setIqraBook, setIqraPage, playAudio }: IqraGeniusViewProps) {
  const [expandedBook, setExpandedBook] = useState<number | null>(1)
  const [showTafsir, setShowTafsir] = useState(false)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const handlePlayAudio = async (text: string, id: string) => {
    if (playingId === id) return
    setPlayingId(id)
    playAudio(text, id)
    setTimeout(() => setPlayingId(null), 2000)
  }

  const openBook = (bookId: number, page: number = 1) => {
    setIqraBook(bookId)
    setIqraPage(page)
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <motion.div
        className="rounded-xl p-4"
        style={{
          background: 'linear-gradient(135deg, var(--qp-purple-bg), var(--qp-accent-bg))',
          border: '1px solid var(--qp-purple-border)',
        }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5" style={{ color: 'var(--qp-purple)' }} />
          <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>IQRA&apos; Genius — Panduan Warna Tajwid</h3>
        </div>
        <p className="text-[10px] leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
          Semua 6 buku Iqra&apos; dalam satu paparan. Setiap halaman berkod warna mengikut hukum tajwid — seperti buku IQRA&apos; Genius yang berwarna-warni!
        </p>

        {/* Tajwid Color Legend */}
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {Object.entries(TAJWID_COLORS).map(([key, val]) => (
            <div key={key} className="flex items-center gap-1.5 px-2 py-1 rounded-lg" style={{ background: `color-mix(in srgb, ${val.color} 8%, transparent)` }}>
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: val.color }} />
              <span className="text-[9px] font-medium" style={{ color: val.color }}>{val.label}</span>
            </div>
          ))}
        </div>

        {/* Harakat Color Legend */}
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {Object.entries(HARAKAT_COLORS).map(([key, color]) => (
            <div key={key} className="flex items-center gap-1 px-1.5 py-1 rounded-lg" style={{ background: `color-mix(in srgb, ${color} 8%, transparent)` }}>
              <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color }} />
              <span className="text-[8px] font-medium capitalize" style={{ color }}>{key === 'tanwinFath' ? 'TN Fath' : key === 'tanwinKasr' ? 'TN Kasr' : key === 'tanwinDham' ? 'TN Dham' : key}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Tafsir Huruf Fungsi Toggle */}
      <button
        className="w-full rounded-xl p-3 flex items-center justify-between"
        style={{
          background: showTafsir ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
          border: `1px solid ${showTafsir ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`,
        }}
        onClick={() => setShowTafsir(!showTafsir)}
      >
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Tafsir Huruf Fungsi</span>
        </div>
        <ChevronRight
          className="h-4 w-4 transition-transform"
          style={{ color: 'var(--qp-ink-muted)', transform: showTafsir ? 'rotate(90deg)' : 'rotate(0deg)' }}
        />
      </button>

      <AnimatePresence>
        {showTafsir && (
          <motion.div
            className="space-y-2 overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {HURUF_FUNGSI.map((h, i) => (
              <motion.div
                key={h.category}
                className="rounded-xl p-3"
                style={{
                  background: `color-mix(in srgb, ${h.color} 6%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${h.color} 14%, transparent)`,
                  borderLeft: `3px solid ${h.color}`,
                }}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: h.color }} />
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{h.category}</span>
                </div>
                <div className="text-lg font-arabic mb-1" style={{ color: h.color, direction: 'rtl' as const, letterSpacing: '0.15em' }}>
                  {h.letters}
                </div>
                <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{h.desc}</div>
              </motion.div>
            ))}

            {/* Special categories */}
            <div className="rounded-xl p-3" style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)', borderLeft: '3px solid #ef4444' }}>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--qp-rose)' }} />
                <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Qalqalah — قطب جد</span>
              </div>
              <div className="text-lg font-arabic mb-1" style={{ color: 'var(--qp-rose)', direction: 'rtl' as const }}>
                {QALQALAH_DETAIL.letters.map(l => l.letter).join(' ')}
              </div>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{QALQALAH_DETAIL.desc}</div>
            </div>

            <div className="rounded-xl p-3" style={{ background: 'var(--qp-info-bg)', border: '1px solid var(--qp-info-border)', borderLeft: '3px solid #3b82f6' }}>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--qp-info)' }} />
                <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Hukum Mad — 6 Jenis</span>
              </div>
              <div className="space-y-1 mt-1">
                {MAD_DETAIL.map(m => (
                  <div key={m.id} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
                    <span className="text-[9px]" style={{ color: m.color }}>{m.name}</span>
                    <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>— {m.length}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6 IQRA Books */}
      <div className="space-y-2">
        {IQRA_BOOKS.map((book, bookIdx) => {
          const progress = bookProgress(book.id)
          const pages = getIqraBookPages(book.id)
          const isExpanded = expandedBook === book.id
          const bookColor = book.color

          // Get tajwid rules for this book
          const bookRules = getBookRules(book)

          return (
            <motion.div
              key={book.id}
              className="rounded-xl overflow-hidden"
              style={{
                background: 'var(--qp-surface-2)',
                border: `1px solid color-mix(in srgb, ${bookColor} 14%, transparent)`,
                borderLeft: `4px solid ${bookColor}`,
              }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: bookIdx * 0.06 }}
            >
              {/* Book Header */}
              <button
                className="w-full p-3 flex items-center gap-3 text-left"
                onClick={() => setExpandedBook(isExpanded ? null : book.id)}
              >
                <div className="h-10 w-10 rounded-lg flex items-center justify-center text-lg shrink-0" style={{ background: `color-mix(in srgb, ${bookColor} 10%, transparent)` }}>
                  {book.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-bold" style={{ color: bookColor }}>{book.title}</span>
                    {progress === 100 && <CheckCircle className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} />}
                  </div>
                  <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{book.desc}</div>
                  <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>{book.level} • {book.pages} halaman</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-bold" style={{ color: bookColor }}>{progress}%</span>
                    {progress > 0 && progress < 100 && <Star className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />}
                  </div>
                  <ChevronRight
                    className="h-4 w-4 transition-transform"
                    style={{ color: 'var(--qp-ink-muted)', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
                  />
                </div>
              </button>

              {/* Progress Bar */}
              <div className="h-1 mx-3 rounded-full overflow-hidden" style={{ background: `color-mix(in srgb, ${bookColor} 10%, transparent)` }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: bookColor }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>

              {/* Book-specific Tajwid Legend */}
              <div className="px-3 py-2 flex flex-wrap gap-1">
                {bookRules.map(rule => (
                  <span
                    key={rule.name}
                    className="px-1.5 py-0.5 rounded text-[8px] font-medium"
                    style={{ background: `color-mix(in srgb, ${rule.color} 8%, transparent)`, color: rule.color, border: `1px solid color-mix(in srgb, ${rule.color} 14%, transparent)` }}
                  >
                    {rule.name}
                  </span>
                ))}
              </div>

              {/* Expanded Content */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pb-3 max-h-80 overflow-y-auto qp-scroll space-y-1.5">
                      {/* Key pages preview */}
                      {pages.map((page, pageIdx) => {
                        const pageKey = `${book.id}-${page.page}`
                        const pageData = IQRA_PAGE_CONTENT[pageKey]
                        if (!pageData) return null

                        // Show page type badge
                        const typeBadge = getPageTypeBadge(page.type)
                        const previewItems = pageData.items.slice(0, 3)

                        return (
                          <motion.button
                            key={pageKey}
                            className="w-full rounded-lg p-2.5 flex items-center gap-2 text-left"
                            style={{
                              background: 'var(--qp-surface-2)',
                              border: '1px solid var(--qp-border)',
                            }}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: pageIdx * 0.02 }}
                            onClick={() => openBook(book.id, page.page)}
                          >
                            {/* Page Number */}
                            <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${bookColor} 8%, transparent)` }}>
                              <span className="text-[9px] font-bold" style={{ color: bookColor }}>{page.page}</span>
                            </div>

                            {/* Page Content Preview */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-[10px] font-medium" style={{ color: 'var(--qp-ink)' }}>{page.titleMs}</span>
                                <span className="px-1 py-0.5 rounded text-[7px]" style={{ background: `color-mix(in srgb, ${typeBadge.color} 10%, transparent)`, color: typeBadge.color }}>{typeBadge.label}</span>
                                {page.ruleFocus && (
                                  <span className="px-1 py-0.5 rounded text-[7px]" style={{ background: 'var(--qp-purple-bg)', color: 'var(--qp-purple)' }}>{page.ruleFocus}</span>
                                )}
                              </div>
                              <div className="text-sm font-arabic truncate" style={{ color: 'var(--qp-ink-secondary)', direction: 'rtl' as const }}>
                                {previewItems.map(item => item.display).join(' ')}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                role="button"
                                tabIndex={0}
                                aria-label={`Dengar pratonton ${page.titleMs}`}
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center qp-touch"
                                style={{ background: 'var(--qp-accent-bg)' }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handlePlayAudio(previewItems.map(i => i.transliteration || i.display).join(' '), `genius-${pageKey}`)
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    handlePlayAudio(previewItems.map(i => i.transliteration || i.display).join(' '), `genius-${pageKey}`)
                                  }
                                }}
                              >
                                {playingId === `genius-${pageKey}` ? (
                                  <Pause className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
                                ) : (
                                  <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-ink-secondary)' }} />
                                )}
                              </span>
                              <Eye className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} />
                            </div>
                          </motion.button>
                        )
                      })}

                      {/* Open Book Button */}
                      <button
                        type="button"
                        className="w-full min-h-[44px] rounded-xl px-3 py-2.5 flex items-center justify-center gap-2 mt-2 qp-touch"
                        style={{
                          background: `color-mix(in srgb, ${bookColor} 8%, transparent)`,
                          border: `1px solid color-mix(in srgb, ${bookColor} 18%, transparent)`,
                          color: bookColor,
                        }}
                        onClick={() => openBook(book.id)}
                      >
                        <BookOpen className="h-4 w-4" />
                        <span className="text-xs font-semibold">Buka {book.title}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      {/* Summary Card */}
      <motion.div
        className="rounded-xl p-4"
        style={{
          background: 'linear-gradient(135deg, var(--qp-gold-bg), var(--qp-accent-bg))',
          border: '1px solid var(--qp-gold-border)',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Award className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[11px] font-bold" style={{ color: 'var(--qp-gold)' }}>Ringkasan 6 Siri IQRA&apos;</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {IQRA_BOOKS.map(b => (
            <div key={b.id} className="text-center rounded-lg p-2" style={{ background: `color-mix(in srgb, ${b.color} 6%, transparent)` }}>
              <div className="text-[10px] font-bold" style={{ color: b.color }}>{b.title}</div>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{b.pages} hlm</div>
              <div className="h-1 rounded-full mt-1 overflow-hidden" style={{ background: `color-mix(in srgb, ${b.color} 10%, transparent)` }}>
                <div className="h-full rounded-full" style={{ background: b.color, width: `${bookProgress(b.id)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-3">
          <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>
            Jumlah: 169 halaman • {Object.values(TAJWID_COLORS).flatMap(v => v.rules).length} hukum tajwid
          </span>
        </div>
      </motion.div>
    </div>
  )
}

// Helper: Get tajwid rules relevant to each book
function getBookRules(book: { id: number }): Array<{ name: string; color: string }> {
  const rules: Array<{ name: string; color: string }> = []
  switch (book.id) {
    case 1:
      rules.push({ name: 'Fathah', color: HARAKAT_COLORS.fathah })
      break
    case 2:
      rules.push({ name: 'Fathah Sambung', color: HARAKAT_COLORS.fathah })
      rules.push({ name: 'Mad Asli', color: 'var(--qp-info)' })
      break
    case 3:
      rules.push({ name: 'Kasrah', color: HARAKAT_COLORS.kasrah })
      rules.push({ name: 'Dhammah', color: HARAKAT_COLORS.dhammah })
      rules.push({ name: 'Mad Ya', color: 'var(--qp-info)' })
      rules.push({ name: 'Mad Waw', color: 'var(--qp-info)' })
      break
    case 4:
      rules.push({ name: 'Tanwin', color: '#f97316' })
      rules.push({ name: 'Qalqalah', color: 'var(--qp-rose)' })
      rules.push({ name: 'Izhar', color: '#9ca3af' })
      rules.push({ name: 'Sukun', color: '#6b7280' })
      rules.push({ name: 'Tasydid', color: 'var(--qp-gold)' })
      break
    case 5:
      rules.push({ name: 'Qamariyyah', color: 'var(--qp-accent)' })
      rules.push({ name: 'Syamsiyyah', color: 'var(--qp-gold)' })
      rules.push({ name: 'Waqaf', color: '#6b7280' })
      rules.push({ name: 'Mad Far\'i', color: 'var(--qp-info)' })
      rules.push({ name: 'Lam Jalalah', color: 'var(--qp-purple)' })
      rules.push({ name: 'Idgham', color: 'var(--qp-emerald)' })
      break
    case 6:
      rules.push({ name: 'Ikhfa\'', color: 'var(--qp-emerald)' })
      rules.push({ name: 'Iqlab', color: 'var(--qp-purple)' })
      rules.push({ name: 'Tajwid Lengkap', color: 'var(--qp-rose)' })
      rules.push({ name: 'Juz Amma', color: 'var(--qp-gold)' })
      break
  }
  return rules
}

// Helper: Page type badge
function getPageTypeBadge(type: string): { label: string; color: string } {
  switch (type) {
    case 'letters': return { label: 'Huruf', color: 'var(--qp-accent)' }
    case 'harakat': return { label: 'Harakat', color: 'var(--qp-rose)' }
    case 'words': return { label: 'Perkataan', color: 'var(--qp-emerald)' }
    case 'verses': return { label: 'Ayat', color: 'var(--qp-gold)' }
    case 'rules': return { label: 'Hukum', color: 'var(--qp-purple)' }
    case 'practice': return { label: 'Latihan', color: '#f97316' }
    case 'review': return { label: 'Ulangan', color: 'var(--qp-accent)' }
    default: return { label: type, color: '#6b7280' }
  }
}


