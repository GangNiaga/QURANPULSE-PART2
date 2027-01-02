'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion } from 'framer-motion'
import {
  BookHeart,
  Calculator,
  BookOpenCheck,
  History,
  ExternalLink,
  Check,
  Copy,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  HeartHandshake,
  ReceiptText,
  QrCode,
  ScanLine,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  TngQrPaymentModal,
  type TngQrPaymentRequest,
} from '@/components/quranpulse/TngQrPaymentModal'
import { SokongBeradab } from './SokongBeradab'
import type { TngReceiptData } from '@/lib/tng-qr'
import {
  WAKAF_PACKAGES,
  FIDYAH_RATES_MY,
  WAKAF_KNOWLEDGE_CARDS,
  OFFICIAL_WAKAF_CHANNELS,
  calculateWakafTotal,
  calculateFidyah,
  calculateLhdnTaxDeductionCap,
  summarizeWakafImpact,
  buildAkadWakafText,
  formatWakafCertificateText,
  type DedicationType,
  type WakafPackage,
  type WakafPledgeRecord,
} from '@/lib/wakaf-data'

type WakafSectionTab = 'sumbang' | 'kalkulator' | 'panduan' | 'rekod'

const SECTION_TABS: { id: WakafSectionTab; label: string; icon: React.ReactNode }[] = [
  { id: 'sumbang', label: 'Wakaf & Infak', icon: <BookHeart className="h-4 w-4" aria-hidden="true" /> },
  { id: 'kalkulator', label: 'Fidyah & Cukai', icon: <Calculator className="h-4 w-4" aria-hidden="true" /> },
  { id: 'panduan', label: 'Panduan & Hukum', icon: <BookOpenCheck className="h-4 w-4" aria-hidden="true" /> },
  { id: 'rekod', label: 'Rekod Saya', icon: <History className="h-4 w-4" aria-hidden="true" /> },
]

const PRESET_MUSHAF_QTY = [1, 2, 5, 10]
const PRESET_CUSTOM_RM = [10, 30, 50, 100]

