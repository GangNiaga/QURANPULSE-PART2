'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  MapPin,
  Palette,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { QURAN_RECITERS } from '@/lib/quran-reader-controls'
import { THEME_IDENTITIES } from '@/lib/theme-a11y'
import { useQuranPulseStore, type AppTheme } from '@/stores/quranpulse-store'

const POPULAR_MY_ZONES = [
  { code: 'WPKL01', label: 'Kuala Lumpur & Putrajaya', state: 'W. Persekutuan' },
  { code: 'SGR01', label: 'Gombak, Petaling, Sepang, Hulu Langat, Shah Alam', state: 'Selangor' },
  { code: 'SGR03', label: 'Klang & Kuala Langat', state: 'Selangor' },
  { code: 'JHR02', label: 'Johor Bahru, Kota Tinggi, Mersing', state: 'Johor' },
  { code: 'PNG01', label: 'Seluruh Negeri Pulau Pinang', state: 'Pulau Pinang' },
  { code: 'PRK02', label: 'Kuala Kangsar, Kinta, Kampar (Ipoh)', state: 'Perak' },
  { code: 'MLK01', label: 'Seluruh Negeri Melaka', state: 'Melaka' },
  { code: 'NGS02', label: 'Seremban, Port Dickson, Rembau', state: 'Negeri Sembilan' },
  { code: 'PHG02', label: 'Kuantan, Pekan, Rompin, Muadzam Shah', state: 'Pahang' },
  { code: 'KTN01', label: 'Kota Bharu, Bachok, Pasir Puteh, Tumpat', state: 'Kelantan' },
  { code: 'TRG01', label: 'Kuala Terengganu, Marang, Kuala Nerus', state: 'Terengganu' },
  { code: 'KDH01', label: 'Kota Setar, Kubang Pasu, Pokok Sena', state: 'Kedah' },
  { code: 'SBH07', label: 'Kota Kinabalu, Penampang, Papar, Tuaran', state: 'Sabah' },
  { code: 'SWK08', label: 'Kuching, Bau, Lundu, Samarahan', state: 'Sarawak' },
]

const THEMES: AppTheme[] = ['dark', 'sepia', 'light', 'contrast']

