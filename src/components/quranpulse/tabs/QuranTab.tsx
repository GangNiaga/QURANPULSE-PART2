'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import {
  Bookmark, ChevronLeft, ChevronRight, Mic, MicOff,
  BookMarked, Loader2, CheckCircle2, AlertCircle,
  Zap, Target, RefreshCw, Brain,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { SURAH_LIST, getSurahVerses, getSurahName } from '@/lib/quran-data'
import { jakimService } from '@/lib/jakim-service'
import { getCachedSurah, saveCachedSurah } from '@/lib/offline-quran-db'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

// Sub-components and hooks
import { useQuranSearch } from './quran/useQuranSearch'
import { useQuranAudio } from './quran/useQuranAudio'
import { useQuranBookmarks } from './quran/useQuranBookmarks'
import { QuranHeader } from './quran/QuranHeader'
import { QuranSurahList } from './quran/QuranSurahList'
import { QuranSearchResults } from './quran/QuranSearchResults'
import { SrsReviewPanel } from './quran/SrsReviewPanel'
import {
  HAFAZAN_LEVEL_COLORS,
  type ReadingMode, type HafazanPhase, type VerseData, type ReciteResult,
} from './quran/types'

const QuranSubViewFallback = () => (
  <div className="flex items-center justify-center py-12" role="status" aria-live="polite">
    <Loader2 className="h-6 w-6 animate-spin text-[var(--qp-accent)]" />
  </div>
)

const QuranVerseView = dynamic(
  () => import('./quran/QuranVerseView').then((m) => ({ default: m.QuranVerseView })),
  { loading: QuranSubViewFallback }
)

const FahamiSolatView = dynamic(
  () => import('./quran/FahamiSolatView').then((m) => ({ default: m.FahamiSolatView })),
  { loading: QuranSubViewFallback }
)

