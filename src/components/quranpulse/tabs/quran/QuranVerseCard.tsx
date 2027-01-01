'use client'

import React from 'react'
import { motion } from 'framer-motion'
import {
  Bookmark,
  Check,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Share2,
  Square,
} from 'lucide-react'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'
import type { RecitationCheckSummary } from '@/lib/smart-khatam'
import type { VerseData } from './types'

export interface QuranVerseCardProps {
  verse: VerseData
  selectedSurah: number
  surahNameMs: string
  juzNumber: number | string
  isPlayingAyah: boolean
  isAudioLoading: boolean
  playbackSpeed: number
  currentWordIndex: number | null
  isSajda: boolean
  sajdaType?: 'sunnah' | 'wajib'
  isBookmarked: boolean
  copied: boolean
  hideVerses: boolean
  isBlurred: boolean
  showWordByWord: boolean
  selectedWordIndex: number | null
  showTranslation: boolean
  showEnTranslation: boolean
  arabicFontSizePx: number
  arabicLineHeight: number
  translationFontSizePx: number
  translationLineHeight: number
  isCheckingRecitation: boolean
  isAnalyzingRecitation: boolean
  recitationResult: RecitationCheckSummary | null
  recitationError: string | null
  registerRef: (verseNumber: number, el: HTMLDivElement | null) => void
  onTogglePlay: (verseNumber: number) => void
  onAskUstaz: (verse: VerseData) => void
  onToggleBookmark: (verseNumber: number) => void
  onShare: (verse: VerseData) => void
  onOpenPoster: (verse: VerseData) => void
  onToggleReveal: (verseNumber: number) => void
  onSelectWord: (word: string, verseNumber: number, wordIndex: number) => void
  onToggleReciteCheck: (verse: VerseData) => void
  onDismissReciteResult: (verseNumber: number) => void
}

