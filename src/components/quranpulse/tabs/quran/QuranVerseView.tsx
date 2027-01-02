'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Bookmark, ChevronLeft, ChevronRight,
  Eye, EyeOff, Loader2, AlertCircle, Check,
  Sparkles, Shield, Calendar, Target, Star,
  Play, Pause, SkipBack, SkipForward, Repeat,
  Radio, Headphones, Moon, SlidersHorizontal, X, Plus,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { lookupQuranWord } from '@/lib/quran-vocab'
import { computeProgressRatio, formatAudioTime } from '@/lib/audio-waveform'
import {
  computeKhatamSummary,
  formatSleepTimerRemaining,
  getArabicTypographySpec,
  getReciterMeta,
  getTranslationTypographySpec,
} from '@/lib/quran-reader-controls'
import { compareRecitedArabicWords, type RecitationCheckSummary } from '@/lib/smart-khatam'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { VersePosterModal, type PosterVersePayload } from '@/components/quranpulse/VersePosterModal'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'
import { KuizMiniSurah } from './KuizMiniSurah'
import { QuranReaderSettingsSheet } from './QuranReaderSettingsSheet'
import { QuranVerseCard } from './QuranVerseCard'
import {
  SAJDA_AYAHS, TAJWID_COLORS, TRANSLIT_MAP,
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
  audioActive?: boolean
  audioSurahId?: number
  audioAyahNumber?: number
  isPlaying: boolean
  isPlayingCurrentSurah?: boolean
  currentPlayingAyah: number | null
  isAudioLoading: boolean
  audioError: string | null
  audioCurrentTime?: number
  audioDuration?: number
  togglePlay: (ayah?: number) => void
  prevAyah?: () => void
  nextAyah: () => void
  stopAudio?: () => void
  seekTo?: (seconds: number) => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  sleepTimerMinutes?: number
  sleepRemainingSec?: number | null
  setSleepTimerMinutes?: (minutes: number) => void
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
  onRegisterAyahRef?: (verseNumber: number, el: HTMLDivElement | null) => void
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
  setShowEnTranslation,
  showTajwid,
  setShowTajwid,
  showWordByWord,
  setShowWordByWord,
  selectedWord,
  setSelectedWord,
  audioActive = false,
  audioSurahId = selectedSurah,
  audioAyahNumber = 1,
  isPlaying,
  isPlayingCurrentSurah = isPlaying,
  currentPlayingAyah,
  isAudioLoading,
  audioError,
  audioCurrentTime = 0,
  audioDuration = 0,
  togglePlay,
  prevAyah,
  nextAyah,
  stopAudio,
  seekTo,
  reciter,
  setReciter,
  playbackSpeed,
  setPlaybackSpeed,
  repeatMode,
  setRepeatMode,
  sleepTimerMinutes = 0,
  sleepRemainingSec = null,
  setSleepTimerMinutes,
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
  onRegisterAyahRef,
  readerScrollRef,
  hijriDate,
  readingHistory,
  openSurah,
  getJuzProgress,
}: QuranVerseViewProps) {
  const store = useQuranPulseStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      isSurahBookmarked: s.isSurahBookmarked,
      toggleSurahBookmark: s.toggleSurahBookmark,
      isVerseBookmarked: s.isVerseBookmarked,
      toggleVerseBookmark: s.toggleVerseBookmark,
      bookmarkedVerses: s.bookmarkedVerses,
      bookmarkedSurahs: s.bookmarkedSurahs,
      askUstazAboutVerse: s.askUstazAboutVerse,
      addXp: s.addXp,
      arabicFontSize: s.arabicFontSize,
      fontSize: s.fontSize,
      seniorMode: s.seniorMode,
      khatamPages: s.khatamPages,
      khatamTargetDays: s.khatamTargetDays,
      markPageRead: s.markPageRead,
    }))
  )
  const sajdaData = SAJDA_AYAHS[selectedSurah]
  const [hideVerses, setHideVerses] = useState(false)
  const [revealedVerses, setRevealedVerses] = useState<Set<number>>(new Set())
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null)
  const [posterPayload, setPosterPayload] = useState<PosterVersePayload | null>(null)
  const [posterOpen, setPosterOpen] = useState(false)
  const [lastMarkedKhatamPage, setLastMarkedKhatamPage] = useState<number | null>(null)
  // Progressive batching for long Surahs (e.g. Al-Baqarah 286 verses)
  const [visibleVerseCount, setVisibleVerseCount] = useState(40)
  const [trackedSurah, setTrackedSurah] = useState(selectedSurah)

  // Interactive Verse Recitation Check state
  const [recitingVerseNum, setRecitingVerseNum] = useState<number | null>(null)
  const [analyzingVerseNum, setAnalyzingVerseNum] = useState<number | null>(null)
  const [recitationResults, setRecitationResults] = useState<Record<number, RecitationCheckSummary>>({})
  const [recitationErrors, setRecitationErrors] = useState<Record<number, string>>({})
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)

  // Reset visible slice and recitation feedback cleanly when switching Surah
  if (trackedSurah !== selectedSurah) {
    setTrackedSurah(selectedSurah)
    setVisibleVerseCount(40)
    setRecitationResults({})
    setRecitationErrors({})
  }

  // Auto-expand visible window if audio playback or voice-follow advances past current batch
  const activePlaybackAyah = Math.max(currentPlayingAyah || 0, voiceFollowAyah || 0)
  const effectiveVisibleCount = Math.min(
    verses.length,
    Math.max(visibleVerseCount, activePlaybackAyah > visibleVerseCount ? activePlaybackAyah + 20 : visibleVerseCount)
  )

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const arabicSpec = getArabicTypographySpec(store.arabicFontSize, store.seniorMode)
  const translationSpec = getTranslationTypographySpec(store.fontSize, store.seniorMode)
  const khatamSummary = computeKhatamSummary(store.khatamPages, store.khatamTargetDays)
  const playingSurahMeta = SURAH_LIST.find((s) => s.id === audioSurahId) || surahInfo
  const reciterMeta = getReciterMeta(reciter)
  const sleepBadge = formatSleepTimerRemaining(sleepRemainingSec)
  const surahLabel = surahInfo?.nameMs || String(selectedSurah)
  void ayahRefs

  const handleMarkNextKhatamPage = () => {
    if (!khatamSummary.nextUnreadPage) return
    const nextPage = khatamSummary.nextUnreadPage
    store.markPageRead(nextPage)
    store.addXp(15)
    setLastMarkedKhatamPage(nextPage)
  }

  // Keep screen awake gently during mushaf reading
  useWakeLock(verses.length > 0)

  const registerAyahRef = useCallback(
    (verseNumber: number, el: HTMLDivElement | null) => {
      onRegisterAyahRef?.(verseNumber, el)
    },
    [onRegisterAyahRef]
  )

  const toggleRevealVerse = useCallback((verseNum: number) => {
    setRevealedVerses((prev) => {
      const next = new Set(prev)
      if (next.has(verseNum)) next.delete(verseNum)
      else next.add(verseNum)
      return next
    })
  }, [])

  const handleShareVerse = useCallback(async (verse: VerseData) => {
    const shareText = `${verse.arabic}\n\n"${verse.translation}"\n— Surah ${surahLabel}:${verse.verseNumber} (QuranPulse)`
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `Surah ${surahLabel}:${verse.verseNumber}`, text: shareText })
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
      }
      setCopiedVerse(verse.verseNumber)
      setTimeout(() => setCopiedVerse((prev) => (prev === verse.verseNumber ? null : prev)), 2000)
    } catch {
      // User cancelled share sheet
    }
  }, [surahLabel])

  const handleAskUstazVerse = useCallback(
    (verse: VerseData) => {
      store.askUstazAboutVerse(
        `Terangkan tafsir ringkas dan pengajaran utama bagi Surah ${surahLabel} ayat ${verse.verseNumber}: "${verse.translation}"`
      )
    },
    [store, surahLabel]
  )

  const handleOpenPosterVerse = useCallback(
    (verse: VerseData) => {
      setPosterPayload({
        arabic: verse.arabic,
        translationMs: verse.translation,
        reference: `Surah ${surahLabel} (${selectedSurah}:${verse.verseNumber})`,
        eyebrow: 'AYAT AL-QURAN',
      })
      setPosterOpen(true)
    },
    [selectedSurah, surahLabel]
  )

  const handleToggleBookmarkVerse = useCallback(
    (verseNumber: number) => {
      store.toggleVerseBookmark(selectedSurah, verseNumber)
    },
    [selectedSurah, store]
  )

  const handleSelectWord = useCallback(
    (word: string, verseNum: number, wordIndex: number) => {
      setSelectedWord({ word, verseNum, wordIndex })
    },
    [setSelectedWord]
  )

  const handleDismissReciteResult = useCallback((verseNumber: number) => {
    setRecitationResults((prev) => {
      const next = { ...prev }
      delete next[verseNumber]
      return next
    })
    setRecitationErrors((prev) => {
      const next = { ...prev }
      delete next[verseNumber]
      return next
    })
  }, [])

  const handleToggleReciteCheck = useCallback(
    (verse: VerseData) => {
      // Stop if already recording this verse
      if (recitingVerseNum === verse.verseNumber) {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop()
        }
        setRecitingVerseNum(null)
        return
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setRecitationErrors((prev) => ({
          ...prev,
          [verse.verseNumber]: 'Pelayar ini tidak menyokong rakaman mikrofon terus. Gunakan butang Dengar untuk semakan kendiri.',
        }))
        return
      }

      setRecitationErrors((prev) => {
        const next = { ...prev }
        delete next[verse.verseNumber]
        return next
      })
      setRecitingVerseNum(verse.verseNumber)

      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          mediaStreamRef.current = stream
          const recorder = new MediaRecorder(stream)
          mediaRecorderRef.current = recorder
          const chunks: BlobPart[] = []
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data)
          }
          recorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop())
            mediaStreamRef.current = null
            setRecitingVerseNum(null)
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
            if (blob.size < 400) {
              setRecitationErrors((prev) => ({
                ...prev,
                [verse.verseNumber]: 'Rakaman terlalu pendek. Sila baca ayat sekurang-kurangnya 2 saat.',
              }))
              return
            }
            setAnalyzingVerseNum(verse.verseNumber)
            const reader = new FileReader()
            reader.onloadend = async () => {
              try {
                const b64 = String(reader.result || '').split(',')[1] || ''
                const res = await fetch('/api/asr', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    audioBase64: b64,
                    mimeType: blob.type || 'audio/webm',
                    languageHint: 'ar',
                  }),
                })
                const data = (await res.json()) as { success?: boolean; text?: string; error?: string }
                if (data.success && data.text) {
                  const summary = compareRecitedArabicWords(verse.arabic, data.text)
                  setRecitationResults((prev) => ({ ...prev, [verse.verseNumber]: summary }))
                  if (summary.accuracy >= 70) store.addXp(10)
                } else {
                  setRecitationErrors((prev) => ({
                    ...prev,
                    [verse.verseNumber]: data.error || 'Tidak dapat mengecam bacaan buat masa ini. Cuba lagi dengan suara lebih jelas.',
                  }))
                }
              } catch {
                setRecitationErrors((prev) => ({
                  ...prev,
                  [verse.verseNumber]: 'Sambungan semakan bacaan tergendala. Sila cuba sebentar lagi.',
                }))
              } finally {
                setAnalyzingVerseNum(null)
              }
            }
            reader.readAsDataURL(blob)
          }
          recorder.start()
          window.setTimeout(() => {
            if (recorder.state === 'recording') recorder.stop()
          }, 8000)
        })
        .catch(() => {
          setRecitingVerseNum(null)
          setRecitationErrors((prev) => ({
            ...prev,
            [verse.verseNumber]: 'Akses mikrofon tidak dibenarkan. Sila benarkan mikrofon di tetapan pelayar.',
          }))
        })
    },
    [recitingVerseNum, store]
  )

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
      {/* Reader Header — Sticky 1-Row Mobile Bar (< md) + Full Desktop Toolbar (>= md) */}
      <div
        className="sticky top-0 z-20 -mx-3 px-3 py-1.5 mb-2 md:static md:mx-0 md:px-0 md:py-0 flex items-center justify-between gap-2 backdrop-blur-md md:backdrop-blur-none"
        style={{
          background: 'color-mix(in srgb, var(--qp-canvas) 92%, transparent)',
          borderBottom: '1px solid var(--qp-border)',
        }}
      >
        <button
          type="button"
          className="flex min-h-[44px] min-w-[44px] sm:px-2 sm:-ml-2 items-center justify-center sm:justify-start gap-1 text-sm font-semibold rounded-xl shrink-0 qp-touch"
          style={{ color: 'var(--qp-accent)' }}
          onClick={goBack}
          aria-label="Kembali ke senarai surah"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Kembali</span>
        </button>

        <div className="text-center min-w-0 flex-1 px-1">
          <div className="text-sm font-bold truncate leading-tight" style={{ color: 'var(--qp-ink)' }}>
            {surahInfo?.nameMs}
          </div>
          <div className="text-[11px] font-medium truncate tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
            Surah {selectedSurah} · {surahInfo?.versesCount || verses.length} Ayat
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Desktop BM quick toggle */}
          <button
            type="button"
            data-testid="reader-bm-toggle"
            aria-label={showTranslation ? 'Sembunyikan terjemahan Bahasa Melayu' : 'Tunjukkan terjemahan Bahasa Melayu'}
            aria-pressed={showTranslation}
            className="hidden md:inline-flex min-h-[42px] px-2.5 rounded-xl text-xs font-bold items-center gap-1 transition-colors qp-touch"
            style={{
              background: showTranslation ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
              color: showTranslation ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
              border: `1px solid ${showTranslation ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
            }}
            onClick={() => setShowTranslation(!showTranslation)}
          >
            <span>BM</span>
          </button>

          {/* Mobile Bookmark toggle right in Row 1 */}
          <button
            type="button"
            aria-label={store.isSurahBookmarked(selectedSurah) ? 'Buang tanda surah ini' : 'Tanda surah ini'}
            aria-pressed={store.isSurahBookmarked(selectedSurah)}
            className="flex md:hidden min-h-[44px] min-w-[44px] rounded-xl items-center justify-center qp-touch"
            style={{
              background: store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
              border: `1px solid ${store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
            }}
            onClick={() => store.toggleSurahBookmark(selectedSurah)}
          >
            <Bookmark
              className="h-4 w-4"
              style={{ color: store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)' }}
              fill={store.isSurahBookmarked(selectedSurah) ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>

          {/* Mobile Display, Font, Audio & Modes Sheet Trigger */}
          <button
            type="button"
            data-testid="reader-display-audio-btn-mobile"
            aria-label="Paparan tulisan, mod bacaan dan tetapan audio"
            aria-expanded={showAudioSettings}
            className="flex md:hidden min-h-[44px] min-w-[44px] rounded-xl items-center justify-center text-xs font-bold qp-touch"
            style={{
              background: showAudioSettings ? 'var(--qp-gold-solid)' : 'var(--qp-gold-bg)',
              color: showAudioSettings ? 'var(--qp-gold-ink)' : 'var(--qp-gold)',
              border: `1px solid ${showAudioSettings ? 'var(--qp-gold-solid)' : 'var(--qp-gold-border)'}`,
            }}
            onClick={() => setShowAudioSettings(true)}
          >
            <span>Aa</span>
          </button>

          {/* Play / Pause Surah */}
          <button
            type="button"
            aria-label={isPlayingCurrentSurah ? 'Jeda bacaan surah' : 'Mainkan bacaan surah'}
            aria-pressed={isPlayingCurrentSurah}
            className="qp-touch-target rounded-xl qp-touch"
            style={{
              background: isPlayingCurrentSurah ? 'var(--qp-gold-solid)' : 'var(--qp-accent-bg)',
              color: isPlayingCurrentSurah ? 'var(--qp-gold-ink)' : 'var(--qp-accent)',
              border: `1px solid ${isPlayingCurrentSurah ? 'var(--qp-gold-solid)' : 'var(--qp-accent-border)'}`,
            }}
            onClick={() => togglePlay(currentPlayingAyah || 1)}
          >
            {isPlayingCurrentSurah ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Desktop Row 2: Voice Follow + Mod Hafazan + Reader Toggles (on mobile, all live cleanly inside Aa Bottom Sheet) */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <motion.button
            type="button"
            className="flex min-h-[40px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold"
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
            className="flex min-h-[40px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold"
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

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="reader-display-audio-btn"
            aria-label="Paparan tulisan dan tetapan audio"
            aria-expanded={showAudioSettings}
            className="min-h-[40px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1 text-xs font-bold qp-touch"
            style={{
              background: showAudioSettings ? 'var(--qp-gold-solid)' : 'var(--qp-gold-bg)',
              color: showAudioSettings ? 'var(--qp-gold-ink)' : 'var(--qp-gold)',
              border: `1px solid ${showAudioSettings ? 'var(--qp-gold-solid)' : 'var(--qp-gold-border)'}`,
            }}
            onClick={() => setShowAudioSettings(true)}
          >
            <span>Aa</span>
          </button>
          <button
            type="button"
            aria-label="Tukar mod perkataan demi perkataan"
            aria-pressed={showWordByWord}
            className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center qp-touch"
            style={{
              background: showWordByWord ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
              border: `1px solid ${showWordByWord ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
            }}
            onClick={() => setShowWordByWord(!showWordByWord)}
          >
            <Sparkles className="h-4 w-4" style={{ color: showWordByWord ? 'var(--qp-gold)' : 'var(--qp-accent)' }} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Tunjuk warna tajwid"
            aria-pressed={showTajwid}
            className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center qp-touch"
            style={{
              background: showTajwid ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
              border: `1px solid ${showTajwid ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
            }}
            onClick={() => setShowTajwid(!showTajwid)}
          >
            <BookOpen className="h-4 w-4" style={{ color: showTajwid ? 'var(--qp-gold)' : 'var(--qp-accent)' }} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={store.isSurahBookmarked(selectedSurah) ? 'Buang tanda surah ini' : 'Tanda surah ini'}
            aria-pressed={store.isSurahBookmarked(selectedSurah)}
            className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center qp-touch"
            style={{
              background: store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)',
              border: `1px solid ${store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold-border)' : 'var(--qp-accent-border)'}`,
            }}
            onClick={() => store.toggleSurahBookmark(selectedSurah)}
          >
            <Bookmark className="h-4 w-4" style={{ color: store.isSurahBookmarked(selectedSurah) ? 'var(--qp-gold)' : 'var(--qp-accent)' }} fill={store.isSurahBookmarked(selectedSurah) ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean unboxed Rasm Uthmani & Hijri metadata row (desktop only; Hijri is already in phone top bar) */}
      <div className="hidden md:flex items-center justify-between gap-2 text-[11px] font-medium mb-3" style={{ color: 'var(--qp-ink-muted)' }}>
        <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--qp-emerald)' }}>
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          Rasm Uthmani
        </span>
        {hijriDate && (
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--qp-gold)' }}>
            <Calendar className="h-3 w-3" aria-hidden="true" />
            {hijriDate}
          </span>
        )}
      </div>

      {isVoiceFollowing && (
        <div
          className="flex items-center justify-between gap-2 mb-2.5 px-3.5 py-2 rounded-xl md:hidden"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
            <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
            Ikut Suara sedang aktif
          </span>
          <button
            type="button"
            onClick={stopVoiceFollowing}
            className="min-h-[40px] px-2.5 rounded-lg text-xs font-bold underline shrink-0 qp-touch"
            style={{ color: 'var(--qp-gold)' }}
          >
            Henti
          </button>
        </div>
      )}

      {hideVerses && (
        <div
          className="flex items-center justify-between gap-2 mb-2.5 px-3.5 py-2 rounded-xl"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>
            Mod Hafazan aktif — ketik mana-mana ayat kabur untuk mengintai seketika.
          </span>
          <button
            type="button"
            onClick={() => {
              setHideVerses(false)
              setRevealedVerses(new Set())
            }}
            className="min-h-[40px] px-2.5 rounded-lg text-xs font-bold underline shrink-0 qp-touch"
            style={{ color: 'var(--qp-gold)' }}
          >
            Tutup
          </button>
        </div>
      )}

      {/* Word-by-word indicator */}
      {showWordByWord && (
        <div
          className="flex items-center justify-between gap-2 mb-2.5 px-3.5 py-2 rounded-xl"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
        >
          <span className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Mod Perkataan — Ketik mana-mana kalimah Arab untuk analisis
          </span>
          <button
            type="button"
            onClick={() => setShowWordByWord(false)}
            className="min-h-[40px] px-2.5 rounded-lg text-xs font-bold underline shrink-0 qp-touch"
            style={{ color: 'var(--qp-gold)' }}
          >
            Tutup
          </button>
        </div>
      )}

      {/* Surah Info Banner — Compact on mobile so Ayat 1 & 2 appear above the fold */}
      <div className="qp-card-hero rounded-2xl px-4 py-3 sm:p-5 mb-2.5 sm:mb-3 text-center">
        <div className="text-2xl sm:text-3xl font-arabic leading-snug mb-0.5" style={{ color: 'var(--qp-ink)' }} lang="ar">
          {surahInfo?.name}
        </div>
        <div className="font-display text-sm sm:text-base font-bold" style={{ color: 'var(--qp-gold)' }}>
          {surahInfo?.nameMs}
        </div>
        <div className="text-[11px] sm:text-xs mt-0.5" style={{ color: 'var(--qp-ink-secondary)' }}>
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

      {/* Verses — Memoized QuranVerseCard + Progressive Rendering for Long Surahs */}
      {!isLoadingVerses && verses.length > 0 && (
        <div className="space-y-3.5">
          {verses.slice(0, effectiveVisibleCount).map((verse) => {
            const isPlayingAyah =
              (isPlayingCurrentSurah && currentPlayingAyah === verse.verseNumber) ||
              voiceFollowAyah === verse.verseNumber
            const isSajda = Boolean(sajdaData?.ayahs.includes(verse.verseNumber))
            const sajdaType = sajdaData?.types[verse.verseNumber]
            const isBookmarked = store.isVerseBookmarked(selectedSurah, verse.verseNumber)
            const isBlurred = hideVerses && !revealedVerses.has(verse.verseNumber)

            return (
              <QuranVerseCard
                key={verse.verseNumber}
                verse={verse}
                selectedSurah={selectedSurah}
                surahNameMs={surahInfo?.nameMs || `Surah ${selectedSurah}`}
                juzNumber={surahInfo?.juz[0] || '?'}
                isPlayingAyah={isPlayingAyah}
                isAudioLoading={isPlayingAyah && isAudioLoading}
                playbackSpeed={playbackSpeed}
                currentWordIndex={isPlayingAyah ? currentWordIndex : null}
                isSajda={isSajda}
                sajdaType={sajdaType}
                isBookmarked={isBookmarked}
                copied={copiedVerse === verse.verseNumber}
                hideVerses={hideVerses}
                isBlurred={isBlurred}
                showWordByWord={showWordByWord}
                selectedWordIndex={
                  selectedWord?.verseNum === verse.verseNumber ? selectedWord.wordIndex : null
                }
                showTranslation={showTranslation}
                showEnTranslation={showEnTranslation}
                arabicFontSizePx={arabicSpec.fontSizePx}
                arabicLineHeight={arabicSpec.lineHeight}
                translationFontSizePx={translationSpec.fontSizePx}
                translationLineHeight={translationSpec.lineHeight}
                isCheckingRecitation={recitingVerseNum === verse.verseNumber}
                isAnalyzingRecitation={analyzingVerseNum === verse.verseNumber}
                recitationResult={recitationResults[verse.verseNumber] ?? null}
                recitationError={recitationErrors[verse.verseNumber] ?? null}
                registerRef={registerAyahRef}
                onTogglePlay={togglePlay}
                onAskUstaz={handleAskUstazVerse}
                onToggleBookmark={handleToggleBookmarkVerse}
                onShare={handleShareVerse}
                onOpenPoster={handleOpenPosterVerse}
                onToggleReveal={toggleRevealVerse}
                onSelectWord={handleSelectWord}
                onToggleReciteCheck={handleToggleReciteCheck}
                onDismissReciteResult={handleDismissReciteResult}
              />
            )
          })}

          {effectiveVisibleCount < verses.length && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setVisibleVerseCount(Math.min(verses.length, effectiveVisibleCount + 40))}
                className="min-h-[44px] px-4 rounded-xl text-xs font-bold qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                Muat 40 ayat seterusnya ({verses.length - effectiveVisibleCount} berbaki)
              </button>
              <button
                type="button"
                onClick={() => setVisibleVerseCount(verses.length)}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-ink-secondary)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                Papar semua ({verses.length} ayat)
              </button>
            </div>
          )}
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

        {/* Interactive In-Reader Khatam & Juz Session Card */}
        {surahInfo && (
          <div className="qp-card rounded-2xl p-4 space-y-3" data-testid="reader-khatam-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Target className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Kemajuan Khatam &amp; Juz {surahInfo.juz[0]}
                  </div>
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                    {khatamSummary.pagesReadCount}/{khatamSummary.totalPages} muka ({khatamSummary.percent}%) · Sasaran {khatamSummary.pagesPerDay} muka/hari (~{khatamSummary.pagesPerSolat}/solat)
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="reader-khatam-mark-page"
                disabled={!khatamSummary.nextUnreadPage}
                onClick={handleMarkNextKhatamPage}
                className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50 qp-touch"
                style={{
                  background: 'var(--qp-gold-solid)',
                  color: 'var(--qp-gold-ink)',
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {khatamSummary.nextUnreadPage
                    ? `+1 Muka (${khatamSummary.nextUnreadPage})`
                    : 'Khatam 604 Muka'}
                </span>
              </button>
            </div>

            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(khatamSummary.percent, getJuzProgress(surahInfo.juz[0]) > 0 ? 2 : 0)}%`,
                  background: 'linear-gradient(90deg, var(--qp-accent-strong), var(--qp-gold-solid))',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
              <span>Kemajuan Juz {surahInfo.juz[0]}: {getJuzProgress(surahInfo.juz[0])}%</span>
              {lastMarkedKhatamPage && (
                <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--qp-emerald)' }}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Muka {lastMarkedKhatamPage} direkod (+15 XP)
                </span>
              )}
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
      {(audioActive || isVoiceFollowing) && <div className="h-36" aria-hidden="true" />}

      {/* Fixed Recitation Player Bar with Scrubbable Progress, Live Waveform & Sleep Timer */}
      <AnimatePresence>
        {store.activeTab === 'quran' && (audioActive || isVoiceFollowing) && (
          <motion.div
            key="quran-audio-player-shell"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-2.5 right-2.5 z-40 lg:bottom-5 lg:left-[280px] lg:right-6 pointer-events-none"
          >
            <section
              aria-label="Pemain audio bacaan Al-Quran"
              data-testid="quran-audio-player"
              className="pointer-events-auto max-w-3xl mx-auto rounded-2xl px-3.5 py-3 shadow-2xl space-y-2"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-gold-border)',
              }}
            >
              {/* Top metadata + live waveform row */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold truncate" style={{ color: 'var(--qp-ink)' }}>
                    <span className="truncate">{playingSurahMeta?.nameMs || `Surah ${audioSurahId}`}</span>
                    <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                    <span className="tabular-nums whitespace-nowrap" style={{ color: 'var(--qp-gold)' }}>
                      Ayat {voiceFollowAyah || audioAyahNumber}/{playingSurahMeta?.versesCount || '?'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] mt-0.5 truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                    <span className="truncate">{reciterMeta.nameMs}</span>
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
                    {sleepBadge && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums font-semibold" style={{ color: 'var(--qp-gold)' }}>
                          <Moon className="h-3 w-3" aria-hidden="true" />
                          {sleepBadge}
                        </span>
                      </>
                    )}
                    {isAudioLoading && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: 'var(--qp-gold)' }}>Memuatkan...</span>
                      </>
                    )}
                    {audioError && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: 'var(--qp-rose)' }}>{audioError}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Animated multi-bar recitation waveform */}
                <div className="shrink-0 flex items-center">
                  <AudioWaveform
                    active={(isPlaying && !isAudioLoading) || isVoiceFollowing}
                    loading={isAudioLoading}
                    bars={16}
                    size="md"
                    speed={playbackSpeed}
                    color="var(--qp-gold)"
                    mutedColor="rgba(165, 180, 252, 0.28)"
                    seed={`player-${audioSurahId}-${audioAyahNumber}`}
                    progress={computeProgressRatio(audioCurrentTime, audioDuration)}
                    ariaLabel="Gelombang audio bacaan ayat Al-Quran"
                    testId="quran-player-waveform"
                  />
                </div>
              </div>

              {/* Scrubbable progress bar */}
              {audioDuration > 0 && seekTo && (
                <div className="pt-0.5">
                  <input
                    type="range"
                    aria-label="Kedudukan masa audio ayat"
                    min={0}
                    max={audioDuration}
                    step={0.1}
                    value={Math.min(audioCurrentTime, audioDuration)}
                    onChange={(e) => seekTo(parseFloat(e.target.value))}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[var(--qp-gold-solid)]"
                    style={{
                      background: `linear-gradient(to right, var(--qp-gold-solid) ${Math.round(computeProgressRatio(audioCurrentTime, audioDuration) * 100)}%, var(--qp-surface-elevated) ${Math.round(computeProgressRatio(audioCurrentTime, audioDuration) * 100)}%)`,
                    }}
                  />
                </div>
              )}

              {/* Transport controls row */}
              <div className="flex items-center justify-between gap-2 pt-1" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => prevAyah?.()}
                    disabled={audioAyahNumber <= 1}
                    aria-label="Ayat sebelumnya"
                    className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors disabled:opacity-35 qp-touch"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink-secondary)',
                    }}
                  >
                    <SkipBack className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAudioSettings(true)}
                    aria-label="Tetapan paparan tulisan, Qari dan pemasa tidur"
                    className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors qp-touch"
                    style={{
                      background: repeatMode !== 'none' || sleepTimerMinutes > 0 ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                      color: repeatMode !== 'none' || sleepTimerMinutes > 0 ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      border: repeatMode !== 'none' || sleepTimerMinutes > 0 ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                    }}
                  >
                    {repeatMode !== 'none' ? (
                      <Repeat className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => togglePlay()}
                  aria-label={isPlaying ? 'Jeda bacaan Al-Quran' : 'Sambung bacaan Al-Quran'}
                  className="relative h-11 w-11 rounded-full flex items-center justify-center transition-transform active:scale-95 qp-touch"
                  style={{
                    background: 'var(--qp-gold-solid)',
                    color: 'var(--qp-gold-ink)',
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

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={nextAyah}
                    aria-label="Ayat seterusnya"
                    className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors qp-touch"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink-secondary)',
                    }}
                  >
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {stopAudio && (
                    <button
                      type="button"
                      onClick={stopAudio}
                      aria-label="Hentikan dan tutup pemain audio"
                      className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center transition-colors qp-touch"
                      style={{
                        background: 'var(--qp-surface)',
                        color: 'var(--qp-ink-muted)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Reader Display, Font Size, Reading Modes, Qari, Speed, Repeat & Sleep Timer Sheet */}
      <QuranReaderSettingsSheet
        open={showAudioSettings}
        onClose={() => setShowAudioSettings(false)}
        showTranslation={showTranslation}
        setShowTranslation={setShowTranslation}
        showEnTranslation={showEnTranslation}
        setShowEnTranslation={setShowEnTranslation}
        reciter={reciter}
        setReciter={setReciter}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
        repeatMode={repeatMode}
        setRepeatMode={setRepeatMode}
        sleepTimerMinutes={sleepTimerMinutes}
        sleepRemainingSec={sleepRemainingSec}
        setSleepTimerMinutes={(mins) => setSleepTimerMinutes?.(mins)}
        isVoiceFollowing={isVoiceFollowing}
        onToggleVoiceFollow={() => (isVoiceFollowing ? stopVoiceFollowing() : startVoiceFollowing())}
        hideVerses={hideVerses}
        onToggleHideVerses={() => {
          setHideVerses((prev) => !prev)
          setRevealedVerses(new Set())
        }}
        showWordByWord={showWordByWord}
        onToggleWordByWord={() => setShowWordByWord(!showWordByWord)}
        showTajwid={showTajwid}
        onToggleTajwid={() => setShowTajwid(!showTajwid)}
      />
    </>
  )
}
