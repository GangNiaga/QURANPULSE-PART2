'use client'

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  ClipboardCheck,
  CheckCircle2,
  RotateCcw,
  Award,
  Trash2,
  Share2,
  Copy,
  Check,
} from 'lucide-react'
import {
  IQRA_BOOK_THEMES,
  getIqraBookTheme,
  buildWhatsAppTasmikReport,
  buildWhatsAppTasmikUrl,
  type IqraProgressRecord,
  type IqraProgressStatus,
} from '@/lib/iqra-book-data'

interface IqraProgressCardModalProps {
  open: boolean
  initialBook: number
  initialPage: number
  initialStuckCount?: number
  activeProfileId: string
  activeProfileName: string
  records: IqraProgressRecord[]
  onClose: () => void
  onAddRecord: (input: {
    profileId: string
    profileName: string
    book: number
    page: number
    status: IqraProgressStatus
    stuckCount: number
    note: string
  }) => void
  onDeleteRecord: (id: string) => void
}

const STATUS_META: Record<
  IqraProgressStatus,
  { label: string; shortLabel: string; color: string; bg: string; border: string }
> = {
  lancar: {
    label: 'Lancar · Naik Muka',
    shortLabel: 'Lancar',
    color: 'var(--qp-emerald)',
    bg: 'var(--qp-emerald-bg)',
    border: 'var(--qp-emerald-border)',
  },
  ulang: {
    label: 'Perlu Ulang',
    shortLabel: 'Ulang',
    color: 'var(--qp-terracotta)',
    bg: 'var(--qp-terracotta-bg)',
    border: 'var(--qp-terracotta-border)',
  },
  'lulus-ebta': {
    label: 'Lulus Evaluasi (EBTA)',
    shortLabel: 'Lulus EBTA',
    color: 'var(--qp-gold)',
    bg: 'var(--qp-gold-bg)',
    border: 'var(--qp-gold-border)',
  },
}

