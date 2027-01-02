'use client'

import { useState, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Heart,
  Plus,
  Trash2,
  Sun,
  Image as ImageIcon,
  MessageCircle,
  CheckCircle2,
  RotateCcw,
  Calendar,
  BookOpen,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { VersePosterModal, type PosterVersePayload } from '@/components/quranpulse/VersePosterModal'
import { SokongBeradab } from './SokongBeradab'
import {
  ARWAH_PRONOUN_OPTIONS,
  getTahlilStepsForMode,
  getStepTargetRepeat,
  buildDoaArwahArabic,
  buildDoaArwahRumi,
  buildDoaArwahTranslation,
  computeArwahMilestones,
  formatMalaysiaDisplayDate,
  formatMilestoneCountdownMs,
  buildArwahPosterPayload,
  buildAlFatihahPosterPayload,
  buildWhatsAppDoaArwahUrl,
  type TahlilMode,
} from '@/lib/tahlil-data'

export function TahlilView() {
  const {
    arwahNames,
    arwahPronoun,
    addArwahName,
    removeArwahName,
    setArwahPronoun,
    setIbadahView,
    addXp,
    arabicFontSize,
  } = useQuranPulseStore(
    useShallow((s) => ({
      arwahNames: s.arwahNames,
      arwahPronoun: s.arwahPronoun,
      addArwahName: s.addArwahName,
      removeArwahName: s.removeArwahName,
      setArwahPronoun: s.setArwahPronoun,
      setIbadahView: s.setIbadahView,
      addXp: s.addXp,
      arabicFontSize: s.arabicFontSize,
    }))
  )

  const [mode, setMode] = useState<TahlilMode>('lengkap')
  const [keepScreenAwake, setKeepScreenAwake] = useState(true)
  const [showRumiForZikir, setShowRumiForZikir] = useState(true)
  const [newName, setNewName] = useState('')
  const [newRelation, setNewRelation] = useState('')
  const [newPassedDate, setNewPassedDate] = useState('')
  const [stepCounts, setStepCounts] = useState<Record<string, number>>({})
  const [posterPayload, setPosterPayload] = useState<PosterVersePayload | null>(null)
  const [posterOpen, setPosterOpen] = useState(false)

  const { isSupported: wakeLockSupported, isLocked } = useWakeLock(keepScreenAwake)

  const steps = useMemo(() => getTahlilStepsForMode(mode), [mode])
  const arwahNameStrings = useMemo(() => arwahNames.map((a) => a.name), [arwahNames])

  const completedStepsCount = useMemo(
    () =>
      steps.filter((s) => {
        const target = getStepTargetRepeat(s, mode)
        return (stepCounts[s.id] || 0) >= target
      }).length,
    [steps, mode, stepCounts]
  )

  const arabicSizePx =
    arabicFontSize === 'small'
      ? '22px'
      : arabicFontSize === 'medium'
        ? '26px'
        : arabicFontSize === 'large'
          ? '32px'
          : '38px'

  const handleAddArwah = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    addArwahName(newName, newRelation || undefined, newPassedDate || undefined)
    setNewName('')
    setNewRelation('')
    setNewPassedDate('')
  }

  const handleTapStep = (stepId: string, target: number) => {
    setStepCounts((prev) => {
      const current = prev[stepId] || 0
      const next = current >= target ? target : current + 1
      if (next === target && current < target) {
        addXp(10)
      }
      return { ...prev, [stepId]: next }
    })
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(4)
    }
  }

  const openDoaArwahPoster = () => {
    const p = buildArwahPosterPayload(arwahNames, arwahPronoun)
    setPosterPayload({
      arabic: p.arabic,
      translationMs: p.translationMs,
      reference: p.reference,
      eyebrow: p.eyebrow,
      dedication: p.dedication,
    })
    setPosterOpen(true)
  }

  const openAlFatihahPoster = () => {
    const p = buildAlFatihahPosterPayload(arwahNames)
    setPosterPayload({
      arabic: p.arabic,
      translationMs: p.translationMs,
      reference: p.reference,
      eyebrow: p.eyebrow,
      dedication: p.dedication,
    })
    setPosterOpen(true)
  }

  const whatsappUrl = useMemo(
    () => buildWhatsAppDoaArwahUrl(arwahNames, arwahPronoun),
    [arwahNames, arwahPronoun]
  )

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 md:px-6 pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Hero Header */}
        <section
          aria-label="Tahlil 13 Langkah dan Rumah Arwah"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>Tahlil 13 Langkah &amp; Rumah Arwah Keluarga</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                Susunan Tahlil Malaysia &amp; Doa Arwah Peribadi
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Simpan senarai nama arwah keluarga sekali sahaja di peranti anda. Kata ganti nama Arab berubah automatik, lengkap peringatan Hari ke-7, 40, 100 &amp; Haul tahunan serta Poster Doa Arwah 1080p.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wakeLockSupported && (
                <button
                  type="button"
                  aria-pressed={keepScreenAwake}
                  onClick={() => setKeepScreenAwake(!keepScreenAwake)}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                  style={{
                    background: isLocked ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                    color: isLocked ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${isLocked ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span>{isLocked ? 'Skrin Kekal Nyala' : 'Kunci Skrin'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={openDoaArwahPoster}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                <span>Poster Doa Arwah 1080p</span>
              </button>
            </div>
          </div>

          {/* Mode + Progress + Share row */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-3"
            style={{ borderTop: '1px solid var(--qp-border)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih mod Tahlil">
              {(
                [
                  { id: 'ringkas', label: 'Tahlil Ringkas' },
                  { id: 'lengkap', label: 'Tahlil Lengkap (13 Langkah)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className="min-h-[42px] px-3 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: mode === m.id ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: mode === m.id ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${mode === m.id ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  {m.label}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={showRumiForZikir}
                onClick={() => setShowRumiForZikir(!showRumiForZikir)}
                className="min-h-[42px] px-3 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: showRumiForZikir ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                {showRumiForZikir ? 'Rumi Zikir: Aktif' : 'Rumi Zikir: Tutup'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                {completedStepsCount}/{steps.length} Selesai
              </span>
              {completedStepsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStepCounts({})}
                  aria-label="Set semula kiraan tahlil"
                  className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink-muted)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Rumah Arwah Keluarga Manager */}
        <section
          aria-label="Rumah Arwah Keluarga"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Rumah Arwah Keluarga ({arwahNames.length})
              </h4>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Disimpan setempat di peranti anda. Tambah tarikh pemergian (pilihan) untuk kiraan Hari ke-7, 40, 100 &amp; Haul.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openAlFatihahPoster}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>Poster Al-Fatihah</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 text-white qp-touch"
                style={{ background: '#15803d' }}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kongsi Doa WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Pronoun Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label="Pilih kata ganti nama doa arwah">
            {ARWAH_PRONOUN_OPTIONS.map((opt) => {
              const active = arwahPronoun === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setArwahPronoun(opt.id)}
                  className="min-h-[46px] px-3 py-2 rounded-xl text-left transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  <div className="text-xs font-bold" style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>
                    {opt.label}
                  </div>
                  <div className="text-xs font-arabic mt-0.5" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' }} lang="ar">
                    {opt.arabicHint}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Add Arwah Form */}
          <form onSubmit={handleAddArwah} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama arwah (cth: Allahyarham Hj. Ahmad bin Ali)"
              maxLength={80}
              aria-label="Nama arwah"
              className="sm:col-span-5 min-h-[44px] rounded-xl px-3 text-xs outline-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />
            <input
              type="text"
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
              placeholder="Hubungan (cth: Ayahanda)"
              maxLength={40}
              aria-label="Hubungan dengan arwah"
              className="sm:col-span-3 min-h-[44px] rounded-xl px-3 text-xs outline-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />
            <input
              type="date"
              value={newPassedDate}
              onChange={(e) => setNewPassedDate(e.target.value)}
              aria-label="Tarikh pemergian (pilihan)"
              className="sm:col-span-2 min-h-[44px] rounded-xl px-2.5 text-xs outline-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />
            <button
              type="submit"
              className="sm:col-span-2 min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </form>

          {/* Saved Arwah List + Day 7/40/100 & Haul Milestones */}
          {arwahNames.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {arwahNames.map((entry) => {
                const summary = entry.passedAwayDate
                  ? computeArwahMilestones(entry.passedAwayDate)
                  : null
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl p-3 space-y-2"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                          {entry.name}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                          {entry.relation ? `${entry.relation}` : 'Ahli Keluarga'}
                          {entry.passedAwayDate
                            ? ` · Kembali: ${formatMalaysiaDisplayDate(entry.passedAwayDate)}`
                            : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeArwahName(entry.id)}
                        aria-label={`Padam ${entry.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
                        style={{ color: 'var(--qp-rose)' }}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {summary && (
                      <div
                        className="pt-2 space-y-1 text-xs"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--qp-gold)' }}>
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {summary.nextUpcoming
                              ? `${summary.nextUpcoming.labelMs}: ${formatMilestoneCountdownMs(summary.nextUpcoming)} (${formatMalaysiaDisplayDate(summary.nextUpcoming.dateStr)})`
                              : `Telah berlalu ${summary.daysSincePassing} hari`}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* 13-Step Tahlil Sequence */}
        <section aria-label="Susunan Bacaan Tahlil" className="space-y-3">
          {steps.map((step) => {
            const target = getStepTargetRepeat(step, mode)
            const count = stepCounts[step.id] || 0
            const done = count >= target
            const arabicText = step.isDoaArwah ? buildDoaArwahArabic(arwahPronoun) : step.arabic
            const rumiText = step.isQuranVerse
              ? ''
              : step.isDoaArwah
                ? buildDoaArwahRumi(arwahPronoun)
                : step.rumi
            const translationText = step.isDoaArwah
              ? buildDoaArwahTranslation(arwahPronoun, arwahNameStrings)
              : step.translationMs

            return (
              <article
                key={step.id}
                className="qp-card rounded-2xl p-4 sm:p-5 space-y-3"
                style={{
                  borderColor: done ? 'var(--qp-emerald-border)' : 'var(--qp-border)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                      Langkah {step.order}
                      {step.isQuranVerse ? ' · Ayat Al-Quran (Rasm Uthmani)' : ''}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                      {step.title}
                    </h4>
                    {step.subtitle && (
                      <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                        {step.subtitle}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTapStep(step.id, target)}
                    className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold tabular-nums inline-flex items-center gap-1.5 qp-touch"
                    style={{
                      background: done ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                      color: done ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                      border: `1px solid ${done ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
                    }}
                  >
                    {done && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                    <span>
                      {done ? `Selesai (${target}×)` : `Baca ${count}/${target}×`}
                    </span>
                  </button>
                </div>

                {/* Arabic Text */}
                <p
                  className="text-right font-arabic leading-[2.2]"
                  style={{
                    color: 'var(--qp-ink)',
                    direction: 'rtl',
                    fontSize: arabicSizePx,
                  }}
                  lang="ar"
                >
                  {arabicText}
                </p>

                {/* Rumi ONLY on non-Quran zikir/doa steps (KDN Act 326 / JAKIM 2024 Perkara 6(d)) */}
                {showRumiForZikir && !step.isQuranVerse && rumiText && (
                  <p className="text-xs italic leading-relaxed" style={{ color: 'var(--qp-accent)' }}>
                    {rumiText}
                  </p>
                )}

                {/* Malay Translation */}
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                  {translationText}
                </p>
              </article>
            )
          })}
        </section>

        <SokongBeradab
          moment="tahlil"
          onOpenWakaf={() => setIbadahView('wakaf')}
        />
      </div>

      <VersePosterModal
        open={posterOpen}
        payload={posterPayload}
        onClose={() => setPosterOpen(false)}
        onOpenWakaf={() => setIbadahView('wakaf')}
      />
    </div>
  )
}
