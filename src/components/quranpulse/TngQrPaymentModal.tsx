'use client'

import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react'
import {
  TNG_VERIFY_STEPS,
  buildDuitNowQrPayload,
  createInitialTngPaymentContext,
  createTngReceipt,
  formatCountdown,
  formatTngReceiptText,
  generateTngReferenceNo,
  transitionTngPaymentState,
  type TngPaymentMode,
  type TngReceiptData,
} from '@/lib/tng-qr'
import { TngQrCodeSvg, downloadTngQrPng, playTngSuccessChime } from './TngQrCodeSvg'

export interface TngQrPaymentRequest {
  title: string
  merchantName: string
  amountRm: number
  officialUrl?: string
  initialMode?: TngPaymentMode
  xpReward?: number
  subtitle?: string
}

interface TngQrPaymentModalProps {
  open: boolean
  request: TngQrPaymentRequest | null
  onClose: () => void
  onPaymentConfirmed: (receipt: TngReceiptData) => void
}

const BURST_PARTICLES = [
  { angle: 0, dist: 54, color: '#10b981', size: 6 },
  { angle: 45, dist: 62, color: 'var(--qp-gold)', size: 7 },
  { angle: 90, dist: 52, color: '#34d399', size: 5 },
  { angle: 135, dist: 60, color: 'var(--qp-gold)', size: 6 },
  { angle: 180, dist: 54, color: '#10b981', size: 6 },
  { angle: 225, dist: 62, color: '#60a5fa', size: 6 },
  { angle: 270, dist: 52, color: '#34d399', size: 5 },
  { angle: 315, dist: 60, color: 'var(--qp-gold)', size: 7 },
] as const

const EXPIRY_SECONDS = 300

