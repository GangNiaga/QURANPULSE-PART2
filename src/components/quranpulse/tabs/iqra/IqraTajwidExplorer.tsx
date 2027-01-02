'use client'
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Target, Volume2, CheckCircle, Circle, ChevronDown, ChevronUp, BookOpen, Shield } from 'lucide-react'
import {
  TAJWID_CATEGORIES, TAJWID_COLORS, AL_QAMARIYYAH, AL_SYAMSIYYAH,
  IDGHAM_DETAIL, IKHFA_LETTERS, IQLAB_DATA, QALQALAH_DETAIL, MAD_DETAIL,
  WAQAF_SIGNS, JAKIM_TAJWID_REFS,
} from './types'

interface IqraTajwidExplorerProps {
  tajwidMastered: Set<string>
  toggleTajwidMastery: (ruleId: string) => void
  playingAudio: string | null
  playAudio: (text: string, id: string) => void
  addXp: (amount: number) => void
}

export function IqraTajwidExplorer({
  tajwidMastered,
  toggleTajwidMastery,
  playingAudio,
  playAudio,
  addXp,
}: IqraTajwidExplorerProps) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<'rules' | 'visual' | 'mad' | 'mastery'>('rules')

  const totalRules = TAJWID_CATEGORIES.reduce((sum, cat) => sum + cat.rules.length, 0)
  const masteredCount = tajwidMastered.size

  const toggleMastery = (ruleId: string) => {
    if (!tajwidMastered.has(ruleId)) {
      addXp(15)
    }
    toggleTajwidMastery(ruleId)
  }

  const toggleCategory = (catId: string) => {
    setExpandedCategory(prev => prev === catId ? null : catId)
  }

  // Find the color for a rule from TAJWID_COLORS
  const getRuleColor = (ruleName: string): string => {
    for (const key of Object.keys(TAJWID_COLORS)) {
      const entry = TAJWID_COLORS[key as keyof typeof TAJWID_COLORS]
      if (entry.rules.some(r => ruleName.toLowerCase().includes(r.toLowerCase().replace(/['']/g, '')))) {
        return entry.color
      }
    }
    return 'var(--qp-accent)'
  }

  const sections: { key: typeof activeSection; label: string; icon: React.ReactNode }[] = [
    { key: 'rules', label: 'Hukum', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { key: 'visual', label: 'Rujukan', icon: <Target className="h-3.5 w-3.5" /> },
    { key: 'mad', label: 'Mad', icon: <span className="text-sm">〰️</span> },
    { key: 'mastery', label: 'Kuasai', icon: <Shield className="h-3.5 w-3.5" /> },
  ]

  return (
    <div className="flex flex-col gap-3">
      {/* Section Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--qp-surface)' }}>
        {sections.map(sec => (
          <button
            key={sec.key}
            className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-[10px] font-medium transition-all"
            style={{
              background: activeSection === sec.key ? 'var(--qp-accent-bg)' : 'transparent',
              color: activeSection === sec.key ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
              border: activeSection === sec.key ? '1px solid var(--qp-accent-border)' : '1px solid transparent',
            }}
            onClick={() => setActiveSection(sec.key)}
          >
            {sec.icon}
            <span>{sec.label}</span>
          </button>
        ))}
      </div>

      {/* Quick Mastery Bar */}
      <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-medium" style={{ color: 'var(--qp-gold)' }}>Penguasaan Tajwid</span>
          <span className="text-[10px] font-bold" style={{ color: 'var(--qp-ink)' }}>{masteredCount}/{totalRules}</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--qp-accent), #d4af37)' }}
            animate={{ width: `${totalRules > 0 ? (masteredCount / totalRules) * 100 : 0}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {activeSection === 'rules' && <RulesSection />}
          {activeSection === 'visual' && <VisualReferenceSection />}
          {activeSection === 'mad' && <MadTypesSection />}
          {activeSection === 'mastery' && <MasterySection />}
        </motion.div>
      </AnimatePresence>
    </div>
  )

  // ==================== RULES SECTION ====================
  function RulesSection() {
    return (
      <div className="space-y-2">
        {TAJWID_CATEGORIES.map((cat, catIdx) => {
          const isExpanded = expandedCategory === cat.id
          const catMastered = cat.rules.filter(r => tajwidMastered.has(r.id)).length

          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIdx * 0.05 }}
              className="rounded-xl overflow-hidden"
              style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}
            >
              {/* Category Header */}
              <button
                className="w-full flex items-center justify-between p-3"
                onClick={() => toggleCategory(cat.id)}
              >
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--qp-accent-bg)' }}>
                    <Target className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>{cat.name}</div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' as const }}>{cat.nameAr}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold" style={{ background: catMastered === cat.rules.length ? 'var(--qp-emerald-bg)' : 'var(--qp-accent-bg)', color: catMastered === cat.rules.length ? 'var(--qp-emerald)' : 'var(--qp-accent)' }}>
                    {catMastered}/{cat.rules.length}
                  </span>
                  {isExpanded ? <ChevronUp className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} /> : <ChevronDown className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} />}
                </div>
              </button>

              {/* Expanded Rules */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pb-3 space-y-2">
                      {cat.rules.map((rule, ruleIdx) => {
                        const isMastered = tajwidMastered.has(rule.id)
                        const ruleColor = getRuleColor(rule.name)

                        return (
                          <motion.div
                            key={rule.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: ruleIdx * 0.05 }}
                            className="rounded-lg p-3"
                            style={{
                              background: 'var(--qp-surface)',
                              border: `1px solid ${isMastered ? 'var(--qp-emerald-bg)' : 'var(--qp-accent-bg)'}`,
                            }}
                          >
                            <div className="flex items-start gap-2">
                              <div className="h-2 w-2 rounded-full mt-1.5 shrink-0" style={{ background: ruleColor }} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{rule.name}</span>
                                  <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' as const }}>{rule.nameAr}</span>
                                </div>
                                <p className="text-[10px] mt-0.5" style={{ color: 'var(--qp-ink-secondary)' }}>{rule.desc}</p>

                                {/* Example */}
                                <div className="mt-2 rounded-lg p-2" style={{ background: 'var(--qp-surface-2)' }}>
                                  <div className="text-lg font-arabic text-center" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>{rule.example}</div>
                                </div>

                                {/* Quran Reference */}
                                <div className="mt-1.5 flex items-center gap-1">
                                  <BookOpen className="h-3 w-3" style={{ color: 'var(--qp-accent-bg)' }} />
                                  <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{rule.quranRef}</span>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                                  <button
                                    type="button"
                                    className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all qp-touch"
                                    style={{
                                      background: isMastered ? 'var(--qp-emerald-bg)' : 'var(--qp-accent-bg)',
                                      border: `1px solid ${isMastered ? 'var(--qp-emerald-border)' : 'var(--qp-accent-border)'}`,
                                      color: isMastered ? 'var(--qp-emerald)' : 'var(--qp-accent)',
                                    }}
                                    onClick={() => toggleMastery(rule.id)}
                                  >
                                    {isMastered ? <CheckCircle className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                                    {isMastered ? 'Dikuasai' : 'Tandai Kuasai'}
                                  </button>
                                  <button
                                    type="button"
                                    className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all qp-touch"
                                    style={{
                                      background: playingAudio === `tajwid-${rule.id}` ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                                      border: `1px solid ${playingAudio === `tajwid-${rule.id}` ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                                      color: playingAudio === `tajwid-${rule.id}` ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                                    }}
                                    onClick={() => playAudio(rule.example, `tajwid-${rule.id}`)}
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                    Dengar
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}

                      {/* JAKIM Reference */}
                      {JAKIM_TAJWID_REFS[cat.id] && (
                        <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
                          <Shield className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} />
                          <span className="text-[11px]" style={{ color: 'var(--qp-gold)' }}>{JAKIM_TAJWID_REFS[cat.id]}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>
    )
  }

  // ==================== VISUAL REFERENCE SECTION ====================
  function VisualReferenceSection() {
    return (
      <div className="space-y-4">
        {/* Qalqalah Letters */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-rose)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Qalqalah — قطب جد</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({QALQALAH_DETAIL.mnemonic})</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {QALQALAH_DETAIL.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-2 text-center aspect-square flex flex-col items-center justify-center"
                style={{
                  background: QALQALAH_DETAIL.types[0] && i < 3 ? 'var(--qp-rose-bg)' : 'rgba(249,115,22,0.12)',
                  border: `1px solid ${i < 3 ? 'var(--qp-rose-bg)' : 'rgba(249,115,22,0.2)'}`,
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <span className="text-2xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l.letter}</span>
                <span className="text-[8px] mt-0.5" style={{ color: i < 3 ? 'var(--qp-rose)' : '#f97316' }}>{l.name}</span>
              </motion.div>
            ))}
          </div>
          <div className="flex gap-2 mt-1.5">
            {QALQALAH_DETAIL.types.map((t, i) => (
              <div key={i} className="flex-1 rounded-lg p-2" style={{ background: `color-mix(in srgb, ${t.color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${t.color} 14%, transparent)` }}>
                <div className="text-[10px] font-semibold" style={{ color: t.color }}>{t.name}</div>
                <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>{t.desc}</div>
                <div className="text-sm font-arabic mt-0.5" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{t.example}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Idgham Bighunnah */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-emerald)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Idgham Bighunnah — ينمو</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({IDGHAM_DETAIL.bighunnah.mnemonic})</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {IDGHAM_DETAIL.bighunnah.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-2 text-center aspect-square flex flex-col items-center justify-center"
                style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <span className="text-2xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-1.5 space-y-1">
            {IDGHAM_DETAIL.bighunnah.examples.slice(0, 2).map((ex, i) => (
              <div key={i} className="rounded-lg px-2.5 py-1.5 flex items-center justify-between" style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}>
                <span className="text-sm font-arabic" style={{ color: 'var(--qp-emerald)', direction: 'rtl' as const }}>{ex.from}</span>
                <span className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>→ {ex.result}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Idgham Bilaghunnah */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-accent)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Idgham Bilaghunnah — ل ر</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {IDGHAM_DETAIL.bilaghunnah.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-3 text-center flex flex-col items-center justify-center"
                style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <span className="text-3xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l}</span>
              </motion.div>
            ))}
          </div>
          {IDGHAM_DETAIL.bilaghunnah.examples.map((ex, i) => (
            <div key={i} className="rounded-lg px-2.5 py-1.5 flex items-center justify-between mt-1.5" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
              <span className="text-sm font-arabic" style={{ color: 'var(--qp-accent)', direction: 'rtl' as const }}>{ex.from}</span>
              <span className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>→ {ex.result}</span>
            </div>
          ))}
        </div>

        {/* Ikhfa' 15 Letters */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-emerald)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Ikhfa&apos; Haqiqi — 15 huruf</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({IKHFA_LETTERS.nameAr})</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {IKHFA_LETTERS.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg px-2.5 py-2 text-center shrink-0"
                style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)', minWidth: '36px' }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-1.5 space-y-1">
            {IKHFA_LETTERS.examples.map((ex, i) => (
              <div key={i} className="rounded-lg px-2.5 py-1.5 flex items-center justify-between" style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}>
                <span className="text-sm font-arabic" style={{ color: 'var(--qp-emerald)', direction: 'rtl' as const }}>{ex.from}</span>
                <span className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>→ {ex.result}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Iqlab */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-purple)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Iqlab — ب</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({IQLAB_DATA.nameAr})</span>
          </div>
          <div className="flex gap-2">
            <motion.div
              className="rounded-lg p-4 text-center flex-1"
              style={{ background: 'var(--qp-purple-bg)', border: '1px solid var(--qp-purple-border)' }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <span className="text-4xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{IQLAB_DATA.letter}</span>
              <div className="text-[9px] mt-1" style={{ color: 'var(--qp-purple-bg)' }}>Tukar nun → mim</div>
            </motion.div>
            <div className="flex-1 space-y-1">
              {IQLAB_DATA.examples.map((ex, i) => (
                <div key={i} className="rounded-lg px-2.5 py-1.5" style={{ background: 'var(--qp-purple-bg)', border: '1px solid var(--qp-purple-border)' }}>
                  <div className="text-sm font-arabic" style={{ color: 'var(--qp-purple)', direction: 'rtl' as const }}>{ex.from}</div>
                  <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>→ {ex.result}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Al-Qamariyyah 14 Letters */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: AL_QAMARIYYAH.color }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{AL_QAMARIYYAH.name} — 14 huruf</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({AL_QAMARIYYAH.nameAr})</span>
          </div>
          <p className="text-[9px] mb-1.5" style={{ color: 'var(--qp-ink-muted)' }}>{AL_QAMARIYYAH.desc}</p>
          <div className="grid grid-cols-7 gap-1">
            {AL_QAMARIYYAH.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-1.5 text-center"
                style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-1.5 rounded-lg px-2.5 py-1.5" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>Contoh: </span>
            <span className="text-sm font-arabic" style={{ color: 'var(--qp-accent)', direction: 'rtl' as const }}>{AL_QAMARIYYAH.example}</span>
          </div>
        </div>

        {/* As-Syamsiyyah 14 Letters */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: AL_SYAMSIYYAH.color }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{AL_SYAMSIYYAH.name} — 14 huruf</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>({AL_SYAMSIYYAH.nameAr})</span>
          </div>
          <p className="text-[9px] mb-1.5" style={{ color: 'var(--qp-ink-muted)' }}>{AL_SYAMSIYYAH.desc}</p>
          <div className="grid grid-cols-7 gap-1">
            {AL_SYAMSIYYAH.letters.map((l, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-1.5 text-center"
                style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' as const }}>{l}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-1.5 rounded-lg px-2.5 py-1.5" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>Contoh: </span>
            <span className="text-sm font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>{AL_SYAMSIYYAH.example}</span>
          </div>
        </div>

        {/* Waqaf Signs */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="h-2 w-2 rounded-full" style={{ background: '#6b7280' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Tanda Waqaf — {WAQAF_SIGNS.length} tanda</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WAQAF_SIGNS.map((sign, i) => (
              <motion.div
                key={i}
                className="rounded-lg p-2.5"
                style={{ background: `color-mix(in srgb, ${sign.color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${sign.color} 14%, transparent)` }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-arabic" style={{ color: sign.color, direction: 'rtl' as const }}>{sign.symbol}</span>
                  <div>
                    <div className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{sign.name}</div>
                    <div className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>{sign.nameAr}</div>
                  </div>
                </div>
                <div className="text-[8px] mt-1" style={{ color: 'var(--qp-ink-muted)' }}>{sign.desc}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ==================== MAD TYPES SECTION ====================
  function MadTypesSection() {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>Hukum Mad — 6 Jenis</span>
        </div>
        {MAD_DETAIL.map((mad, i) => (
          <motion.div
            key={mad.id}
            className="rounded-xl p-3"
            style={{ background: `color-mix(in srgb, ${mad.color} 6%, transparent)`, border: `1px solid color-mix(in srgb, ${mad.color} 14%, transparent)` }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: mad.color }} />
              <div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{mad.name}</div>
                <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' as const }}>{mad.nameAr}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div className="rounded-lg p-2" style={{ background: 'var(--qp-surface)' }}>
                <div className="text-[8px] uppercase tracking-wide" style={{ color: 'var(--qp-ink-muted)' }}>Panjang</div>
                <div className="text-[11px] font-semibold" style={{ color: mad.color }}>{mad.length}</div>
              </div>
              <div className="rounded-lg p-2" style={{ background: 'var(--qp-surface)' }}>
                <div className="text-[8px] uppercase tracking-wide" style={{ color: 'var(--qp-ink-muted)' }}>Iqra&apos; Buku</div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{mad.book}</div>
              </div>
            </div>
            <div className="rounded-lg p-2 mb-1.5" style={{ background: 'var(--qp-surface-2)' }}>
              <div className="text-[8px] mb-0.5" style={{ color: 'var(--qp-ink-muted)' }}>Syarat</div>
              <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>{mad.condition}</div>
            </div>
            <div className="rounded-lg p-2 text-center" style={{ background: 'var(--qp-surface-2)' }}>
              <div className="text-lg font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>{mad.example}</div>
            </div>
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all qp-touch"
                style={{
                  background: playingAudio === `mad-${mad.id}` ? `color-mix(in srgb, ${mad.color} 14%, transparent)` : 'var(--qp-surface)',
                  border: `1px solid ${playingAudio === `mad-${mad.id}` ? `color-mix(in srgb, ${mad.color} 28%, transparent)` : 'var(--qp-border)'}`,
                  color: playingAudio === `mad-${mad.id}` ? mad.color : 'var(--qp-ink-secondary)',
                }}
                onClick={() => playAudio(mad.example, `mad-${mad.id}`)}
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dengar
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    )
  }

  // ==================== MASTERY SECTION ====================
  function MasterySection() {
    const masteryPct = totalRules > 0 ? Math.round((masteredCount / totalRules) * 100) : 0

    return (
      <div className="space-y-3">
        {/* Overall Progress */}
        <div className="rounded-xl p-4 text-center" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="text-3xl font-bold mb-1" style={{ color: masteryPct >= 75 ? 'var(--qp-emerald)' : masteryPct >= 40 ? 'var(--qp-gold)' : 'var(--qp-accent)' }}>
            {masteryPct}%
          </div>
          <div className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>Penguasaan Tajwid</div>
          <div className="h-3 rounded-full overflow-hidden mt-3" style={{ background: 'var(--qp-accent-bg)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{
                background: masteryPct >= 75
                  ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                  : masteryPct >= 40
                    ? 'linear-gradient(90deg, #d4af37, #fbbf24)'
                    : 'linear-gradient(90deg, var(--qp-accent), var(--qp-accent))',
              }}
              animate={{ width: `${masteryPct}%` }}
              transition={{ duration: 0.8 }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{masteredCount} dikuasai</span>
            <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{totalRules - masteredCount} belum</span>
          </div>
        </div>

        {/* Per-Category Progress */}
        {TAJWID_CATEGORIES.map((cat, i) => {
          const catMastered = cat.rules.filter(r => tajwidMastered.has(r.id)).length
          const catPct = Math.round((catMastered / cat.rules.length) * 100)

          return (
            <motion.div
              key={cat.id}
              className="rounded-xl p-3"
              style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{cat.name}</span>
                  <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' as const }}>{cat.nameAr}</span>
                </div>
                <span className="text-[10px] font-bold" style={{ color: catPct === 100 ? 'var(--qp-emerald)' : 'var(--qp-accent)' }}>
                  {catMastered}/{cat.rules.length}
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: catPct === 100 ? 'var(--qp-emerald)' : 'var(--qp-accent)' }}
                  animate={{ width: `${catPct}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {cat.rules.map(rule => {
                  const isMastered = tajwidMastered.has(rule.id)
                  return (
                    <button
                      type="button"
                      key={rule.id}
                      className="min-h-[40px] flex items-center gap-1 px-3 rounded-xl text-[11px] font-medium transition-all qp-touch"
                      style={{
                        background: isMastered ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                        border: `1px solid ${isMastered ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                        color: isMastered ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                      }}
                      onClick={() => toggleMastery(rule.id)}
                    >
                      {isMastered ? <CheckCircle className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                      {rule.name}
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )
        })}

        {/* JAKIM Certification Note */}
        <div className="rounded-xl p-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
          <div className="flex items-center gap-1.5 mb-1">
            <Shield className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Pensijilan JAKIM</span>
          </div>
          <p className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>
            Semua rujukan tajwid berdasarkan Panduan Tilawah Al-Quran JAKIM (2019) dan Kaedah Tajwid KPM/JAKIM (2018). Lengkapkan semua hukum untuk mendapat sijil pencapaian.
          </p>
        </div>
      </div>
    )
  }
}