export function IqraProgressCardModal({
  open,
  initialBook,
  initialPage,
  initialStuckCount = 0,
  activeProfileId,
  activeProfileName,
  records,
  onClose,
  onAddRecord,
  onDeleteRecord,
}: IqraProgressCardModalProps) {
  const [book, setBook] = useState(initialBook)
  const [page, setPage] = useState(initialPage)
  const [status, setStatus] = useState<IqraProgressStatus>('lancar')
  const [note, setNote] = useState('')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [copiedReport, setCopiedReport] = useState(false)

  // Sync defaults whenever modal opens
  const [lastOpenState, setLastOpenState] = useState(false)
  if (open !== lastOpenState) {
    setLastOpenState(open)
    if (open) {
      setBook(initialBook)
      setPage(initialPage)
      setStatus(initialStuckCount > 0 ? 'ulang' : 'lancar')
      setNote('')
      setSavedNotice(null)
      setCopiedReport(false)
    }
  }

  const profileRecords = useMemo(
    () => records.filter((r) => r.profileId === activeProfileId),
    [records, activeProfileId]
  )

  const tasmikInput = useMemo(
    () => ({
      profileName: activeProfileName,
      currentBook: book,
      currentPage: page,
      records: profileRecords,
    }),
    [activeProfileName, book, page, profileRecords]
  )

  const whatsAppUrl = useMemo(
    () => buildWhatsAppTasmikUrl(tasmikInput),
    [tasmikInput]
  )

  const handleCopyReport = async () => {
    const text = buildWhatsAppTasmikReport(tasmikInput)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedReport(true)
      setTimeout(() => setCopiedReport(false), 2400)
    } catch {
      setSavedNotice('Sila guna butang Kongsi WhatsApp untuk menghantar laporan.')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onAddRecord({
      profileId: activeProfileId,
      profileName: activeProfileName,
      book,
      page,
      status,
      stuckCount: initialStuckCount,
      note: note.trim(),
    })
    setNote('')
    setSavedNotice(
      status === 'lancar'
        ? `Direkod Lancar untuk Iqra' ${book} ms ${page}.`
        : status === 'lulus-ebta'
          ? `Tahniah! Lulus EBTA Iqra' ${book} direkodkan.`
          : `Direkod Perlu Ulang untuk Iqra' ${book} ms ${page}.`
    )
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
          <div
            className="absolute inset-0"
            style={{ background: 'var(--qp-modal-backdrop)' }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Kad Rekod Kemajuan Iqra"
            className="relative w-full max-w-xl rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[88dvh] shadow-2xl"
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
            {/* Harmonized Malaysian Kad Kemajuan Header */}
            <div
              className="px-4 pt-2.5 pb-3.5 sm:py-3.5 shrink-0"
              style={{
                background: 'var(--qp-gold-solid)',
                color: 'var(--qp-gold-ink)',
              }}
            >
              <div className="flex justify-center pb-2 sm:hidden" aria-hidden="true">
                <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-gold-ink)' }} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(0,0,0,0.12)' }}
                  >
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">
                      Kad Rekod Kemajuan Bacaan Iqra&apos;
                    </h3>
                    <p className="text-[11px] opacity-85 truncate">
                      Pelajar: {activeProfileName} · Semakan Guru / Ibu Bapa
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup Kad Rekod Kemajuan"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
                  style={{ background: 'rgba(0,0,0,0.12)', color: 'var(--qp-gold-ink)' }}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div
              className="p-4 sm:p-5 overflow-y-auto space-y-4 qp-scroll"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              {/* Quick Stamp Form */}
              <form
                onSubmit={handleSubmit}
                className="rounded-xl p-3.5 space-y-3"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="kad-book"
                      className="block text-[11px] font-bold mb-1"
                      style={{ color: 'var(--qp-ink-secondary)' }}
                    >
                      Buku Iqra&apos;
                    </label>
                    <select
                      id="kad-book"
                      value={book}
                      onChange={(e) => setBook(Number(e.target.value))}
                      className="w-full min-h-[42px] rounded-xl px-3 text-xs font-semibold outline-none"
                      style={{
                        background: 'var(--qp-canvas)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {IQRA_BOOK_THEMES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.colorNameMs})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="kad-page"
                      className="block text-[11px] font-bold mb-1"
                      style={{ color: 'var(--qp-ink-secondary)' }}
                    >
                      Muka Surat (1–32)
                    </label>
                    <input
                      id="kad-page"
                      type="number"
                      min={1}
                      max={32}
                      value={page}
                      onChange={(e) =>
                        setPage(Math.max(1, Math.min(32, Number(e.target.value) || 1)))
                      }
                      className="w-full min-h-[42px] rounded-xl px-3 text-xs font-semibold tabular-nums outline-none"
                      style={{
                        background: 'var(--qp-canvas)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    />
                  </div>
                </div>

                {/* Status Selector */}
                <div>
                  <span
                    className="block text-[11px] font-bold mb-1.5"
                    style={{ color: 'var(--qp-ink-secondary)' }}
                  >
                    Keputusan Bacaan
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['lancar', 'ulang', 'lulus-ebta'] as IqraProgressStatus[]).map(
                      (st) => {
                        const active = status === st
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatus(st)}
                            className="min-h-[42px] px-2 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                            style={{
                              background: active ? STATUS_META[st].bg : 'var(--qp-canvas)',
                              color: active ? STATUS_META[st].color : 'var(--qp-ink-secondary)',
                              border: `1.5px solid ${active ? STATUS_META[st].border : 'var(--qp-border)'}`,
                            }}
                          >
                            {st === 'lancar' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                            {st === 'ulang' && <RotateCcw className="h-3.5 w-3.5 shrink-0" />}
                            {st === 'lulus-ebta' && <Award className="h-3.5 w-3.5 shrink-0" />}
                            <span className="truncate">{STATUS_META[st].shortLabel}</span>
                          </button>
                        )
                      }
                    )}
                  </div>
                </div>

                {/* Optional Teacher/Parent Note */}
                <div>
                  <label
                    htmlFor="kad-note"
                    className="block text-[11px] font-bold mb-1"
                    style={{ color: 'var(--qp-ink-secondary)' }}
                  >
                    Catatan Guru / Ibu Bapa (Pilihan)
                  </label>
                  <input
                    id="kad-note"
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Cth: Bacaan lancar, cuma ulang huruf ثَ dan ذَ"
                    className="w-full min-h-[42px] rounded-xl px-3 text-xs outline-none"
                    style={{
                      background: 'var(--qp-canvas)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl text-xs font-bold transition-transform active:scale-[0.98]"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  Simpan Rekod ke Kad Kemajuan
                </button>

                {savedNotice && (
                  <p
                    className="text-xs font-semibold text-center"
                    style={{ color: 'var(--qp-emerald)' }}
                  >
                    {savedNotice}
                  </p>
                )}
              </form>

              {/* 1-Click WhatsApp Tasmik Report Export for Ustaz/Ustazah & Parents */}
              <div
                className="rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                style={{
                  background: 'var(--qp-emerald-bg)',
                  border: '1px solid var(--qp-emerald-border)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold" style={{ color: 'var(--qp-emerald)' }}>
                    Laporan Tasmik untuk Ustaz / Ibu Bapa
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Kongsi rekod Iqra&apos; {book} Ms {page} ({activeProfileName}) terus ke WhatsApp.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    style={{
                      background: 'var(--qp-surface-solid)',
                      color: 'var(--qp-emerald)',
                      border: '1px solid var(--qp-emerald-border)',
                    }}
                  >
                    {copiedReport ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Salin
                      </>
                    )}
                  </button>
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-[0.98]"
                    style={{ background: 'var(--qp-emerald)', color: 'var(--qp-emerald-ink)' }}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Kongsi WhatsApp
                  </a>
                </div>
              </div>

              {/* Traditional Printed Progress Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Rekod Bacaan ({profileRecords.length})
                  </h4>
                  <span className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Disimpan automatik ke akaun
                  </span>
                </div>

                {profileRecords.length === 0 ? (
                  <div
                    className="rounded-xl p-5 text-center text-xs"
                    style={{
                      background: 'var(--qp-canvas)',
                      border: '1px dashed var(--qp-border-strong)',
                      color: 'var(--qp-ink-muted)',
                    }}
                  >
                    Belum ada rekod untuk {activeProfileName}. Catat bacaan pertama di atas seperti kad di belakang Buku Iqra&apos;.
                  </div>
                ) : (
                  <div
                    className="rounded-xl overflow-hidden"
                    style={{ background: 'var(--qp-canvas)', border: '1px solid var(--qp-border)' }}
                  >
                    <div
                      className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-bold"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        color: 'var(--qp-ink-secondary)',
                        borderBottom: '1px solid var(--qp-border)',
                      }}
                    >
                      <span className="col-span-3">Tarikh</span>
                      <span className="col-span-3">Jilid / Ms</span>
                      <span className="col-span-5">Status & Catatan</span>
                      <span className="col-span-1 text-right">Padam</span>
                    </div>

                    <div className="divide-y" style={{ borderColor: 'var(--qp-border)' }}>
                      {profileRecords.map((rec) => {
                        const bTheme = getIqraBookTheme(rec.book)
                        const stMeta = STATUS_META[rec.status]
                        return (
                          <div
                            key={rec.id}
                            className="grid grid-cols-12 gap-2 px-3 py-2.5 items-start text-xs"
                          >
                            <div
                              className="col-span-3 text-[11px] tabular-nums"
                              style={{ color: 'var(--qp-ink-muted)' }}
                            >
                              {rec.date}
                            </div>
                            <div className="col-span-3 font-bold tabular-nums">
                              <span style={{ color: bTheme.coverHex }}>
                                {bTheme.title}
                              </span>
                              <div className="text-[11px] font-medium" style={{ color: 'var(--qp-ink-secondary)' }}>
                                Ms {rec.page}
                              </div>
                            </div>
                            <div className="col-span-5 min-w-0">
                              <div
                                className="font-bold text-[11px]"
                                style={{ color: stMeta.color }}
                              >
                                {stMeta.label}
                              </div>
                              {rec.note && (
                                <p
                                  className="text-[11px] mt-0.5 leading-snug break-words"
                                  style={{ color: 'var(--qp-ink-secondary)' }}
                                >
                                  {rec.note}
                                </p>
                              )}
                              {rec.stuckCount > 0 && (
                                <p className="text-[10px] mt-0.5" style={{ color: 'var(--qp-terracotta)' }}>
                                  {rec.stuckCount} petak tersangkut
                                </p>
                              )}
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => onDeleteRecord(rec.id)}
                                aria-label={`Padam rekod Iqra ${rec.book} muka ${rec.page}`}
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center qp-touch"
                                style={{ color: 'var(--qp-rose)' }}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
