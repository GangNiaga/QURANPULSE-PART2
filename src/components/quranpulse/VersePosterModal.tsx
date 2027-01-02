'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Download,
  Copy,
  Check,
  Sparkles,
  Image as ImageIcon,
  MessageCircle,
} from 'lucide-react'
import {
  POSTER_ASPECTS,
  POSTER_THEMES,
  renderVersePosterToCanvas,
  exportCanvasToPngBlob,
  buildPosterShareCaption,
  buildWhatsAppShareUrl,
  type PosterAspectRatio,
  type PosterThemeId,
  type PosterFontScale,
} from '@/lib/verse-poster-canvas'
import { SokongBeradab } from './tabs/ibadah/SokongBeradab'

export interface PosterVersePayload {
  arabic: string
  translationMs?: string
  translationEn?: string
  reference: string
  eyebrow?: string
  dedication?: string
}

export interface VersePosterModalProps {
  open: boolean
  payload: PosterVersePayload | null
  onClose: () => void
  onOpenWakaf?: () => void
}

export function VersePosterModal({
  open,
  payload,
  onClose,
  onOpenWakaf,
}: VersePosterModalProps) {
  const [aspect, setAspect] = useState<PosterAspectRatio>('square')
  const [themeId, setThemeId] = useState<PosterThemeId>('obsidian-gold')
  const [fontScale, setFontScale] = useState<PosterFontScale>('md')
  const [showTranslationMs, setShowTranslationMs] = useState(true)
  const [dedication, setDedication] = useState('')
  const [isRendering, setIsRendering] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [copiedCaption, setCopiedCaption] = useState(false)
  const [showSupportCard, setShowSupportCard] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [lastPayloadRef, setLastPayloadRef] = useState<string | null>(null)

  const currentKey = payload ? `${payload.reference}-${payload.dedication || ''}` : null
  if (open && currentKey && currentKey !== lastPayloadRef) {
    setLastPayloadRef(currentKey)
    setDedication(payload?.dedication || '')
    setDownloaded(false)
    setCopiedCaption(false)
    setShowSupportCard(false)
  }

  const renderPreview = useCallback(async () => {
    if (!open || !payload || !canvasRef.current) return
    setIsRendering(true)
    try {
      await renderVersePosterToCanvas(canvasRef.current, {
        arabic: payload.arabic,
        translationMs: payload.translationMs,
        translationEn: payload.translationEn,
        reference: payload.reference,
        eyebrow: payload.eyebrow || 'AYAT AL-QURAN',
        dedication: dedication.trim() || undefined,
        aspect,
        themeId,
        fontScale,
        showTranslationMs,
        showTranslationEn: false,
      })
    } catch {
      // Canvas rendering error handled silently
    } finally {
      setIsRendering(false)
    }
  }, [open, payload, dedication, aspect, themeId, fontScale, showTranslationMs])

  useEffect(() => {
    if (!open || !payload) return
    const timer = setTimeout(() => {
      void renderPreview()
    }, 60)
    return () => clearTimeout(timer)
  }, [open, payload, renderPreview])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!payload) return null

  const shareCaption = buildPosterShareCaption({
    arabic: payload.arabic,
    translationMs: showTranslationMs ? payload.translationMs : undefined,
    reference: payload.reference,
    dedication: dedication.trim() || undefined,
  })
  const whatsappHref = buildWhatsAppShareUrl(shareCaption)

  const handleDownloadPng = async () => {
    if (!canvasRef.current) return
    const blob = await exportCanvasToPngBlob(canvasRef.current)
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const slug = payload.reference
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    link.href = url
    link.download = `quranpulse-poster-${slug || 'ayat'}-${aspect}.png`
    link.click()
    URL.revokeObjectURL(url)
    setDownloaded(true)
    setShowSupportCard(true)
    setTimeout(() => setDownloaded(false), 3000)
  }

  const handleCopyCaption = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareCaption)
        setCopiedCaption(true)
        setShowSupportCard(true)
        setTimeout(() => setCopiedCaption(false), 2500)
      }
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/75" onClick={onClose} />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Studio Poster Ayat 1080p"
            className="relative w-full max-w-3xl rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[92dvh]"
            style={{
              background: 'var(--qp-surface-solid)',
              color: 'var(--qp-ink)',
              border: '1px solid var(--qp-border-strong)',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-ink-muted)' }} />
            </div>

            {/* Header */}
            <div
              className="px-4 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between gap-3 shrink-0"
              style={{ borderBottom: '1px solid var(--qp-border)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                >
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold truncate">
                    Studio Poster 1080p
                  </h3>
                  <p className="text-xs truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                    {payload.reference} · Sedia untuk WhatsApp Status &amp; IG
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Studio Poster"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
                style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)' }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Body: Preview + Controls */}
            <div
              className="p-4 sm:p-5 overflow-y-auto qp-scroll space-y-4"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                {/* Live 1080p Canvas Preview */}
                <div className="md:col-span-6 flex flex-col items-center">
                  <div
                    className="w-full rounded-2xl p-3 flex items-center justify-center relative overflow-hidden"
                    style={{
                      background: 'var(--qp-canvas)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <canvas
                      ref={canvasRef}
                      aria-label={`Pratonton poster ${payload.reference}`}
                      className="w-full h-auto max-h-[380px] object-contain rounded-xl shadow-lg"
                    />
                    {isRendering && (
                      <div
                        className="absolute inset-0 flex items-center justify-center text-xs font-semibold"
                        style={{ background: 'rgba(0,0,0,0.45)', color: '#fff' }}
                      >
                        Menjana 1080p...
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] mt-1.5 text-center" style={{ color: 'var(--qp-ink-muted)' }}>
                    Resolusi penuh {POSTER_ASPECTS[aspect].width}×{POSTER_ASPECTS[aspect].height}px · Bebas iklan
                  </p>
                </div>

                {/* Customization Controls */}
                <div className="md:col-span-6 space-y-3.5">
                  {/* Aspect Ratio */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                      Format Poster
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(POSTER_ASPECTS) as PosterAspectRatio[]).map((key) => {
                        const cfg = POSTER_ASPECTS[key]
                        const active = aspect === key
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setAspect(key)}
                            className="min-h-[44px] px-2 rounded-xl text-xs font-semibold qp-touch"
                            style={{
                              background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                              color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                              border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            {cfg.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Theme Swatches */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                      Tema Warna
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {POSTER_THEMES.map((t) => {
                        const active = themeId === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setThemeId(t.id)}
                            className="min-h-[42px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 qp-touch"
                            style={{
                              background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface-elevated)',
                              color: 'var(--qp-ink)',
                              border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            <span
                              className="h-4 w-4 rounded-full shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${t.bgStart}, ${t.accent})`,
                                border: '1px solid rgba(255,255,255,0.25)',
                              }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{t.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Font Scale + Translation Toggle */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                        Saiz Teks
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(['sm', 'md', 'lg'] as PosterFontScale[]).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            aria-pressed={fontScale === sc}
                            onClick={() => setFontScale(sc)}
                            className="min-h-[40px] rounded-lg text-xs font-bold uppercase qp-touch"
                            style={{
                              background: fontScale === sc ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                              color: fontScale === sc ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                              border: `1px solid ${fontScale === sc ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                            }}
                          >
                            {sc === 'sm' ? 'A-' : sc === 'md' ? 'A' : 'A+'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                        Terjemahan BM
                      </span>
                      <button
                        type="button"
                        aria-pressed={showTranslationMs}
                        onClick={() => setShowTranslationMs(!showTranslationMs)}
                        className="w-full min-h-[40px] rounded-lg text-xs font-semibold qp-touch"
                        style={{
                          background: showTranslationMs ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                          color: showTranslationMs ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)',
                          border: `1px solid ${showTranslationMs ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {showTranslationMs ? 'Dipaparkan' : 'Disembunyi'}
                      </button>
                    </div>
                  </div>

                  {/* Personal Dedication */}
                  <div className="space-y-1">
                    <label
                      htmlFor="poster-dedication-input"
                      className="block text-xs font-bold"
                      style={{ color: 'var(--qp-ink)' }}
                    >
                      Dedikasi / Nama Arwah (Pilihan)
                    </label>
                    <input
                      id="poster-dedication-input"
                      type="text"
                      maxLength={120}
                      value={dedication}
                      onChange={(e) => setDedication(e.target.value)}
                      placeholder="Cth: Al-Fatihah buat Allahyarham Hj. Ahmad"
                      className="w-full min-h-[42px] rounded-xl px-3 text-xs outline-none"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    />
                  </div>

                  {/* Export & Share Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleDownloadPng()}
                      className="w-full min-h-[48px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 qp-touch"
                      style={{
                        background: 'var(--qp-gold-solid)',
                        color: 'var(--qp-gold-ink)',
                      }}
                    >
                      {downloaded ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Poster 1080p Dimuat Turun!</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" aria-hidden="true" />
                          <span>Muat Turun Poster PNG 1080p</span>
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setShowSupportCard(true)}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-white qp-touch"
                        style={{ background: '#15803d' }}
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Kongsi WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleCopyCaption()}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                        style={{
                          background: 'var(--qp-surface-elevated)',
                          color: 'var(--qp-ink)',
                          border: '1px solid var(--qp-border)',
                        }}
                      >
                        {copiedCaption ? (
                          <>
                            <Check className="h-4 w-4" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                            <span>Disalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" aria-hidden="true" />
                            <span>Salin Teks</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {showSupportCard && (
                <SokongBeradab
                  moment="poster"
                  compact
                  onOpenWakaf={
                    onOpenWakaf
                      ? () => {
                          onClose()
                          onOpenWakaf()
                        }
                      : undefined
                  }
                />
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>Dijana 100% dalam peranti anda · Tanpa muat naik server</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
