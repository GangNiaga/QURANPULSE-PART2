'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, Sparkles, Tag, BookOpen } from 'lucide-react'
import { ENHANCED_LETTERS, TAFSIR_HURUF_FUNGSI, type TafsirHuruf } from './types'

interface IqraTafsirHurufProps {
  playingAudio: string | null
  playAudio: (text: string, id: string) => void
}

// Category color mapping
const CATEGORY_COLORS: Record<string, { dot: string; bg: string; border: string; text: string }> = {
  qalqalah: { dot: 'var(--qp-rose)', bg: 'var(--qp-rose-bg)', border: 'var(--qp-rose-bg)', text: 'var(--qp-rose)' },
  madd: { dot: 'var(--qp-info)', bg: 'var(--qp-info-bg)', border: 'var(--qp-info-bg)', text: 'var(--qp-info)' },
  thick: { dot: 'var(--qp-gold)', bg: 'var(--qp-gold-bg)', border: 'var(--qp-gold-bg)', text: 'var(--qp-gold)' },
  syafawi: { dot: 'var(--qp-emerald)', bg: 'var(--qp-emerald-bg)', border: 'var(--qp-emerald-bg)', text: 'var(--qp-emerald)' },
  qamariyyah: { dot: 'var(--qp-purple)', bg: 'var(--qp-purple-bg)', border: 'var(--qp-purple-bg)', text: 'var(--qp-purple)' },
  syamsiyyah: { dot: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.15)', text: '#f97316' },
  halqi: { dot: '#06b6d4', bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.15)', text: '#06b6d4' },
  lisan: { dot: '#a855f7', bg: 'rgba(168,85,247,0.08)', border: 'rgba(168,85,247,0.15)', text: '#a855f7' },
  lin: { dot: '#14b8a6', bg: 'rgba(20,184,166,0.08)', border: 'rgba(20,184,166,0.15)', text: '#14b8a6' },
  tafkhim: { dot: '#eab308', bg: 'rgba(234,179,8,0.08)', border: 'rgba(234,179,8,0.15)', text: '#eab308' },
}

function getCategoryStyle(cat: string) {
  const lower = cat.toLowerCase()
  for (const key of Object.keys(CATEGORY_COLORS)) {
    if (lower.includes(key)) return CATEGORY_COLORS[key]
  }
  return { dot: 'var(--qp-accent)', bg: 'var(--qp-accent-bg)', border: 'var(--qp-accent-bg)', text: 'var(--qp-accent)' }
}

// Get dot color for a tafsir property
function getPropertyDotColor(th: TafsirHuruf): Array<{ color: string; emoji: string; label: string; active: boolean }> {
  return [
    { color: 'var(--qp-rose)', emoji: '🔴', label: 'Qalqalah', active: th.isQalqalah },
    { color: 'var(--qp-info)', emoji: '🔵', label: 'Madd', active: th.isMadd },
    { color: 'var(--qp-gold)', emoji: '🟡', label: 'Tebal', active: th.isThick },
    { color: 'var(--qp-emerald)', emoji: '🟢', label: 'Syafawi', active: th.isSyafawi },
    { color: 'var(--qp-purple)', emoji: '🟣', label: 'Qamariyyah', active: th.isQamariyyah },
    { color: '#f97316', emoji: '🟠', label: 'Syamsiyyah', active: th.isSyamsiyyah },
  ]
}

