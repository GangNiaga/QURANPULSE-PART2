'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import {
  searchGlobalCommandPalette,
  type CommandPaletteItem,
} from '@/lib/smart-khatam'
import {
  useQuranPulseStore,
  type IbadahSubTab,
  type UstazSubMode,
} from '@/stores/quranpulse-store'

export function CommandSearchModal() {
  const open = useQuranPulseStore((s) => s.commandPaletteOpen)
  const setOpen = useQuranPulseStore((s) => s.setCommandPaletteOpen)
  const jumpToQuranAyah = useQuranPulseStore((s) => s.jumpToQuranAyah)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const setIbadahView = useQuranPulseStore((s) => s.setIbadahView)
  const setIqraBook = useQuranPulseStore((s) => s.setIqraBook)
  const openUstazMode = useQuranPulseStore((s) => s.openUstazMode)
  const openKhatamStudio = useQuranPulseStore((s) => s.openKhatamStudio)
  const setQuickSetupOpen = useQuranPulseStore((s) => s.setQuickSetupOpen)

  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [prevOpen, setPrevOpen] = useState(open)
  const inputRef = useRef<HTMLInputElement>(null)

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setQuery('')
      setSelectedIdx(0)
    }
  }

  const results = useMemo(() => searchGlobalCommandPalette(query, 12), [query])

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!useQuranPulseStore.getState().commandPaletteOpen)
      } else if (e.key === 'Escape' && useQuranPulseStore.getState().commandPaletteOpen) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [setOpen])

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(t)
  }, [open])

  const executeItem = (item: CommandPaletteItem) => {
    setOpen(false)
    const act = item.action
    if (act.type === 'surah') {
      jumpToQuranAyah(act.surahId, act.ayahNumber || 1)
    } else if (act.type === 'ibadah') {
      setIbadahView(act.view as IbadahSubTab)
      setActiveTab('ibadah')
    } else if (act.type === 'iqra') {
      setIqraBook(act.book)
      setActiveTab('iqra')
    } else if (act.type === 'ustaz') {
      openUstazMode(act.mode as UstazSubMode)
    } else if (act.type === 'khatam-studio') {
      openKhatamStudio(act.panel)
    } else if (act.type === 'setup-wizard') {
      setQuickSetupOpen(true)
    }
  }

  const renderCategoryIcon = (category: CommandPaletteItem['category']) => {
    switch (category) {
      case 'Surah':
        return <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
      case 'Ibadah':
        return <Compass className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
      case 'Iqra':
        return <GraduationCap className="h-4 w-4" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
      case 'Ustaz AI':
        return <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-purple)' }} aria-hidden="true" />
      default:
        return <Target className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 sm:pt-20 backdrop-blur-sm"
          style={{
            background: 'var(--qp-modal-backdrop)',
            paddingTop: 'max(16px, env(safe-area-inset-top))',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Carian pantas seluruh QuranPulse"
            data-testid="command-search-modal"
            className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-border-strong)',
              color: 'var(--qp-ink)',
            }}
            initial={{ y: -12, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Bar */}
            <div
              className="flex items-center gap-2.5 px-4 py-3"
              style={{ borderBottom: '1px solid var(--qp-border)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                data-testid="command-search-input"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelectedIdx(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.min(results.length - 1, i + 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.max(0, i - 1))
                  } else if (e.key === 'Enter' && results[selectedIdx]) {
                    e.preventDefault()
                    executeItem(results[selectedIdx])
                  }
                }}
                placeholder="Cari Surah (cth: kahfi, 2:255), Tahlil, Kiblat, Iqra, Khatam..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
                style={{ color: 'var(--qp-ink)' }}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup carian pantas"
                className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center qp-touch"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1 qp-scroll">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                  Tiada padanan ditemui untuk &ldquo;{query}&rdquo;. Cuba taip nama surah, nombor ayat (2:255), atau nama alat ibadah.
                </div>
              ) : (
                results.map((item, idx) => {
                  const active = idx === selectedIdx
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`command-item-${item.id}`}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => executeItem(item)}
                      className="w-full min-h-[50px] flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors qp-touch"
                      style={{
                        background: active ? 'var(--qp-accent-bg)' : 'transparent',
                        border: `1px solid ${active ? 'var(--qp-gold-border)' : 'transparent'}`,
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center"
                          style={{ background: 'var(--qp-surface-elevated)' }}
                        >
                          {renderCategoryIcon(item.category)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                              {item.title}
                            </span>
                            <span
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0"
                              style={{
                                background: 'var(--qp-surface-elevated)',
                                color: 'var(--qp-ink-muted)',
                              }}
                            >
                              {item.category}
                            </span>
                          </div>
                          <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.arabic && (
                          <span className="font-arabic text-base hidden sm:inline" style={{ color: 'var(--qp-gold)' }} lang="ar">
                            {item.arabic}
                          </span>
                        )}
                        <ArrowRight className="h-3.5 w-3.5" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Footer Hints */}
            <div
              className="flex items-center justify-between px-4 py-2 text-[10.5px]"
              style={{
                background: 'var(--qp-surface-elevated)',
                borderTop: '1px solid var(--qp-border)',
                color: 'var(--qp-ink-muted)',
              }}
            >
              <span>Tip: Taip 2:255 untuk lompat terus ke Ayat Kursi</span>
              <span className="hidden sm:inline">Esc untuk tutup</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
