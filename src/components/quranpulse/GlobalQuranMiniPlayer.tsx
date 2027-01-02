'use client'

import { AnimatePresence, motion } from 'framer-motion'
import {
  Loader2,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { SURAH_LIST } from '@/lib/quran-data'
import { computeProgressRatio } from '@/lib/audio-waveform'
import {
  formatSleepTimerRemaining,
  getReciterMeta,
} from '@/lib/quran-reader-controls'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useGlobalQuranAudio } from './QuranAudioProvider'
import { AudioWaveform } from './AudioWaveform'

export function GlobalQuranMiniPlayer() {
  const audio = useGlobalQuranAudio()
  const { activeTab, isQuranReaderOpen, jumpToQuranAyah } = useQuranPulseStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      isQuranReaderOpen: s.isQuranReaderOpen,
      jumpToQuranAyah: s.jumpToQuranAyah,
    }))
  )

  // Defer to the full reader bar when already inside the active Surah Reader
  const shouldShowMini = audio.active && !(activeTab === 'quran' && isQuranReaderOpen)
  const surahMeta = SURAH_LIST.find((s) => s.id === audio.surahId)
  const reciterMeta = getReciterMeta(audio.reciter)
  const progressPct = Math.round(computeProgressRatio(audio.currentTime, audio.duration) * 100)
  const sleepBadge = formatSleepTimerRemaining(audio.sleepRemainingSec)

  return (
    <AnimatePresence>
      {shouldShowMini && (
        <motion.div
          key="global-quran-mini-player"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-2.5 right-2.5 z-40 lg:bottom-4 lg:left-[280px] lg:right-6 pointer-events-none"
        >
          <section
            aria-label="Pemain mini audio Al-Quran berterusan"
            data-testid="global-quran-mini-player"
            className="pointer-events-auto relative max-w-2xl mx-auto rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--qp-surface-solid)',
              border: '1px solid var(--qp-gold-border)',
            }}
          >
            {/* Subtle top hairline progress bar */}
            <div
              aria-hidden="true"
              className="h-[2.5px] w-full"
              style={{ background: 'var(--qp-surface-elevated)' }}
            >
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${progressPct}%`,
                  background: 'var(--qp-gold-solid)',
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 px-2.5 py-2">
              {/* Clickable Surah/Ayah metadata jumps straight back to the playing ayah */}
              <button
                type="button"
                onClick={() => jumpToQuranAyah(audio.surahId, audio.ayahNumber)}
                aria-label={`Buka Surah ${surahMeta?.nameMs || audio.surahId} Ayat ${audio.ayahNumber} dalam pembaca Al-Quran`}
                className="flex min-h-[42px] min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 text-left transition-colors hover:opacity-90 qp-touch"
              >
                <div
                  className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: 'var(--qp-gold-bg)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  <AudioWaveform
                    active={audio.isPlaying && !audio.isLoading}
                    loading={audio.isLoading}
                    bars={4}
                    size="xs"
                    speed={audio.playbackSpeed}
                    color="var(--qp-gold)"
                    seed={`mini-${audio.surahId}-${audio.ayahNumber}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                    <span className="truncate">{surahMeta?.nameMs || `Surah ${audio.surahId}`}</span>
                    <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                    <span className="tabular-nums shrink-0" style={{ color: 'var(--qp-gold)' }}>
                      Ayat {audio.ayahNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                    <span className="truncate">{reciterMeta.nameMs}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{audio.playbackSpeed}x</span>
                    {sleepBadge && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                          <Moon className="h-2.5 w-2.5" aria-hidden="true" />
                          {sleepBadge}
                        </span>
                      </>
                    )}
                    {audio.error && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate" style={{ color: 'var(--qp-rose)' }}>{audio.error}</span>
                      </>
                    )}
                  </div>
                </div>
              </button>

              {/* Compact high-ergonomics transport controls (>= 44px targets on mobile) */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={audio.prevAyah}
                  disabled={audio.ayahNumber <= 1}
                  aria-label="Ayat sebelumnya"
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl disabled:opacity-35 qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink-secondary)',
                  }}
                >
                  <SkipBack className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => audio.togglePlay(audio.surahId, audio.ayahNumber)}
                  aria-label={audio.isPlaying ? 'Jeda bacaan Al-Quran' : 'Sambung bacaan Al-Quran'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95 qp-touch"
                  style={{
                    background: 'var(--qp-gold-solid)',
                    color: 'var(--qp-gold-ink)',
                  }}
                >
                  {audio.isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : audio.isPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={audio.nextAyah}
                  aria-label="Ayat seterusnya"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink-secondary)',
                  }}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={audio.stopAudio}
                  aria-label="Tutup pemain mini audio"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl qp-touch"
                  style={{
                    background: 'var(--qp-surface)',
                    color: 'var(--qp-ink-muted)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
