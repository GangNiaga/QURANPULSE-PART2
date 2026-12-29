'use client'

import { useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Brain, CheckCircle2, Sparkles, Clock } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { SURAH_LIST } from '@/lib/quran-data'
import { groupHafazanBySSM } from '@/lib/srs-engine'

const STARTER_SRS_SURAHS = [1, 112, 113, 114, 108, 103, 109, 110]

export function SrsReviewPanel() {
  const { srsRecords, recordSrsReview, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      srsRecords: s.srsRecords,
      recordSrsReview: s.recordSrsReview,
      addXp: s.addXp,
    }))
  )

  const [selectedSurahId, setSelectedSurahId] = useState<number>(112)
  const [feedback, setFeedback] = useState<string | null>(null)

  const srsItems = useMemo(() => Object.values(srsRecords), [srsRecords])
  const grouped = useMemo(() => groupHafazanBySSM(srsItems), [srsItems])

  const activeKey = `surah-${selectedSurahId}`
  const activeItem = srsRecords[activeKey]
  const activeSurah = SURAH_LIST.find((s) => s.id === selectedSurahId) || SURAH_LIST[0]

  const handleGrade = (quality: number, label: string) => {
    recordSrsReview(activeKey, selectedSurahId, quality)
    addXp(quality >= 3 ? 20 : 10)
    setFeedback(`Disimpan (${label}) untuk ${activeSurah.nameMs}. Jadual ulangan SM-2 dikemas kini.`)
    setTimeout(() => setFeedback(null), 3500)
  }

  return (
    <section
      aria-label="Enjin Ulangan Hafazan SM-2 Sabaq Sabqi Manzil"
      className="qp-card rounded-2xl p-4 space-y-3.5 mb-4"
      style={{ borderColor: 'var(--qp-gold-border)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
            <Brain className="h-4 w-4" aria-hidden="true" />
            <span>Hafazan Pintar SM-2 (Sabaq · Sabqi · Manzil)</span>
          </div>
          <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            Nilai kelancaran hafazan anda — algoritma SM-2 menjadualkan tarikh ulangan paling optimum.
          </p>
        </div>
      </div>

      {/* Sabaq / Sabqi / Manzil Counters */}
      <div className="grid grid-cols-3 gap-2">
        <div
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
            {grouped.sabaq.length}
          </div>
          <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>
            Sabaq
          </div>
          <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
            Baru / 1 hari
          </div>
        </div>
        <div
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--qp-accent)' }}>
            {grouped.sabqi.length}
          </div>
          <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>
            Sabqi
          </div>
          <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
            2–7 hari
          </div>
        </div>
        <div
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-lg font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
            {grouped.manzil.length}
          </div>
          <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>
            Manzil
          </div>
          <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
            &gt; 7 hari kukuh
          </div>
        </div>
      </div>

      {/* Surah Selector + SM-2 Grade Buttons */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STARTER_SRS_SURAHS.map((id) => {
            const s = SURAH_LIST.find((item) => item.id === id)
            if (!s) return null
            const active = selectedSurahId === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedSurahId(id)}
                className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
              >
                {s.nameMs}
              </button>
            )
          })}
        </div>

        <div
          className="rounded-xl p-3 space-y-2.5"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold" style={{ color: 'var(--qp-ink)' }}>
              Tasmik Kendiri: {activeSurah.nameMs} ({activeSurah.versesCount} ayat)
            </span>
            {activeItem && (
              <span className="inline-flex items-center gap-1 text-[11px] tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>Selang: {activeItem.interval} hari · EF {activeItem.easinessFactor.toFixed(2)}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {[
              { q: 1, label: 'Lupa (1 hari)', color: 'var(--qp-rose)', bg: 'var(--qp-rose-bg)' },
              { q: 3, label: 'Sangkut', color: 'var(--qp-gold)', bg: 'var(--qp-gold-bg)' },
              { q: 4, label: 'Lancar', color: 'var(--qp-accent)', bg: 'var(--qp-accent-bg)' },
              { q: 5, label: 'Sangat Mantap', color: 'var(--qp-emerald)', bg: 'var(--qp-emerald-bg)' },
            ].map((btn) => (
              <button
                key={btn.q}
                type="button"
                onClick={() => handleGrade(btn.q, btn.label)}
                className="min-h-[42px] px-2.5 rounded-xl text-xs font-bold qp-touch"
                style={{ background: btn.bg, color: btn.color, border: '1px solid var(--qp-border)' }}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--qp-emerald)' }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
        <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
        <span>Disimpan setempat di peranti anda tanpa internet.</span>
      </div>
    </section>
  )
}