export function IqraTafsirHuruf({ playingAudio, playAudio }: IqraTafsirHurufProps) {
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null)
  const [filterCategory, setFilterCategory] = useState<string | null>(null)

  // Filter letters by category
  const filteredLetters = filterCategory
    ? TAFSIR_HURUF_FUNGSI.filter(th => th.categories.some(c => c.toLowerCase().includes(filterCategory.toLowerCase())))
    : TAFSIR_HURUF_FUNGSI

  // Get unique categories from all letters
  const allCategories = Array.from(new Set(TAFSIR_HURUF_FUNGSI.flatMap(th => th.categories))).sort()

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--qp-gold-bg)' }}>
            <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>Tafsir Huruf Fungsi</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Analisis fungsi setiap huruf dalam tajwid</div>
          </div>
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-1.5">
          {getPropertyDotColor(TAFSIR_HURUF_FUNGSI[0]).map(dot => (
            <div key={dot.label} className="flex items-center gap-1 px-1.5 py-0.5 rounded-full" style={{ background: `color-mix(in srgb, ${dot.color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${dot.color} 14%, transparent)` }}>
              <div className="h-1.5 w-1.5 rounded-full" style={{ background: dot.color }} />
              <span className="text-[8px]" style={{ color: dot.color }}>{dot.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          className="shrink-0 min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-all qp-touch"
          style={{
            background: filterCategory === null ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
            border: `1px solid ${filterCategory === null ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
            color: filterCategory === null ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
          }}
          onClick={() => setFilterCategory(null)}
        >
          Semua ({TAFSIR_HURUF_FUNGSI.length})
        </button>
        {allCategories.map(cat => {
          const count = TAFSIR_HURUF_FUNGSI.filter(th => th.categories.includes(cat)).length
          const style = getCategoryStyle(cat)
          return (
            <button
              type="button"
              key={cat}
              className="shrink-0 min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 qp-touch"
              style={{
                background: filterCategory === cat ? style.bg : 'var(--qp-surface)',
                border: `1px solid ${filterCategory === cat ? style.border : 'var(--qp-border)'}`,
                color: filterCategory === cat ? style.text : 'var(--qp-ink-secondary)',
              }}
              onClick={() => setFilterCategory(filterCategory === cat ? null : cat)}
            >
              <div className="h-2 w-2 rounded-full" style={{ background: style.dot }} />
              {cat} ({count})
            </button>
          )
        })}
      </div>

      {/* Letter Cards Grid */}
      <div className="grid grid-cols-4 gap-1.5">
        {filteredLetters.map((th, idx) => {
          const isExpanded = expandedLetter === th.letter
          const dots = getPropertyDotColor(th).filter(d => d.active)

          return (
            <motion.button
              key={th.letter}
              className="rounded-xl p-2 flex flex-col items-center justify-center gap-1 min-h-[80px] relative"
              style={{
                background: isExpanded ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
                border: `1px solid ${isExpanded ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`,
              }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.015 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setExpandedLetter(isExpanded ? null : th.letter)}
            >
              <span
                className="text-2xl font-arabic leading-none"
                style={{
                  color: 'var(--qp-gold)',
                  direction: 'rtl' as const,
                  textShadow: '0 0 10px var(--qp-gold-bg)',
                }}
              >
                {th.letter}
              </span>
              <span className="text-[8px] font-medium" style={{ color: 'var(--qp-ink-secondary)' }}>
                {th.name}
              </span>
              {/* Dots row */}
              <div className="flex gap-0.5 mt-0.5">
                {dots.map((d, i) => (
                  <div
                    key={i}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: d.color }}
                    title={d.label}
                  />
                ))}
              </div>
              {/* Category tags (show max 2) */}
              <div className="flex flex-wrap gap-0.5 justify-center mt-0.5">
                {th.categories.slice(0, 2).map((cat, i) => {
                  const style = getCategoryStyle(cat)
                  return (
                    <span
                      key={i}
                      className="text-[6px] px-1 py-0 rounded-full leading-tight"
                      style={{ background: style.bg, color: style.text, border: `1px solid ${style.border}` }}
                    >
                      {cat}
                    </span>
                  )
                })}
                {th.categories.length > 2 && (
                  <span className="text-[6px] px-1" style={{ color: 'var(--qp-ink-muted)' }}>
                    +{th.categories.length - 2}
                  </span>
                )}
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* Expanded Detail Panel */}
      <AnimatePresence>
        {expandedLetter && (() => {
          const th = TAFSIR_HURUF_FUNGSI.find(t => t.letter === expandedLetter)
          if (!th) return null
          const enhancedLetter = ENHANCED_LETTERS.find(el => el.letter === th.letter)
          const dots = getPropertyDotColor(th)

          return (
            <motion.div
              key={`detail-${th.letter}`}
              className="rounded-xl p-4"
              style={{
                background: 'var(--qp-surface-2)',
                border: '1px solid var(--qp-gold-border)',
              }}
              initial={{ opacity: 0, y: 10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.25 }}
            >
              {/* Letter Header */}
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="h-14 w-14 rounded-xl flex items-center justify-center"
                  style={{
                    background: 'var(--qp-gold-bg)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  <span
                    className="text-4xl font-arabic leading-none"
                    style={{
                      color: 'var(--qp-gold)',
                      direction: 'rtl' as const,
                      textShadow: '0 0 15px var(--qp-gold-bg)',
                    }}
                  >
                    {th.letter}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>{th.name}</div>
                  {enhancedLetter && (
                    <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{enhancedLetter.nameEn}</div>
                  )}
                  {/* Active dots */}
                  <div className="flex gap-1 mt-1">
                    {dots.map(d => (
                      <div
                        key={d.label}
                        className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full"
                        style={{
                          background: d.active ? d.color + '15' : 'var(--qp-surface-2)',
                          border: `1px solid ${d.active ? d.color + '25' : 'var(--qp-accent-bg)'}`,
                          opacity: d.active ? 1 : 0.3,
                        }}
                      >
                        <div className="h-1.5 w-1.5 rounded-full" style={{ background: d.active ? d.color : 'var(--qp-ink-muted)' }} />
                        <span className="text-[7px]" style={{ color: d.active ? d.color : 'var(--qp-ink-muted)' }}>{d.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Categories Detail */}
              <div className="mb-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Tag className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                  <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Kategori</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {th.categories.map((cat, i) => {
                    const style = getCategoryStyle(cat)
                    return (
                      <span
                        key={i}
                        className="px-2 py-1 rounded-lg text-[9px] font-medium"
                        style={{ background: style.bg, color: style.text, border: `1px solid ${style.border}` }}
                      >
                        {cat}
                      </span>
                    )
                  })}
                </div>
              </div>

              {/* Properties Grid */}
              <div className="grid grid-cols-2 gap-1.5 mb-3">
                <PropertyRow label="Qamariyyah" value={th.isQamariyyah} color="var(--qp-purple)" />
                <PropertyRow label="Syamsiyyah" value={th.isSyamsiyyah} color="#f97316" />
                <PropertyRow label="Qalqalah" value={th.isQalqalah} color="var(--qp-rose)" />
                <PropertyRow label="Madd" value={th.isMadd} color="var(--qp-info)" />
                <PropertyRow label="Lin" value={th.isLin} color="#14b8a6" />
                <PropertyRow label="Syafawi" value={th.isSyafawi} color="var(--qp-emerald)" />
                <PropertyRow label="Tebal (Tafkhim)" value={th.isThick} color="var(--qp-gold)" />
                <PropertyRow label="Halqi" value={th.isHalqi} color="#06b6d4" />
              </div>

              {/* Pronunciation Guide */}
              {th.isThick && (
                <div className="rounded-lg p-2.5 mb-2" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
                  <div className="flex items-center gap-1 mb-1">
                    <BookOpen className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                    <span className="text-[9px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Sebutan Tebal (Tafkhim)</span>
                  </div>
                  <div className="text-[9px]" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Huruf {th.name} disebut dengan suara tebal dan padat. Mulut dibuka lebih luas dan suara dari dada.
                  </div>
                </div>
              )}
              {!th.isThick && !th.isQalqalah && !th.isMadd && (
                <div className="rounded-lg p-2.5 mb-2" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
                  <div className="flex items-center gap-1 mb-1">
                    <BookOpen className="h-3 w-3" style={{ color: 'var(--qp-accent)' }} />
                    <span className="text-[9px] font-semibold" style={{ color: 'var(--qp-accent)' }}>Sebutan Nipis (Tarqiq)</span>
                  </div>
                  <div className="text-[9px]" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Huruf {th.name} disebut dengan suara nipis dan lembut.
                  </div>
                </div>
              )}

              {/* Dengar Button */}
              <button
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-medium transition-all"
                style={{
                  background: playingAudio === `tafsir-${th.letter}`
                    ? 'var(--qp-gold-bg)'
                    : 'var(--qp-gold-bg)',
                  border: `1px solid ${playingAudio === `tafsir-${th.letter}` ? 'var(--qp-gold-bg)' : 'var(--qp-gold-bg)'}`,
                  color: playingAudio === `tafsir-${th.letter}` ? 'var(--qp-gold)' : 'var(--qp-gold-bg)',
                }}
                onClick={() => playAudio(th.name, `tafsir-${th.letter}`)}
              >
                <Volume2 className="h-4 w-4" />
                Dengar sebutan {th.name}
              </button>
            </motion.div>
          )
        })()}
      </AnimatePresence>

      {/* IQRA Genius Footer */}
      <div className="rounded-xl p-3 text-center" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center justify-center gap-1.5 mb-1">
          <Sparkles className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>IQRA Genius</span>
        </div>
        <p className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>
          Ketik mana-mana huruf untuk melihat analisis fungsi lengkap dalam tajwid.
          Setiap huruf mempunyai peranan unik dalam hukum tajwid Al-Quran.
        </p>
        <div className="flex items-center justify-center gap-3 mt-2">
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--qp-gold)' }}>{TAFSIR_HURUF_FUNGSI.length}</div>
            <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>Huruf</div>
          </div>
          <div className="h-6 w-px" style={{ background: 'var(--qp-accent-bg)' }} />
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--qp-accent)' }}>{allCategories.length}</div>
            <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>Kategori</div>
          </div>
          <div className="h-6 w-px" style={{ background: 'var(--qp-accent-bg)' }} />
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--qp-emerald)' }}>
              {TAFSIR_HURUF_FUNGSI.filter(t => t.isQalqalah).length}
            </div>
            <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>Qalqalah</div>
          </div>
          <div className="h-6 w-px" style={{ background: 'var(--qp-accent-bg)' }} />
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--qp-info)' }}>
              {TAFSIR_HURUF_FUNGSI.filter(t => t.isMadd).length}
            </div>
            <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>Madd</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Property row component
function PropertyRow({ label, value, color }: { label: string; value: boolean; color: string }) {
  return (
    <div
      className="flex items-center gap-2 px-2.5 py-2 rounded-lg"
      style={{
        background: value ? `color-mix(in srgb, ${color} 8%, transparent)` : 'var(--qp-surface-2)',
        border: `1px solid ${value ? `color-mix(in srgb, ${color} 14%, transparent)` : 'var(--qp-accent-bg)'}`,
      }}
    >
      <div
        className="h-3 w-3 rounded-full flex items-center justify-center shrink-0"
        style={{
          background: value ? color : 'var(--qp-border)',
          border: value ? 'none' : '1px solid var(--qp-ink-muted)',
        }}
      >
        {value && (
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M1.5 4L3 5.5L6.5 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <span
        className="text-[9px] font-medium"
        style={{ color: value ? color : 'var(--qp-ink-muted)' }}
      >
        {label}
      </span>
    </div>
  )
}