export function WakafView() {
  const {
    wakafPledges,
    addWakafPledge,
    markWakafPledgeCompleted,
    deleteWakafPledge,
    addXp,
    qadaFastingOwed,
  } = useQuranPulseStore(
    useShallow((s) => ({
      wakafPledges: s.wakafPledges,
      addWakafPledge: s.addWakafPledge,
      markWakafPledgeCompleted: s.markWakafPledgeCompleted,
      deleteWakafPledge: s.deleteWakafPledge,
      addXp: s.addXp,
      qadaFastingOwed: s.qadaFastingOwed,
    }))
  )

  const [activeSection, setActiveSection] = useState<WakafSectionTab>('sumbang')
  const [selectedPkgId, setSelectedPkgId] = useState<string>(WAKAF_PACKAGES[2].id)
  const [quantity, setQuantity] = useState<number>(1)
  const [customAmountRm, setCustomAmountRm] = useState<string>('50')
  const [dedicationType, setDedicationType] = useState<DedicationType>('diri')
  const [dedicatedTo, setDedicatedTo] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [latestCreated, setLatestCreated] = useState<WakafPledgeRecord | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Fidyah calculator state
  const [fidyahRateId, setFidyahRateId] = useState<string>(FIDYAH_RATES_MY[0].id)
  const [fidyahDays, setFidyahDays] = useState<number>(Math.max(1, qadaFastingOwed || 7))
  const [fidyahYears, setFidyahYears] = useState<number>(1)
  const [isChronicUzur, setIsChronicUzur] = useState<boolean>(false)
  const [fidyahSavedFeedback, setFidyahSavedFeedback] = useState<string | null>(null)

  // LHDN 10% tax deduction estimator state
  const [annualIncomeStr, setAnnualIncomeStr] = useState<string>('60000')
  const [plannedWakafTaxStr, setPlannedWakafTaxStr] = useState<string>('500')

  // TNG QR Payment Modal state
  const [tngModalOpen, setTngModalOpen] = useState(false)
  const [tngRequest, setTngRequest] = useState<TngQrPaymentRequest | null>(null)
  const [tngPaymentTarget, setTngPaymentTarget] = useState<
    | { kind: 'new-wakaf' }
    | { kind: 'new-fidyah' }
    | { kind: 'existing-pledge'; pledgeId: string }
  >({ kind: 'new-wakaf' })
  const [recentTngBanner, setRecentTngBanner] = useState<string | null>(null)

  const formRef = useRef<HTMLDivElement | null>(null)

  const selectedPkg: WakafPackage = useMemo(
    () => WAKAF_PACKAGES.find((p) => p.id === selectedPkgId) || WAKAF_PACKAGES[0],
    [selectedPkgId]
  )

  const computedAmountRm = useMemo(() => {
    if (selectedPkg.isCustomAmount) {
      const parsed = Number.parseFloat(customAmountRm)
      return Number.isFinite(parsed) && parsed >= 1 ? Math.round(parsed * 100) / 100 : selectedPkg.unitPriceRm
    }
    return calculateWakafTotal(selectedPkg.unitPriceRm, quantity)
  }, [selectedPkg, customAmountRm, quantity])

  const akadPreview = useMemo(
    () =>
      buildAkadWakafText(
        selectedPkg.category,
        selectedPkg.title,
        computedAmountRm,
        selectedPkg.isCustomAmount ? 1 : quantity,
        dedicationType,
        dedicatedTo
      ),
    [selectedPkg, computedAmountRm, quantity, dedicationType, dedicatedTo]
  )

  const impactSummary = useMemo(() => summarizeWakafImpact(wakafPledges), [wakafPledges])

  const selectedFidyahRate = useMemo(
    () => FIDYAH_RATES_MY.find((r) => r.id === fidyahRateId) || FIDYAH_RATES_MY[0],
    [fidyahRateId]
  )

  const fidyahCalc = useMemo(
    () => calculateFidyah(fidyahDays, selectedFidyahRate.ratePerDayRm, fidyahYears, isChronicUzur),
    [fidyahDays, selectedFidyahRate, fidyahYears, isChronicUzur]
  )

  const lhdnCalc = useMemo(() => {
    const inc = Number.parseFloat(annualIncomeStr)
    const wkf = Number.parseFloat(plannedWakafTaxStr)
    return calculateLhdnTaxDeductionCap(Number.isFinite(inc) ? inc : 0, Number.isFinite(wkf) ? wkf : 0)
  }, [annualIncomeStr, plannedWakafTaxStr])

  const handleSelectPackage = (pkg: WakafPackage) => {
    setSelectedPkgId(pkg.id)
    setLatestCreated(null)
    if (pkg.isCustomAmount) {
      setCustomAmountRm(String(Math.max(10, pkg.unitPriceRm)))
    } else {
      setQuantity(1)
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const getTodayLabel = () =>
    new Date().toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  const handleCreatePledge = (e: React.FormEvent) => {
    e.preventDefault()
    if (computedAmountRm < 1) return

    const created = addWakafPledge({
      category: selectedPkg.category,
      packageId: selectedPkg.id,
      title: selectedPkg.title,
      quantity: selectedPkg.isCustomAmount ? 1 : quantity,
      amountRm: computedAmountRm,
      dedicationType,
      dedicatedTo: dedicatedTo.trim() || (dedicationType === 'diri' ? 'Diri Sendiri' : 'Ahli Keluarga'),
      organization: selectedPkg.organization,
      status: 'dirancang',
      date: getTodayLabel(),
      note: note.trim() || undefined,
    })

    addXp(25)
    setLatestCreated(created)
    setNote('')
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10)
  }

  const handleSaveFidyahPledge = () => {
    if (fidyahCalc.totalRm < 1) return
    const created = addWakafPledge({
      category: 'fidyah',
      packageId: selectedFidyahRate.id,
      title: `Fidyah Puasa (${selectedFidyahRate.authority})`,
      quantity: Math.max(1, fidyahCalc.daysMissed),
      amountRm: fidyahCalc.totalRm,
      dedicationType: 'diri',
      dedicatedTo: 'Diri Sendiri',
      organization: selectedFidyahRate.authority,
      status: 'dirancang',
      date: getTodayLabel(),
      note: fidyahCalc.formulaLabel,
    })
    addXp(20)
    setLatestCreated(created)
    setFidyahSavedFeedback(`Ikrar fidyah RM${fidyahCalc.totalRm.toFixed(2)} disimpan ke Rekod Saya.`)
    setTimeout(() => setFidyahSavedFeedback(null), 4000)
  }

  const handleCopyCertificate = async (pledge: WakafPledgeRecord) => {
    const text = formatWakafCertificateText(pledge)
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        setCopiedId(pledge.id)
        setTimeout(() => setCopiedId(null), 2500)
      }
    } catch {
      // Clipboard unavailable
    }
  }

  const openTngForCurrentWakaf = (initialMode: 'qr' | 'scan' = 'qr') => {
    if (computedAmountRm < 1) return
    setTngPaymentTarget({ kind: 'new-wakaf' })
    setTngRequest({
      title: selectedPkg.title,
      merchantName: selectedPkg.organization,
      amountRm: computedAmountRm,
      officialUrl: selectedPkg.officialUrl,
      initialMode,
      xpReward: 35,
    })
    setTngModalOpen(true)
  }

  const openTngForFidyah = () => {
    if (fidyahCalc.totalRm < 1) return
    setTngPaymentTarget({ kind: 'new-fidyah' })
    setTngRequest({
      title: `Fidyah Puasa (${selectedFidyahRate.authority})`,
      merchantName: selectedFidyahRate.authority,
      amountRm: fidyahCalc.totalRm,
      officialUrl: selectedFidyahRate.officialUrl,
      initialMode: 'qr',
      xpReward: 35,
    })
    setTngModalOpen(true)
  }

  const openTngForExistingPledge = (pledge: WakafPledgeRecord) => {
    setTngPaymentTarget({ kind: 'existing-pledge', pledgeId: pledge.id })
    setTngRequest({
      title: pledge.title,
      merchantName: pledge.organization,
      amountRm: pledge.amountRm,
      initialMode: 'qr',
      xpReward: 35,
    })
    setTngModalOpen(true)
  }

  const handleTngPaymentConfirmed = useCallback(
    (receipt: TngReceiptData) => {
      const refTag = `QR TnG (${receipt.transactionId})`
      if (tngPaymentTarget.kind === 'existing-pledge') {
        markWakafPledgeCompleted(tngPaymentTarget.pledgeId, refTag)
        addXp(35)
        setLatestCreated((prev) =>
          prev && prev.id === tngPaymentTarget.pledgeId
            ? { ...prev, status: 'disalurkan', note: prev.note ? `${prev.note} · ${refTag}` : refTag }
            : prev
        )
      } else if (tngPaymentTarget.kind === 'new-fidyah') {
        const created = addWakafPledge({
          category: 'fidyah',
          packageId: selectedFidyahRate.id,
          title: `Fidyah Puasa (${selectedFidyahRate.authority})`,
          quantity: Math.max(1, fidyahCalc.daysMissed),
          amountRm: fidyahCalc.totalRm,
          dedicationType: 'diri',
          dedicatedTo: 'Diri Sendiri',
          organization: selectedFidyahRate.authority,
          status: 'disalurkan',
          date: getTodayLabel(),
          note: `${fidyahCalc.formulaLabel} · ${refTag}`.slice(0, 280),
        })
        addXp(35)
        setLatestCreated(created)
      } else {
        const combinedNote = note.trim() ? `${note.trim()} · ${refTag}`.slice(0, 280) : refTag
        const created = addWakafPledge({
          category: selectedPkg.category,
          packageId: selectedPkg.id,
          title: selectedPkg.title,
          quantity: selectedPkg.isCustomAmount ? 1 : quantity,
          amountRm: computedAmountRm,
          dedicationType,
          dedicatedTo: dedicatedTo.trim() || (dedicationType === 'diri' ? 'Diri Sendiri' : 'Ahli Keluarga'),
          organization: selectedPkg.organization,
          status: 'disalurkan',
          date: getTodayLabel(),
          note: combinedNote,
        })
        addXp(35)
        setLatestCreated(created)
        setNote('')
      }
      setRecentTngBanner(`Bayaran QR TnG RM${receipt.amountRm.toFixed(2)} disahkan (${receipt.transactionId})`)
      setTimeout(() => setRecentTngBanner(null), 6000)
    },
    [
      tngPaymentTarget,
      markWakafPledgeCompleted,
      addXp,
      addWakafPledge,
      selectedFidyahRate,
      fidyahCalc,
      note,
      selectedPkg,
      quantity,
      computedAmountRm,
      dedicationType,
      dedicatedTo,
    ]
  )

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 md:px-6 pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* 1. Hero Header + Impact Summary Bar */}
        <section
          aria-label="Ringkasan Wakaf Al-Quran dan Infak Malaysia"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-4"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>Wakaf Al-Quran, Wakaf Tunai &amp; Fidyah Malaysia</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                Jariah Berpanjangan Untuk Ummah
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Rekod niat &amp; ikrar wakaf mushaf Al-Quran, kira fidyah rasmi MAIWP/Selangor, semak anggaran potongan cukai LHDN 10% (YWM), dan salurkan terus melalui agensi rasmi Malaysia.
              </p>
            </div>
          </div>

          {/* 3 Clean Unboxed Tabular Metrics */}
          <div
            className="grid grid-cols-3 gap-3 pt-3"
            style={{ borderTop: '1px solid var(--qp-border)' }}
          >
            <div>
              <div className="text-lg sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                RM{impactSummary.totalRm.toFixed(0)}
              </div>
              <div className="text-[11px] sm:text-xs font-medium mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Jumlah Ikrar
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {impactSummary.totalMushaf}
              </div>
              <div className="text-[11px] sm:text-xs font-medium mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Naskhah Al-Quran
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                {impactSummary.completedCount}
                <span className="text-xs font-normal" style={{ color: 'var(--qp-ink-muted)' }}>
                  /{wakafPledges.length}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs font-medium mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Disalurkan
              </div>
            </div>
          </div>

          {recentTngBanner && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2"
              style={{
                background: 'var(--qp-emerald-bg)',
                color: 'var(--qp-emerald)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <span className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{recentTngBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveSection('rekod')}
                className="min-h-[40px] px-2 rounded-lg underline whitespace-nowrap shrink-0 qp-touch"
              >
                Lihat Rekod
              </button>
            </motion.div>
          )}
        </section>

        {/* 2. Mobile-First 4-Way Segmented Switch */}
        <div
          role="tablist"
          aria-label="Bahagian Wakaf dan Sumbangan"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSection(tab.id)}
                className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
                {tab.id === 'rekod' && wakafPledges.length > 0 && (
                  <span className="tabular-nums opacity-80">({wakafPledges.length})</span>
                )}
              </button>
            )
          })}
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: WAKAF AL-QURAN & INFAK PACKAGES + PLEDGE FORM               */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeSection === 'sumbang' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Verified Malaysian Wakaf Packages */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Pilih Program Wakaf &amp; Infak Malaysia
                </h4>
                <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                  Harga rujukan rasmi
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WAKAF_PACKAGES.map((pkg) => {
                  const isSelected = pkg.id === selectedPkg.id
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectPackage(pkg)}
                      aria-pressed={isSelected}
                      className="qp-card rounded-2xl p-4 text-left flex flex-col justify-between gap-3 transition-all qp-touch"
                      style={{
                        borderColor: isSelected ? 'var(--qp-gold-solid)' : 'var(--qp-border)',
                        background: isSelected ? 'var(--qp-surface-elevated)' : 'var(--qp-surface)',
                      }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="text-[11px] font-semibold"
                            style={{ color: pkg.isMushaf ? 'var(--qp-gold)' : 'var(--qp-emerald)' }}
                          >
                            {pkg.isMushaf ? 'Wakaf Al-Quran' : pkg.category === 'wakaf-tunai' ? 'Wakaf Tunai' : 'Infak Ummah'}
                            {pkg.taxDeductible ? ' · Layak Cukai LHDN' : ''}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                          )}
                        </div>
                        <div className="text-sm font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                          {pkg.title}
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                          {pkg.subtitle}
                        </p>
                      </div>

                      <div
                        className="flex items-baseline justify-between gap-2 pt-2.5"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                          {pkg.isCustomAmount ? `Dari RM${pkg.unitPriceRm}` : `RM${pkg.unitPriceRm}`}
                          <span className="text-[11px] font-normal ml-1" style={{ color: 'var(--qp-ink-muted)' }}>
                            /{pkg.unitLabel}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium truncate max-w-[140px]" style={{ color: 'var(--qp-ink-secondary)' }}>
                          {pkg.officialPortalLabel}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Right: Borang Niat & Ikrar Wakaf */}
            <div ref={formRef} className="lg:col-span-5 space-y-3">
              <form
                onSubmit={handleCreatePledge}
                className="qp-card rounded-2xl p-4 sm:p-5 space-y-4"
                style={{ borderColor: 'var(--qp-gold-border)' }}
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                    Borang Niat &amp; Ikrar Wakaf
                  </div>
                  <h4 className="text-base font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                    {selectedPkg.title}
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                    Saluran rasmi: <strong style={{ color: 'var(--qp-ink-secondary)' }}>{selectedPkg.organization}</strong>
                  </p>
                </div>

                {/* Package highlights */}
                <ul className="space-y-1.5 text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
                  {selectedPkg.highlights.map((hl, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>

                {/* Quantity Stepper or Custom Amount */}
                {!selectedPkg.isCustomAmount ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                      Bilangan Naskhah Al-Quran
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Kurangkan bilangan naskhah"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 qp-touch"
                        style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Math.min(1000, Number.parseInt(e.target.value, 10) || 1)))}
                        className="min-w-0 flex-1 h-11 px-3 rounded-xl text-center text-base sm:text-sm font-bold tabular-nums"
                        style={{
                          background: 'var(--qp-bg)',
                          color: 'var(--qp-ink)',
                          border: '1px solid var(--qp-border)',
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Tambahkan bilangan naskhah"
                        onClick={() => setQuantity((q) => Math.min(1000, q + 1))}
                        className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 qp-touch"
                        style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {PRESET_MUSHAF_QTY.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setQuantity(n)}
                          className="min-h-[40px] rounded-xl text-xs font-semibold tabular-nums qp-touch"
                          style={{
                            background: quantity === n ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                            color: quantity === n ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                            border: `1px solid ${quantity === n ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                          }}
                        >
                          {n} naskhah
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label htmlFor="wakaf-custom-rm" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                      Jumlah Sumbangan (RM)
                    </label>
                    <input
                      id="wakaf-custom-rm"
                      type="number"
                      min={1}
                      max={1000000}
                      step="1"
                      value={customAmountRm}
                      onChange={(e) => setCustomAmountRm(e.target.value)}
                      className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-bold tabular-nums"
                      style={{
                        background: 'var(--qp-bg)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    />
                    <div className="grid grid-cols-4 gap-1.5">
                      {PRESET_CUSTOM_RM.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setCustomAmountRm(String(amt))}
                          className="min-h-[40px] rounded-xl text-xs font-semibold tabular-nums qp-touch"
                          style={{
                            background: Number(customAmountRm) === amt ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                            color: Number(customAmountRm) === amt ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                            border: `1px solid ${Number(customAmountRm) === amt ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                          }}
                        >
                          RM{amt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dedication / Niat Selector */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    Niat Pahala Wakaf Untuk
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'diri', label: 'Diri Sendiri' },
                        { id: 'arwah', label: 'Arwah' },
                        { id: 'keluarga', label: 'Keluarga' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={dedicationType === opt.id}
                        onClick={() => setDedicationType(opt.id)}
                        className="min-h-[44px] px-2 rounded-xl text-xs font-semibold qp-touch"
                        style={{
                          background: dedicationType === opt.id ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                          color: dedicationType === opt.id ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${dedicationType === opt.id ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-1.5">
                  <label htmlFor="wakaf-dedicated-to" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    {dedicationType === 'arwah'
                      ? 'Nama Arwah / Almarhum (pilihan)'
                      : dedicationType === 'keluarga'
                        ? 'Nama Ibu Bapa / Ahli Keluarga (pilihan)'
                        : 'Nama Pewakaf (pilihan)'}
                  </label>
                  <input
                    id="wakaf-dedicated-to"
                    type="text"
                    maxLength={80}
                    value={dedicatedTo}
                    onChange={(e) => setDedicatedTo(e.target.value)}
                    placeholder={
                      dedicationType === 'arwah'
                        ? 'Contoh: Allahyarham Hj. Ahmad bin Ali'
                        : 'Contoh: Nur Aisyah & Keluarga'
                    }
                    className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm"
                    style={{
                      background: 'var(--qp-bg)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>

                {/* Optional Note */}
                <div className="space-y-1.5">
                  <label htmlFor="wakaf-note" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    Catatan Tambahan (pilihan)
                  </label>
                  <input
                    id="wakaf-note"
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Edaran untuk madrasah tahfiz"
                    className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm"
                    style={{
                      background: 'var(--qp-bg)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>

                {/* Lafaz Akad Preview */}
                <div
                  className="rounded-xl p-3 space-y-1"
                  style={{ background: 'var(--qp-bg)', border: '1px solid var(--qp-border)' }}
                >
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>
                    Lafaz Niat / Akad Wakaf (Dibaca Dalam Hati atau Lisan)
                  </div>
                  <p className="text-xs italic leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                    &ldquo;{akadPreview}&rdquo;
                  </p>
                </div>

                {/* Total + Submit CTA */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-sm">
                    <span style={{ color: 'var(--qp-ink-secondary)' }}>Anggaran Sumbangan</span>
                    <span className="text-xl font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                      RM{computedAmountRm.toFixed(2)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openTngForCurrentWakaf('qr')}
                      className="w-full min-h-[48px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 text-white shadow-sm qp-touch"
                      style={{ background: '#005ABF' }}
                    >
                      <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">Bayar QR TnG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openTngForCurrentWakaf('scan')}
                      className="w-full min-h-[48px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 qp-touch"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border-strong)',
                      }}
                    >
                      <ScanLine className="h-4 w-4 shrink-0" style={{ color: '#38bdf8' }} aria-hidden="true" />
                      <span className="whitespace-nowrap">Imbas QR TnG</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[46px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 qp-touch"
                    style={{
                      background: 'var(--qp-gold-solid)',
                      color: 'var(--qp-gold-ink)',
                    }}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Rekod Ikrar Wakaf &amp; Jana Sijil</span>
                  </button>

                  <a
                    href={selectedPkg.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <span>Bayar Terus di Portal Rasmi ({selectedPkg.officialPortalLabel})</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                    Ketelusan: Gunakan QR TnG / DuitNow untuk pengesahan pantas &amp; rekod digital, manakala resit cukai LHDN rasmi dikeluarkan oleh portal agensi bertauliah Malaysia.
                  </p>
                </div>
              </form>

              {/* Confirmation Card after creating a pledge */}
              {latestCreated && (
                <div
                  role="status"
                  className="qp-card rounded-2xl p-4 space-y-3"
                  style={{ borderColor: 'var(--qp-emerald)', background: 'var(--qp-emerald-bg)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-emerald)' }}>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Ikrar Wakaf Direkodkan (+25 XP)</span>
                      </div>
                      <p className="text-xs mt-1 font-semibold" style={{ color: 'var(--qp-ink)' }}>
                        {latestCreated.title} · RM{latestCreated.amountRm.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyCertificate(latestCreated)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 qp-touch"
                      style={{ background: 'var(--qp-surface)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                    >
                      {copiedId === latestCreated.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedId === latestCreated.id ? 'Sijil Disalin!' : 'Salin Sijil Digital'}</span>
                    </button>
                    {latestCreated.status !== 'disalurkan' && (
                      <button
                        type="button"
                        onClick={() => {
                          markWakafPledgeCompleted(latestCreated.id)
                          setLatestCreated({ ...latestCreated, status: 'disalurkan' })
                        }}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 qp-touch"
                        style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tandakan Telah Disalurkan</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: KALKULATOR FIDYAH MALAYSIA & POTONGAN CUKAI LHDN            */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeSection === 'kalkulator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Fidyah Calculator */}
            <section
              aria-label="Kalkulator Fidyah Puasa Malaysia"
              className="lg:col-span-7 qp-card rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                  Kadar Rasmi 2025/2026 (MAIWP &amp; Selangor MAIS/LZS)
                </div>
                <h4 className="text-base font-bold mt-0.5" style={{ color: 'var(--qp-ink)' }}>
                  Kalkulator Fidyah Puasa Malaysia
                </h4>
              </div>

              {/* Rate Selection */}
              <div className="space-y-1.5">
                <label htmlFor="fidyah-rate-select" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                  Pilih Negeri &amp; Jenis Beras Harian
                </label>
                <select
                  id="fidyah-rate-select"
                  value={fidyahRateId}
                  onChange={(e) => setFidyahRateId(e.target.value)}
                  className="w-full min-w-0 h-11 px-3 rounded-xl text-base sm:text-sm font-medium"
                  style={{
                    background: 'var(--qp-bg)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  {FIDYAH_RATES_MY.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label} (RM{r.ratePerDayRm.toFixed(2)}/hari)
                    </option>
                  ))}
                </select>
                <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                  {selectedFidyahRate.referenceNote}
                </p>
              </div>

              {/* Category toggle: Delayed Qada vs Chronic Uzur */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={!isChronicUzur}
                  onClick={() => setIsChronicUzur(false)}
                  className="min-h-[48px] px-3 py-2 rounded-xl text-left text-xs font-semibold qp-touch"
                  style={{
                    background: !isChronicUzur ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                    color: !isChronicUzur ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${!isChronicUzur ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  <div>Lewat Qada Melangkau Ramadan</div>
                  <div className="text-[11px] font-normal opacity-80">Berganda ikut tahun (Mazhab Syafie)</div>
                </button>
                <button
                  type="button"
                  aria-pressed={isChronicUzur}
                  onClick={() => setIsChronicUzur(true)}
                  className="min-h-[48px] px-3 py-2 rounded-xl text-left text-xs font-semibold qp-touch"
                  style={{
                    background: isChronicUzur ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                    color: isChronicUzur ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${isChronicUzur ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  <div>Uzur Kekal / Warga Emas</div>
                  <div className="text-[11px] font-normal opacity-80">Tidak berganda mengikut tahun</div>
                </button>
              </div>

              {/* Days & Years inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="fidyah-days-input" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    Bilangan Hari Ditinggalkan
                  </label>
                  <input
                    id="fidyah-days-input"
                    type="number"
                    min={0}
                    max={3650}
                    value={fidyahDays}
                    onChange={(e) => setFidyahDays(Math.max(0, Number.parseInt(e.target.value, 10) || 0))}
                    className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-bold tabular-nums"
                    style={{
                      background: 'var(--qp-bg)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>

                {!isChronicUzur && (
                  <div className="space-y-1.5">
                    <label htmlFor="fidyah-years-input" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                      Bilangan Tahun Melangkau
                    </label>
                    <input
                      id="fidyah-years-input"
                      type="number"
                      min={1}
                      max={60}
                      value={fidyahYears}
                      onChange={(e) => setFidyahYears(Math.max(1, Number.parseInt(e.target.value, 10) || 1))}
                      className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-bold tabular-nums"
                      style={{
                        background: 'var(--qp-bg)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Result Box */}
              <div
                className="rounded-2xl p-4 space-y-2"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-gold-border)' }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Jumlah Fidyah Wajib Dibayar
                  </span>
                  <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                    RM{fidyahCalc.totalRm.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                  Formula: {fidyahCalc.formulaLabel}
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={openTngForFidyah}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 text-white qp-touch"
                    style={{ background: '#005ABF' }}
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    <span>Bayar Fidyah QR TnG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFidyahPledge}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 qp-touch"
                    style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Rekod Ikrar Fidyah</span>
                  </button>
                  <a
                    href={selectedFidyahRate.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 qp-touch"
                    style={{ background: 'var(--qp-surface)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                  >
                    <span>Bayar di {selectedFidyahRate.authority.split(' ')[0]}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                {fidyahSavedFeedback && (
                  <p role="status" className="text-xs font-semibold pt-1" style={{ color: 'var(--qp-emerald)' }}>
                    {fidyahSavedFeedback}
                  </p>
                )}
              </div>
            </section>

            {/* LHDN 10% Tax Deduction Estimator */}
            <section
              aria-label="Anggaran Potongan Cukai LHDN Wakaf Tunai YWM"
              className="lg:col-span-5 qp-card rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--qp-emerald)' }}>
                  <ReceiptText className="h-4 w-4" aria-hidden="true" />
                  <span>Akta Cukai Pendapatan 1967</span>
                </div>
                <h4 className="text-base font-bold mt-0.5" style={{ color: 'var(--qp-ink)' }}>
                  Semak Pelepasan Cukai LHDN 10%
                </h4>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                  Wakaf Tunai melalui Yayasan Waqaf Malaysia (YWM) layak potongan cukai sehingga 10% pendapatan agregat tahunan.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="lhdn-income" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    Pendapatan Agregat Tahunan (RM)
                  </label>
                  <input
                    id="lhdn-income"
                    type="number"
                    min={0}
                    step="1000"
                    value={annualIncomeStr}
                    onChange={(e) => setAnnualIncomeStr(e.target.value)}
                    className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-bold tabular-nums"
                    style={{
                      background: 'var(--qp-bg)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lhdn-wakaf-amt" className="block text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    Sumbangan Wakaf Tunai YWM (RM)
                  </label>
                  <input
                    id="lhdn-wakaf-amt"
                    type="number"
                    min={0}
                    step="50"
                    value={plannedWakafTaxStr}
                    onChange={(e) => setPlannedWakafTaxStr(e.target.value)}
                    className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-bold tabular-nums"
                    style={{
                      background: 'var(--qp-bg)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>
              </div>

              <div
                className="rounded-xl p-3.5 space-y-2 text-xs"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--qp-ink-muted)' }}>Had Maksima 10%</span>
                  <span className="font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                    RM{lhdnCalc.maxEligibleRm.toLocaleString('en-MY', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--qp-ink-muted)' }}>Layak Dituntut e-Filing</span>
                  <span className="font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                    RM{lhdnCalc.claimableRm.toLocaleString('en-MY', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--qp-ink-muted)' }}>Baki Ruang Pelepasan</span>
                  <span className="font-semibold tabular-nums" style={{ color: 'var(--qp-ink-secondary)' }}>
                    RM{lhdnCalc.remainingRoomRm.toLocaleString('en-MY', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <a
                href="https://gowakaf.ywm.gov.my"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
              >
                <span>Buka Sistem Wakaf Tunai YWM (gowakaf.ywm.gov.my)</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </section>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: PANDUAN, HUKUM WAKAF & SALURAN RASMI MALAYSIA               */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeSection === 'panduan' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WAKAF_KNOWLEDGE_CARDS.map((card) => (
                <article
                  key={card.id}
                  className="qp-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>
                      {card.category}
                    </span>
                    <h4 className="text-sm sm:text-base font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                      {card.title}
                    </h4>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                      {card.summary}
                    </p>

                    {card.arabicQuote && (
                      <div
                        className="rounded-xl p-3 space-y-1.5"
                        style={{ background: 'var(--qp-bg)', border: '1px solid var(--qp-border)' }}
                      >
                        <p
                          className="font-arabic text-right text-lg leading-[2]"
                          style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                          lang="ar"
                        >
                          {card.arabicQuote}
                        </p>
                        {card.arabicTranslation && (
                          <p className="text-[11px] italic leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                            &ldquo;{card.arabicTranslation}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    <ul className="space-y-1.5 text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
                      {card.keyPoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-bold mt-0.5" style={{ color: 'var(--qp-gold)' }}>•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="pt-2.5 flex items-center justify-between gap-2 text-xs"
                    style={{ borderTop: '1px solid var(--qp-border)' }}
                  >
                    <span style={{ color: 'var(--qp-ink-muted)' }}>Rujukan: {card.sourceName}</span>
                    <a
                      href={card.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 font-semibold whitespace-nowrap"
                      style={{ color: 'var(--qp-gold)' }}
                    >
                      <span>Portal</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>

            {/* Verified Official Channels Directory */}
            <section aria-label="Direktori Saluran Rasmi Diiktiraf Malaysia" className="space-y-2.5">
              <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Direktori Agensi &amp; Saluran Rasmi Diiktiraf Malaysia
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {OFFICIAL_WAKAF_CHANNELS.map((ch) => (
                  <div
                    key={ch.id}
                    className="qp-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                        {ch.name}
                      </div>
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>
                        {ch.role}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                        {ch.description}
                      </p>
                      {ch.taxNote && (
                        <p className="text-[11px] font-medium pt-0.5" style={{ color: 'var(--qp-emerald)' }}>
                          ✓ {ch.taxNote}
                        </p>
                      )}
                    </div>
                    <a
                      href={ch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
                      style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                    >
                      <span>Layari {ch.displayUrl}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 4: REKOD SAYA (PERSONAL WAKAF & INFAK LEDGER)                  */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeSection === 'rekod' && (
          <section aria-label="Rekod Wakaf dan Sumbangan Peribadi" className="space-y-3">
            {wakafPledges.length === 0 ? (
              <div className="qp-card rounded-2xl p-6 text-center space-y-3">
                <BookHeart className="h-8 w-8 mx-auto" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Belum Ada Rekod Wakaf atau Infak
                  </h4>
                  <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--qp-ink-muted)' }}>
                    Mulakan niat wakaf Al-Quran (serendah RM20/naskhah) atau kira fidyah puasa anda untuk menyimpannya dalam rekod amal peribadi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('sumbang')}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Mulakan Ikrar Wakaf</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {wakafPledges.map((item) => {
                  const isCompleted = item.status === 'disalurkan'
                  return (
                    <div
                      key={item.id}
                      className="qp-card rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                            <span style={{ color: isCompleted ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}>
                              {isCompleted ? 'Telah Disalurkan' : 'Niat Dirancang'}
                            </span>
                            <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                            <span style={{ color: 'var(--qp-ink-muted)' }}>{item.date}</span>
                            <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                            <span style={{ color: 'var(--qp-ink-muted)' }}>{item.organization}</span>
                          </div>
                          <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                            {item.title}
                          </h4>
                          <p className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
                            {item.dedicationType === 'arwah'
                              ? `Atas nama arwah: ${item.dedicatedTo}`
                              : item.dedicationType === 'keluarga'
                                ? `Untuk keluarga: ${item.dedicatedTo}`
                                : `Pewakaf: ${item.dedicatedTo}`}
                            {item.category === 'wakaf-quran' ? ` · ${item.quantity} naskhah` : ''}
                          </p>
                          {item.note && (
                            <p className="text-xs italic" style={{ color: 'var(--qp-ink-muted)' }}>
                              Catatan: {item.note}
                            </p>
                          )}
                        </div>
                        <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                          RM{item.amountRm.toFixed(2)}
                        </div>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-2 pt-2.5"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        {!isCompleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => openTngForExistingPledge(item)}
                              className="min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 text-white qp-touch"
                              style={{ background: '#005ABF' }}
                            >
                              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Bayar QR TnG</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => markWakafPledgeCompleted(item.id)}
                              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 qp-touch"
                              style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Tandakan Disalurkan</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyCertificate(item)}
                          className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 qp-touch"
                          style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)', border: '1px solid var(--qp-border)' }}
                        >
                          {copiedId === item.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedId === item.id ? 'Disalin!' : 'Salin Sijil'}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Padam rekod ${item.title}`}
                          onClick={() => deleteWakafPledge(item.id)}
                          className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 ml-auto qp-touch"
                          style={{ color: 'var(--qp-rose)', background: 'transparent' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Padam</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        <SokongBeradab moment="wakaf" />
      </div>

      {/* Animated TNG / DuitNow QR Payment Sheet */}
      <TngQrPaymentModal
        open={tngModalOpen}
        request={tngRequest}
        onClose={() => setTngModalOpen(false)}
        onPaymentConfirmed={handleTngPaymentConfirmed}
      />
    </div>
  )
}
