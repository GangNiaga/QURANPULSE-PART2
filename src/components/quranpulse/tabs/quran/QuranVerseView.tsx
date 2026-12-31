'use client'

import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Bookmark, ChevronLeft, ChevronRight, Share2,
  Eye, EyeOff, Loader2, AlertCircle, Check,
  MessageCircle, Sparkles, Shield, Calendar, Target, Star,
  Play, Pause, SkipBack, SkipForward, Volume2, Repeat,
  Radio, Headphones, Image as ImageIcon,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { lookupQuranWord } from '@/lib/quran-vocab'
import { computeProgressRatio, formatAudioTime } from '@/lib/audio-waveform'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { VersePosterModal, type PosterVersePayload } from '@/components/quranpulse/VersePosterModal'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'
import { KuizMiniSurah } from './KuizMiniSurah'
import {
  SAJDA_AYAHS, TAJWID_COLORS, TRANSLIT_MAP, RECITERS,
  type VerseData, type WordAnalysis, type Reciter, type RepeatMode,
} from './types'

interface QuranVerseViewProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  isLoadingVerses: boolean
  verseError: boolean
  fetchSurahFromApi: (surahId: number) => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showEnTranslation: boolean
  setShowEnTranslation?: (v: boolean) => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  selectedWord: { word: string; verseNum: number; wordIndex: number } | null
  setSelectedWord: (w: { word: string; verseNum: number; wordIndex: number } | null) => void
  // Audio
  isPlaying: boolean
  currentPlayingAyah: number | null
  isAudioLoading: boolean
  audioError: string | null
  audioCurrentTime?: number
  audioDuration?: number
  togglePlay: (ayah?: number) => void
  prevAyah?: () => void
  nextAyah: () => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  showAudioSettings: boolean
  setShowAudioSettings: (v: boolean) => void
  // Voice follow
  isVoiceFollowing: boolean
  voiceFollowAyah: number | null
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  currentWordIndex: number | null
  // Navigation
  goBack: () => void
  navigateSurah: (direction: -1 | 1) => void
  // Refs
  ayahRefs: React.RefObject<Record<number, HTMLDivElement | null>>
  readerScrollRef: React.RefObject<HTMLDivElement | null>
  // Other
  hijriDate: string
  readingHistory: number[]
  openSurah: (id: number) => void
  getJuzProgress: (juz: number) => number
}

