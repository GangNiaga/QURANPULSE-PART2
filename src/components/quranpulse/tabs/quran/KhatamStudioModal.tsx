'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Heart,
  Loader2,
  Share2,
  Target,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import {
  buildDailySolatKhatamPlan,
  formatHalaqahWhatsAppSummary,
  OFFLINE_SURAH_PACKS,
  summarizeHalaqahCircle,
} from '@/lib/smart-khatam'
import {
  deleteCachedSurah,
  downloadSurahOfflinePack,
  listCachedSurahs,
  type CachedSurahRecord,
} from '@/lib/offline-quran-db'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

const TARGET_DAY_OPTIONS = [15, 30, 60, 90]

export function KhatamStudioModal() {
  const store = useQuranPulseStore(
    useShallow((s) => ({
      panel: s.khatamStudioPanel,
      openKhatamStudio: s.openKhatamStudio,
      closeKhatamStudio: s.closeKhatamStudio,
      khatamPages: s.khatamPages,
      khatamTargetDays: s.khatamTargetDays,
      setKhatamTargetDays: s.setKhatamTargetDays,
      markPageRead: s.markPageRead,
      menstruationPause: s.menstruationPause,
      setMenstruationPause: s.setMenstruationPause,
      quranReciter: s.quranReciter,
      halaqahCircle: s.halaqahCircle,
      createOrResetHalaqah: s.createOrResetHalaqah,
      claimHalaqahJuzForMember: s.claimHalaqahJuzForMember,
      toggleHalaqahJuzDone: s.toggleHalaqahJuzDone,
      userName: s.userName,
      addXp: s.addXp,
      jumpToQuranAyah: s.jumpToQuranAyah,
    }))
  )

  // Offline packs state
  const [cachedMap, setCachedMap] = useState<Record<number, CachedSurahRecord>>({})
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [downloadProgress, setDownloadProgress] = useState<number>(0)
  const [includeAudio, setIncludeAudio] = useState(false)
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null)

  // Halaqah state
  const [circleNameInput, setCircleNameInput] = useState('Tadarus Keluarga & Surau')
  const [memberNameInput, setMemberNameInput] = useState(store.userName || 'Saya')
  const [copiedReport, setCopiedReport] = useState(false)

  const plan = useMemo(
    () =>
      buildDailySolatKhatamPlan({
        khatamPages: store.khatamPages,
        khatamTargetDays: store.khatamTargetDays,
        menstruationPause: store.menstruationPause,
      }),
    [store.khatamPages, store.khatamTargetDays, store.menstruationPause]
  )

  useEffect(() => {
    if (!store.panel) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.closeKhatamStudio()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [store])

  useEffect(() => {
    if (store.panel !== 'offline') return
    void listCachedSurahs().then((rows) => {
      const map: Record<number, CachedSurahRecord> = {}
      for (const row of rows) map[row.surahId] = row
      setCachedMap(map)
    })
  }, [store.panel])

  const handleCompleteSlot = (pages: number[]) => {
    if (pages.length === 0) return
    for (const p of pages) {
      store.markPageRead(p)
    }
    store.addXp(pages.length * 10)
  }

  const handleDownloadPack = async (surahId: number, title: string) => {
    setDownloadingId(surahId)
    setDownloadProgress(5)
    setOfflineNotice(null)
    try {
      const res = await downloadSurahOfflinePack(surahId, {
        includeAudio,
        reciter: store.quranReciter,
        onProgress: setDownloadProgress,
      })
      const rows = await listCachedSurahs()
      const map: Record<number, CachedSurahRecord> = {}
      for (const row of rows) map[row.surahId] = row
      setCachedMap(map)
      setOfflineNotice(
        `${title} berjaya disimpan offline (${res.verseCount} ayat${res.audioCached > 0 ? ` + ${res.audioCached} audio Qari` : ''}).`
      )
    } catch {
      setOfflineNotice(`Gagal memuat turun ${title}. Sila semak sambungan internet anda.`)
    } finally {
      setDownloadingId(null)
      setDownloadProgress(0)
    }
  }

  const handleDeletePack = async (surahId: number) => {
    await deleteCachedSurah(surahId)
    setCachedMap((prev) => {
      const next = { ...prev }
      delete next[surahId]
      return next
    })
  }

  const activeCircle = store.halaqahCircle
  const halaqahStats = useMemo(
    () => (activeCircle ? summarizeHalaqahCircle(activeCircle) : null),
    [activeCircle]
  )

  const handleCopyWhatsApp = async () => {
    if (!activeCircle) return
    const text = formatHalaqahWhatsAppSummary(activeCircle)
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text)
      }
      setCopiedReport(true)
      window.setTimeout(() => setCopiedReport(false), 2500)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <AnimatePresence>
      {store.panel && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm"
          style={{ background: 'var(--qp-modal-backdrop)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={store.closeKhatamStudio}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="khatam-studio-title"
            data-testid="khatam-studio-modal"
            className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88dvh]"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-border-strong)',
              color: 'var(--qp-ink)',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full opacity-35" style={{ background: 'var(--qp-ink-muted)' }} />
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between gap-2 px-4 py-3 sm:py-3.5 shrink-0"
              style={{ borderBottom: '1px solid var(--qp-border)' }}
            >
              <div className="min-w-0">
                <h2 id="khatam-studio-title" className="text-sm sm:text-base font-bold truncate" style={{ color: 'var(--qp-gold)' }}>
                  Studio Khatam, Offline &amp; Halaqah 30 Juz
                </h2>
                <p className="text-[11px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                  Rancang bacaan 5 waktu solat, simpan Surah Lazim offline, atau tadarus bersama keluarga.
                </p>
              </div>
              <button
                type="button"
                onClick={store.closeKhatamStudio}
                aria-label="Tutup Studio Khatam"
                className="qp-touch-target rounded-xl shrink-0"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* 3 Sub-Tabs */}
            <div
              className="grid grid-cols-3 gap-1.5 px-4 py-2.5 shrink-0"
              style={{ background: 'var(--qp-canvas-subtle)', borderBottom: '1px solid var(--qp-border)' }}
              role="tablist"
            >
              {(
                [
                  { id: 'solat', label: 'Jadual Solat', icon: Target },
                  { id: 'offline', label: 'Pek Offline', icon: WifiOff },
                  { id: 'halaqah', label: 'Halaqah 30 Juz', icon: Users },
                ] as const
              ).map((tab) => {
                const active = store.panel === tab.id
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`khatam-tab-${tab.id}`}
                    onClick={() => store.openKhatamStudio(tab.id)}
                    className="min-h-[42px] rounded-xl px-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors qp-touch"
                    style={{
                      background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                      color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                      border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                    }}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Scrollable Body */}
            <div
              className="flex-1 overflow-y-auto p-4 space-y-4 qp-scroll"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              {/* TAB 1: SMART KHATAM BY 5 DAILY PRAYERS */}
              {store.panel === 'solat' && (
                <>
                  <div
                    className="rounded-2xl p-4 space-y-3"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                          Kemajuan Keseluruhan: {plan.pagesReadCount} / {plan.totalPages} muka surat ({plan.percent}%)
                        </div>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                          Baki {plan.remainingPages} muka · Sasaran {plan.pagesPerDay} muka/hari ({plan.targetDays} hari)
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {TARGET_DAY_OPTIONS.map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() => store.setKhatamTargetDays(days)}
                            className="min-h-[40px] min-w-[44px] px-2.5 rounded-xl text-xs font-bold qp-touch"
                            style={{
                              background: store.khatamTargetDays === days ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                              color: store.khatamTargetDays === days ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                              border: '1px solid var(--qp-border)',
                            }}
                          >
                            {days}h
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(plan.percent, plan.pagesReadCount > 0 ? 2 : 0)}%`,
                          background: 'linear-gradient(90deg, var(--qp-accent-strong), var(--qp-gold-solid))',
                        }}
                      />
                    </div>

                    {/* Mod Uzur Auto-Pause Switch */}
                    <div
                      className="flex items-center justify-between gap-2 pt-2.5"
                      style={{ borderTop: '1px solid var(--qp-border)' }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Heart className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-rose)' }} aria-hidden="true" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">Mod Uzur / Jeda Sementara</div>
                          <div className="text-[11px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                            Hentikan tekanan sasaran harian tanpa hilangkan rekod Khatam anda.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={store.menstruationPause}
                        onClick={() => store.setMenstruationPause(!store.menstruationPause)}
                        className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold shrink-0 qp-touch"
                        style={{
                          background: store.menstruationPause ? 'var(--qp-rose-bg)' : 'var(--qp-surface)',
                          color: store.menstruationPause ? 'var(--qp-rose)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${store.menstruationPause ? 'var(--qp-rose-border)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {store.menstruationPause ? 'Dijeda' : 'Aktif'}
                      </button>
                    </div>
                  </div>

                  {plan.pausedForUzur && (
                    <div
                      className="rounded-xl p-3 text-xs"
                      style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)', color: 'var(--qp-rose)' }}
                    >
                      Mod Uzur sedang aktif — sasaran harian dijeda dengan lembut. Anda masih boleh mendengar bacaan audio Qari atau zikir.
                    </div>
                  )}

                  {/* 5 Solat Slots */}
                  <div className="space-y-2">
                    {plan.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-3.5"
                        style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                              {slot.label}
                            </span>
                            <span className="text-[10.5px]" style={{ color: 'var(--qp-ink-muted)' }}>
                              · {slot.timeHint}
                            </span>
                          </div>
                          <div className="text-xs mt-0.5 tabular-nums font-semibold" style={{ color: 'var(--qp-gold)' }}>
                            {slot.pages.length > 0
                              ? `Muka surat ${slot.startPage}${slot.endPage !== slot.startPage ? ` – ${slot.endPage}` : ''} (${slot.pages.length} muka)`
                              : 'Semua muka telah diselesaikan'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              store.closeKhatamStudio()
                              store.jumpToQuranAyah(1, 1)
                            }}
                            className="min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 qp-touch"
                            style={{
                              background: 'var(--qp-accent-bg)',
                              color: 'var(--qp-accent)',
                              border: '1px solid var(--qp-accent-border)',
                            }}
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Baca</span>
                          </button>
                          <button
                            type="button"
                            disabled={slot.pages.length === 0}
                            data-testid={`khatam-slot-done-${slot.id}`}
                            onClick={() => handleCompleteSlot(slot.pages)}
                            className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 qp-touch"
                            style={{
                              background: 'var(--qp-gold-solid)',
                              color: 'var(--qp-gold-ink)',
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tanda Selesai</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* TAB 2: OFFLINE SURAH & AUDIO PACKS */}
              {store.panel === 'offline' && (
                <>
                  <div
                    className="rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold">Sertakan Audio Qari Offline (30 ayat awal)</div>
                      <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                        Sesuai untuk penerbangan, kereta api, atau kawasan liputan lemah.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={includeAudio}
                      onClick={() => setIncludeAudio((v) => !v)}
                      className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold qp-touch"
                      style={{
                        background: includeAudio ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                        color: includeAudio ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {includeAudio ? 'Teks + Audio' : 'Teks Sahaja'}
                    </button>
                  </div>

                  {offlineNotice && (
                    <div
                      role="status"
                      className="rounded-xl p-3 text-xs font-medium"
                      style={{
                        background: 'var(--qp-emerald-bg)',
                        border: '1px solid var(--qp-emerald-border)',
                        color: 'var(--qp-emerald)',
                      }}
                    >
                      {offlineNotice}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {OFFLINE_SURAH_PACKS.map((pack) => {
                      const cached = cachedMap[pack.surahId]
                      const isDownloading = downloadingId === pack.surahId
                      return (
                        <div
                          key={pack.surahId}
                          className="rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                          style={{
                            background: 'var(--qp-surface)',
                            border: `1px solid ${cached ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                                  {pack.surahId}. {pack.title}
                                </span>
                                <span
                                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                                  style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                                >
                                  {pack.tag}
                                </span>
                              </div>
                              <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                                {pack.versesCount} ayat · ~{pack.estimatedKb} KB
                              </div>
                            </div>
                            <span className="font-arabic text-lg shrink-0" style={{ color: 'var(--qp-gold)' }} lang="ar">
                              {pack.arabic}
                            </span>
                          </div>

                          {isDownloading ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--qp-gold)' }}>
                                <span className="inline-flex items-center gap-1">
                                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Memuat turun...
                                </span>
                                <span className="tabular-nums font-bold">{downloadProgress}%</span>
                              </div>
                              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${downloadProgress}%`, background: 'var(--qp-gold-solid)' }}
                                />
                              </div>
                            </div>
                          ) : cached ? (
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  store.closeKhatamStudio()
                                  store.jumpToQuranAyah(pack.surahId, 1)
                                }}
                                className="flex-1 min-h-[42px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 qp-touch"
                                style={{
                                  background: 'var(--qp-emerald-bg)',
                                  color: 'var(--qp-emerald)',
                                  border: '1px solid var(--qp-emerald-border)',
                                }}
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Baca Offline{cached.audioDownloaded ? ' + Audio' : ''}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeletePack(pack.surahId)}
                                aria-label={`Padam simpanan offline ${pack.title}`}
                                className="min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center qp-touch"
                                style={{ background: 'var(--qp-rose-bg)', color: 'var(--qp-rose)' }}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid={`offline-download-${pack.surahId}`}
                              disabled={downloadingId !== null}
                              onClick={() => void handleDownloadPack(pack.surahId, pack.title)}
                              className="w-full min-h-[42px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 qp-touch"
                              style={{
                                background: 'var(--qp-accent-bg)',
                                color: 'var(--qp-accent)',
                                border: '1px solid var(--qp-accent-border)',
                              }}
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Muat Turun Offline</span>
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}

              {/* TAB 3: HALAQAH 30-JUZ PRIVATE FAMILY / SURAU CIRCLE */}
              {store.panel === 'halaqah' && (
                <>
                  {!activeCircle ? (
                    <div
                      className="rounded-2xl p-4 space-y-3"
                      style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                    >
                      <div className="text-sm font-bold" style={{ color: 'var(--qp-gold)' }}>
                        Cipta Kumpulan Tadarus 30 Juz
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                        Bina bulatan khatam keluarga, rakan pejabat, atau surau. Tempah Juz 1–30 dan salin laporan kemas kini terus ke grup WhatsApp anda.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={circleNameInput}
                          onChange={(e) => setCircleNameInput(e.target.value)}
                          placeholder="Nama kumpulan (cth: Tadarus Keluarga Haji Ahmad)"
                          className="flex-1 min-h-[44px] rounded-xl px-3 text-xs"
                          style={{
                            background: 'var(--qp-surface)',
                            border: '1px solid var(--qp-border)',
                            color: 'var(--qp-ink)',
                          }}
                        />
                        <button
                          type="button"
                          data-testid="halaqah-create-btn"
                          onClick={() => store.createOrResetHalaqah(circleNameInput)}
                          className="min-h-[44px] px-4 rounded-xl text-xs font-bold shrink-0 qp-touch"
                          style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                        >
                          Mula Halaqah 30 Juz
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className="rounded-2xl p-4 space-y-3"
                        style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-gold-border)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                              {activeCircle.name}
                            </div>
                            <div className="text-[11px] font-mono" style={{ color: 'var(--qp-gold)' }}>
                              Kod Kumpulan: {activeCircle.inviteCode} · {halaqahStats?.completedCount || 0}/30 Selesai · {halaqahStats?.claimedCount || 0}/30 Ditempah
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid="halaqah-copy-whatsapp"
                            onClick={() => void handleCopyWhatsApp()}
                            className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                            style={{
                              background: copiedReport ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-solid)',
                              color: copiedReport ? 'var(--qp-emerald)' : 'var(--qp-gold-ink)',
                            }}
                          >
                            {copiedReport ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Disalin ke Papan Keratan!</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salin Laporan WhatsApp</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor="halaqah-member-name" className="text-xs font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>
                            Nama Penempah:
                          </label>
                          <input
                            id="halaqah-member-name"
                            type="text"
                            value={memberNameInput}
                            onChange={(e) => setMemberNameInput(e.target.value)}
                            className="min-h-[38px] flex-1 min-w-[140px] rounded-xl px-3 text-xs"
                            style={{
                              background: 'var(--qp-surface)',
                              border: '1px solid var(--qp-border)',
                              color: 'var(--qp-ink)',
                            }}
                          />
                        </div>
                      </div>

                      {/* 30-Juz Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                        {Array.from({ length: 30 }, (_, idx) => idx + 1).map((juz) => {
                          const claim = activeCircle.claims[juz]
                          return (
                            <div
                              key={juz}
                              className="rounded-xl p-2.5 flex flex-col justify-between gap-1.5"
                              style={{
                                background: claim?.completed
                                  ? 'var(--qp-emerald-bg)'
                                  : claim
                                    ? 'var(--qp-gold-bg)'
                                    : 'var(--qp-surface)',
                                border: `1px solid ${
                                  claim?.completed
                                    ? 'var(--qp-emerald-border)'
                                    : claim
                                      ? 'var(--qp-gold-border)'
                                      : 'var(--qp-border)'
                                }`,
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold tabular-nums">Juz {juz}</span>
                                {claim?.completed && (
                                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                                )}
                              </div>
                              <div className="text-[10.5px] truncate" style={{ color: 'var(--qp-ink-secondary)' }}>
                                {claim ? claim.memberName : 'Kosong'}
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  data-testid={`halaqah-claim-${juz}`}
                                  onClick={() => store.claimHalaqahJuzForMember(juz, memberNameInput || 'Saya')}
                                  className="flex-1 min-h-[40px] rounded-xl text-[11px] font-bold qp-touch"
                                  style={{
                                    background: 'var(--qp-surface-solid)',
                                    color: 'var(--qp-ink)',
                                    border: '1px solid var(--qp-border)',
                                  }}
                                >
                                  {claim ? 'Tukar' : 'Tempah'}
                                </button>
                                {claim && (
                                  <button
                                    type="button"
                                    data-testid={`halaqah-done-${juz}`}
                                    onClick={() => store.toggleHalaqahJuzDone(juz, memberNameInput || 'Saya')}
                                    className="min-h-[40px] px-2.5 rounded-xl text-[11px] font-bold qp-touch"
                                    style={{
                                      background: claim.completed ? 'var(--qp-emerald)' : 'var(--qp-gold-solid)',
                                      color: claim.completed ? 'var(--qp-emerald-ink)' : 'var(--qp-gold-ink)',
                                    }}
                                  >
                                    {claim.completed ? 'Batal' : 'Siap'}
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => store.createOrResetHalaqah(circleNameInput)}
                          className="min-h-[40px] px-2 text-xs font-semibold underline inline-flex items-center gap-1.5 qp-touch"
                          style={{ color: 'var(--qp-ink-muted)' }}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Mula Kumpulan Baharu (Reset 30 Juz)
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