export function QuickSetupWizardModal() {
  const store = useQuranPulseStore(
    useShallow((s) => ({
      open: s.quickSetupOpen,
      setOpen: s.setQuickSetupOpen,
      selectedZone: s.selectedZone,
      setSelectedZone: s.setSelectedZone,
      khatamTargetDays: s.khatamTargetDays,
      setKhatamTargetDays: s.setKhatamTargetDays,
      quranReciter: s.quranReciter,
      setQuranReciter: s.setQuranReciter,
      appTheme: s.appTheme,
      setAppTheme: s.setAppTheme,
      seniorMode: s.seniorMode,
      setSeniorMode: s.setSeniorMode,
      setHasCompletedSetup: s.setHasCompletedSetup,
    }))
  )

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [zoneQuery, setZoneQuery] = useState('')
  const [prevOpen, setPrevOpen] = useState(store.open)

  if (store.open !== prevOpen) {
    setPrevOpen(store.open)
    if (store.open) {
      setStep(1)
      setZoneQuery('')
    }
  }

  useEffect(() => {
    if (!store.open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [store.open, store])

  const filteredZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase()
    if (!q) return POPULAR_MY_ZONES
    return POPULAR_MY_ZONES.filter(
      (z) =>
        z.code.toLowerCase().includes(q) ||
        z.label.toLowerCase().includes(q) ||
        z.state.toLowerCase().includes(q)
    )
  }, [zoneQuery])

  const handleFinish = () => {
    store.setHasCompletedSetup(true)
    store.setOpen(false)
  }

  return (
    <AnimatePresence>
      {store.open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm"
          style={{ background: 'var(--qp-modal-backdrop)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => store.setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-setup-title"
            data-testid="quick-setup-modal"
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88dvh]"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-border-strong)',
              color: 'var(--qp-ink)',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-ink-muted)' }} />
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between gap-2 px-4 py-3 sm:py-3.5"
              style={{ borderBottom: '1px solid var(--qp-border)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <div className="min-w-0">
                  <h2 id="quick-setup-title" className="text-sm font-bold truncate">
                    Tetapan Pantas Malaysia (20 Saat)
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Langkah {step} daripada 3
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => store.setOpen(false)}
                aria-label="Tutup tetapan pantas"
                className="qp-touch-target rounded-xl"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Step Progress */}
            <div className="grid grid-cols-3 gap-1.5 px-4 pt-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-1.5 rounded-full transition-colors"
                  style={{
                    background: n <= step ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  }}
                />
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 qp-scroll">
              {step === 1 && (
                <>
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    <span>Pilih Zon Waktu Solat e-Solat JAKIM</span>
                  </div>
                  <input
                    type="text"
                    value={zoneQuery}
                    onChange={(e) => setZoneQuery(e.target.value)}
                    placeholder="Cari negeri atau daerah (cth: Selangor, SGR01, Johor)..."
                    className="w-full min-h-[42px] rounded-xl px-3 text-xs"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                      color: 'var(--qp-ink)',
                    }}
                  />
                  <div className="grid grid-cols-1 gap-1.5 max-h-[280px] overflow-y-auto pr-0.5 qp-scroll">
                    {filteredZones.map((z) => {
                      const active = store.selectedZone === z.code
                      return (
                        <button
                          key={z.code}
                          type="button"
                          data-testid={`setup-zone-${z.code}`}
                          onClick={() => store.setSelectedZone(z.code)}
                          className="min-h-[46px] rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 qp-touch"
                          style={{
                            background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                            border: `1.5px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                          }}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate" style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>
                              {z.code} · {z.state}
                            </div>
                            <div className="text-[11px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                              {z.label}
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                      <Target className="h-4 w-4" aria-hidden="true" />
                      <span>Sasaran Khatam Al-Quran</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { days: 15, desc: '~40 ms/hari' },
                        { days: 30, desc: '~20 ms/hari' },
                        { days: 60, desc: '~10 ms/hari' },
                        { days: 90, desc: '~7 ms/hari' },
                      ].map((opt) => {
                        const active = store.khatamTargetDays === opt.days
                        return (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() => store.setKhatamTargetDays(opt.days)}
                            className="min-h-[56px] rounded-xl p-2.5 text-center qp-touch"
                            style={{
                              background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                              color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                              border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            <div className="text-xs font-bold">{opt.days} Hari</div>
                            <div className="text-[10px] opacity-80">{opt.desc}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--qp-accent)' }}>
                      <Headphones className="h-4 w-4" aria-hidden="true" />
                      <span>Pilih Qari Kegemaran</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {QURAN_RECITERS.map((r) => {
                        const active = store.quranReciter === r.id
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => store.setQuranReciter(r.id)}
                            className="min-h-[46px] rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 qp-touch"
                            style={{
                              background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                              border: `1.5px solid ${active ? 'var(--qp-accent)' : 'var(--qp-border)'}`,
                            }}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{r.nameMs}</div>
                              <div className="text-[10px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                                {r.style}
                              </div>
                            </div>
                            {active && <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                    <Palette className="h-4 w-4" aria-hidden="true" />
                    <span>Pilih Tema Mushaf &amp; Kelesaan Mata</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {THEMES.map((id) => {
                      const identity = THEME_IDENTITIES[id]
                      const active = store.appTheme === id
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`setup-theme-${id}`}
                          onClick={() => store.setAppTheme(id)}
                          className="min-h-[64px] rounded-xl p-3 text-left flex flex-col justify-between gap-1 qp-touch"
                          style={{
                            background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                            border: `1.5px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                          }}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-bold" style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>
                              {identity.label}
                            </span>
                            <span className="inline-flex gap-0.5" aria-hidden="true">
                              {identity.swatches.map((hex, idx) => (
                                <span
                                  key={idx}
                                  className="h-3 w-3 rounded-full border"
                                  style={{ background: hex, borderColor: 'var(--qp-border-strong)' }}
                                />
                              ))}
                            </span>
                          </div>
                          <span className="text-[10px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                            {identity.fontSummary}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div
                    className="rounded-xl p-3.5 flex items-center justify-between gap-2 mt-2"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Eye className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold">Mod Warga Emas</div>
                        <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                          Besarkan saiz tulisan &amp; butang untuk bacaan lebih jelas.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={store.seniorMode}
                      onClick={() => store.setSeniorMode(!store.seniorMode)}
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold shrink-0 qp-touch"
                      style={{
                        background: store.seniorMode ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                        color: store.seniorMode ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {store.seniorMode ? 'Aktif' : 'Tutup'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Footer Controls */}
            <div
              className="flex items-center justify-between gap-2 px-4 pt-3 shrink-0"
              style={{
                borderTop: '1px solid var(--qp-border)',
                background: 'var(--qp-canvas-subtle)',
                paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
              }}
            >
              <button
                type="button"
                onClick={() => (step === 1 ? store.setOpen(false) : setStep((s) => (s - 1) as 1 | 2 | 3))}
                className="min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 qp-touch"
                style={{ background: 'var(--qp-surface)', color: 'var(--qp-ink-secondary)', border: '1px solid var(--qp-border)' }}
              >
                {step > 1 && <ChevronLeft className="h-4 w-4" aria-hidden="true" />}
                <span>{step === 1 ? 'Nanti' : 'Kembali'}</span>
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  data-testid="setup-next-btn"
                  onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                  className="min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1 qp-touch"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  <span>Seterusnya</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="setup-finish-btn"
                  onClick={handleFinish}
                  className="min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Simpan &amp; Mula Mengaji</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