export function TngQrPaymentModal({
  open,
  request,
  onClose,
  onPaymentConfirmed,
}: TngQrPaymentModalProps) {
  const reducedMotion = Boolean(useReducedMotion())
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const confirmedCallbackFiredRef = useRef(false)

  const [state, dispatch] = useReducer(
    transitionTngPaymentState,
    createInitialTngPaymentContext({
      amountRm: request?.amountRm ?? 38,
      title: request?.title ?? 'Wakaf Al-Quran',
      merchantName: request?.merchantName ?? 'QuranPulse Malaysia',
      initialMode: request?.initialMode ?? 'qr',
    })
  )

  const [secondsLeft, setSecondsLeft] = useState(EXPIRY_SECONDS)
  const [userRefInput, setUserRefInput] = useState('')
  const [qrSavedFeedback, setQrSavedFeedback] = useState(false)
  const [receiptCopied, setReceiptCopied] = useState(false)
  const [confirmedReceipt, setConfirmedReceipt] = useState<TngReceiptData | null>(null)
  const wasOpenRef = useRef(false)
  const onPaymentConfirmedRef = useRef(onPaymentConfirmed)

  useEffect(() => {
    onPaymentConfirmedRef.current = onPaymentConfirmed
  }, [onPaymentConfirmed])

  // Re-initialize state strictly when modal transitions from closed -> open
  useEffect(() => {
    if (open && !wasOpenRef.current && request) {
      confirmedCallbackFiredRef.current = false
      setSecondsLeft(EXPIRY_SECONDS)
      setUserRefInput('')
      setQrSavedFeedback(false)
      setReceiptCopied(false)
      setConfirmedReceipt(null)
      dispatch({
        type: 'RESET',
        newReferenceNo: generateTngReferenceNo(),
      })
      dispatch({ type: 'SET_MODE', mode: request.initialMode || 'qr' })
    }
    wasOpenRef.current = open
  }, [open, request])

  const activeAmountRm = request?.amountRm ?? state.amountRm
  const activeTitle = request?.title ?? state.title
  const activeMerchant = request?.merchantName ?? state.merchantName
  const xpReward = request?.xpReward ?? 35

  const qrPayload = useMemo(
    () =>
      buildDuitNowQrPayload({
        merchantName: activeMerchant,
        amountRm: activeAmountRm,
        referenceNo: state.referenceNo,
      }),
    [activeMerchant, activeAmountRm, state.referenceNo]
  )

  // Focus management & Escape dismissal
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => closeBtnRef.current?.focus(), 60)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && state.phase !== 'verifying') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose, state.phase])

  // Live 5-minute dynamic QR expiry timer
  useEffect(() => {
    if (!open) return
    if (state.phase === 'confirmed' || state.phase === 'verifying' || state.phase === 'expired') {
      return
    }
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          dispatch({ type: 'EXPIRE' })
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [open, state.phase])

  // Scanning choreography: smooth scan beam sweep -> reticle lock -> verifying
  useEffect(() => {
    if (!open || state.phase !== 'scanning') return

    const t1 = setTimeout(() => dispatch({ type: 'SCAN_PROGRESS', progress: 44 }), reducedMotion ? 80 : 320)
    const t2 = setTimeout(() => dispatch({ type: 'SCAN_PROGRESS', progress: 78 }), reducedMotion ? 160 : 680)
    const t3 = setTimeout(() => {
      dispatch({ type: 'SCAN_LOCKED' })
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14)
      }
    }, reducedMotion ? 220 : 1020)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [open, state.phase, reducedMotion])

  // After reticle locks on QR, hold briefly for tactile recognition then transition to verifying
  useEffect(() => {
    if (!open || state.phase !== 'scan_locked') return
    const t = setTimeout(() => {
      dispatch({ type: 'START_VERIFY', userReferenceNote: userRefInput })
    }, reducedMotion ? 120 : 520)
    return () => clearTimeout(t)
  }, [open, state.phase, userRefInput, reducedMotion])

  // Verifying choreography: 3 swift check steps -> celebratory confirmed state
  useEffect(() => {
    if (!open || state.phase !== 'verifying') return

    const step1 = setTimeout(() => dispatch({ type: 'SET_VERIFY_STEP', stepIndex: 1 }), reducedMotion ? 80 : 360)
    const step2 = setTimeout(() => dispatch({ type: 'SET_VERIFY_STEP', stepIndex: 2 }), reducedMotion ? 160 : 740)
    const finish = setTimeout(() => {
      dispatch({ type: 'CONFIRM_SUCCESS' })
    }, reducedMotion ? 240 : 1120)

    return () => {
      clearTimeout(step1)
      clearTimeout(step2)
      clearTimeout(finish)
    }
  }, [open, state.phase, reducedMotion])

  // Fire receipt creation, haptics, chime, and parent callback exactly once on confirmation
  useEffect(() => {
    if (!open || state.phase !== 'confirmed' || confirmedCallbackFiredRef.current) return
    confirmedCallbackFiredRef.current = true
    const receipt = createTngReceipt({
      amountRm: activeAmountRm,
      title: activeTitle,
      merchantName: activeMerchant,
      referenceNo: state.referenceNo,
      userReferenceNote: state.userReferenceNote,
      mode: state.mode,
    })
    setConfirmedReceipt(receipt)
    playTngSuccessChime(reducedMotion)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([12, 45, 22])
    }
    onPaymentConfirmedRef.current(receipt)
  }, [
    open,
    state.phase,
    state.referenceNo,
    state.userReferenceNote,
    state.mode,
    activeAmountRm,
    activeTitle,
    activeMerchant,
    reducedMotion,
  ])

  const handleDownloadQr = () => {
    const ok = downloadTngQrPng({
      payload: qrPayload,
      amountRm: activeAmountRm,
      title: activeTitle,
      merchantName: activeMerchant,
      referenceNo: state.referenceNo,
    })
    if (ok) {
      setQrSavedFeedback(true)
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8)
      setTimeout(() => setQrSavedFeedback(false), 2600)
    }
  }

  const handleConfirmDirectPayment = () => {
    dispatch({ type: 'START_VERIFY', userReferenceNote: userRefInput })
  }

  const handleStartLiveScan = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(6)
    dispatch({ type: 'START_SCAN' })
  }

  const handleRegenerateQr = () => {
    setSecondsLeft(EXPIRY_SECONDS)
    dispatch({ type: 'RESET', newReferenceNo: generateTngReferenceNo() })
  }

  const handleCopyReceipt = async () => {
    if (!confirmedReceipt) return
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(formatTngReceiptText(confirmedReceipt))
        setReceiptCopied(true)
        setTimeout(() => setReceiptCopied(false), 2500)
      }
    } catch {
      // Clipboard unavailable
    }
  }

  const isLocked = state.phase === 'verifying'
  const canSwitchMode = state.phase === 'ready' || state.phase === 'scanning' || state.phase === 'scan_locked'

  return (
    <AnimatePresence>
      {open && request && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
          style={{ background: 'var(--qp-modal-backdrop)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.18 }}
          onClick={() => {
            if (!isLocked) onClose()
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tng-qr-modal-title"
            data-testid="tng-qr-modal"
            data-phase={state.phase}
            className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto qp-scroll rounded-t-3xl sm:rounded-3xl shadow-2xl"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-border-strong)',
              color: 'var(--qp-ink)',
              paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            }}
            initial={reducedMotion ? { opacity: 0 } : { y: 42, scale: 0.98, opacity: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { y: 0, scale: 1, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 32, scale: 0.98, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.9 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle Affordance */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-ink-muted)' }} />
            </div>

            {/* Branded TnG / DuitNow Top Bar */}
            <div
              className="px-5 pt-3 pb-3.5 flex items-center justify-between gap-3"
              style={{ borderBottom: '1px solid var(--qp-border)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 font-extrabold text-xs tracking-tight text-white shadow-sm"
                  style={{ background: '#005ABF' }}
                  aria-hidden="true"
                >
                  TnG
                </div>
                <div className="min-w-0">
                  <h2
                    id="tng-qr-modal-title"
                    className="text-sm sm:text-base font-bold leading-tight truncate"
                    style={{ color: 'var(--qp-ink)' }}
                  >
                    Bayaran QR TnG · DuitNow
                  </h2>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                    {activeMerchant}
                  </p>
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                disabled={isLocked}
                onClick={onClose}
                aria-label="Tutup tetingkap bayaran QR TnG"
                className="qp-touch-target rounded-xl disabled:opacity-40 qp-touch"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Mode Segmented Switch (QR Display vs Live Scanner) */}
            {canSwitchMode && (
              <div className="px-5 pt-3.5">
                <div
                  role="tablist"
                  aria-label="Kaedah bayaran QR TnG"
                  className="grid grid-cols-2 gap-1.5 rounded-2xl p-1"
                  style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={state.mode === 'qr'}
                    onClick={() => dispatch({ type: 'SET_MODE', mode: 'qr' })}
                    className="min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                    style={{
                      background: state.mode === 'qr' ? '#005ABF' : 'transparent',
                      color: state.mode === 'qr' ? '#ffffff' : 'var(--qp-ink-secondary)',
                    }}
                  >
                    <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Papar QR TnG</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={state.mode === 'scan'}
                    onClick={() => dispatch({ type: 'SET_MODE', mode: 'scan' })}
                    className="min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                    style={{
                      background: state.mode === 'scan' ? '#005ABF' : 'transparent',
                      color: state.mode === 'scan' ? '#ffffff' : 'var(--qp-ink-secondary)',
                    }}
                  >
                    <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Imbas QR</span>
                  </button>
                </div>
              </div>
            )}

            {/* Animated Stage Body */}
            <div className="px-5 py-3.5 pb-5">
              <AnimatePresence mode="wait">
                {/* ═══════════════════════════════════════════════════════════ */}
                {/* STAGE 1A: DYNAMIC DUITNOW / TNG QR DISPLAY                  */}
                {/* ═══════════════════════════════════════════════════════════ */}
                {state.phase === 'ready' && state.mode === 'qr' && (
                  <motion.div
                    key="stage-qr"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-3"
                  >
                    {/* Summary Amount & Countdown Row */}
                    <div
                      className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                      style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                          {activeTitle}
                        </div>
                        <div className="text-xl sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                          RM{activeAmountRm.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                          Sah selama
                        </div>
                        <div
                          className="text-sm font-bold font-mono tabular-nums"
                          style={{ color: secondsLeft <= 30 ? 'var(--qp-rose)' : 'var(--qp-emerald)' }}
                        >
                          {formatCountdown(secondsLeft)}
                        </div>
                      </div>
                    </div>

                    {/* Dynamic DuitNow QR Card with Ambient Corner Animation */}
                    <div className="relative mx-auto max-w-[248px] rounded-2xl bg-white p-3.5 shadow-md border border-slate-200 overflow-hidden">
                      {/* Dual Brand Ribbon */}
                      <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                        <span style={{ color: '#005ABF' }}>TnG eWallet</span>
                        <span style={{ color: '#ED2E67' }}>DuitNow QR</span>
                      </div>

                      <div className="relative mx-auto w-[184px] h-[184px] flex items-center justify-center">
                        {/* Subtle animated corner focus brackets */}
                        {!reducedMotion && (
                          <motion.div
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-1"
                            animate={{ opacity: [0.45, 0.9, 0.45] }}
                            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            <span className="absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 rounded-tl-md" style={{ borderColor: '#005ABF' }} />
                            <span className="absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 rounded-tr-md" style={{ borderColor: '#ED2E67' }} />
                            <span className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 rounded-bl-md" style={{ borderColor: '#ED2E67' }} />
                            <span className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 rounded-br-md" style={{ borderColor: '#005ABF' }} />
                          </motion.div>
                        )}

                        <TngQrCodeSvg
                          payload={qrPayload}
                          size={176}
                          ariaLabel={`Kod QR DuitNow TnG untuk ${activeTitle} berjumlah RM${activeAmountRm.toFixed(2)}`}
                        />

                        {/* Gentle ambient sheen sweep */}
                        {!reducedMotion && (
                          <motion.div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-1 top-0 h-9 rounded-full"
                            style={{
                              background:
                                'linear-gradient(180deg, rgba(0,90,191,0) 0%, rgba(0,90,191,0.14) 50%, rgba(0,90,191,0) 100%)',
                            }}
                            animate={{ y: [0, 146, 0] }}
                            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                          />
                        )}
                      </div>

                      <div className="mt-2 text-center space-y-0.5">
                        <div className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
                          {state.referenceNo}
                        </div>
                        <div className="text-[11px] text-slate-500 whitespace-nowrap">
                          Imbas guna TnG eWallet, MAE atau OCTO
                        </div>
                      </div>
                    </div>

                    {/* 1-Phone Helper Row: Save QR Image + Open Portal / TnG */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadQr}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                        style={{
                          background: qrSavedFeedback ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                          color: qrSavedFeedback ? 'var(--qp-emerald)' : 'var(--qp-ink)',
                          border: `1px solid ${qrSavedFeedback ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {qrSavedFeedback ? (
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span className="whitespace-nowrap">{qrSavedFeedback ? 'QR Disimpan!' : 'Simpan QR'}</span>
                      </button>

                      {request.officialUrl ? (
                        <a
                          href={request.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                          style={{
                            background: 'var(--qp-surface-elevated)',
                            color: 'var(--qp-ink)',
                            border: '1px solid var(--qp-border)',
                          }}
                        >
                          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="whitespace-nowrap">Portal Rasmi</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStartLiveScan}
                          className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                          style={{
                            background: 'var(--qp-surface-elevated)',
                            color: 'var(--qp-ink)',
                            border: '1px solid var(--qp-border)',
                          }}
                        >
                          <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="whitespace-nowrap">Mod Imbasan</span>
                        </button>
                      )}
                    </div>

                    {/* Optional Transaction Ref Input */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="tng-ref-input"
                        className="block text-xs font-semibold"
                        style={{ color: 'var(--qp-ink-secondary)' }}
                      >
                        No. Rujukan TnG eWallet (pilihan)
                      </label>
                      <input
                        id="tng-ref-input"
                        type="text"
                        maxLength={40}
                        value={userRefInput}
                        onChange={(e) => {
                          setUserRefInput(e.target.value)
                          if (state.errorMessage) {
                            dispatch({ type: 'SET_ERROR', message: null })
                          }
                        }}
                        placeholder="Contoh: TNG2026991823"
                        className="w-full min-w-0 h-11 px-3.5 rounded-xl text-base sm:text-sm font-mono"
                        style={{
                          background: 'var(--qp-canvas)',
                          color: 'var(--qp-ink)',
                          border: `1px solid ${state.errorMessage ? 'var(--qp-rose)' : 'var(--qp-border)'}`,
                        }}
                      />
                      {state.errorMessage && (
                        <p role="alert" className="text-xs font-medium" style={{ color: 'var(--qp-rose)' }}>
                          {state.errorMessage}
                        </p>
                      )}
                    </div>

                    {/* Primary Confirmation CTA */}
                    <button
                      type="button"
                      onClick={handleConfirmDirectPayment}
                      className="w-full min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 text-white shadow-sm qp-touch"
                      style={{ background: '#005ABF' }}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Sahkan Bayaran TnG · RM{activeAmountRm.toFixed(2)}</span>
                    </button>
                  </motion.div>
                )}

                {/* ═══════════════════════════════════════════════════════════ */}
                {/* STAGE 1B: INTERACTIVE TNG QR SCANNER VIEWFINDER             */}
                {/* ═══════════════════════════════════════════════════════════ */}
                {(state.phase === 'ready' || state.phase === 'scanning' || state.phase === 'scan_locked') &&
                  state.mode === 'scan' && (
                    <motion.div
                      key="stage-scan"
                      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4"
                    >
                      {/* Animated Viewfinder Frame */}
                      <div
                        className="relative mx-auto w-full max-w-[264px] aspect-square rounded-3xl overflow-hidden flex items-center justify-center p-5"
                        style={{
                          background: 'var(--qp-canvas)',
                          border: `1px solid ${
                            state.phase === 'scan_locked' ? 'var(--qp-emerald-border)' : 'var(--qp-accent-border)'
                          }`,
                        }}
                      >
                        {/* Subtle QR Preview Inside Viewfinder */}
                        <motion.div
                          className="rounded-xl bg-white p-2.5 shadow-lg"
                          animate={
                            reducedMotion
                              ? undefined
                              : state.phase === 'scan_locked'
                                ? { scale: 1.04, opacity: 1 }
                                : state.phase === 'scanning'
                                  ? { scale: [0.98, 1.01, 0.99], opacity: 0.95 }
                                  : { scale: 0.94, opacity: 0.78 }
                          }
                          transition={{
                            duration: state.phase === 'scanning' ? 0.9 : 0.25,
                            repeat: state.phase === 'scanning' ? Infinity : 0,
                            ease: 'easeInOut',
                          }}
                        >
                          <TngQrCodeSvg payload={qrPayload} size={144} ariaLabel="Pratonton sasaran imbasan QR TnG" />
                        </motion.div>

                        {/* 4 Reactive Corner Reticles */}
                        <motion.div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-4"
                          animate={
                            reducedMotion
                              ? undefined
                              : state.phase === 'scan_locked'
                                ? { scale: 0.88 }
                                : state.phase === 'scanning'
                                  ? { scale: [1, 0.95, 1] }
                                  : { scale: 1 }
                          }
                          transition={{
                            duration: state.phase === 'scan_locked' ? 0.22 : 1.4,
                            repeat: state.phase === 'scanning' ? Infinity : 0,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                        >
                          {[
                            'top-0 left-0 border-t-[3px] border-l-[3px] rounded-tl-xl',
                            'top-0 right-0 border-t-[3px] border-r-[3px] rounded-tr-xl',
                            'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-xl',
                            'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-xl',
                          ].map((cls, i) => (
                            <span
                              key={i}
                              className={`absolute h-7 w-7 transition-colors duration-200 ${cls}`}
                              style={{
                                borderColor:
                                  state.phase === 'scan_locked'
                                    ? '#34d399'
                                    : state.phase === 'scanning'
                                      ? '#60a5fa'
                                      : 'var(--qp-gold)',
                              }}
                            />
                          ))}
                        </motion.div>

                        {/* Animated Laser Scan Beam */}
                        {state.phase === 'scanning' && !reducedMotion && (
                          <motion.div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-5 top-5 h-10"
                            initial={{ y: 0 }}
                            animate={{ y: [0, 184, 0] }}
                            transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            <div
                              className="h-0.5 w-full rounded-full"
                              style={{
                                background: '#38bdf8',
                                boxShadow: '0 0 14px 3px rgba(56, 189, 248, 0.75)',
                              }}
                            />
                            <div
                              className="h-9 w-full"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(56,189,248,0.28) 0%, rgba(56,189,248,0) 100%)',
                              }}
                            />
                          </motion.div>
                        )}

                        {/* Lock-On Emerald Flash Overlay */}
                        <AnimatePresence>
                          {state.phase === 'scan_locked' && (
                            <motion.div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex items-center justify-center"
                              style={{ background: 'rgba(16, 185, 129, 0.18)' }}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18 }}
                            >
                              <motion.div
                                className="h-14 w-14 rounded-full flex items-center justify-center text-white shadow-lg"
                                style={{ background: '#10b981' }}
                                initial={reducedMotion ? { opacity: 0 } : { scale: 0.5, opacity: 0 }}
                                animate={reducedMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                              >
                                <Check className="h-7 w-7 stroke-[2.8]" aria-hidden="true" />
                              </motion.div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Scan Status & Live Progress */}
                      <div className="space-y-2 text-center">
                        <p
                          role="status"
                          aria-live="polite"
                          className="text-xs font-semibold"
                          style={{
                            color:
                              state.phase === 'scan_locked'
                                ? 'var(--qp-emerald)'
                                : state.phase === 'scanning'
                                  ? 'var(--qp-accent)'
                                  : 'var(--qp-ink-secondary)',
                          }}
                        >
                          {state.phase === 'scan_locked'
                            ? `Kod QR TnG dikesan! Mengunci amaun RM${activeAmountRm.toFixed(2)}...`
                            : state.phase === 'scanning'
                              ? `Mengimbas kod DuitNow / TnG QR (${state.scanProgress}%)...`
                              : `Sedia mengimbas QR untuk ${activeTitle} (RM${activeAmountRm.toFixed(2)})`}
                        </p>

                        {(state.phase === 'scanning' || state.phase === 'scan_locked') && (
                          <div
                            className="mx-auto max-w-[220px] h-1.5 rounded-full overflow-hidden"
                            style={{ background: 'var(--qp-surface-elevated)' }}
                            role="progressbar"
                            aria-valuenow={state.scanProgress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label="Kemajuan imbasan QR TnG"
                          >
                            <motion.div
                              className="h-full rounded-full origin-left"
                              style={{
                                background: state.phase === 'scan_locked' ? 'var(--qp-emerald)' : 'var(--qp-accent)',
                              }}
                              initial={{ scaleX: 0.1 }}
                              animate={{ scaleX: Math.max(0.1, state.scanProgress / 100) }}
                              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={state.phase === 'scanning' || state.phase === 'scan_locked'}
                        onClick={handleStartLiveScan}
                        className="w-full min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 text-white disabled:opacity-60 qp-touch"
                        style={{ background: '#005ABF' }}
                      >
                        <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {state.phase === 'scan_locked'
                            ? 'Kod QR Dikesan...'
                            : state.phase === 'scanning'
                              ? 'Sedang Mengimbas QR...'
                              : 'Imbas Kod QR TnG Sekarang'}
                        </span>
                      </button>
                    </motion.div>
                  )}

                {/* ═══════════════════════════════════════════════════════════ */}
                {/* STAGE 2: SMOOTH VERIFYING SEQUENCE                          */}
                {/* ═══════════════════════════════════════════════════════════ */}
                {state.phase === 'verifying' && (
                  <motion.div
                    key="stage-verifying"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="py-6 space-y-6 text-center"
                  >
                    {/* Dual Orbital Verification Ring */}
                    <div className="relative mx-auto h-24 w-24 flex items-center justify-center">
                      <motion.div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-[3px] border-transparent"
                        style={{
                          borderTopColor: '#005ABF',
                          borderRightColor: '#38bdf8',
                        }}
                        animate={reducedMotion ? undefined : { rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      />
                      <motion.div
                        aria-hidden="true"
                        className="absolute inset-2.5 rounded-full border-[3px] border-transparent"
                        style={{
                          borderBottomColor: 'var(--qp-gold)',
                          borderLeftColor: '#ED2E67',
                        }}
                        animate={reducedMotion ? undefined : { rotate: -360 }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                      />
                      <div
                        className="h-12 w-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-md"
                        style={{ background: '#005ABF' }}
                      >
                        TnG
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                        Mengesahkan Bayaran RM{activeAmountRm.toFixed(2)}
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                        Sila tunggu sebentar, jangan tutup skrin ini...
                      </p>
                    </div>

                    {/* 3 Animated Verification Steps */}
                    <ol className="mx-auto max-w-xs space-y-2.5 text-left" aria-live="polite">
                      {TNG_VERIFY_STEPS.map((label, idx) => {
                        const done = idx < state.verifyStepIndex
                        const active = idx === state.verifyStepIndex
                        return (
                          <motion.li
                            key={label}
                            initial={reducedMotion ? undefined : { opacity: 0, x: -6 }}
                            animate={{ opacity: idx <= state.verifyStepIndex ? 1 : 0.45, x: 0 }}
                            transition={{ duration: 0.18 }}
                            className="flex items-center gap-2.5 text-xs font-medium"
                            style={{
                              color: done
                                ? 'var(--qp-emerald)'
                                : active
                                  ? 'var(--qp-ink)'
                                  : 'var(--qp-ink-muted)',
                            }}
                          >
                            <span
                              className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
                              style={{
                                background: done
                                  ? 'var(--qp-emerald-bg)'
                                  : active
                                    ? 'var(--qp-gold-bg)'
                                    : 'var(--qp-surface-elevated)',
                                color: done
                                  ? 'var(--qp-emerald)'
                                  : active
                                    ? 'var(--qp-gold)'
                                    : 'var(--qp-ink-muted)',
                              }}
                            >
                              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                            </span>
                            <span>{label}</span>
                          </motion.li>
                        )
                      })}
                    </ol>
                  </motion.div>
                )}

                {/* ═══════════════════════════════════════════════════════════ */}
                {/* STAGE 3: CELEBRATORY SUCCESS FEEDBACK & DIGITAL RECEIPT     */}
                {/* ═══════════════════════════════════════════════════════════ */}
                {state.phase === 'confirmed' && confirmedReceipt && (
                  <motion.div
                    key="stage-confirmed"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    {/* Animated Checkmark + Concentric Ripple + Refined Particle Burst */}
                    <div className="relative pt-3 pb-1 flex flex-col items-center text-center">
                      <div className="relative h-24 w-24 flex items-center justify-center">
                        {/* Expanding Concentric Ripples */}
                        {!reducedMotion && (
                          <>
                            <motion.span
                              aria-hidden="true"
                              className="absolute inset-1 rounded-full border-2"
                              style={{ borderColor: '#10b981' }}
                              initial={{ scale: 0.7, opacity: 0.75 }}
                              animate={{ scale: 1.75, opacity: 0 }}
                              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                            />
                            <motion.span
                              aria-hidden="true"
                              className="absolute inset-2 rounded-full border-2"
                              style={{ borderColor: 'var(--qp-gold)' }}
                              initial={{ scale: 0.75, opacity: 0.65 }}
                              animate={{ scale: 1.5, opacity: 0 }}
                              transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </>
                        )}

                        {/* 8 Subtle Radial Celebratory Sparks */}
                        {!reducedMotion &&
                          BURST_PARTICLES.map((p, idx) => {
                            const rad = (p.angle * Math.PI) / 180
                            const tx = Math.cos(rad) * p.dist
                            const ty = Math.sin(rad) * p.dist
                            return (
                              <motion.span
                                key={idx}
                                aria-hidden="true"
                                className="absolute rounded-full"
                                style={{
                                  width: p.size,
                                  height: p.size,
                                  background: p.color,
                                }}
                                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                                animate={{
                                  x: [0, tx * 0.85, tx],
                                  y: [0, ty * 0.85, ty],
                                  scale: [0, 1.15, 0],
                                  opacity: [0, 1, 0],
                                }}
                                transition={{
                                  duration: 0.75,
                                  delay: 0.1 + idx * 0.02,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                              />
                            )
                          })}

                        {/* Animated SVG Circle + Draw-In Checkmark */}
                        <motion.div
                          className="relative h-20 w-20 rounded-full flex items-center justify-center shadow-lg"
                          style={{ background: '#10b981' }}
                          initial={reducedMotion ? { opacity: 0 } : { scale: 0.55, opacity: 0 }}
                          animate={reducedMotion ? { opacity: 1 } : { scale: [0.55, 1.08, 1], opacity: 1 }}
                          transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <svg
                            viewBox="0 0 48 48"
                            className="h-11 w-11"
                            fill="none"
                            aria-hidden="true"
                          >
                            <motion.path
                              d="M11 25.5L20 34.5L37.5 16"
                              stroke="#ffffff"
                              strokeWidth="4.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={{ pathLength: reducedMotion ? 1 : 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.38, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </svg>
                        </motion.div>
                      </div>

                      <motion.div
                        initial={reducedMotion ? undefined : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.26, delay: 0.18 }}
                        className="mt-2 space-y-1"
                      >
                        <div
                          role="status"
                          aria-live="polite"
                          className="text-xs font-bold"
                          style={{ color: 'var(--qp-emerald)' }}
                        >
                          Bayaran QR TnG Disahkan · +{xpReward} XP
                        </div>
                        <div
                          className="text-3xl font-extrabold tabular-nums tracking-tight"
                          style={{ color: 'var(--qp-ink)' }}
                        >
                          RM{confirmedReceipt.amountRm.toFixed(2)}
                        </div>
                        <p className="text-xs max-w-xs mx-auto" style={{ color: 'var(--qp-ink-muted)' }}>
                          Alhamdulillah, pengesahan berjaya direkodkan ke dalam Rekod Wakaf anda.
                        </p>
                      </motion.div>
                    </div>

                    {/* Clean Structured Digital Receipt */}
                    <motion.div
                      initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: 0.24 }}
                      className="rounded-2xl p-4 space-y-2.5 text-xs"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        border: '1px solid var(--qp-emerald-border)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span style={{ color: 'var(--qp-ink-muted)' }}>Program</span>
                        <span className="font-semibold text-right" style={{ color: 'var(--qp-ink)' }}>
                          {confirmedReceipt.title}
                        </span>
                      </div>
                      <div
                        className="flex items-start justify-between gap-3 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <span style={{ color: 'var(--qp-ink-muted)' }}>Penerima</span>
                        <span className="font-semibold text-right" style={{ color: 'var(--qp-ink)' }}>
                          {confirmedReceipt.merchantName}
                        </span>
                      </div>
                      <div
                        className="flex items-center justify-between gap-3 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <span style={{ color: 'var(--qp-ink-muted)' }}>Kaedah</span>
                        <span className="font-semibold text-right" style={{ color: 'var(--qp-ink)' }}>
                          {confirmedReceipt.methodLabel}
                        </span>
                      </div>
                      <div
                        className="flex items-center justify-between gap-3 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <span style={{ color: 'var(--qp-ink-muted)' }}>Rujukan</span>
                        <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                          {confirmedReceipt.transactionId}
                        </span>
                      </div>
                      <div
                        className="flex items-center justify-between gap-3 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <span style={{ color: 'var(--qp-ink-muted)' }}>Tarikh &amp; Masa</span>
                        <span className="font-medium tabular-nums" style={{ color: 'var(--qp-ink-secondary)' }}>
                          {confirmedReceipt.paidAtLabel}
                        </span>
                      </div>
                    </motion.div>

                    {/* Receipt Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleCopyReceipt()}
                        className="min-h-[46px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                        style={{
                          background: 'var(--qp-surface-elevated)',
                          color: 'var(--qp-ink)',
                          border: '1px solid var(--qp-border)',
                        }}
                      >
                        {receiptCopied ? (
                          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{receiptCopied ? 'Resit Disalin!' : 'Salin Resit Digital'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 qp-touch"
                        style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                      >
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Selesai &amp; Lihat Rekod</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ═══════════════════════════════════════════════════════════ */}
                {/* STAGE 4: EXPIRED QR RECOVERY                                */}
                {/* ═══════════════════════════════════════════════════════════ */}
                {state.phase === 'expired' && (
                  <motion.div
                    key="stage-expired"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-6 text-center space-y-4"
                  >
                    <div
                      className="mx-auto h-14 w-14 rounded-2xl flex items-center justify-center"
                      style={{ background: 'var(--qp-rose-bg)', color: 'var(--qp-rose)' }}
                    >
                      <QrCode className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                        Tempoh Kod QR Tamat
                      </h3>
                      <p className="text-xs max-w-xs mx-auto" style={{ color: 'var(--qp-ink-muted)' }}>
                        Demi keselamatan transaksi, kod DuitNow QR tamat selepas 5 minit. Jana kod baharu untuk meneruskan bayaran.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRegenerateQr}
                      className="w-full min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 text-white qp-touch"
                      style={{ background: '#005ABF' }}
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>Jana Kod QR TnG Baharu</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