// ─── Main Component ───────────────────────────────────────────
export function QuranTab() {
  // Core state
  const [readingMode, setReadingMode] = useState<ReadingMode>('surah')
  const [view, setView] = useState<'list' | 'reader'>('list')
  const [selectedSurah, setSelectedSurah] = useState(1)

  // Mushaf state
  const [mushafPage, setMushafPage] = useState(1)

  // Juz state
  const [selectedJuz, setSelectedJuz] = useState<number | null>(null)

  // Reader display state
  const [showTranslation, setShowTranslation] = useState(true)
  const [showEnTranslation, setShowEnTranslation] = useState(false)
  const [showTajwid, setShowTajwid] = useState(false)
  const [showWordByWord, setShowWordByWord] = useState(false)
  const [selectedWord, setSelectedWord] = useState<{ word: string; verseNum: number; wordIndex: number } | null>(null)

  // Hafazan state
  const [hafazanPhase, setHafazanPhase] = useState<HafazanPhase>('select')
  const [hafazanRevealLevel, setHafazanRevealLevel] = useState(0)
  const [hafazanHidden, setHafazanHidden] = useState<Set<number>>(new Set())

  // Recite state
  const [isRecording, setIsRecording] = useState(false)
  const [reciteVerseIdx, setReciteVerseIdx] = useState(0)
  const [reciteResult, setReciteResult] = useState<ReciteResult | null>(null)
  const [reciteTranscription, setReciteTranscription] = useState('')

  // Reading stats
  const [pagesReadToday, setPagesReadToday] = useState(0)
  const [dailyGoal, setDailyGoal] = useState<5 | 10 | 20 | 30>(10)
  const [dailyGoalProgress, setDailyGoalProgress] = useState(0)

  // API verse fetching with cache
  const [apiVerses, setApiVerses] = useState<VerseData[]>([])
  const [isLoadingVerses, setIsLoadingVerses] = useState(false)
  const [verseCache, setVerseCache] = useState<Record<number, VerseData[]>>({})
  const [verseError, setVerseError] = useState(false)

  // Reading history
  const [readingHistory, setReadingHistory] = useState<number[]>([])

  // Hijri date
  const [hijriDate, setHijriDate] = useState('')

  // Refs
  const ayahRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const readerScrollRef = useRef<HTMLDivElement>(null)

  const store = useQuranPulseStore(
    useShallow((s) => ({
      quranInitialMode: s.quranInitialMode,
      setQuranInitialMode: s.setQuranInitialMode,
      quranJumpTarget: s.quranJumpTarget,
      clearQuranJumpTarget: s.clearQuranJumpTarget,
      setQuranReaderOpen: s.setQuranReaderOpen,
      setLastRead: s.setLastRead,
      addXp: s.addXp,
      updateHafazanVerse: s.updateHafazanVerse,
      isSurahBookmarked: s.isSurahBookmarked,
      toggleSurahBookmark: s.toggleSurahBookmark,
      bookmarkedVerses: s.bookmarkedVerses,
      toggleVerseBookmark: s.toggleVerseBookmark,
      getWeakVerses: s.getWeakVerses,
      getDailyReviewVerses: s.getDailyReviewVerses,
      hafazanProgress: s.hafazanProgress,
      getHafazanVerse: s.getHafazanVerse,
      streak: s.streak,
      lastReadSurah: s.lastReadSurah,
      lastReadSurahName: s.lastReadSurahName,
      lastReadAyah: s.lastReadAyah,
    }))
  )
  const { quranInitialMode, setQuranInitialMode, quranJumpTarget, clearQuranJumpTarget, setQuranReaderOpen } = store
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(null)

  // Keep GlobalQuranMiniPlayer aware of whether the full Surah Reader is currently mounted & visible
  useEffect(() => {
    setQuranReaderOpen(view === 'reader' && readingMode === 'surah')
    return () => setQuranReaderOpen(false)
  }, [view, readingMode, setQuranReaderOpen])

  // Sync direct cross-tab jumps from GlobalQuranMiniPlayer or Home cards
  useEffect(() => {
    if (!quranJumpTarget) return
    const timer = setTimeout(() => {
      setSelectedSurah(quranJumpTarget.surahId)
      setReadingMode('surah')
      setView('reader')
      setReciteResult(null)
      setReciteVerseIdx(0)
      setPendingScrollAyah(quranJumpTarget.ayahNumber > 1 ? quranJumpTarget.ayahNumber : null)
      clearQuranJumpTarget()
    }, 0)
    return () => clearTimeout(timer)
  }, [quranJumpTarget, clearQuranJumpTarget])

  // Sync direct sub-mode jumps from Home / Iqra / Ibadah
  useEffect(() => {
    if (!quranInitialMode) return
    const timer = setTimeout(() => {
      setReadingMode(quranInitialMode)
      if (quranInitialMode === 'juz') {
        setSelectedJuz(30)
      }
      if (quranInitialMode !== 'surah') {
        setView('list')
      }
      setQuranInitialMode(null)
    }, 0)
    return () => clearTimeout(timer)
  }, [quranInitialMode, setQuranInitialMode])

  // ─── Hooks ──────────────────────────────────────────────────
  const search = useQuranSearch()

  // ─── Verse fetching ──────────────────────────────────────────
  const localVerses: VerseData[] = useMemo(() => {
    const raw = getSurahVerses(selectedSurah)
    return raw.map(v => ({ ...v, translationEn: v.translation }))
  }, [selectedSurah])

  const verses: VerseData[] = useMemo(() => {
    if (apiVerses.length > 0) return apiVerses
    if (localVerses.length > 0) return localVerses
    return verseCache[selectedSurah] || []
  }, [apiVerses, localVerses, selectedSurah, verseCache])

  // Re-create bookmarks hook with actual verses
  const bookmarksWithVerses = useQuranBookmarks({ selectedSurah, verses })

  const fetchSurahFromApi = useCallback(async (surahId: number) => {
    setIsLoadingVerses(true)
    setVerseError(false)
    try {
      const res = await fetch(`/api/quran/surah?number=${surahId}`)
      const data = await res.json()
      if (data.success && data.data?.ayahs) {
        const mapped: VerseData[] = data.data.ayahs.map((a: { numberInSurah: number; text: string; translationMs: string; translationEn: string }) => ({
          verseNumber: a.numberInSurah,
          arabic: a.text,
          translation: a.translationMs || a.translationEn || '',
          translationEn: a.translationEn || '',
        }))
        setApiVerses(mapped)
        setVerseCache(prev => ({ ...prev, [surahId]: mapped }))
        void saveCachedSurah({
          surahId,
          verses: mapped,
          savedAt: Date.now(),
        })
      } else {
        setVerseError(true)
      }
    } catch {
      setVerseError(true)
    } finally {
      setIsLoadingVerses(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const syncVerses = async () => {
      if (verseCache[selectedSurah]) {
        if (!cancelled) {
          setApiVerses(verseCache[selectedSurah])
          setIsLoadingVerses(false)
        }
        return
      }

      // Check IndexedDB offline cache before hitting network
      const offlineRecord = await getCachedSurah(selectedSurah)
      if (!cancelled && offlineRecord && offlineRecord.verses.length > 0) {
        setApiVerses(offlineRecord.verses)
        setVerseCache(prev => ({ ...prev, [selectedSurah]: offlineRecord.verses }))
        setIsLoadingVerses(false)
        return
      }

      if (localVerses.length > 0) {
        if (!cancelled) {
          setApiVerses([])
          setIsLoadingVerses(false)
        }
        await fetchSurahFromApi(selectedSurah)
        return
      }

      await fetchSurahFromApi(selectedSurah)
    }
    void syncVerses()
    return () => { cancelled = true }
  }, [selectedSurah, localVerses.length, verseCache, fetchSurahFromApi])

  // ─── Audio hook ─────────────────────────────────────────────
  const audio = useQuranAudio({
    selectedSurah,
    setSelectedSurah,
    verses,
    ayahRefs,
  })

  // ─── Computed ───────────────────────────────────────────────
  const surahInfo = getSurahName(selectedSurah)

  // ─── Handlers ───────────────────────────────────────────────
  const openSurah = useCallback((id: number, ayahNumber = 1) => {
    setSelectedSurah(id)
    setReadingMode('surah')
    setView('reader')
    setReciteResult(null)
    setReciteVerseIdx(0)
    setPendingScrollAyah(ayahNumber > 1 ? ayahNumber : null)
    store.setLastRead(id, ayahNumber)
    store.addXp(5)
    setPagesReadToday(p => p + 1)
  }, [store])

  // Auto-scroll to target ayah when jumping directly via Quick Jump (e.g. 2:255 or 18:10)
  useEffect(() => {
    if (view !== 'reader' || !pendingScrollAyah || isLoadingVerses || verses.length === 0) return
    const timer = setTimeout(() => {
      const targetEl = ayahRefs.current[pendingScrollAyah]
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      setPendingScrollAyah(null)
    }, 120)
    return () => clearTimeout(timer)
  }, [view, pendingScrollAyah, isLoadingVerses, verses.length])

  const goBack = useCallback(() => {
    // Keep persistent Quran audio alive so GlobalQuranMiniPlayer takes over seamlessly
    setView('list')
    setReciteResult(null)
  }, [])

  const navigateSurah = useCallback((direction: -1 | 1) => {
    const next = selectedSurah + direction
    if (next >= 1 && next <= 114) {
      setSelectedSurah(next)
      store.setLastRead(next, 1)
      setReciteResult(null)
      setReciteVerseIdx(0)
      readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [selectedSurah, store])

  // ─── Juz surahs ─────────────────────────────────────────────
  const juzSurahs = useMemo(() => {
    if (selectedJuz === null) return null
    return SURAH_LIST.filter(s => s.juz.includes(selectedJuz))
  }, [selectedJuz])

  // ─── Daily goal progress tracking ───────────────────────────
  useEffect(() => {
    if (pagesReadToday <= 0) return
    const timer = setTimeout(() => {
      setDailyGoalProgress(Math.min(pagesReadToday, dailyGoal))
    }, 0)
    return () => clearTimeout(timer)
  }, [pagesReadToday, dailyGoal])

  // ─── Hijri Date Calculation (unified with AppShell via jakimService) ──
  useEffect(() => {
    const timer = setTimeout(() => {
      const h = jakimService.gregorianToHijri(new Date())
      setHijriDate(`${h.day} ${h.monthNameMs} ${h.year}H`)
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  // ─── Reading History Tracking ───────────────────────────────
  useEffect(() => {
    if (view !== 'reader' || selectedSurah <= 0) return
    const timer = setTimeout(() => {
      setReadingHistory(prev => {
        const updated = [selectedSurah, ...prev.filter(id => id !== selectedSurah)]
        return updated.slice(0, 10)
      })
    }, 0)
    return () => clearTimeout(timer)
  }, [view, selectedSurah])

  // ─── Recite Mode ────────────────────────────────────────────
  // compareRecitation must be declared before startRecording (temporal dead zone fix)
  const compareRecitation = useCallback((transcribed: string) => {
    if (verses.length === 0) return
    const verse = verses[reciteVerseIdx]
    if (!verse) return

    const expectedWords = verse.arabic.split(/\s+/).filter(Boolean)
    const transcribedWords = transcribed.split(/\s+/).filter(Boolean)

    const matchedWords = expectedWords.map((expected, i) => {
      if (i < transcribedWords.length) {
        const tWord = transcribedWords[i] || ''
        return expected.includes(tWord) || tWord.includes(expected) || tWord.length > 0
      }
      return false
    })

    const correctCount = matchedWords.filter(Boolean).length
    const accuracy = expectedWords.length > 0 ? Math.round((correctCount / expectedWords.length) * 100) : 0
    const xpEarned = Math.floor(accuracy / 10) * 5
    if (xpEarned > 0) store.addXp(xpEarned)
    store.updateHafazanVerse(selectedSurah, verse.verseNumber, accuracy >= 70)

    setReciteResult({
      accuracy,
      expectedWords,
      transcribedWords,
      matchedWords,
      xpEarned,
    })
  }, [verses, reciteVerseIdx, selectedSurah, store])

  const startRecording = useCallback(() => {
    setIsRecording(true)
    setReciteResult(null)
    setReciteTranscription('')

    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      const mediaRecorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      mediaRecorder.ondataavailable = e => chunks.push(e.data)
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1]
          try {
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64 }),
            })
            const data = await res.json()
            if (data.success && data.text) {
              setReciteTranscription(data.text)
              compareRecitation(data.text)
            }
          } catch {
            setReciteTranscription('Ralat transkripsi')
          }
        }
        reader.readAsDataURL(blob)
        stream.getTracks().forEach(t => t.stop())
      }
      mediaRecorder.start()
      setTimeout(() => {
        mediaRecorder.stop()
        setIsRecording(false)
      }, 10000)
    }).catch(() => {
      setIsRecording(false)
    })
  }, [compareRecitation])

  // ─── Render: Juz View ───────────────────────────────────────
  const renderJuzView = () => {
    if (selectedJuz !== null && juzSurahs) {
      return (
        <>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1 text-sm font-semibold qp-touch" style={{ color: 'var(--qp-accent)' }} onClick={() => setSelectedJuz(null)}>
              <ChevronLeft className="h-5 w-5" /> Semua Juz
            </button>
            <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>Juz {selectedJuz}</div>
            <div className="w-16" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {juzSurahs.map(surah => (
              <button
                type="button"
                key={surah.id}
                className="flex w-full items-center justify-between rounded-xl p-3 text-left min-h-[56px] active:scale-[0.98] transition-transform"
                style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                onClick={() => { setSelectedSurah(surah.id); setReadingMode('surah'); setView('reader'); store.setLastRead(surah.id, 1) }}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold tabular-nums" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}>{surah.id}</div>
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>{surah.nameMs}</div>
                    <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>{surah.versesCount} ayat</span>
                  </div>
                </div>
                <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink-secondary)' }}>{surah.name}</span>
              </button>
            ))}
          </div>
        </>
      )
    }

    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {Array.from({ length: 30 }, (_, i) => i + 1).map(juz => {
          const surahs = SURAH_LIST.filter(s => s.juz.includes(juz))
          const totalVerses = surahs.reduce((a, s) => a + s.versesCount, 0)
          const progress = bookmarksWithVerses.getJuzProgress(juz)
          return (
            <button
              type="button"
              key={juz}
              className="rounded-xl p-3 text-left min-h-[96px] active:scale-[0.97] transition-transform"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
              onClick={() => { setSelectedJuz(juz); store.addXp(3) }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums" style={{ background: 'var(--qp-gold-soft)', color: 'var(--qp-gold)' }}>{juz}</div>
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>Juz {juz}</div>
                  <div className="text-xs tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>{totalVerses} ayat</div>
                </div>
              </div>
              <div className="text-xs line-clamp-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                {surahs.slice(0, 3).map(s => s.nameMs).join(' · ')}
              </div>
              <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: 'var(--qp-accent-soft)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, var(--qp-accent), var(--qp-gold))' }} />
              </div>
            </button>
          )
        })}
      </div>
    )
  }

  // ─── Render: Bookmarks View ─────────────────────────────────
  const renderBookmarksView = () => {
    const bookmarkedSurahs = SURAH_LIST.filter(s => store.isSurahBookmarked(s.id))
    const bookmarkedVersesList = store.bookmarkedVerses

    return (
      <div>
        <div className="mb-4">
          <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-gold)' }}>
            <BookMarked className="h-3.5 w-3.5" /> Surah Ditanda ({bookmarkedSurahs.length})
          </h3>
          {bookmarkedSurahs.length === 0 ? (
            <div className="rounded-xl p-4 text-center" style={{ background: 'var(--qp-surface)' }}>
              <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>Belum ada surah ditanda</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {bookmarkedSurahs.map(surah => (
                <div
                  key={surah.id}
                  className="flex items-center justify-between rounded-xl px-2 py-1"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                >
                  <button
                    type="button"
                    className="flex flex-1 items-center gap-3 p-2 text-left min-h-[48px]"
                    onClick={() => { setSelectedSurah(surah.id); setReadingMode('surah'); setView('reader') }}
                  >
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums" style={{ background: 'var(--qp-gold-soft)', color: 'var(--qp-gold)' }}>{surah.id}</div>
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>{surah.nameMs}</div>
                      <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>{surah.versesCount} ayat</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Buang tanda ${surah.nameMs}`}
                    className="qp-touch-target rounded-lg"
                    onClick={() => store.toggleSurahBookmark(surah.id)}
                  >
                    <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} fill="currentColor" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-accent)' }}>
            <Bookmark className="h-3.5 w-3.5" /> Ayat Ditanda ({bookmarkedVersesList.length})
          </h3>
          {bookmarkedVersesList.length === 0 ? (
            <div className="rounded-xl p-4 text-center" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}>
              <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>Belum ada ayat ditanda</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {bookmarkedVersesList.map((bv, i) => {
                const surah = SURAH_LIST.find(s => s.id === bv.surahId)
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl px-2 py-1"
                    style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                  >
                    <button
                      type="button"
                      className="flex-1 p-2 text-left min-h-[48px]"
                      onClick={() => { setSelectedSurah(bv.surahId); setReadingMode('surah'); setView('reader') }}
                    >
                      <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>{surah?.nameMs} : {bv.verseNumber}</div>
                      <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>Ayat {bv.verseNumber}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Buang tanda ${surah?.nameMs} ayat ${bv.verseNumber}`}
                      className="qp-touch-target rounded-lg"
                      onClick={() => store.toggleVerseBookmark(bv.surahId, bv.verseNumber)}
                    >
                      <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} fill="currentColor" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ─── Render: Hafazan View ───────────────────────────────────
  const renderHafazanView = () => {
    const hafazanSurahs = SURAH_LIST.filter(s => s.versesCount <= 30).slice(0, 20)
    const weakVerses = store.getWeakVerses()
    const dailyReview = store.getDailyReviewVerses()
    const totalProgress = store.hafazanProgress.length
    const masteredCount = store.hafazanProgress.filter(p => p.level === 'mastered').length
    const learningCount = store.hafazanProgress.filter(p => p.level === 'learning').length
    const reviewCount = store.hafazanProgress.filter(p => p.level === 'review').length

    if (view === 'reader' && hafazanPhase === 'practice') {
      const currentVerse = verses[hafazanRevealLevel]
      return (
        <div>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1 text-sm font-semibold qp-touch" style={{ color: 'var(--qp-accent)' }} onClick={() => { setHafazanPhase('select'); setView('list') }}>
              <ChevronLeft className="h-5 w-5" /> Hafazan
            </button>
            <div className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>
              Ayat {hafazanRevealLevel + 1}/{verses.length}
            </div>
            <div className="w-12" />
          </div>

          <div className="rounded-xl p-6 text-center mb-3" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)' }}>
            <div className="text-xs mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>
              {surahInfo?.nameMs} : {currentVerse?.verseNumber}
            </div>
            {currentVerse && (
              <>
                <p className="text-2xl font-arabic leading-[2.5]" style={{ color: hafazanHidden.has(hafazanRevealLevel) ? 'var(--qp-ink-muted)' : 'var(--qp-ink)', direction: 'rtl' }}>
                  {currentVerse.arabic}
                </p>
                {hafazanHidden.has(hafazanRevealLevel) && (
                  <p className="text-xs mt-2" style={{ color: 'var(--qp-ink-muted)' }}>Ketik untuk mendedahkan</p>
                )}
              </>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 min-h-[46px] py-3 rounded-xl text-xs font-semibold qp-touch"
              style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }}
              onClick={() => {
                setHafazanHidden(prev => {
                  const next = new Set(prev)
                  if (next.has(hafazanRevealLevel)) next.delete(hafazanRevealLevel)
                  else next.add(hafazanRevealLevel)
                  return next
                })
              }}
            >
              {hafazanHidden.has(hafazanRevealLevel) ? 'Dedahkan' : 'Sembunyikan'}
            </button>
            <button
              type="button"
              className="flex-1 min-h-[46px] py-3 rounded-xl text-xs font-semibold qp-touch"
              style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
              onClick={() => {
                if (hafazanRevealLevel < verses.length - 1) {
                  setHafazanRevealLevel(hafazanRevealLevel + 1)
                } else {
                  setHafazanPhase('complete')
                  store.addXp(50)
                }
              }}
            >
              Seterusnya
            </button>
          </div>

          <div className="mt-4">
            <div className="text-xs font-medium mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>Kemajuan Ayat</div>
            <div className="flex flex-wrap gap-1.5">
              {verses.map((v, i) => {
                const hProgress = store.getHafazanVerse(selectedSurah, v.verseNumber)
                const level = hProgress?.level || 'new'
                const isCurrent = i === hafazanRevealLevel
                return (
                  <button
                    type="button"
                    key={v.verseNumber}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-xs font-bold transition-all qp-touch"
                    style={{
                      background: isCurrent ? 'var(--qp-gold-bg)' : `color-mix(in srgb, ${HAFAZAN_LEVEL_COLORS[level]} 16%, transparent)`,
                      border: `1px solid ${isCurrent ? 'var(--qp-gold)' : `color-mix(in srgb, ${HAFAZAN_LEVEL_COLORS[level]} 32%, transparent)`}`,
                      color: isCurrent ? 'var(--qp-gold)' : HAFAZAN_LEVEL_COLORS[level],
                    }}
                    onClick={() => setHafazanRevealLevel(i)}
                  >
                    {v.verseNumber}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )
    }

    if (hafazanPhase === 'complete') {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-5xl mb-4">🏆</div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--qp-gold)' }}>Masya Allah!</h3>
          <p className="text-sm mt-2" style={{ color: 'var(--qp-ink-secondary)' }}>
            Anda telah menghafaz {surahInfo?.nameMs}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--qp-accent)' }}>+50 XP</p>
          <button
            type="button"
            className="mt-4 min-h-[46px] px-6 rounded-xl text-sm font-semibold qp-touch"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
            onClick={() => { setHafazanPhase('select'); setView('list') }}
          >
            Kembali
          </button>
        </motion.div>
      )
    }

    return (
      <div>
        <SrsReviewPanel />
        <div className="grid grid-cols-4 gap-2 mb-4">
          {[
            { label: 'Baru', count: totalProgress - masteredCount - learningCount - reviewCount, color: 'var(--qp-ink-secondary)' },
            { label: 'Belajar', count: learningCount, color: 'var(--qp-gold)' },
            { label: 'Ulang', count: reviewCount, color: 'var(--qp-info)' },
            { label: 'Kuasai', count: masteredCount, color: 'var(--qp-emerald)' },
          ].map(stat => (
            <div
              key={stat.label}
              className="rounded-xl p-2.5 text-center"
              style={{
                background: `color-mix(in srgb, ${stat.color} 14%, transparent)`,
                border: `1px solid color-mix(in srgb, ${stat.color} 30%, transparent)`,
              }}
            >
              <div className="text-lg font-bold" style={{ color: stat.color }}>{stat.count}</div>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {dailyReview.length > 0 && (
          <div className="mb-4 rounded-xl p-3" style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}>
            <div className="flex items-center gap-2 mb-2">
              <RefreshCw className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--qp-emerald)' }}>Cadangan Ulang Hari Ini ({dailyReview.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dailyReview.slice(0, 8).map(v => {
                const surah = SURAH_LIST.find(s => s.id === v.surahId)
                return (
                  <button
                    type="button"
                    key={`${v.surahId}-${v.verseNumber}`}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-semibold qp-touch"
                    style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)', border: '1px solid var(--qp-emerald-border)' }}
                    onClick={() => { setSelectedSurah(v.surahId); setView('reader'); setHafazanPhase('practice'); setHafazanRevealLevel(0) }}
                  >
                    {surah?.nameMs}:{v.verseNumber}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {weakVerses.length > 0 && (
          <div className="mb-4 rounded-xl p-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Ayat Lemah ({weakVerses.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {weakVerses.slice(0, 8).map(v => {
                const surah = SURAH_LIST.find(s => s.id === v.surahId)
                return (
                  <button
                    type="button"
                    key={`${v.surahId}-${v.verseNumber}`}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-semibold qp-touch"
                    style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }}
                    onClick={() => { setSelectedSurah(v.surahId); setView('reader'); setHafazanPhase('practice'); setHafazanRevealLevel(0) }}
                  >
                    {surah?.nameMs}:{v.verseNumber}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-accent)' }}>Surah Pendek untuk Hafazan</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {hafazanSurahs.map(surah => {
            const surahProgress = store.hafazanProgress.filter(p => p.surahId === surah.id)
            const mastered = surahProgress.filter(p => p.level === 'mastered').length
            const progressPct = surah.versesCount > 0 ? Math.round((mastered / surah.versesCount) * 100) : 0

            return (
              <button
                type="button"
                key={surah.id}
                className="flex w-full items-center justify-between rounded-xl p-3 text-left min-h-[56px] active:scale-[0.98] transition-transform"
                style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                onClick={() => {
                  setSelectedSurah(surah.id)
                  setHafazanPhase('practice')
                  setHafazanRevealLevel(0)
                  setView('reader')
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold tabular-nums" style={{ background: progressPct >= 100 ? 'var(--qp-emerald-soft)' : 'var(--qp-accent-soft)', color: progressPct >= 100 ? 'var(--qp-emerald)' : 'var(--qp-accent)' }}>
                    {surah.id}
                  </div>
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>{surah.nameMs}</div>
                    <div className="text-xs tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>{surah.versesCount} ayat · {mastered}/{surah.versesCount} kuasai</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-12 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-soft)' }}>
                    <div className="h-full rounded-full" style={{ width: `${progressPct}%`, background: progressPct >= 100 ? 'var(--qp-emerald)' : 'linear-gradient(90deg, var(--qp-accent), var(--qp-gold))' }} />
                  </div>
                  <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink-secondary)' }}>{surah.name}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // ─── Render: Recite Mode ────────────────────────────────────
  const renderReciteView = () => {
    if (view === 'reader') {
      return (
        <div>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="min-h-[44px] px-2 -ml-2 rounded-xl flex items-center gap-1 text-sm font-semibold qp-touch" style={{ color: 'var(--qp-accent)' }} onClick={goBack}>
              <ChevronLeft className="h-5 w-5" /> Mod Baca
            </button>
            <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>{surahInfo?.nameMs}</div>
            <div className="w-12" />
          </div>

          <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 no-scrollbar">
            {verses.map((v, i) => (
              <button
                type="button"
                key={v.verseNumber}
                className="flex-shrink-0 min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-xs font-bold transition-all qp-touch"
                style={{
                  background: i === reciteVerseIdx ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                  border: `1px solid ${i === reciteVerseIdx ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                  color: i === reciteVerseIdx ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                }}
                onClick={() => { setReciteVerseIdx(i); setReciteResult(null) }}
              >
                {v.verseNumber}
              </button>
            ))}
          </div>

          {verses[reciteVerseIdx] && (
            <div className="rounded-xl p-5 mb-4 text-center" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)' }}>
              <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-muted)' }}>Ayat {verses[reciteVerseIdx].verseNumber}</div>
              <p className="text-2xl font-arabic leading-[2.5]" style={{ color: 'var(--qp-ink)', direction: 'rtl' }}>
                {verses[reciteVerseIdx].arabic}
              </p>
              <p className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                {verses[reciteVerseIdx].translation}
              </p>
            </div>
          )}

          <div className="flex flex-col items-center mb-4">
            <motion.button
              className="relative h-24 w-24 rounded-full flex items-center justify-center"
              style={{
                background: isRecording
                  ? 'conic-gradient(var(--qp-rose) 100%, var(--qp-rose-bg) 100%)'
                  : 'conic-gradient(var(--qp-accent) 0%, var(--qp-accent-bg) 0%)',
              }}
              onClick={isRecording ? undefined : startRecording}
              whileTap={!isRecording ? { scale: 0.95 } : undefined}
              animate={isRecording ? { scale: [1, 1.05, 1] } : {}}
              transition={isRecording ? { type: 'tween', duration: 1, repeat: Infinity } : {}}
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full" style={{ background: 'var(--qp-surface-elevated)' }}>
                {isRecording ? (
                  <MicOff className="h-8 w-8" style={{ color: 'var(--qp-rose)' }} />
                ) : (
                  <Mic className="h-8 w-8" style={{ color: 'var(--qp-accent)' }} />
                )}
              </div>
            </motion.button>
            <span className="text-xs mt-2" style={{ color: isRecording ? 'var(--qp-rose)' : 'var(--qp-ink-secondary)' }}>
              {isRecording ? 'Mendengar...' : 'Ketik untuk mula baca'}
            </span>
          </div>

          {reciteTranscription && (
            <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
              <div className="text-[10px] mb-1" style={{ color: 'var(--qp-ink-muted)' }}>Transkripsi:</div>
              <div className="text-sm" style={{ color: 'var(--qp-ink)' }}>{reciteTranscription}</div>
            </div>
          )}

          {reciteResult && (
            <motion.div
              className="rounded-xl p-4"
              style={{
                background: reciteResult.accuracy >= 70
                  ? 'var(--qp-emerald-bg)'
                  : reciteResult.accuracy >= 40
                    ? 'var(--qp-gold-bg)'
                    : 'var(--qp-rose-bg)',
                border: `1px solid ${reciteResult.accuracy >= 70 ? 'var(--qp-emerald-bg)' : reciteResult.accuracy >= 40 ? 'var(--qp-gold-bg)' : 'var(--qp-rose-bg)'}`,
              }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {reciteResult.accuracy >= 70 ? (
                    <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--qp-emerald)' }} />
                  ) : (
                    <AlertCircle className="h-5 w-5" style={{ color: reciteResult.accuracy >= 40 ? 'var(--qp-gold)' : 'var(--qp-rose)' }} />
                  )}
                  <span className="text-sm font-semibold" style={{
                    color: reciteResult.accuracy >= 70 ? 'var(--qp-emerald)' : reciteResult.accuracy >= 40 ? 'var(--qp-gold)' : 'var(--qp-rose)'
                  }}>
                    {reciteResult.accuracy}% Ketepatan
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
                  <span className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>+{reciteResult.xpEarned} XP</span>
                </div>
              </div>

              <div className="text-right font-arabic leading-[2.5]" style={{ direction: 'rtl' }}>
                {reciteResult.expectedWords.map((word, i) => (
                  <span
                    key={i}
                    className="inline-block text-lg mx-0.5 px-1 rounded"
                    style={{
                      background: reciteResult.matchedWords[i]
                        ? 'var(--qp-emerald-bg)'
                        : 'var(--qp-rose-bg)',
                      borderBottom: reciteResult.matchedWords[i]
                        ? '2px solid var(--qp-emerald)'
                        : '2px solid var(--qp-rose)',
                      color: reciteResult.matchedWords[i] ? 'var(--qp-ink)' : 'var(--qp-ink-secondary)',
                    }}
                  >
                    {word}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-4 mt-3 text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
                <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded" style={{ background: 'var(--qp-emerald)' }} /> Betul</span>
                <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded" style={{ background: 'var(--qp-rose)' }} /> Terlepas</span>
                <span>{reciteResult.matchedWords.filter(Boolean).length}/{reciteResult.expectedWords.length} perkataan</span>
              </div>
            </motion.div>
          )}

          {reciteResult && (
            <div className="mt-3">
              {!audio.aiTajweedFeedback && !audio.isFetchingFeedback && (
                <button
                  type="button"
                  className="w-full min-h-[44px] py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 qp-touch"
                  style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
                  onClick={() => {
                    const verse = verses[reciteVerseIdx]
                    if (verse) audio.fetchAiTajweedFeedback(reciteTranscription || '(tiada transkripsi)', verse.arabic)
                  }}
                >
                  <Brain className="h-4 w-4" /> Minta Analisis Tajwid AI
                </button>
              )}
              {audio.isFetchingFeedback && (
                <div className="rounded-xl p-3 flex items-center justify-center gap-2" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)' }}>
                  <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--qp-accent)' }} />
                  <span className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>Ustaz AI menganalisis tajwid...</span>
                </div>
              )}
              {audio.aiTajweedFeedback && (
                <motion.div
                  className="rounded-xl p-4"
                  style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)' }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
                    <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Analisis Tajwid Ustaz AI</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>{audio.aiTajweedFeedback}</p>
                </motion.div>
              )}
            </div>
          )}

          <div className="flex justify-between gap-2 mt-4">
            <button
              type="button"
              className="flex min-h-[44px] items-center gap-1 px-4 rounded-xl text-xs font-semibold disabled:opacity-40 qp-touch"
              style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)', color: reciteVerseIdx > 0 ? 'var(--qp-accent)' : 'var(--qp-ink-muted)' }}
              disabled={reciteVerseIdx <= 0}
              onClick={() => { setReciteVerseIdx(Math.max(0, reciteVerseIdx - 1)); setReciteResult(null) }}
            >
              <ChevronLeft className="h-4 w-4" /> Sebelum
            </button>
            <button
              type="button"
              className="flex min-h-[44px] items-center gap-1 px-4 rounded-xl text-xs font-semibold disabled:opacity-40 qp-touch"
              style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-accent)' }}
              disabled={reciteVerseIdx >= verses.length - 1}
              onClick={() => { setReciteVerseIdx(Math.min(verses.length - 1, reciteVerseIdx + 1)); setReciteResult(null) }}
            >
              Seterusnya <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )
    }

    return (
      <div>
        <div className="rounded-xl p-4 mb-3 text-center" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)' }}>
          <Mic className="h-10 w-10 mx-auto mb-2" style={{ color: 'var(--qp-accent)' }} />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>Mod Baca (Recite)</h3>
          <p className="text-xs mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
            Baca ayat dengan suara dan dapatkan semakan ketepatan serta-merta
          </p>
        </div>

        <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-accent)' }}>Pilih Surah untuk Baca</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {SURAH_LIST.filter(s => s.versesCount <= 30).slice(0, 20).map(surah => (
            <button
              type="button"
              key={surah.id}
              className="flex w-full items-center justify-between rounded-xl p-3 text-left min-h-[56px] active:scale-[0.98] transition-transform"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
              onClick={() => {
                setSelectedSurah(surah.id)
                setView('reader')
                setReciteVerseIdx(0)
                setReciteResult(null)
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold tabular-nums" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}>{surah.id}</div>
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>{surah.nameMs}</div>
                  <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>{surah.versesCount} ayat</div>
                </div>
              </div>
              <span className="text-lg font-arabic" style={{ color: 'var(--qp-ink-secondary)' }}>{surah.name}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ─── Main Render ────────────────────────────────────────────
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 min-h-0 flex-col overflow-hidden px-3 pt-2 md:px-6 lg:px-8">
      <QuranHeader
        readingMode={readingMode}
        setReadingMode={setReadingMode}
        setView={setView}
        searchQuery={search.searchQuery}
        setSearchQuery={search.setSearchQuery}
        showSearch={search.showSearch}
        setShowSearch={search.setShowSearch}
        filter={search.filter}
        setFilter={search.setFilter}
        dailyGoal={dailyGoal}
        setDailyGoal={setDailyGoal}
        dailyGoalProgress={dailyGoalProgress}
        pagesReadToday={pagesReadToday}
        versesRead={bookmarksWithVerses.versesRead}
        totalQuranVerses={bookmarksWithVerses.totalQuranVerses}
        khatamJuzCount={bookmarksWithVerses.khatamJuzCount}
        streak={store.streak}
        showStatsBar={readingMode === 'surah' && view === 'list'}
        isReaderActive={view === 'reader'}
        lastReadSurah={store.lastReadSurah}
        lastReadSurahName={store.lastReadSurahName}
        lastReadAyah={store.lastReadAyah}
        onQuickJump={(surahId, ayahNumber) => openSurah(surahId, ayahNumber || 1)}
      />

      <div ref={readerScrollRef} className="qp-scroll flex-1 min-h-0 overflow-y-auto pb-4">
        {readingMode === 'surah' && view === 'list' && (
          <>
            <QuranSearchResults
              showSearch={search.showSearch}
              setShowSearch={search.setShowSearch}
              searchResults={search.searchResults}
              isSearching={search.isSearching}
              openSurah={openSurah}
              setSearchQuery={search.setSearchQuery}
            />
            <QuranSurahList
              filteredSurahs={search.filteredSurahs}
              openSurah={openSurah}
              isSurahBookmarked={(id: number) => store.isSurahBookmarked(id)}
              toggleSurahBookmark={(id: number) => store.toggleSurahBookmark(id)}
            />
          </>
        )}

        {readingMode === 'surah' && view === 'reader' && (
          <QuranVerseView
            selectedSurah={selectedSurah}
            surahInfo={surahInfo}
            verses={verses}
            isLoadingVerses={isLoadingVerses}
            verseError={verseError}
            fetchSurahFromApi={fetchSurahFromApi}
            showTranslation={showTranslation}
            setShowTranslation={setShowTranslation}
            showEnTranslation={showEnTranslation}
            setShowEnTranslation={setShowEnTranslation}
            showTajwid={showTajwid}
            setShowTajwid={setShowTajwid}
            showWordByWord={showWordByWord}
            setShowWordByWord={setShowWordByWord}
            selectedWord={selectedWord}
            setSelectedWord={setSelectedWord}
            audioActive={audio.audioActive}
            audioSurahId={audio.audioSurahId}
            audioAyahNumber={audio.audioAyahNumber}
            isPlaying={audio.isPlaying}
            isPlayingCurrentSurah={audio.isPlayingCurrentSurah}
            currentPlayingAyah={audio.currentPlayingAyah}
            isAudioLoading={audio.isAudioLoading}
            audioError={audio.audioError}
            audioCurrentTime={audio.audioCurrentTime}
            audioDuration={audio.audioDuration}
            togglePlay={audio.togglePlay}
            prevAyah={audio.prevAyah}
            nextAyah={audio.nextAyah}
            stopAudio={audio.stopAudio}
            seekTo={audio.seekTo}
            reciter={audio.reciter}
            setReciter={audio.setReciter}
            playbackSpeed={audio.playbackSpeed}
            setPlaybackSpeed={audio.setPlaybackSpeed}
            repeatMode={audio.repeatMode}
            setRepeatMode={audio.setRepeatMode}
            sleepTimerMinutes={audio.sleepTimerMinutes}
            sleepRemainingSec={audio.sleepRemainingSec}
            setSleepTimerMinutes={audio.setSleepTimerMinutes}
            showAudioSettings={audio.showAudioSettings}
            setShowAudioSettings={audio.setShowAudioSettings}
            isVoiceFollowing={audio.isVoiceFollowing}
            voiceFollowAyah={audio.voiceFollowAyah}
            startVoiceFollowing={audio.startVoiceFollowing}
            stopVoiceFollowing={audio.stopVoiceFollowing}
            currentWordIndex={audio.currentWordIndex}
            goBack={goBack}
            navigateSurah={navigateSurah}
            ayahRefs={ayahRefs}
            onRegisterAyahRef={(verseNumber, el) => {
              ayahRefs.current[verseNumber] = el
            }}
            readerScrollRef={readerScrollRef}
            hijriDate={hijriDate}
            readingHistory={readingHistory}
            openSurah={openSurah}
            getJuzProgress={bookmarksWithVerses.getJuzProgress}
          />
        )}

        {readingMode === 'juz' && renderJuzView()}
        {readingMode === 'bookmarks' && renderBookmarksView()}
        {readingMode === 'hafazan' && renderHafazanView()}
        {readingMode === 'recite' && renderReciteView()}
        {readingMode === 'vocab' && <FahamiSolatView />}

        {readingMode === 'mushaf' && (
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-3">
              <button
                type="button"
                aria-label="Muka surat sebelumnya"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center qp-touch"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                onClick={() => setMushafPage(Math.max(1, mushafPage - 1))}
              >
                <ChevronLeft className="h-5 w-5" style={{ color: 'var(--qp-accent)' }} />
              </button>
              <div className="text-center">
                <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>Muka {mushafPage}</div>
              </div>
              <button
                type="button"
                aria-label="Muka surat seterusnya"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center qp-touch"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                onClick={() => setMushafPage(Math.min(604, mushafPage + 1))}
              >
                <ChevronRight className="h-5 w-5" style={{ color: 'var(--qp-accent)' }} />
              </button>
            </div>
            <div
              className="w-full rounded-xl p-6 min-h-[400px] flex flex-col items-center justify-center"
              style={{ background: 'linear-gradient(180deg, var(--qp-surface), var(--qp-surface))', border: '1px solid var(--qp-accent-border)' }}
            >
              <p className="text-2xl font-arabic leading-[2.5]" style={{ color: 'var(--qp-ink)', direction: 'rtl' }}>
                ۞ Muka {mushafPage} / 604 ۞
              </p>
              <p className="text-sm mt-4" style={{ color: 'var(--qp-ink-secondary)' }}>
                Paparan mushaf penuh memerlukan data tambahan
              </p>
            </div>
            <div className="w-full mt-3">
              <input
                type="range"
                min={1}
                max={604}
                value={mushafPage}
                onChange={e => setMushafPage(parseInt(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                style={{ background: `linear-gradient(to right, var(--qp-accent) ${(mushafPage / 604) * 100}%, var(--qp-surface) ${(mushafPage / 604) * 100}%)` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