export function QuranVerseView({
  selectedSurah,
  surahInfo,
  verses,
  isLoadingVerses,
  verseError,
  fetchSurahFromApi,
  showTranslation,
  setShowTranslation,
  showEnTranslation,
  showTajwid,
  setShowTajwid,
  showWordByWord,
  setShowWordByWord,
  selectedWord,
  setSelectedWord,
  isPlaying,
  currentPlayingAyah,
  isAudioLoading,
  audioError,
  audioCurrentTime = 0,
  audioDuration = 0,
  togglePlay,
  prevAyah,
  nextAyah,
  reciter,
  setReciter,
  playbackSpeed,
  setPlaybackSpeed,
  repeatMode,
  setRepeatMode,
  showAudioSettings,
  setShowAudioSettings,
  isVoiceFollowing,
  voiceFollowAyah,
  startVoiceFollowing,
  stopVoiceFollowing,
  currentWordIndex,
  goBack,
  navigateSurah,
  ayahRefs,
  readerScrollRef,
  hijriDate,
  readingHistory,
  openSurah,
  getJuzProgress,
}: QuranVerseViewProps) {
  const store = useQuranPulseStore(
    useShallow((s) => ({
      isSurahBookmarked: s.isSurahBookmarked,
      toggleSurahBookmark: s.toggleSurahBookmark,
      isVerseBookmarked: s.isVerseBookmarked,
      toggleVerseBookmark: s.toggleVerseBookmark,
      bookmarkedVerses: s.bookmarkedVerses,
      bookmarkedSurahs: s.bookmarkedSurahs,
      askUstazAboutVerse: s.askUstazAboutVerse,
      addXp: s.addXp,
    }))
  )
  const sajdaData = SAJDA_AYAHS[selectedSurah]
  const [hideVerses, setHideVerses] = useState(false)
  const [revealedVerses, setRevealedVerses] = useState<Set<number>>(new Set())
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null)
  const [posterPayload, setPosterPayload] = useState<PosterVersePayload | null>(null)
  const [posterOpen, setPosterOpen] = useState(false)

  // Keep screen awake gently during mushaf reading
  useWakeLock(verses.length > 0)

  const toggleRevealVerse = (verseNum: number) => {
    setRevealedVerses((prev) => {
      const next = new Set(prev)
      if (next.has(verseNum)) next.delete(verseNum)
      else next.add(verseNum)
      return next
    })
  }

  const handleShareVerse = async (verse: VerseData) => {
    const shareText = `${verse.arabic}\n\n"${verse.translation}"\n— Surah ${surahInfo?.nameMs || selectedSurah}:${verse.verseNumber} (QuranPulse)`
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `Surah ${surahInfo?.nameMs || selectedSurah}:${verse.verseNumber}`, text: shareText })
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
      }
      setCopiedVerse(verse.verseNumber)
      setTimeout(() => setCopiedVerse((prev) => (prev === verse.verseNumber ? null : prev)), 2000)
    } catch {
      // User cancelled share sheet
    }
  }

  // Word-by-Word Analysis powered by real Quranic vocabulary dictionary
  const getWordAnalysis = (word: string, _verseNum: number, wordIndex: number): WordAnalysis => {
    const vocabMatch = lookupQuranWord(word)
    const stripped = word.replace(/[\u064B-\u065F\u0670]/g, '')
    if (vocabMatch) {
      return {
        word,
        transliteration: vocabMatch.transliteration,
        translation: vocabMatch.meaningMs,
        root: stripped,
        grammar: vocabMatch.category === 'al-fatihah' ? 'Al-Fatihah' : vocabMatch.category === 'surah-lazim' ? 'Surah Lazim' : 'Kekerapan Tinggi',
      }
    }
    const transliteration = TRANSLIT_MAP[word] || TRANSLIT_MAP[stripped] || stripped
    return {
      word,
      transliteration,
      translation: 'Rujuk terjemahan ayat penuh di bawah',
      root: stripped,
      grammar: wordIndex === 0 ? 'Kalimah Pertama' : 'Kalimah Ayat',
    }
  }

  return (
    <>
      {/* Reader Header — Contextual Surah Info + Clear BM Toggle & Quick Audio Trigger */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 text-sm font-semibold px-2 -ml-2 rounded-xl shrink-0 qp-touch"
          style={{ color: 'var(--qp-accent)' }}
          onClick={goBack}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Kembali
        </button>
        <div className="text-center min-w-0 flex-1">
          <div className="text-[11px] font-medium truncate" style={{ color: 'var(--qp-ink-muted)' }}>
            Surah {selectedSurah} · {surahInfo?.versesCount || verses.length} Ayat
          </div>
          <div className="text-sm font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
            {surahInfo?.nameMs}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="reader-bm-toggle"
            aria-label={showTranslation ? 'Sembunyikan terjemahan Bahasa Melayu' : 'Tunjukkan terjemahan Bahasa Melayu'}
            aria-pressed={showTranslation}
            className="min-h-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors qp-touch"
            style={{
              background: showTranslation ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
              color: showTranslation ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
              border: `1px solid ${showTranslation ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
            }}
            onClick={() => setShowTranslation(!showTranslation)}
          >
            <span>BM</span>
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Jeda bacaan surah' : 'Mainkan bacaan surah'}
            aria-pressed={isPlaying}
            className="qp-touch-target rounded-xl qp-touch"
            style={{
              background: isPlaying ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
              color: isPlaying ? 'var(--qp-gold)' : 'var(--qp-accent)',
              border: `1px solid ${isPlaying ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
            }}
            onClick={() => togglePlay(currentPlayingAyah || 1)}
          >
            {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            aria-label="Tukar mod perkataan demi perkataan"
            aria-pressed={showWordByWord}
            className="qp-touch-target rounded-xl qp-touch"
            style={{ background: 'var(--qp-accent-bg)' }}
            onClick={() => setShowWordByWord(!showWordByWord)}
          >
            <Sparkles className="h-4 w-4" style={{ color: showWordByWord ? 'var(--qp-gold)' : 'var(--qp-accent)' }} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Tunjuk warna tajwid"
            aria-pressed={showTajwid}
            className="qp-touch-target rounded-xl qp-touch"
            style={{ background: 'var(--qp-accent-bg)' }}
            onClick={() => setShowTajwid(!showTajwid)}
          >
            <BookOpen className="h-4 w-4" style={{ color: showTajwid ? 'var(--qp-gold)' : 'var(--qp-accent)' }} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={store.isSurahBookmarked(selectedSurah) ? 'Buang tanda surah ini' : 'Tanda surah ini'}
            aria-pressed={store.isSurahBookmarked(selectedSurah)}
            className="qp-touch-target rounded-xl qp-touch"
            style={{ background: 'var(--qp-accent-bg)' }}
            onClick={() => store.toggleSurahBookmark(selectedSurah)}
          >
            <Bookmark className="h-4 w-4" style={{ color: store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold)' : 'var(--qp-accent)' }} fill={store.isSurahBookmarked(selectedSurah) ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Voice Follow + Mod Sembunyi Ayat + Rasm Uthmani Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            className="flex min-h-[38px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold"
            style={{
              background: isVoiceFollowing ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
              border: `1px solid ${isVoiceFollowing ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
              color: isVoiceFollowing ? 'var(--qp-gold)' : 'var(--qp-accent)',
            }}
            onClick={isVoiceFollowing ? stopVoiceFollowing : startVoiceFollowing}
            whileTap={{ scale: 0.96 }}
          >
            {isVoiceFollowing ? <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" /> : <Headphones className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{isVoiceFollowing ? 'Mendengar...' : 'Ikut Suara'}</span>
          </motion.button>
          <motion.button
            type="button"
            className="flex min-h-[38px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold"
            style={{
              background: hideVerses ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
              border: `1px solid ${hideVerses ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
              color: hideVerses ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
            }}
            onClick={() => {
              setHideVerses((prev) => !prev)
              setRevealedVerses(new Set())
            }}
            whileTap={{ scale: 0.96 }}
            title="Sembunyikan ayat untuk latihan hafazan — ketik ayat untuk mengintai"
          >
            {hideVerses ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{hideVerses ? 'Tunjuk Ayat' : 'Sembunyi Ayat'}</span>
          </motion.button>
        </div>

        {/* Clean unboxed metadata row */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--qp-emerald)' }}>
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Rasm Uthmani
          </span>
          {hijriDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1" style={{ color: 'var(--qp-gold)' }}>
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {hijriDate}
              </span>
            </>
          )}
        </div>
      </div>

      {hideVerses && (
        <div
          className="flex items-center justify-between gap-2 mb-3 px-3.5 py-2.5 rounded-xl"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>
            Mod Hafazan aktif — ketik mana-mana ayat kabur untuk mengintai seketika.
          </span>
        </div>
      )}

      {/* Word-by-word indicator */}
      {showWordByWord && (
        <div
          className="flex items-center gap-2 mb-3 px-3.5 py-2.5 rounded-xl"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <span className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>
            Mod Perkataan — Ketik mana-mana kalimah Arab untuk analisis
          </span>
        </div>
      )}

      {/* Surah Info Banner — Deep Pine-Teal Qaasid Header */}
      <div className="qp-card-hero rounded-2xl p-5 mb-3 text-center">
        <div className="text-3xl font-arabic mb-1" style={{ color: '#F7F1E3' }} lang="ar">
          {surahInfo?.name}
        </div>
        <div className="font-display text-base font-bold" style={{ color: '#ECC46C' }}>
          {surahInfo?.nameMs}
        </div>
        <div className="text-xs mt-1" style={{ color: '#BFD8D2' }}>
          {surahInfo?.nameEn} · {surahInfo?.versesCount} Ayat · {surahInfo?.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz {surahInfo?.juz.join(', ')}
        </div>
      </div>

      {/* Bismillah */}
      {selectedSurah !== 9 && selectedSurah !== 1 && (
        <div className="text-center mb-3 py-3">
          <p className="text-2xl font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' }} lang="ar">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
          </p>
        </div>
      )}

      {/* Tajwid Legend */}
      {showTajwid && (
        <div className="flex flex-wrap gap-2.5 mb-3 p-2.5 rounded-xl qp-card">
          {Object.entries(TAJWID_COLORS).map(([rule, color]) => (
            <div key={rule} className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
              <span className="text-[11px] capitalize font-medium" style={{ color: 'var(--qp-ink-secondary)' }}>
                {rule}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {isLoadingVerses && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-xl p-4" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
              <div className="flex items-start gap-3">
                <div className="h-7 w-7 rounded-full animate-pulse" style={{ background: 'var(--qp-accent-bg)' }} />
                <div className="flex-1 space-y-2">
                  <div className="h-6 w-3/4 animate-pulse rounded" style={{ background: 'var(--qp-accent-bg)' }} />
                  <div className="h-4 w-full animate-pulse rounded" style={{ background: 'var(--qp-accent-bg)' }} />
                  <div className="h-4 w-2/3 animate-pulse rounded" style={{ background: 'var(--qp-accent-bg)' }} />
                </div>
              </div>
            </div>
          ))}
          <div className="text-center py-2">
            <Loader2 className="h-5 w-5 animate-spin mx-auto" style={{ color: 'var(--qp-accent)' }} />
            <p className="text-xs mt-2" style={{ color: 'var(--qp-ink-muted)' }}>Memuatkan ayat...</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {verseError && !isLoadingVerses && verses.length === 0 && (
        <div className="text-center py-8">
          <AlertCircle className="h-10 w-10 mx-auto mb-3" style={{ color: 'var(--qp-accent-bg)' }} />
          <p className="text-sm" style={{ color: 'var(--qp-ink-secondary)' }}>Gagal memuatkan ayat</p>
          <button
            className="mt-2 px-4 py-2 rounded-xl text-xs"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
            onClick={() => fetchSurahFromApi(selectedSurah)}
          >
            Cuba Lagi
          </button>
        </div>
      )}

      {/* Verses — Qaasid Clean Emerald-Teal Top Ayah Header Bar + High-Contrast Script */}
      {!isLoadingVerses && verses.length > 0 && (
        <div className="space-y-3.5">
          {verses.map((verse) => {
            const isPlayingAyah = currentPlayingAyah === verse.verseNumber || voiceFollowAyah === verse.verseNumber
            const isSajda = sajdaData?.ayahs.includes(verse.verseNumber)
            const sajdaType = sajdaData?.types[verse.verseNumber]
            const isBookmarked = store.isVerseBookmarked(selectedSurah, verse.verseNumber)
            const isBlurred = hideVerses && !revealedVerses.has(verse.verseNumber)

            return (
              <div
                key={verse.verseNumber}
                ref={(el) => {
                  ayahRefs.current[verse.verseNumber] = el
                }}
                data-playing={isPlayingAyah ? 'true' : 'false'}
                className={`qp-verse-item-virtual rounded-2xl p-4 sm:p-5 transition-colors ${isPlayingAyah ? 'qp-audio-card-active' : ''}`}
                style={{
                  background: isPlayingAyah ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                  border: `1px solid ${isPlayingAyah ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                }}
              >
                {/* Qaasid Signature Top Ayah Action Bar */}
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
                      {selectedSurah}:{verse.verseNumber} · Juz {surahInfo?.juz[0] || '?'}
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
                      className="relative px-2.5 py-1 min-h-[34px] rounded-lg text-xs flex items-center gap-1.5 transition-colors qp-touch"
                      style={{
                        background: isPlayingAyah ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                        border: `1px solid ${isPlayingAyah ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                        color: isPlayingAyah ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                      }}
                      onClick={() => togglePlay(verse.verseNumber)}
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

                    <button
                      type="button"
                      className="min-h-[34px] px-2 rounded-lg text-xs font-semibold flex items-center gap-1 qp-touch"
                      style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                      onClick={() =>
                        store.askUstazAboutVerse(
                          `Terangkan tafsir ringkas dan pengajaran utama bagi Surah ${surahInfo?.nameMs || selectedSurah} ayat ${verse.verseNumber}: "${verse.translation}"`
                        )
                      }
                      title="Tanya Ustaz AI tentang ayat ini"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="text-[11px] hidden sm:inline">Tanya AI</span>
                    </button>

                    <button
                      type="button"
                      className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center qp-touch"
                      style={{
                        background: isBookmarked ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                        color: isBookmarked ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      }}
                      onClick={() => store.toggleVerseBookmark(selectedSurah, verse.verseNumber)}
                      title="Simpan penanda buku"
                      aria-label={`Tanda ayat ${verse.verseNumber}`}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center qp-touch"
                      style={{
                        background: copiedVerse === verse.verseNumber ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                        color: copiedVerse === verse.verseNumber ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                      }}
                      onClick={() => void handleShareVerse(verse)}
                      title="Kongsi atau salin ayat"
                      aria-label={`Kongsi ayat ${verse.verseNumber}`}
                    >
                      {copiedVerse === verse.verseNumber ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center qp-touch"
                      style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
                      onClick={() => {
                        setPosterPayload({
                          arabic: verse.arabic,
                          translationMs: verse.translation,
                          reference: `Surah ${surahInfo?.nameMs || selectedSurah} (${selectedSurah}:${verse.verseNumber})`,
                          eyebrow: 'AYAT AL-QURAN',
                        })
                        setPosterOpen(true)
                      }}
                      title="Jana Poster 1080p"
                      aria-label={`Jana poster 1080p untuk ayat ${verse.verseNumber}`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Arabic Script — High-Contrast Theme-Safe Rasm Uthmani */}
                {showWordByWord ? (
                  <p
                    className={`text-right text-2xl sm:text-[26px] leading-[2.45] font-arabic transition-all ${isBlurred ? 'blur-md select-none cursor-pointer' : ''}`}
                    style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                    lang="ar"
                    onClick={isBlurred ? () => toggleRevealVerse(verse.verseNumber) : undefined}
                  >
                    {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
                      <button
                        key={wi}
                        type="button"
                        className="inline-block rounded px-1 transition-colors"
                        style={{
                          background:
                            selectedWord?.verseNum === verse.verseNumber && selectedWord?.wordIndex === wi
                              ? 'var(--qp-gold-bg)'
                              : 'transparent',
                          borderBottom:
                            selectedWord?.verseNum === verse.verseNumber && selectedWord?.wordIndex === wi
                              ? '2px solid var(--qp-gold-solid)'
                              : '2px solid transparent',
                        }}
                        onClick={() => {
                          if (isBlurred) {
                            toggleRevealVerse(verse.verseNumber)
                            return
                          }
                          setSelectedWord({ word, verseNum: verse.verseNumber, wordIndex: wi })
                        }}
                      >
                        {word}
                      </button>
                    ))}
                  </p>
                ) : (
                  <p
                    className={`text-right text-2xl sm:text-[26px] leading-[2.3] font-arabic transition-all ${hideVerses ? 'cursor-pointer' : ''} ${isBlurred ? 'blur-md select-none' : ''}`}
                    style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                    lang="ar"
                    onClick={hideVerses ? () => toggleRevealVerse(verse.verseNumber) : undefined}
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

                {/* Malay translation */}
                {showTranslation && (
                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                    {verse.translation}
                  </p>
                )}

                {/* English translation */}
                {showEnTranslation && verse.translationEn && (
                  <p className="mt-1.5 text-xs leading-relaxed italic" style={{ color: 'var(--qp-ink-muted)' }}>
                    {verse.translationEn}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Empty state */}
      {!isLoadingVerses && verses.length === 0 && !verseError && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto mb-3" style={{ color: 'var(--qp-accent-bg)' }} />
          <p className="text-sm" style={{ color: 'var(--qp-ink-secondary)' }}>
            Ayat-ayat {surahInfo?.nameMs} akan dimuat turun...
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
            {surahInfo?.versesCount} ayat · Juz {surahInfo?.juz.join(', ')}
          </p>
        </div>
      )}

      {/* Word Analysis Popup */}
      <AnimatePresence>
        {selectedWord && showWordByWord && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedWord(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-3xl p-5 shadow-2xl"
              style={{ background: 'var(--qp-surface-solid)', border: '1px solid var(--qp-border-strong)' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold" style={{ color: 'var(--qp-gold)' }}>Analisis Perkataan</h4>
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  className="qp-touch-target rounded-xl"
                  aria-label="Tutup analisis perkataan"
                >
                  <svg className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              </div>
              {(() => {
                const analysis = getWordAnalysis(selectedWord.word, selectedWord.verseNum, selectedWord.wordIndex)
                return (
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-3xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                        {analysis.word}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl p-3" style={{ background: 'var(--qp-accent-bg)' }}>
                        <div className="text-[11px] mb-0.5" style={{ color: 'var(--qp-ink-muted)' }}>Transliterasi</div>
                        <div className="text-xs font-bold" style={{ color: 'var(--qp-accent)' }}>{analysis.transliteration}</div>
                      </div>
                      <div className="rounded-xl p-3" style={{ background: 'var(--qp-gold-bg)' }}>
                        <div className="text-[11px] mb-0.5" style={{ color: 'var(--qp-ink-muted)' }}>Terjemahan</div>
                        <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>{analysis.translation}</div>
                      </div>
                      <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-elevated)' }}>
                        <div className="text-[11px] mb-0.5" style={{ color: 'var(--qp-ink-muted)' }}>Akar Kata</div>
                        <div className="text-sm font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">{analysis.root}</div>
                      </div>
                      <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-elevated)' }}>
                        <div className="text-[11px] mb-0.5" style={{ color: 'var(--qp-ink-muted)' }}>Tatabahasa</div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>{analysis.grammar}</div>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Surah Navigation */}
      <div className="flex justify-between mt-4 gap-2">
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 px-4 rounded-xl text-xs font-semibold qp-touch disabled:opacity-40"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
            color: 'var(--qp-ink)',
          }}
          disabled={selectedSurah <= 1}
          onClick={() => navigateSurah(-1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Sebelum
        </button>
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 px-4 rounded-xl text-xs font-bold qp-touch disabled:opacity-40"
          style={{
            background: 'var(--qp-gold-solid)',
            color: 'var(--qp-gold-ink)',
          }}
          disabled={selectedSurah >= 114}
          onClick={() => navigateSurah(1)}
        >
          Seterusnya <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Smart Reading Suggestions */}
      <div className="mt-4 space-y-3">
        {/* Next Surah Suggestion */}
        {selectedSurah < 114 && SURAH_LIST[selectedSurah] && (
          <motion.button
            type="button"
            className="w-full text-left qp-card rounded-2xl p-4 qp-touch"
            style={{ borderColor: 'var(--qp-gold-border)' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => {
              navigateSurah(1)
              const el = readerScrollRef.current
              if (el) el.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ChevronRight className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>Surah Seterusnya</div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    {SURAH_LIST[selectedSurah].nameMs} · {SURAH_LIST[selectedSurah].versesCount} Ayat
                  </div>
                </div>
              </div>
              <span className="text-xl font-arabic" style={{ color: 'var(--qp-ink-secondary)' }} lang="ar">
                {SURAH_LIST[selectedSurah].name}
              </span>
            </div>
          </motion.button>
        )}

        {/* Juz Progress Card */}
        {surahInfo && (
          <div className="qp-card rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
              <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>Kemajuan Juz {surahInfo.juz[0]}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${getJuzProgress(surahInfo.juz[0])}%`,
                  background: 'linear-gradient(90deg, var(--qp-accent-strong), var(--qp-gold-solid))',
                }}
              />
            </div>
            <div className="text-[11px] mt-1.5" style={{ color: 'var(--qp-ink-muted)' }}>
              {getJuzProgress(surahInfo.juz[0])}% lengkap · Sumber: islam.gov.my
            </div>
          </div>
        )}

        {/* Recommended based on reading history */}
        {readingHistory.length > 1 && (
          <div>
            <div className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-gold)' }}>
              <Star className="h-3.5 w-3.5" aria-hidden="true" /> Disyorkan Untuk Anda
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
              {SURAH_LIST.filter((s) => !readingHistory.includes(s.id) && s.versesCount <= 50).slice(0, 5).map((surah) => (
                <button
                  key={surah.id}
                  type="button"
                  className="qp-card flex-shrink-0 rounded-2xl p-3 text-center qp-touch"
                  style={{ minWidth: '104px' }}
                  onClick={() => {
                    openSurah(surah.id)
                    readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                >
                  <div className="text-lg font-arabic" style={{ color: 'var(--qp-ink)' }} lang="ar">{surah.name}</div>
                  <div className="text-xs font-semibold mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>{surah.nameMs}</div>
                  <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{surah.versesCount} ayat</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Kuiz Mini Kefahaman Surah */}
        {!isLoadingVerses && verses.length > 0 && (
          <KuizMiniSurah surahId={selectedSurah} surahNameMs={surahInfo?.nameMs} />
        )}

        {/* Independent ASWJ Compliance Note */}
        <div className="qp-card rounded-2xl p-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Shield className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-emerald)' }}>
              Teks Rasm Uthmani · Bebas Transliterasi Rumi (Akta 326)
            </span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
            Terjemahan: Tafsir Pimpinan Ar-Rahman · Inisiatif bebas (bukan aplikasi rasmi JAKIM)
          </div>
        </div>
      </div>

      <VersePosterModal
        open={posterOpen}
        payload={posterPayload}
        onClose={() => setPosterOpen(false)}
      />

      {/* Spacer so bottom cards stay clear of the floating recitation bar */}
      {(isPlaying || isVoiceFollowing) && <div className="h-32" aria-hidden="true" />}

      {/* Fixed Recitation Player Bar with Live Waveform & Acoustic Pulse */}
      <AnimatePresence>
        {(isPlaying || isVoiceFollowing) && (
          <motion.div
            key="quran-audio-player-shell"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[76px] left-3 right-3 z-40 lg:bottom-5 lg:left-[280px] lg:right-6 pointer-events-none"
          >
            <section
              aria-label="Pemain audio bacaan Al-Quran"
              data-testid="quran-audio-player"
              className="pointer-events-auto max-w-3xl mx-auto rounded-2xl px-3.5 py-3 shadow-2xl space-y-2.5"
              style={{
                background: 'var(--qp-surface-solid, #1e2154)',
                border: '1px solid var(--qp-gold-border, var(--qp-gold-bg))',
              }}
            >
            {/* Top metadata + live waveform row */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold truncate" style={{ color: 'var(--qp-ink, var(--qp-ink))' }}>
                  <span className="truncate">{surahInfo?.nameMs || `Surah ${selectedSurah}`}</span>
                  <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                  <span className="tabular-nums whitespace-nowrap" style={{ color: 'var(--qp-gold, #ecd078)' }}>
                    Ayat {currentPlayingAyah || voiceFollowAyah || 1}/{surahInfo?.versesCount || '?'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] mt-0.5 truncate" style={{ color: 'var(--qp-ink-muted, #a6b2d0)' }}>
                  <span className="truncate">
                    {RECITERS.find((r) => r.id === reciter)?.nameMs || 'Qari'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{playbackSpeed}x</span>
                  {audioDuration > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatAudioTime(audioCurrentTime)} / {formatAudioTime(audioDuration)}
                      </span>
                    </>
                  )}
                  {isAudioLoading && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: 'var(--qp-gold, #ecd078)' }}>Memuatkan...</span>
                    </>
                  )}
                  {audioError && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: 'var(--qp-rose, #fda4af)' }}>{audioError}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Animated multi-bar recitation waveform */}
              <div className="shrink-0 flex items-center">
                <AudioWaveform
                  active={(isPlaying && !isAudioLoading) || isVoiceFollowing}
                  loading={isAudioLoading}
                  bars={18}
                  size="md"
                  speed={playbackSpeed}
                  color="var(--qp-gold)"
                  mutedColor="rgba(165, 180, 252, 0.28)"
                  seed={`player-${selectedSurah}-${currentPlayingAyah || 1}`}
                  progress={computeProgressRatio(audioCurrentTime, audioDuration)}
                  ariaLabel="Gelombang audio bacaan ayat Al-Quran"
                  testId="quran-player-waveform"
                />
              </div>
            </div>

            {/* Transport controls row */}
            <div className="flex items-center justify-between gap-2 pt-1" style={{ borderTop: '1px solid var(--qp-border, rgba(148,163,240,0.2))' }}>
              <button
                type="button"
                onClick={() => prevAyah?.()}
                disabled={!currentPlayingAyah || currentPlayingAyah <= 1}
                aria-label="Ayat sebelumnya"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors disabled:opacity-35 qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated, #272b6b)',
                  color: 'var(--qp-ink-secondary, #d7dff0)',
                }}
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => togglePlay()}
                  aria-label={isPlaying ? 'Jeda bacaan Al-Quran' : 'Mainkan bacaan Al-Quran'}
                  className="relative h-11 w-11 rounded-full flex items-center justify-center transition-transform active:scale-95 qp-touch"
                  style={{
                    background: 'var(--qp-gold-solid, var(--qp-gold))',
                    color: 'var(--qp-gold-ink, #111232)',
                  }}
                >
                  <AudioPulseRing
                    active={isPlaying && !isAudioLoading}
                    color="var(--qp-gold-bg)"
                    speed={playbackSpeed}
                    rounded="full"
                    testId="quran-player-pulse-ring"
                  />
                  {isAudioLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin relative z-10" aria-hidden="true" />
                  ) : isPlaying ? (
                    <Pause className="h-5 w-5 relative z-10" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5 relative z-10 translate-x-[1px]" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={nextAyah}
                  aria-label="Ayat seterusnya"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated, #272b6b)',
                    color: 'var(--qp-ink-secondary, #d7dff0)',
                  }}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAudioSettings(true)}
                  aria-label="Tetapan audio qari dan kelajuan"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center gap-1 transition-colors qp-touch"
                  style={{
                    background: repeatMode !== 'none' ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated, #272b6b)',
                    color: repeatMode !== 'none' ? 'var(--qp-gold)' : 'var(--qp-ink-secondary, #d7dff0)',
                    border: repeatMode !== 'none' ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                  }}
                >
                  {repeatMode !== 'none' ? (
                    <Repeat className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Audio Settings Modal */}
      <AnimatePresence>
        {showAudioSettings && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/50" onClick={() => setShowAudioSettings(false)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl p-4"
              style={{ background: 'var(--qp-surface-elevated)' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
            >
              <h4 className="text-sm font-semibold mb-3" style={{ color: 'var(--qp-ink)' }}>Tetapan Audio</h4>
              <div className="space-y-3">
                <div>
                  <div className="text-xs mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>Qari</div>
                  <div className="grid grid-cols-2 gap-2">
                    {RECITERS.map(r => (
                      <button
                        key={r.id}
                        className="py-2 px-3 rounded-lg text-xs text-left flex items-center gap-2"
                        style={{
                          background: reciter === r.id ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                          color: reciter === r.id ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${reciter === r.id ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)'}`,
                        }}
                        onClick={() => setReciter(r.id)}
                      >
                        <Volume2 className="h-3.5 w-3.5 flex-shrink-0" style={{ color: reciter === r.id ? 'var(--qp-accent)' : 'var(--qp-ink-muted)' }} />
                        <div className="flex flex-col">
                          <span className="font-medium">{r.nameMs}</span>
                          <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{r.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>Kelajuan: {playbackSpeed}x</div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].indexOf(playbackSpeed)}
                    onChange={e => setPlaybackSpeed([0.5, 0.75, 1.0, 1.25, 1.5, 2.0][parseInt(e.target.value)] || 1.0)}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="text-xs mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>Ulangan</div>
                  <div className="flex gap-2">
                    {(['none', 'single', 'surah', 'continuous'] as RepeatMode[]).map(mode => (
                      <button
                        key={mode}
                        className="flex-1 py-2 rounded-lg text-xs"
                        style={{
                          background: repeatMode === mode ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                          color: repeatMode === mode ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${repeatMode === mode ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)'}`,
                        }}
                        onClick={() => setRepeatMode(mode)}
                      >
                        {mode === 'none' ? 'Tiada' : mode === 'single' ? 'Satu' : mode === 'surah' ? 'Surah' : 'Berterusan'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