function QuranVerseCardComponent({
  verse,
  selectedSurah,
  juzNumber,
  isPlayingAyah,
  isAudioLoading,
  playbackSpeed,
  currentWordIndex,
  isSajda,
  sajdaType,
  isBookmarked,
  copied,
  hideVerses,
  isBlurred,
  showWordByWord,
  selectedWordIndex,
  showTranslation,
  showEnTranslation,
  arabicFontSizePx,
  arabicLineHeight,
  translationFontSizePx,
  translationLineHeight,
  isCheckingRecitation,
  isAnalyzingRecitation,
  recitationResult,
  recitationError,
  registerRef,
  onTogglePlay,
  onAskUstaz,
  onToggleBookmark,
  onShare,
  onOpenPoster,
  onToggleReveal,
  onSelectWord,
  onToggleReciteCheck,
  onDismissReciteResult,
}: QuranVerseCardProps) {
  return (
    <div
      ref={(el) => registerRef(verse.verseNumber, el)}
      data-playing={isPlayingAyah ? 'true' : 'false'}
      className={`qp-verse-item-virtual rounded-2xl p-4 sm:p-5 transition-colors ${isPlayingAyah ? 'qp-audio-card-active' : ''}`}
      style={{
        background: isPlayingAyah ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
        border: `1px solid ${isPlayingAyah ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
      }}
    >
      {/* Top Ayah Action Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 mb-3.5"
        style={{
          background: isPlayingAyah ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
          border: `1px solid ${isPlayingAyah ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
        }}
      >
        {/* Left: Ayah Medallion + Juz + Sajda */}
        <div className="flex items-center gap-2">
          <div
            className="relative flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold tabular-nums transition-colors"
            style={{
              background: isPlayingAyah ? 'var(--qp-gold-solid)' : 'var(--qp-gold-bg)',
              color: isPlayingAyah ? 'var(--qp-gold-ink)' : 'var(--qp-gold)',
              border: '1px solid var(--qp-gold-border)',
            }}
          >
            <AudioPulseRing
              active={isPlayingAyah && !isAudioLoading}
              color="rgba(226, 179, 78, 0.85)"
              speed={playbackSpeed}
              rounded="full"
              testId={`verse-pulse-ring-${verse.verseNumber}`}
            />
            <span className="relative z-10">{verse.verseNumber}</span>
          </div>

          <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
            {selectedSurah}:{verse.verseNumber} · Juz {juzNumber}
          </span>

          {isPlayingAyah && (
            <span
              data-testid="active-playing-badge"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
              style={{
                background: 'var(--qp-gold-solid)',
                color: 'var(--qp-gold-ink)',
              }}
            >
              Sedang Dimainkan
            </span>
          )}

          {isSajda && (
            <span
              className="text-[11px] font-bold"
              style={{ color: sajdaType === 'wajib' ? 'var(--qp-rose)' : 'var(--qp-emerald)' }}
              title={`Sajda ${sajdaType}`}
            >
              · Sajda {sajdaType === 'wajib' ? 'Wajib' : 'Sunnah'}
            </span>
          )}
        </div>

        {/* Right: Inline Action Controls */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            className="relative px-3 py-1 min-h-[40px] rounded-lg text-xs flex items-center gap-1.5 transition-colors qp-touch"
            style={{
              background: isPlayingAyah ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
              border: `1px solid ${isPlayingAyah ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
              color: isPlayingAyah ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
            }}
            onClick={() => onTogglePlay(verse.verseNumber)}
            aria-label={isPlayingAyah ? `Berhenti dengar ayat ${verse.verseNumber}` : `Dengar bacaan ayat ${verse.verseNumber}`}
            aria-pressed={isPlayingAyah}
          >
            <AudioPulseRing
              active={isPlayingAyah && !isAudioLoading}
              color="rgba(226, 179, 78, 0.55)"
              speed={playbackSpeed}
              rounded="lg"
              subtle
            />
            {isPlayingAyah && isAudioLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin relative z-10" aria-hidden="true" />
            ) : isPlayingAyah ? (
              <Pause className="h-3.5 w-3.5 relative z-10" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 relative z-10" aria-hidden="true" />
            )}
            {isPlayingAyah && (
              <AudioWaveform
                active={!isAudioLoading}
                loading={isAudioLoading}
                bars={4}
                size="xs"
                speed={playbackSpeed}
                color={isPlayingAyah ? '#091A18' : '#E2B34E'}
                seed={`verse-${selectedSurah}-${verse.verseNumber}`}
                testId={`verse-waveform-${verse.verseNumber}`}
              />
            )}
            <span className="text-[11px] font-bold relative z-10 whitespace-nowrap">
              {isPlayingAyah && isAudioLoading ? 'Memuat...' : isPlayingAyah ? 'Berhenti' : 'Dengar'}
            </span>
          </button>

          {/* Semak Bacaan (Interactive Recitation Check) */}
          <button
            type="button"
            data-testid={`verse-recite-check-${verse.verseNumber}`}
            className="min-h-[40px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 qp-touch"
            style={{
              background: isCheckingRecitation ? 'var(--qp-rose-bg)' : 'var(--qp-surface)',
              color: isCheckingRecitation ? 'var(--qp-rose)' : 'var(--qp-accent)',
              border: `1px solid ${isCheckingRecitation ? 'var(--qp-rose-border)' : 'var(--qp-border)'}`,
            }}
            onClick={() => onToggleReciteCheck(verse)}
            disabled={isAnalyzingRecitation}
            title="Semak bacaan ayat ini dengan mikrofon"
            aria-label={
              isCheckingRecitation
                ? `Hentikan rakaman semakan ayat ${verse.verseNumber}`
                : `Semak bacaan ayat ${verse.verseNumber}`
            }
            aria-pressed={isCheckingRecitation}
          >
            {isAnalyzingRecitation ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : isCheckingRecitation ? (
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="text-[11px] hidden sm:inline">
              {isAnalyzingRecitation ? 'Menyemak...' : isCheckingRecitation ? 'Tamat' : 'Semak'}
            </span>
          </button>

          <button
            type="button"
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 qp-touch"
            style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
            onClick={() => onAskUstaz(verse)}
            title="Tanya Ustaz AI tentang ayat ini"
            aria-label={`Tanya Ustaz AI tentang ayat ${verse.verseNumber}`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[11px] hidden sm:inline">Tanya AI</span>
          </button>

          <button
            type="button"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center qp-touch"
            style={{
              background: isBookmarked ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
              color: isBookmarked ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
            }}
            onClick={() => onToggleBookmark(verse.verseNumber)}
            title="Simpan penanda buku"
            aria-label={`Tanda ayat ${verse.verseNumber}`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center qp-touch"
            style={{
              background: copied ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
              color: copied ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
            }}
            onClick={() => onShare(verse)}
            title="Kongsi atau salin ayat"
            aria-label={`Kongsi ayat ${verse.verseNumber}`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center qp-touch"
            style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
            onClick={() => onOpenPoster(verse)}
            title="Jana Poster 1080p"
            aria-label={`Jana poster 1080p untuk ayat ${verse.verseNumber}`}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Arabic Script — Live-Scaled Theme-Safe Rasm Uthmani */}
      {showWordByWord ? (
        <p
          className={`text-right font-arabic transition-all ${isBlurred ? 'blur-md select-none cursor-pointer' : ''}`}
          style={{
            color: 'var(--qp-ink)',
            direction: 'rtl',
            fontSize: `${arabicFontSizePx}px`,
            lineHeight: arabicLineHeight,
          }}
          lang="ar"
          onClick={isBlurred ? () => onToggleReveal(verse.verseNumber) : undefined}
        >
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
            <button
              key={wi}
              type="button"
              className="inline-block rounded px-1 transition-colors"
              style={{
                background: selectedWordIndex === wi ? 'var(--qp-gold-bg)' : 'transparent',
                borderBottom:
                  selectedWordIndex === wi
                    ? '2px solid var(--qp-gold-solid)'
                    : '2px solid transparent',
              }}
              onClick={() => {
                if (isBlurred) {
                  onToggleReveal(verse.verseNumber)
                  return
                }
                onSelectWord(word, verse.verseNumber, wi)
              }}
            >
              {word}
            </button>
          ))}
        </p>
      ) : (
        <p
          data-testid={`verse-arabic-${verse.verseNumber}`}
          className={`text-right font-arabic transition-all ${hideVerses ? 'cursor-pointer' : ''} ${isBlurred ? 'blur-md select-none' : ''}`}
          style={{
            color: 'var(--qp-ink)',
            direction: 'rtl',
            fontSize: `${arabicFontSizePx}px`,
            lineHeight: arabicLineHeight,
          }}
          lang="ar"
          onClick={hideVerses ? () => onToggleReveal(verse.verseNumber) : undefined}
          title={hideVerses ? (isBlurred ? 'Ketik untuk intai ayat' : 'Ketik untuk sembunyi semula') : undefined}
        >
          {isPlayingAyah && currentWordIndex !== null
            ? verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
                <motion.span
                  key={wi}
                  className="inline-block"
                  style={{
                    color: wi === currentWordIndex ? 'var(--qp-gold)' : 'var(--qp-ink)',
                    fontWeight: wi === currentWordIndex ? 700 : 400,
                  }}
                  animate={wi === currentWordIndex ? { scale: [1, 1.08, 1] } : {}}
                  transition={{ type: 'tween', duration: 0.3 }}
                >
                  {word}{' '}
                </motion.span>
              ))
            : verse.arabic}
        </p>
      )}

      {/* Interactive Recitation Check Feedback Banner */}
      {(recitationResult || recitationError) && (
        <div
          className="mt-3 rounded-xl p-3 space-y-2"
          style={{
            background: recitationError
              ? 'var(--qp-rose-bg)'
              : recitationResult && recitationResult.accuracy >= 70
                ? 'var(--qp-emerald-bg)'
                : 'var(--qp-gold-bg)',
            border: `1px solid ${
              recitationError
                ? 'var(--qp-rose-border)'
                : recitationResult && recitationResult.accuracy >= 70
                  ? 'var(--qp-emerald-border)'
                  : 'var(--qp-gold-border)'
            }`,
          }}
        >
          {recitationError ? (
            <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--qp-rose)' }}>
              <span>{recitationError}</span>
              <button
                type="button"
                onClick={() => onDismissReciteResult(verse.verseNumber)}
                className="underline font-semibold shrink-0"
              >
                Tutup
              </button>
            </div>
          ) : recitationResult ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className="font-bold"
                  style={{
                    color: recitationResult.accuracy >= 70 ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                  }}
                >
                  Semakan Bacaan: {recitationResult.accuracy}% ({recitationResult.matchedCount}/{recitationResult.totalWords} kalimah tepat)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTogglePlay(verse.verseNumber)}
                    className="font-semibold underline"
                    style={{ color: 'var(--qp-ink)' }}
                  >
                    Dengar Qari
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissReciteResult(verse.verseNumber)}
                    className="font-semibold underline"
                    style={{ color: 'var(--qp-ink-muted)' }}
                  >
                    Tutup
                  </button>
                </div>
              </div>
              <div className="text-right font-arabic flex flex-wrap justify-end gap-1.5" dir="rtl" lang="ar">
                {recitationResult.words.map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded px-1.5 py-0.5 text-lg"
                    style={{
                      background: item.matched ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                      borderBottom: `2px solid ${item.matched ? 'var(--qp-emerald)' : 'var(--qp-gold)'}`,
                      color: 'var(--qp-ink)',
                    }}
                  >
                    {item.word}
                  </span>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Malay translation */}
      {showTranslation && (
        <p
          className="mt-3 transition-all"
          style={{
            color: 'var(--qp-ink-secondary)',
            fontSize: `${translationFontSizePx}px`,
            lineHeight: translationLineHeight,
          }}
        >
          {verse.translation}
        </p>
      )}

      {/* English translation */}
      {showEnTranslation && verse.translationEn && (
        <p
          data-testid={`verse-en-${verse.verseNumber}`}
          className="mt-1.5 leading-relaxed italic"
          style={{
            color: 'var(--qp-ink-muted)',
            fontSize: `${Math.max(12, translationFontSizePx - 2)}px`,
          }}
        >
          {verse.translationEn}
        </p>
      )}
    </div>
  )
}

export const QuranVerseCard = React.memo(QuranVerseCardComponent)
