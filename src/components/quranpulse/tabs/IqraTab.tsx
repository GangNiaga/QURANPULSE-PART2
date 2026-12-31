'use client'
import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useShallow } from 'zustand/react/shallow'
import { motion, AnimatePresence } from 'framer-motion'
import {
  GraduationCap, BookOpen, Brain, Target, MessageCircle, Mic, X, Send,
  Zap, Flame, Volume2, Play, Pause, Star, CheckCircle,
  Award, Shield, ChevronLeft, ChevronRight, Lock, Calendar,
  AlertCircle, RotateCcw, Check, MicOff,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  type IqraSubTab, type PracticeMode, type LetterFilter, type ChatMsg, type BadgeCtx,
  IQRA_BOOKS, ENHANCED_LETTERS, BADGES, DAILY_CHALLENGES,
  HAFAZAN_SURAHS, TAJWID_CATEGORIES,
  MAKHRAJ_DATA, SIFAT_HURUF,
  TAFSIR_HURUF_FUNGSI, HARAKAT_COLORS,
  HARAKAT_DATA, TANWIN_MAD_DATA, MAD_DETAIL,
} from './iqra/types'
import { IqraBookNavigator } from './iqra/IqraBookNavigator'
import { IqraBookPageReader } from './iqra/IqraBookPageReader'
import { IqraProgressCardModal } from './iqra/IqraProgressCardModal'
import { IQRA_PAGE_CONTENT } from './iqra/iqra-pages'
import { PAGES_PER_BOOK, TOTAL_IQRA_PAGES } from '@/lib/iqra-book-data'
import { resolveHijaiyahAudioUrl } from '@/lib/hijaiyah-audio'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'

function IqraSubLoading() {
  return (
    <div className="p-4 space-y-3" aria-busy="true">
      <div className="qp-skeleton h-28 w-full rounded-2xl" />
      <div className="qp-skeleton h-24 w-full rounded-2xl" />
    </div>
  )
}

const IqraTajwidExplorer = dynamic(() => import('./iqra/IqraTajwidExplorer').then((m) => m.IqraTajwidExplorer), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraWritingPractice = dynamic(() => import('./iqra/IqraWritingPractice').then((m) => m.IqraWritingPractice), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraQalqalahPractice = dynamic(() => import('./iqra/IqraQalqalahPractice').then((m) => m.IqraQalqalahPractice), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraSpeedReading = dynamic(() => import('./iqra/IqraSpeedReading').then((m) => m.IqraSpeedReading), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraIkhfaIqlabPractice = dynamic(() => import('./iqra/IqraIkhfaIqlabPractice').then((m) => m.IqraIkhfaIqlabPractice), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraLamJalalahPractice = dynamic(() => import('./iqra/IqraLamJalalahPractice').then((m) => m.IqraLamJalalahPractice), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraTajwidReadingView = dynamic(() => import('./iqra/IqraTajwidReadingView').then((m) => m.IqraTajwidReadingView), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraWeakAreaDashboard = dynamic(() => import('./iqra/IqraWeakAreaDashboard').then((m) => m.IqraWeakAreaDashboard), { ssr: false, loading: () => <IqraSubLoading /> })
const IqraFamilyPanel = dynamic(() => import('./iqra/IqraFamilyPanel').then((m) => m.IqraFamilyPanel), { ssr: false })

// ============ Main Component ============
export function IqraTab() {
  const {
    iqraBook, iqraPage, setIqraBook, setIqraPage, xp, streak, addXp,
    iqraCompletedPages, markIqraPageComplete,
    iqraTajwidMastered, toggleTajwidRuleMastered,
    iqraHafazanProgress, updateIqraHafazanProgress,
    childProfiles, activeChildId, markChildIqraPage,
    iqraPaperTheme, setIqraPaperTheme,
    iqraStuckCells, toggleIqraStuckCell, clearIqraStuckForPage,
    iqraEbtaPassed, markIqraEbtaPassed,
    iqraProgressRecords, addIqraProgressRecord, deleteIqraProgressRecord,
    setQuranInitialMode, setActiveTab,
  } = useQuranPulseStore(
    useShallow((s) => ({
      iqraBook: s.iqraBook,
      iqraPage: s.iqraPage,
      setIqraBook: s.setIqraBook,
      setIqraPage: s.setIqraPage,
      xp: s.xp,
      streak: s.streak,
      addXp: s.addXp,
      iqraCompletedPages: s.iqraCompletedPages,
      markIqraPageComplete: s.markIqraPageComplete,
      iqraTajwidMastered: s.iqraTajwidMastered,
      toggleTajwidRuleMastered: s.toggleTajwidRuleMastered,
      iqraHafazanProgress: s.iqraHafazanProgress,
      updateIqraHafazanProgress: s.updateIqraHafazanProgress,
      childProfiles: s.childProfiles,
      activeChildId: s.activeChildId,
      markChildIqraPage: s.markChildIqraPage,
      iqraPaperTheme: s.iqraPaperTheme,
      setIqraPaperTheme: s.setIqraPaperTheme,
      iqraStuckCells: s.iqraStuckCells,
      toggleIqraStuckCell: s.toggleIqraStuckCell,
      clearIqraStuckForPage: s.clearIqraStuckForPage,
      iqraEbtaPassed: s.iqraEbtaPassed,
      markIqraEbtaPassed: s.markIqraEbtaPassed,
      iqraProgressRecords: s.iqraProgressRecords,
      addIqraProgressRecord: s.addIqraProgressRecord,
      deleteIqraProgressRecord: s.deleteIqraProgressRecord,
      setQuranInitialMode: s.setQuranInitialMode,
      setActiveTab: s.setActiveTab,
    }))
  )
  const [subTab, setSubTab] = useState<IqraSubTab>('belajar')
  const [progressCardOpen, setProgressCardOpen] = useState(false)
  const [progressCardStuckCount, setProgressCardStuckCount] = useState(0)
  const activeChild = useMemo(
    () => childProfiles.find((c) => c.id === activeChildId) || null,
    [childProfiles, activeChildId]
  )
  const activeProfileId = activeChild ? activeChild.id : 'utama'
  const activeProfileName = activeChild ? activeChild.name : 'Profil Utama'
  const activeCompletedSource = activeChild ? activeChild.completedPages : iqraCompletedPages
  // Derive Sets from store arrays for local usage (wrapped in useMemo to avoid recreating on every render)
  const completedPages = useMemo(() => new Set(activeCompletedSource), [activeCompletedSource])
  const tajwidMastered = useMemo(() => new Set(iqraTajwidMastered), [iqraTajwidMastered])
  const hafazanProgress = iqraHafazanProgress
  const [letterFilter, setLetterFilter] = useState<LetterFilter>('all')
  const [showAITutor, setShowAITutor] = useState(false)
  const [showLetterDetail, setShowLetterDetail] = useState<number | null>(null)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flashcard')
  const [flashcardIdx, setFlashcardIdx] = useState(0)
  const [flashcardFlipped, setFlashcardFlipped] = useState(false)
  const [quizQuestion, setQuizQuestion] = useState<{ letter: string; answer: string; options: string[] } | null>(null)
  const [quizScore, setQuizScore] = useState(0)
  const [matchingPairs, setMatchingPairs] = useState<Array<{ id: number; arabic: string; name: string; matched: boolean }>>([])
  const [selectedMatch, setSelectedMatch] = useState<number | null>(null)
  const [matchScore, setMatchScore] = useState(0)
  const [aiMessages, setAiMessages] = useState<ChatMsg[]>([])
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const [playingAudio, setPlayingAudio] = useState<string | null>(null)
  const [challengeXp, setChallengeXp] = useState(0)
  const [writingLetter, setWritingLetter] = useState(0)
  const [writingFeedback, setWritingFeedback] = useState<string | null>(null)
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const [learningMode, setLearningMode] = useState<'kids' | 'adult'>('kids')
  const [view, setView] = useState<'books' | 'reader' | 'letters' | 'tajwid' | 'combined' | 'makhraj' | 'connected' | 'tafsir' | 'genius' | 'stroke' | 'weak-area' | 'tajwid-reading' | 'explorer'>('books')
  const [geniusMode, setGeniusMode] = useState(false)
  const autoPlayRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ASR pronunciation practice state
  const [asrRecording, setAsrRecording] = useState(false)
  const [asrProcessing, setAsrProcessing] = useState(false)
  const [asrResult, setAsrResult] = useState<string | null>(null)
  const [asrScore, setAsrScore] = useState<{ correct: number; total: number; details: Array<{ char: string; expected: string; got: string; match: boolean }> } | null>(null)
  const [asrError, setAsrError] = useState<string | null>(null)
  const [asrCurrentIdx, setAsrCurrentIdx] = useState(0)
  const [asrMicPermission, setAsrMicPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown')
  const asrMediaRecorderRef = useRef<MediaRecorder | null>(null)
  const asrChunksRef = useRef<Blob[]>([])

  // Derived values
  const currentBook = IQRA_BOOKS.find(b => b.id === iqraBook) || IQRA_BOOKS[0]
  const pageKey = `${iqraBook}-${iqraPage}`
  const totalPagesCompleted = completedPages.size
  const overallProgress = Math.round((totalPagesCompleted / TOTAL_IQRA_PAGES) * 100)

  const bookCompletedCount = useCallback((bookId: number) => {
    return [...completedPages].filter(p => p.startsWith(`${bookId}-`)).length
  }, [completedPages])

  const bookProgress = useCallback((bookId: number) => {
    const done = [...completedPages].filter(p => p.startsWith(`${bookId}-`)).length
    return Math.min(100, Math.round((done / PAGES_PER_BOOK) * 100))
  }, [completedPages])

  const totalTajwidRules = TAJWID_CATEGORIES.reduce((s, c) => s + c.rules.length, 0)
  const totalHafazanVerses = HAFAZAN_SURAHS.reduce((s, v) => s + v.verses, 0)
  const hafazanVersesDone = Object.values(hafazanProgress).reduce((s, v) => s + v, 0)

  // Badge computation
  const completedLettersCount = [...completedPages].filter(p => p.startsWith('1-')).length >= 5 ? 29 : [...completedPages].filter(p => p.startsWith('1-')).length * 6
  const booksCompletedCount = IQRA_BOOKS.filter(b => bookProgress(b.id) === 100).length
  const surahsHafazCount = Object.entries(hafazanProgress).filter(([id, v]) => {
    const surah = HAFAZAN_SURAHS.find(s => s.id === Number(id))
    return surah && v >= surah.verses
  }).length

  const badgeCtx: BadgeCtx = {
    completedLetters: Math.min(29, completedLettersCount),
    harakaatMastered: bookProgress(2) >= 50 ? 3 : bookProgress(2) >= 20 ? 1 : 0,
    tajwidRules: tajwidMastered.size,
    surahsHafaz: surahsHafazCount,
    booksCompleted: booksCompletedCount,
    streak,
  }

  const earnedBadges = useMemo(
    () =>
      BADGES.filter((b) =>
        b.condition({
          completedLetters: badgeCtx.completedLetters,
          harakaatMastered: badgeCtx.harakaatMastered,
          tajwidRules: badgeCtx.tajwidRules,
          surahsHafaz: badgeCtx.surahsHafaz,
          booksCompleted: badgeCtx.booksCompleted,
          streak: badgeCtx.streak,
        })
      ).map((b) => b.id),
    [
      badgeCtx.completedLetters,
      badgeCtx.harakaatMastered,
      badgeCtx.tajwidRules,
      badgeCtx.surahsHafaz,
      badgeCtx.booksCompleted,
      badgeCtx.streak,
    ]
  )

  const prevEarnedBadgesRef = useRef<string[]>(earnedBadges)
  useEffect(() => {
    const prev = prevEarnedBadgesRef.current
    const newBadges = earnedBadges.filter((b) => !prev.includes(b))
    prevEarnedBadgesRef.current = earnedBadges
    if (newBadges.length > 0) {
      addXp(newBadges.length * 50)
    }
  }, [earnedBadges, addXp])

  // Daily challenge
  const dailySeed = Math.floor(Date.now() / 86400000)
  const dailyChallengeIdx = dailySeed % DAILY_CHALLENGES.length
  const dailyChallenge = DAILY_CHALLENGES[dailyChallengeIdx]
  const dailyItem = dailyChallenge.items[dailySeed % dailyChallenge.items.length]

  // JAKIM skill level
  const overallMastery = Math.round((overallProgress + (tajwidMastered.size / totalTajwidRules) * 100 + (hafazanVersesDone / totalHafazanVerses) * 100) / 3)
  const jakimLevel: { level: string; color: string } = overallMastery >= 75 ? { level: 'Lanjutan (Advanced)', color: 'var(--qp-gold)' } : overallMastery >= 40 ? { level: 'Pertengahan (Intermediate)', color: 'var(--qp-accent)' } : { level: 'Pemula (Beginner)', color: 'var(--qp-accent)' }

  // Filtered letters
  const filteredLetters = useMemo(
    () =>
      letterFilter === 'harakat' || letterFilter === 'tanwin' || letterFilter === 'mad'
        ? []
        : ENHANCED_LETTERS.filter(() => letterFilter === 'all' || letterFilter === 'hijaiyah'),
    [letterFilter]
  )

  // Active HTMLAudioElement ref so tapping a new lesson stops prior sound cleanly
  const activeAudioRef = useRef<HTMLAudioElement | null>(null)
  const activeAudioObjectUrlRef = useRef<string | null>(null)

  const stopActiveIqraAudio = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause()
      activeAudioRef.current.onended = null
      activeAudioRef.current.onerror = null
      activeAudioRef.current = null
    }
    if (activeAudioObjectUrlRef.current) {
      URL.revokeObjectURL(activeAudioObjectUrlRef.current)
      activeAudioObjectUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stopActiveIqraAudio()
  }, [stopActiveIqraAudio])

  // Audio playback — prefer native Hijaiyah MP3 files, fall back to Gemini TTS
  const playAudio = useCallback(async (text: string, id: string, speed?: number) => {
    if (playingAudio === id) {
      stopActiveIqraAudio()
      setPlayingAudio(null)
      return
    }
    stopActiveIqraAudio()
    setPlayingAudio(id)
    const playbackRate = Math.min(2.0, Math.max(0.5, speed || audioSpeed))
    try {
      const nativeMp3Url = resolveHijaiyahAudioUrl(text)
      if (nativeMp3Url) {
        const audio = new Audio(nativeMp3Url)
        activeAudioRef.current = audio
        audio.playbackRate = playbackRate
        audio.onended = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null
            setPlayingAudio(null)
          }
        }
        audio.onerror = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null
            setPlayingAudio(null)
          }
        }
        await audio.play()
        return
      }

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: 'Kore', speed: playbackRate }),
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        activeAudioObjectUrlRef.current = url
        const audio = new Audio(url)
        activeAudioRef.current = audio
        audio.playbackRate = playbackRate
        audio.onended = () => {
          if (activeAudioRef.current === audio) {
            stopActiveIqraAudio()
            setPlayingAudio(null)
          }
        }
        audio.onerror = () => {
          if (activeAudioRef.current === audio) {
            stopActiveIqraAudio()
            setPlayingAudio(null)
          }
        }
        await audio.play()
      } else {
        setPlayingAudio(null)
      }
    } catch {
      setPlayingAudio(null)
    }
  }, [playingAudio, audioSpeed, stopActiveIqraAudio])

  // Auto-play
  const startAutoPlay = useCallback(() => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false)
      if (autoPlayRef.current) clearTimeout(autoPlayRef.current)
      return
    }
    setIsAutoPlaying(true)
    let idx = 0
    const playNext = () => {
      if (idx >= filteredLetters.length) { setIsAutoPlaying(false); return }
      const letter = filteredLetters[idx]
      playAudio(letter.name, `auto-${letter.id}`)
      idx++
      autoPlayRef.current = setTimeout(playNext, 2500)
    }
    playNext()
  }, [isAutoPlaying, filteredLetters, playAudio])

  // Handlers
  const handleHarakatChallenge = useCallback((choice: string) => {
    const correct = dailyItem
    if (choice.includes(correct.charAt(0))) {
      setChallengeXp(prev => prev + 20)
      addXp(20)
    }
  }, [dailyItem, addXp])

  const markComplete = useCallback(() => {
    markIqraPageComplete(pageKey)
    if (activeChildId) {
      markChildIqraPage(activeChildId, pageKey, iqraBook)
    }
    addXp(25)
  }, [pageKey, markIqraPageComplete, activeChildId, markChildIqraPage, iqraBook, addXp])

  const sendAI = useCallback(async () => {
    if (!aiInput.trim() || aiLoading) return
    const msg = aiInput.trim()
    setAiInput('')
    setAiMessages(prev => [...prev, { role: 'user', text: msg }])
    setAiLoading(true)
    try {
      const res = await fetch('/api/ustaz-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `[Guru Iqra] ${msg}`, persona: 'ustazah', history: aiMessages.slice(-6) }),
      })
      const data = await res.json()
      setAiMessages(prev => [...prev, { role: 'ai', text: data.response || 'Maaf, saya tidak dapat menjawab soalan itu sekarang.' }])
    } catch {
      setAiMessages(prev => [...prev, { role: 'ai', text: 'Maaf, guru AI tidak tersedia sekarang. Sila cuba lagi.' }])
    }
    setAiLoading(false)
  }, [aiInput, aiLoading, aiMessages])

  const generateQuiz = useCallback(() => {
    const idx = Math.floor(Math.random() * ENHANCED_LETTERS.length)
    const correct = ENHANCED_LETTERS[idx]
    const options = [correct.name]
    while (options.length < 4) {
      const r = ENHANCED_LETTERS[Math.floor(Math.random() * ENHANCED_LETTERS.length)].name
      if (!options.includes(r)) options.push(r)
    }
    options.sort(() => Math.random() - 0.5)
    setQuizQuestion({ letter: correct.letter, answer: correct.name, options })
  }, [])

  const initMatching = useCallback(() => {
    const subset = ENHANCED_LETTERS.slice(0, 6)
    const pairs = subset.map((l, i) => ({ id: i, arabic: l.letter, name: l.name, matched: false }))
    const shuffled = pairs.toSorted(() => Math.random() - 0.5)
    setMatchingPairs(shuffled)
    setSelectedMatch(null)
    setMatchScore(0)
  }, [])

  // Effects
  useEffect(() => { if (practiceMode === 'quiz' && !quizQuestion) generateQuiz() }, [practiceMode, quizQuestion, generateQuiz])
  useEffect(() => { if (practiceMode === 'matching' && matchingPairs.length === 0) initMatching() }, [practiceMode, matchingPairs.length, initMatching])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [aiMessages])
  useEffect(() => {
    if (showLetterDetail !== null) {
      const l = ENHANCED_LETTERS[showLetterDetail]
      playAudio(l.name, `letter-auto-${l.id}`)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLetterDetail])


  const SUB_TABS: { key: IqraSubTab; label: string; icon: React.ReactNode }[] = [
    { key: 'belajar', label: 'Belajar', icon: <BookOpen className="h-4 w-4" /> },
    { key: 'latihan', label: 'Latihan', icon: <Brain className="h-4 w-4" /> },
    { key: 'tajwid', label: 'Tajwid', icon: <Target className="h-4 w-4" /> },
    { key: 'hafazan', label: 'Hafazan', icon: <GraduationCap className="h-4 w-4" /> },
  ]

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-2 pb-2">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold" style={{ color: 'var(--qp-ink)' }}>Iqra Digital</h2>
              {playingAudio && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--qp-gold)' }}>
                  <AudioWaveform
                    active
                    bars={4}
                    size="xs"
                    color="var(--qp-gold)"
                    speed={audioSpeed}
                    seed={playingAudio}
                    testId="iqra-header-waveform"
                  />
                  <span>Sedang dibaca</span>
                </span>
              )}
            </div>
            <p className="text-[11px]" style={{ color: 'var(--qp-ink-secondary)' }}>Kaedah Iqra&rsquo; 1–6 · Rasm Uthmani (Inisiatif Bebas)</p>
            {/* Learning Mode Toggle */}
            <div className="flex flex-wrap gap-1 mt-1">
              {(['kids', 'adult'] as const).map(mode => (
                <button
                  key={mode}
                  className="px-2.5 py-1 rounded-full text-[10px] font-medium transition-all whitespace-nowrap"
                  style={{
                    background: learningMode === mode ? 'var(--qp-gold-bg)' : 'transparent',
                    color: learningMode === mode ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                    border: learningMode === mode ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                  }}
                  onClick={() => setLearningMode(mode)}
                >{mode === 'kids' ? '🧒 Kanak-kanak' : '👨 Dewasa'}</button>
              ))}
              <button
                className="px-2.5 py-1 rounded-full text-[10px] font-medium transition-all whitespace-nowrap"
                style={{
                  background: geniusMode ? 'var(--qp-purple-bg)' : 'transparent',
                  color: geniusMode ? 'var(--qp-purple)' : 'var(--qp-ink-secondary)',
                  border: geniusMode ? '1px solid var(--qp-purple-border)' : '1px solid transparent',
                }}
                onClick={() => setGeniusMode(!geniusMode)}
              >🧬 Genius</button>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
                <Flame className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                <span className="text-[10px] font-bold" style={{ color: 'var(--qp-gold)' }}>{streak}</span>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)' }}>
                <Zap className="h-3 w-3" style={{ color: 'var(--qp-accent)' }} />
                <span className="text-[10px] font-bold" style={{ color: 'var(--qp-accent)' }}>{xp}</span>
              </div>
            </div>
            {/* Audio Speed */}
            <div className="flex items-center gap-1">
              <span className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>Laju:</span>
              {[{ label: '🐢', speed: 0.6 }, { label: '🔄', speed: 1.0 }, { label: '🚀', speed: 1.3 }].map(s => (
                <button
                  key={s.speed}
                  className="px-1.5 py-1 rounded text-[10px]"
                  style={{
                    background: Math.abs(audioSpeed - s.speed) < 0.01 ? 'var(--qp-gold-bg)' : 'transparent',
                    border: Math.abs(audioSpeed - s.speed) < 0.01 ? '1px solid var(--qp-gold-border)' : '1px solid transparent',
                    color: Math.abs(audioSpeed - s.speed) < 0.01 ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                  }}
                  onClick={() => setAudioSpeed(s.speed)}
                >{s.label}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--qp-surface)' }}>
          {SUB_TABS.map(tab => (
            <button
              key={tab.key}
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-medium transition-all"
              style={{
                background: subTab === tab.key ? 'var(--qp-accent-bg)' : 'transparent',
                color: subTab === tab.key ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                border: subTab === tab.key ? '1px solid var(--qp-accent-border)' : '1px solid transparent',
              }}
              onClick={() => { setSubTab(tab.key); setView('books') }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={subTab}
          className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {!(subTab === 'belajar' && view === 'reader') && <IqraFamilyPanel />}
          {subTab === 'belajar' && <BelajarView />}
          {subTab === 'latihan' && <LatihanView />}
          {subTab === 'tajwid' && <TajwidExplorerView />}
          {subTab === 'hafazan' && <HafazanView />}
        </motion.div>
      </AnimatePresence>

      {/* AI Tutor FAB */}
      <button
        className="fixed bottom-24 right-4 z-30 h-12 w-12 rounded-full flex items-center justify-center shadow-lg"
        style={{ background: 'linear-gradient(135deg, var(--qp-accent), var(--qp-accent))', boxShadow: '0 4px 15px var(--qp-accent-bg)' }}
        onClick={() => setShowAITutor(true)}
      >
        <MessageCircle className="h-5 w-5 text-[var(--qp-ink)]" />
      </button>

      {/* AI Tutor Bottom Sheet */}
      <AnimatePresence>
        {showAITutor && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0" style={{ background: 'var(--qp-modal-backdrop)' }} onClick={() => setShowAITutor(false)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl flex flex-col"
              style={{ background: 'var(--qp-surface-solid)', border: '1px solid var(--qp-border)', maxHeight: '70vh' }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25 }}
            >
              <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--qp-border)' }}>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full flex items-center justify-center" style={{ background: 'var(--qp-accent-bg)' }}>
                    <GraduationCap className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>Tanya Cikgu</div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Guru Iqra AI</div>
                  </div>
                </div>
                <button onClick={() => setShowAITutor(false)}><X className="h-5 w-5" style={{ color: 'var(--qp-ink-muted)' }} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 qp-scroll" style={{ maxHeight: '40vh' }}>
                {aiMessages.length === 0 && (
                  <div className="text-center py-4">
                    <div className="text-2xl mb-2">🤲</div>
                    <div className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>Tanya apa-apa tentang tajwid, harakat, atau Iqra</div>
                    <div className="flex flex-wrap gap-1.5 mt-3 justify-center">
                      {['Apa itu Idgham?', 'Bila guna Mad Wajib?', 'Cara baca Tanwin', 'Apa itu Qalqalah?'].map(q => (
                        <button key={q} className="px-2.5 py-1 rounded-full text-[10px]" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-border)' }} onClick={() => setAiInput(q)}>{q}</button>
                      ))}
                    </div>
                  </div>
                )}
                {aiMessages.map((msg, i) => (
                  <motion.div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="max-w-[80%] rounded-xl px-3 py-2 text-xs" style={{ background: msg.role === 'user' ? 'var(--qp-accent-bg)' : 'var(--qp-surface)', border: `1px solid ${msg.role === 'user' ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)'}`, color: 'var(--qp-ink)' }}>{msg.text}</div>
                  </motion.div>
                ))}
                {aiLoading && (
                  <div className="flex gap-1 px-3 py-2">
                    {[0, 1, 2].map(i => (
                      <motion.div key={i} className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-accent)' }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ type: 'tween', duration: 1, repeat: Infinity, delay: i * 0.2 }} />
                    ))}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="px-3 py-2 flex items-center gap-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <button className="p-2 rounded-lg" style={{ background: 'var(--qp-accent-bg)' }} onClick={() => playAudio('Sila baca selepas ini', 'voice-input')}><Mic className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} /></button>
                <input className="flex-1 rounded-lg px-3 py-2 text-xs outline-none" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }} placeholder="Tanya soalan..." value={aiInput} onChange={e => setAiInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAI()} />
                <button className="p-2 rounded-lg" style={{ background: 'var(--qp-accent-bg)' }} onClick={sendAI} disabled={aiLoading}><Send className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} /></button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Letter Detail Modal */}
      <AnimatePresence>
        {showLetterDetail !== null && ENHANCED_LETTERS[showLetterDetail] && (
          <LetterDetailModal
            letter={ENHANCED_LETTERS[showLetterDetail]}
            learningMode={learningMode}
            playingAudio={playingAudio}
            playAudio={playAudio}
            onClose={() => setShowLetterDetail(null)}
            onPrev={showLetterDetail > 0 ? () => setShowLetterDetail(showLetterDetail - 1) : undefined}
            onNext={showLetterDetail < ENHANCED_LETTERS.length - 1 ? () => setShowLetterDetail(showLetterDetail + 1) : undefined}
          />
        )}
      </AnimatePresence>
      {/* Kad Rekod Kemajuan Guru / Ibu Bapa Modal */}
      <IqraProgressCardModal
        open={progressCardOpen}
        initialBook={iqraBook}
        initialPage={iqraPage}
        initialStuckCount={progressCardStuckCount}
        activeProfileId={activeProfileId}
        activeProfileName={activeProfileName}
        records={iqraProgressRecords}
        onClose={() => setProgressCardOpen(false)}
        onAddRecord={(rec) => {
          addIqraProgressRecord(rec)
          if (rec.status === 'lancar' || rec.status === 'lulus-ebta') {
            const pk = `${rec.book}-${rec.page}`
            markIqraPageComplete(pk)
            if (activeChildId) {
              markChildIqraPage(activeChildId, pk, rec.book)
            }
            if (rec.status === 'lulus-ebta') {
              markIqraEbtaPassed(rec.book)
              addXp(100)
            } else {
              addXp(25)
            }
          }
        }}
        onDeleteRecord={deleteIqraProgressRecord}
      />
    </div>
  )

  // ============ Inline Views (kept from original, optimized) ============

  function BelajarView() {
    if (view === 'reader') {
      return (
        <IqraBookPageReader
          book={iqraBook}
          page={iqraPage}
          completedPages={completedPages}
          stuckCells={iqraStuckCells}
          ebtaPassed={iqraEbtaPassed}
          paperTheme={iqraPaperTheme}
          playingAudio={playingAudio}
          activeProfileName={activeProfileName}
          onBack={() => setView('books')}
          onSelectPage={(nextPage) => setIqraPage(nextPage)}
          onSelectBook={(nextBook, nextPage = 1) => {
            setIqraBook(nextBook)
            setIqraPage(nextPage)
          }}
          onPlayAudio={playAudio}
          onMarkComplete={markComplete}
          onToggleStuck={toggleIqraStuckCell}
          onClearStuckPage={() => clearIqraStuckForPage(iqraBook, iqraPage)}
          onSetPaperTheme={setIqraPaperTheme}
          onPassEbta={(passedBook) => {
            markIqraEbtaPassed(passedBook)
            addIqraProgressRecord({
              profileId: activeProfileId,
              profileName: activeProfileName,
              book: passedBook,
              page: iqraPage,
              status: 'lulus-ebta',
              stuckCount: 0,
              note: `Lulus ujian evaluasi (EBTA) Iqra' ${passedBook}.`,
            })
            addXp(100)
          }}
          onOpenProgressCard={(stuckCount) => {
            setProgressCardStuckCount(stuckCount)
            setProgressCardOpen(true)
          }}
          onOpenJuzAmma={() => {
            setQuranInitialMode('juz')
            setActiveTab('quran')
          }}
        />
      )
    }

    if (view === 'letters') {
      return (
        <div>
          <div className="flex items-center justify-between mb-3">
            <button className="flex items-center gap-1 text-xs" style={{ color: 'var(--qp-accent)' }} onClick={() => setView('books')}><ChevronLeft className="h-4 w-4" /> Kembali</button>
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>Huruf Hijaiyah</span>
            <div style={{ width: 60 }} />
          </div>
          <div className="flex gap-1.5 mb-3 overflow-x-auto">
            {(['all', 'hijaiyah', 'harakat', 'tanwin', 'mad'] as LetterFilter[]).map(f => (
              <button key={f} className="px-3 py-1 rounded-full text-[10px] capitalize whitespace-nowrap" style={{ background: letterFilter === f ? 'var(--qp-accent-bg)' : 'var(--qp-surface)', color: letterFilter === f ? 'var(--qp-ink)' : 'var(--qp-ink-muted)', border: `1px solid ${letterFilter === f ? 'var(--qp-accent-bg)' : 'transparent'}` }} onClick={() => setLetterFilter(f)}>{f === 'all' ? 'Semua' : f === 'hijaiyah' ? 'Huruf' : f === 'harakat' ? 'Baris' : f === 'tanwin' ? 'Tanwin' : 'Mad'}</button>
            ))}
            {(letterFilter === 'all' || letterFilter === 'hijaiyah') && filteredLetters.length > 0 && (
              <button className="px-2.5 py-1 rounded-full text-[10px] whitespace-nowrap flex items-center gap-1" style={{ background: isAutoPlaying ? 'var(--qp-gold-bg)' : 'var(--qp-surface)', border: `1px solid ${isAutoPlaying ? 'var(--qp-gold-bg)' : 'transparent'}`, color: isAutoPlaying ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }} onClick={startAutoPlay}>
                {isAutoPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isAutoPlaying ? 'Henti' : 'Auto'}
              </button>
            )}
          </div>
          {(letterFilter === 'all' || letterFilter === 'hijaiyah') && (
            <div className={`grid ${learningMode === 'kids' ? 'grid-cols-3' : 'grid-cols-5'} gap-2`}>
              {filteredLetters.map((letter, i) => {
                const tafsir = TAFSIR_HURUF_FUNGSI.find(t => t.letter === letter.letter)
                const isQalqalah = tafsir?.isQalqalah ?? false
                const isThick = tafsir?.isThick ?? false
                const isMadd = tafsir?.isMadd ?? false
                const dotColor = isQalqalah ? 'var(--qp-rose)' : isThick ? 'var(--qp-gold)' : isMadd ? 'var(--qp-info)' : null
                const isLetterPlaying = playingAudio === `letter-grid-${letter.id}`
                return (
                  <motion.button
                    key={letter.id}
                    className="aspect-square rounded-xl flex flex-col items-center justify-center relative"
                    style={{
                      background: isLetterPlaying ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                      border: isLetterPlaying ? '2px solid #e5c158' : isThick && geniusMode ? '1px solid var(--qp-gold-border)' : '1px solid var(--qp-border)',
                    }}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.015 }}
                    onClick={() => { setShowLetterDetail(i); playAudio(letter.name, `letter-grid-${letter.id}`) }}
                  >
                    <AudioPulseRing active={isLetterPlaying} color="var(--qp-gold-bg)" speed={audioSpeed} rounded="xl" subtle />
                    <span className={`${learningMode === 'kids' ? 'text-3xl' : 'text-lg'} relative z-10`} style={{ color: isThick && geniusMode ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>{letter.letter}</span>
                    <span className={`${learningMode === 'kids' ? 'text-[10px]' : 'text-[9px]'} mt-0.5 relative z-10`} style={{ color: 'var(--qp-ink-muted)' }}>{letter.name}</span>
                    {isLetterPlaying && (
                      <span className="absolute top-1.5 right-1.5 z-10">
                        <AudioWaveform active bars={3} size="xs" color="var(--qp-gold)" speed={audioSpeed} seed={`letter-${letter.id}`} />
                      </span>
                    )}
                    {!isLetterPlaying && dotColor && geniusMode && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full" style={{ background: dotColor }} />}
                    {geniusMode && tafsir && tafsir.categories.length > 0 && <span className="absolute bottom-0.5 left-0.5 text-[7px] px-0.5 rounded" style={{ background: 'var(--qp-purple-bg)', color: 'var(--qp-purple)' }}>{tafsir.categories[0]}</span>}
                    {learningMode === 'kids' && !geniusMode && !isLetterPlaying && <Volume2 className="h-3 w-3 absolute bottom-1.5 right-1.5" style={{ color: 'var(--qp-gold-bg)' }} aria-hidden="true" />}
                  </motion.button>
                )
              })}
            </div>
          )}
          {letterFilter === 'harakat' && (
            <div className="grid grid-cols-2 gap-2.5">
              {[...HARAKAT_DATA, { id: 'sukun', name: 'Sukun', nameAr: 'سُكُون', symbol: 'ْ', desc: 'Tanpa baris — huruf mati', example: 'بْ (b)', color: HARAKAT_COLORS.sukun }, { id: 'shaddah', name: 'Syaddah', nameAr: 'شَدَّة', symbol: 'ّ', desc: 'Gandaan — bunyi berulang', example: 'بّ (bb)', color: HARAKAT_COLORS.shaddah }].map(h => {
                const hColor = h.id === 'fathah' ? HARAKAT_COLORS.fathah : h.id === 'kasrah' ? HARAKAT_COLORS.kasrah : h.id === 'dhammah' ? HARAKAT_COLORS.dhammah : (h as { color?: string }).color || 'var(--qp-gold)'
                const isHarakatPlaying = playingAudio === `harakat-${h.id}`
                return (
                  <motion.button key={h.id} className="relative rounded-xl p-4 text-center" style={{ background: `color-mix(in srgb, ${hColor} 8%, transparent)`, border: `1px solid ${isHarakatPlaying ? hColor : `color-mix(in srgb, ${hColor} 16%, transparent)`}` }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} onClick={() => playAudio(h.example.replace(/[()]/g, '').trim(), `harakat-${h.id}`, 0.7)}>
                    <AudioPulseRing active={isHarakatPlaying} color={hColor} speed={audioSpeed} rounded="xl" subtle />
                    <div className="text-4xl font-arabic mb-1 relative z-10" style={{ color: hColor }}>{h.symbol}</div>
                    <div className="text-[11px] font-semibold relative z-10" style={{ color: 'var(--qp-ink)' }}>{h.name}</div>
                    <div className="text-2xl font-arabic my-1 relative z-10" style={{ color: 'rgba(255,255,255,0.7)' }}>{h.nameAr}</div>
                    <div className="text-[9px] mb-1.5 relative z-10" style={{ color: 'var(--qp-ink-muted)' }}>{h.desc}</div>
                    <div className="text-lg font-arabic relative z-10" style={{ color: hColor }}>{h.example}</div>
                    <div className="mt-1.5 flex justify-center relative z-10">
                      {isHarakatPlaying ? (
                        <AudioWaveform active bars={4} size="xs" color={hColor} speed={audioSpeed} seed={`harakat-${h.id}`} />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" style={{ color: `color-mix(in srgb, ${hColor} 60%, transparent)` }} />
                      )}
                    </div>
                  </motion.button>
                )
              })}
            </div>
          )}
          {letterFilter === 'tanwin' && (
            <div className="space-y-2.5">
              {TANWIN_MAD_DATA.filter(t => t.id.startsWith('tanwin')).map((t, i) => {
                const tColor = t.id === 'tanwin-fath' ? HARAKAT_COLORS.tanwinFath : t.id === 'tanwin-kasr' ? HARAKAT_COLORS.tanwinKasr : HARAKAT_COLORS.tanwinDham
                const isTanwinPlaying = playingAudio === `tanwin-${t.id}`
                return (
                  <motion.div key={t.id} className="rounded-xl p-4" style={{ background: `color-mix(in srgb, ${tColor} 8%, transparent)`, border: `1px solid ${isTanwinPlaying ? tColor : `color-mix(in srgb, ${tColor} 16%, transparent)`}` }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                    <div className="flex items-center gap-3">
                      <div className="text-4xl font-arabic" style={{ color: tColor }}>{t.symbol}</div>
                      <div className="flex-1">
                        <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{t.name}</div>
                        <div className="text-xl font-arabic" style={{ color: 'rgba(255,255,255,0.6)' }}>{t.nameAr}</div>
                        <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{t.desc}</div>
                      </div>
                      <div className="text-2xl font-arabic" style={{ color: tColor }}>{t.example}</div>
                    </div>
                    <button className="relative mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium" style={{ background: `color-mix(in srgb, ${tColor} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${tColor} 24%, transparent)`, color: tColor }} onClick={() => playAudio(t.example.replace(/[()]/g, '').trim(), `tanwin-${t.id}`, 0.7)}>
                      <AudioPulseRing active={isTanwinPlaying} color={tColor} rounded="lg" subtle />
                      {isTanwinPlaying ? (
                        <AudioWaveform active bars={4} size="xs" color={tColor} speed={audioSpeed} seed={`tanwin-${t.id}`} />
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                      <span className="relative z-10">{isTanwinPlaying ? 'Memainkan...' : 'Dengar'}</span>
                    </button>
                  </motion.div>
                )
              })}
            </div>
          )}
          {letterFilter === 'mad' && (
            <div className="space-y-2.5">
              {MAD_DETAIL.map((m, i) => {
                const isMadPlaying = playingAudio === `mad-${m.id}`
                return (
                <motion.div key={m.id} className="rounded-xl p-3" style={{ background: `color-mix(in srgb, ${m.color} 6%, transparent)`, border: `1px solid ${isMadPlaying ? m.color : `color-mix(in srgb, ${m.color} 14%, transparent)`}` }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: m.color }} />
                    <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{m.name}</div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)', direction: 'rtl' as const }}>{m.nameAr}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div className="rounded-lg p-2" style={{ background: 'var(--qp-surface)' }}>
                      <div className="text-[8px] uppercase tracking-wide" style={{ color: 'var(--qp-ink-muted)' }}>Panjang</div>
                      <div className="text-[11px] font-semibold" style={{ color: m.color }}>{m.length}</div>
                    </div>
                    <div className="rounded-lg p-2" style={{ background: 'var(--qp-surface)' }}>
                      <div className="text-[8px] uppercase tracking-wide" style={{ color: 'var(--qp-ink-muted)' }}>Iqra&apos; Buku</div>
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{m.book}</div>
                    </div>
                  </div>
                  <div className="rounded-lg p-2 text-center" style={{ background: 'var(--qp-surface-2)' }}>
                    <div className="text-lg font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>{m.example}</div>
                  </div>
                  <button className="relative mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium" style={{ background: `color-mix(in srgb, ${m.color} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${m.color} 24%, transparent)`, color: m.color }} onClick={() => playAudio(m.example, `mad-${m.id}`)}>
                    <AudioPulseRing active={isMadPlaying} color={m.color} rounded="lg" subtle />
                    {isMadPlaying ? (
                      <AudioWaveform active bars={4} size="xs" color={m.color} speed={audioSpeed} seed={`mad-${m.id}`} />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                    <span className="relative z-10">{isMadPlaying ? 'Memainkan...' : 'Dengar'}</span>
                  </button>
                </motion.div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    // Default: Book grid + progress
    return (
      <div>
        {/* Book Navigator */}
        <IqraBookNavigator
          bookProgress={bookProgress}
          bookCompletedCount={bookCompletedCount}
          ebtaPassedBooks={iqraEbtaPassed}
          currentBookId={iqraBook}
          currentPage={iqraPage}
          setIqraBook={setIqraBook}
          setIqraPage={setIqraPage}
          setView={setView}
          onOpenProgressCard={() => {
            setProgressCardStuckCount(0)
            setProgressCardOpen(true)
          }}
        />

        {/* Quick access buttons */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <button className="rounded-xl p-2.5 text-center" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }} onClick={() => setView('letters')}>
            <div className="text-lg">🔤</div>
            <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Huruf</div>
          </button>
          <button className="rounded-xl p-2.5 text-center" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }} onClick={() => setSubTab('latihan')}>
            <div className="text-lg">🧠</div>
            <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Latihan</div>
          </button>
          <button className="rounded-xl p-2.5 text-center" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }} onClick={() => setShowAITutor(true)}>
            <div className="text-lg">🙋</div>
            <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Tanya Cikgu</div>
          </button>
        </div>

        {/* Progress summary */}
        <ProgressSummary />
      </div>
    )
  }

  // ============ ASR Pronunciation Practice View ============
  function SebutView() {
    // Generate practice items based on current Iqra book
    const practiceItems = useMemo(() => {
      // Collect all display items across first few pages for variety
      const items: Array<{ arabic: string; transliteration: string }> = []
      for (let p = 1; p <= Math.min(currentBook.pages, 10); p++) {
        const pk = `${iqraBook}-${p}`
        const pd = IQRA_PAGE_CONTENT[pk]
        if (pd) {
          pd.items.forEach(item => {
            items.push({
              arabic: item.display,
              transliteration: item.transliteration || item.audioText || '',
            })
          })
        }
      }
      // Fallback: use ENHANCED_LETTERS with harakat
      if (items.length === 0) {
        return ENHANCED_LETTERS.slice(0, 10).map(l => ({
          arabic: l.harakat.fathah,
          transliteration: l.name,
        }))
      }
      return items
    }, [])

    const currentItem = practiceItems[asrCurrentIdx % practiceItems.length]

    // Blob to base64 helper
    const blobToBase64 = useCallback((blob: Blob): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1]
          resolve(base64)
        }
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    }, [])

    // Compare ASR result with expected text
    const comparePronunciation = useCallback((expected: string, got: string) => {
      // Normalize: remove diacritics, spaces, special chars for comparison
      const normalize = (s: string) =>
        s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // remove harakat
         .replace(/[\s\u0640\u0621]/g, '') // remove spaces, tatweel, hamzah
         .replace(/[ًٌَُِّْ]/g, '') // remove additional diacritics
         .trim()

      const expectedNorm = normalize(expected)
      const gotNorm = normalize(got)

      // Build per-character comparison
      const expectedChars = expectedNorm.split('')
      const gotChars = gotNorm.split('')
      const details: Array<{ char: string; expected: string; got: string; match: boolean }> = []

      const maxLen = Math.max(expectedChars.length, gotChars.length)
      for (let i = 0; i < maxLen; i++) {
        const exp = expectedChars[i] || ''
        const g = gotChars[i] || ''
        details.push({
          char: exp || g,
          expected: exp,
          got: g,
          match: exp !== '' && g !== '' && exp === g,
        })
      }

      // Also count simple letter overlap
      const expectedSet = new Set(expectedChars.filter(c => c))
      const gotSet = new Set(gotChars.filter(c => c))
      let correct = 0
      expectedSet.forEach(c => {
        if (gotSet.has(c)) correct++
      })

      return {
        correct,
        total: expectedSet.size || 1,
        details,
      }
    }, [])

    // Start recording
    const startRecording = useCallback(async () => {
      setAsrError(null)
      setAsrResult(null)
      setAsrScore(null)
      asrChunksRef.current = []

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        setAsrMicPermission('granted')

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : 'audio/webm',
        })

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            asrChunksRef.current.push(e.data)
          }
        }

        mediaRecorder.onstop = async () => {
          // Stop all tracks
          stream.getTracks().forEach(t => t.stop())

          const blob = new Blob(asrChunksRef.current, { type: 'audio/webm' })
          setAsrRecording(false)
          setAsrProcessing(true)

          try {
            const base64 = await blobToBase64(blob)
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64 }),
            })

            const data = await res.json()
            if (data.success && data.text) {
              setAsrResult(data.text)
              const score = comparePronunciation(currentItem.arabic, data.text)
              setAsrScore(score)

              // XP reward
              const pct = score.correct / score.total
              if (pct >= 0.8) {
                addXp(15)
              } else if (pct >= 0.5) {
                addXp(5)
              }
            } else {
              setAsrError(data.error || 'Gagal menranskrip audio. Sila cuba lagi.')
            }
          } catch {
            setAsrError('Ralat rangkaian. Sila cuba lagi.')
          }
          setAsrProcessing(false)
        }

        mediaRecorder.start()
        asrMediaRecorderRef.current = mediaRecorder
        setAsrRecording(true)

        // Auto-stop after 6 seconds
        setTimeout(() => {
          if (mediaRecorder.state === 'recording') {
            mediaRecorder.stop()
          }
        }, 6000)

      } catch (err) {
        setAsrRecording(false)
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setAsrMicPermission('denied')
          setAsrError('Kebenaran mikrofon ditolak. Sila benarkan akses mikrofon dalam tetapan penyemak imbas anda.')
        } else {
          setAsrError('Tidak dapat mengakses mikrofon. Sila pastikan peranti anda menyokong rakaman audio.')
        }
      }
    }, [currentItem, blobToBase64, comparePronunciation])

    // Stop recording manually
    const stopRecording = useCallback(() => {
      if (asrMediaRecorderRef.current && asrMediaRecorderRef.current.state === 'recording') {
        asrMediaRecorderRef.current.stop()
      }
    }, [])

    // Navigate to next/prev item
    const goNext = useCallback(() => {
      setAsrCurrentIdx(prev => (prev + 1) % practiceItems.length)
      setAsrResult(null)
      setAsrScore(null)
      setAsrError(null)
    }, [practiceItems.length])

    const goPrev = useCallback(() => {
      setAsrCurrentIdx(prev => (prev - 1 + practiceItems.length) % practiceItems.length)
      setAsrResult(null)
      setAsrScore(null)
      setAsrError(null)
    }, [practiceItems.length])

    const resetAttempt = useCallback(() => {
      setAsrResult(null)
      setAsrScore(null)
      setAsrError(null)
    }, [])

    const circumference = 2 * Math.PI * 36
    const scorePct = asrScore ? Math.round((asrScore.correct / asrScore.total) * 100) : 0
    const scoreOffset = asrScore ? circumference - (scorePct / 100) * circumference : circumference
    const scoreColor = scorePct >= 80 ? 'var(--qp-emerald)' : scorePct >= 50 ? 'var(--qp-gold)' : 'var(--qp-rose)'

    return (
      <div className="flex flex-col gap-4">
        {/* Book & progress indicator */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-lg">{currentBook.icon}</span>
            <div>
              <div className="text-xs font-semibold" style={{ color: currentBook.color }}>
                {currentBook.title}
              </div>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>
                Sebutan — {currentBook.focus}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
              {asrCurrentIdx + 1}/{practiceItems.length}
            </span>
            <div className="h-1.5 w-16 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: currentBook.color }}
                animate={{ width: `${((asrCurrentIdx + 1) / practiceItems.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Target Display */}
        <motion.div
          className="rounded-2xl p-6 text-center"
          style={{
            background: 'var(--qp-surface-2)',
            border: `1px solid color-mix(in srgb, ${currentBook.color} 16%, transparent)`,
          }}
          key={asrCurrentIdx}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-muted)' }}>
            Baca dengan kuat:
          </div>
          <div
            className={`${learningMode === 'kids' ? 'text-5xl' : 'text-4xl'} font-arabic leading-loose`}
            style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
          >
            {currentItem?.arabic}
          </div>
          {currentItem?.transliteration && (
            <div className="text-[11px] mt-2" style={{ color: currentBook.color }}>
              {currentItem.transliteration}
            </div>
          )}
        </motion.div>

        {/* Mic Button + Controls Row */}
        <div className="flex items-center justify-center gap-4">
          {/* Play correct pronunciation */}
          <button
            className="h-11 w-11 rounded-full flex items-center justify-center"
            style={{
              background: 'var(--qp-accent-bg)',
              border: '1px solid var(--qp-accent-border)',
            }}
            onClick={() => playAudio(currentItem?.transliteration || currentItem?.arabic || '', `sebut-${asrCurrentIdx}`)}
            title="Dengar sebutan yang betul"
          >
            {playingAudio === `sebut-${asrCurrentIdx}`
              ? <Pause className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
              : <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
            }
          </button>

          {/* Mic Button */}
          <motion.button
            className="h-16 w-16 rounded-full flex items-center justify-center relative"
            style={{
              background: asrRecording
                ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                : asrProcessing
                  ? 'linear-gradient(135deg, #d4af37, #b8941f)'
                  : 'linear-gradient(135deg, var(--qp-accent), var(--qp-accent))',
              boxShadow: asrRecording
                ? '0 0 20px var(--qp-rose-bg)'
                : asrProcessing
                  ? '0 0 20px var(--qp-gold-bg)'
                  : '0 0 15px var(--qp-accent-bg)',
            }}
            onClick={asrRecording ? stopRecording : startRecording}
            disabled={asrProcessing}
            whileTap={{ scale: 0.9 }}
            animate={asrRecording ? {
              scale: [1, 1.1, 1],
              boxShadow: [
                '0 0 15px var(--qp-rose-bg)',
                '0 0 30px var(--qp-rose-bg)',
                '0 0 15px var(--qp-rose-bg)',
              ],
            } : {}}
            transition={asrRecording ? {
              type: 'tween',
              duration: 1.2,
              repeat: Infinity,
            } : {}}
          >
            {asrProcessing ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <AlertCircle className="h-6 w-6 text-white" />
              </motion.div>
            ) : (
              <Mic className="h-6 w-6 text-white" />
            )}

            {/* Pulsing rings when recording */}
            {asrRecording && (
              <>
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ border: '2px solid var(--qp-rose-border)' }}
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ border: '2px solid var(--qp-rose-border)' }}
                  animate={{ scale: [1, 1.8], opacity: [0.4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                />
              </>
            )}
          </motion.button>

          {/* Next / Reset */}
          <button
            className="h-11 w-11 rounded-full flex items-center justify-center"
            style={{
              background: asrScore !== null ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
              border: `1px solid ${asrScore !== null ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`,
            }}
            onClick={asrScore !== null ? goNext : resetAttempt}
            title={asrScore !== null ? 'Seterusnya' : 'Set semula'}
          >
            {asrScore !== null
              ? <ChevronRight className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
              : <RotateCcw className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} />
            }
          </button>
        </div>

        {/* Recording status indicator */}
        <AnimatePresence>
          {asrRecording && (
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)' }}>
                <motion.div
                  className="h-2 w-2 rounded-full"
                  style={{ background: 'var(--qp-rose)' }}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
                <span className="text-[11px]" style={{ color: 'var(--qp-rose)' }}>
                  Merakam... Sila baca dengan kuat
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Processing status */}
        <AnimatePresence>
          {asrProcessing && (
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
                <motion.div
                  className="h-2 w-2 rounded-full"
                  style={{ background: 'var(--qp-gold)' }}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                />
                <span className="text-[11px]" style={{ color: 'var(--qp-gold)' }}>
                  Menganalisis sebutan...
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mic permission denied */}
        {asrMicPermission === 'denied' && (
          <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)' }}>
            <div className="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-rose-bg)' }}>
              <MicOff className="h-4 w-4" style={{ color: 'var(--qp-rose)' }} />
            </div>
            <div>
              <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-rose)' }}>Mikrofon ditolak</div>
              <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
                Sila benarkan akses mikrofon dalam tetapan penyemak imbas untuk menggunakan ciri sebutan.
              </div>
            </div>
          </div>
        )}

        {/* Error display */}
        {asrError && asrMicPermission !== 'denied' && (
          <motion.div
            className="rounded-xl p-3 flex items-center gap-3"
            style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-rose-bg)' }}>
              <AlertCircle className="h-4 w-4" style={{ color: 'var(--qp-rose)' }} />
            </div>
            <div>
              <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-rose)' }}>Ralat</div>
              <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{asrError}</div>
            </div>
          </motion.div>
        )}

        {/* Score Display */}
        <AnimatePresence>
          {asrScore !== null && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ type: 'spring', damping: 20 }}
            >
              {/* Circular Progress + Score */}
              <div className="rounded-2xl p-5 text-center" style={{ background: 'var(--qp-surface-2)', border: `1px solid color-mix(in srgb, ${scoreColor} 14%, transparent)` }}>
                <div className="flex items-center justify-center gap-5">
                  {/* Circular progress */}
                  <div className="relative">
                    <svg width="88" height="88" viewBox="0 0 88 88">
                      <circle
                        cx="44" cy="44" r="36"
                        fill="none"
                        stroke="var(--qp-accent-bg)"
                        strokeWidth="5"
                      />
                      <motion.circle
                        cx="44" cy="44" r="36"
                        fill="none"
                        stroke={scoreColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: scoreOffset }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        transform="rotate(-90 44 44)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold" style={{ color: scoreColor }}>
                        {asrScore.correct}/{asrScore.total}
                      </span>
                      <span className="text-[8px]" style={{ color: 'var(--qp-ink-muted)' }}>
                        huruf betul
                      </span>
                    </div>
                  </div>

                  {/* Score label + feedback */}
                  <div className="text-left">
                    <motion.div
                      className="text-lg font-bold mb-1"
                      style={{ color: scoreColor }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.3 }}
                    >
                      {scorePct >= 80 ? 'Bagus! 🌟' : scorePct >= 50 ? 'Hampir! ✨' : 'Cuba Lagi! 💪'}
                    </motion.div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
                      {scorePct >= 80 ? 'Sebutan anda sangat baik!' : scorePct >= 50 ? 'Teruskan berlatih untuk lebih baik.' : 'Dengar sebutan yang betul dan cuba lagi.'}
                    </div>
                    {scorePct >= 50 && (
                      <motion.div
                        className="flex items-center gap-1 mt-1.5"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                      >
                        <Star className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                        <span className="text-[10px] font-medium" style={{ color: 'var(--qp-gold)' }}>
                          +{scorePct >= 80 ? '15' : '5'} XP
                        </span>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* ASR transcript display */}
                {asrResult && (
                  <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <div className="text-[9px] mb-1" style={{ color: 'var(--qp-ink-muted)' }}>
                      Anda sebut:
                    </div>
                    <div className="text-lg font-arabic" style={{ color: 'rgba(255,255,255,0.7)', direction: 'rtl' }}>
                      {asrResult}
                    </div>
                  </div>
                )}

                {/* Per-letter breakdown */}
                {asrScore.details.length > 0 && asrScore.details.length <= 12 && (
                  <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
                    <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-muted)' }}>
                      Kecermasan per-huruf:
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-center" style={{ direction: 'rtl' }}>
                      {asrScore.details.map((d, i) => (
                        <motion.div
                          key={`detail-${i}`}
                          className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-lg"
                          style={{
                            background: d.match ? 'var(--qp-emerald-bg)' : 'var(--qp-rose-bg)',
                            border: `1px solid ${d.match ? 'var(--qp-emerald-bg)' : 'var(--qp-rose-bg)'}`,
                          }}
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.3 + i * 0.06 }}
                        >
                          <span className="text-lg font-arabic" style={{ color: d.match ? 'var(--qp-emerald)' : 'var(--qp-rose)' }}>
                            {d.expected || d.char}
                          </span>
                          <span className="text-[10px]">
                            {d.match ? '✅' : '❌'}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Feedback card */}
              <motion.div
                className="mt-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                {scorePct >= 80 ? (
                  <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}>
                    <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-emerald-bg)' }}>
                      <Check className="h-5 w-5" style={{ color: 'var(--qp-emerald)' }} />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-emerald)' }}>Sebutan Tepat! 🎉</div>
                      <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Anda membaca dengan baik. Teruskan!</div>
                    </div>
                  </div>
                ) : scorePct < 50 ? (
                  <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)' }}>
                    <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-rose-bg)' }}>
                      <AlertCircle className="h-5 w-5" style={{ color: 'var(--qp-rose)' }} />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-rose)' }}>Jangan berputus asa! 🤲</div>
                      <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Dengar sebutan yang betul dan cuba sekali lagi.</div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
                    <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-gold-bg)' }}>
                      <Star className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Hampir! ✨</div>
                      <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Sedikit lagi untuk mencapai tahap yang baik.</div>
                    </div>
                  </div>
                )}

                {/* Makhraj tips for wrong letters */}
                {asrScore.details.some(d => !d.match && d.expected) && (
                  <div className="mt-2 rounded-xl p-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
                    <div className="text-[10px] font-semibold mb-1.5" style={{ color: 'var(--qp-gold)' }}>
                      💡 Petunjuk Makhraj:
                    </div>
                    {asrScore.details.filter(d => !d.match && d.expected).slice(0, 4).map((d, i) => {
                      const makhraj = MAKHRAJ_DATA.find(m => m.letter === d.expected)
                      return makhraj ? (
                        <div key={`tip-${i}`} className="text-[10px] mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                          <span className="font-arabic text-sm" style={{ color: 'var(--qp-ink)' }}>{d.expected}</span> — {makhraj.name}: {makhraj.makhraj} ({makhraj.group})
                        </div>
                      ) : null
                    })}
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-2">
          <button
            className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px]"
            style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)', color: 'var(--qp-accent)' }}
            onClick={goPrev}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Sebelum
          </button>
          <div className="flex items-center gap-1">
            {asrRecording ? (
              <motion.div
                className="h-2 w-2 rounded-full"
                style={{ background: 'var(--qp-rose)' }}
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
            ) : (
              <Mic className="h-3 w-3" style={{ color: 'var(--qp-ink-muted)' }} />
            )}
            <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
              {asrRecording ? 'Merakam...' : asrProcessing ? 'Memproses...' : 'Tekan mikrofon untuk mula'}
            </span>
          </div>
          <button
            className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px]"
            style={{ background: `color-mix(in srgb, ${currentBook.color} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${currentBook.color} 16%, transparent)`, color: currentBook.color }}
            onClick={goNext}
          >
            Seterusnya <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    )
  }

  function LatihanView() {
    return (
      <div>
        <div className="flex gap-1.5 mb-4 flex-wrap">
          {(['flashcard', 'quiz', 'matching', 'tulis', 'sebut', 'qalqalah', 'speed', 'ikhfa-iqlab', 'lam-jalalah'] as const).map(mode => (
            <button key={mode} className="px-3 py-1.5 rounded-full text-[10px] capitalize whitespace-nowrap" style={{ background: practiceMode === mode ? 'var(--qp-accent-bg)' : 'var(--qp-surface)', color: practiceMode === mode ? 'var(--qp-ink)' : 'var(--qp-ink-muted)', border: `1px solid ${practiceMode === mode ? 'var(--qp-accent-bg)' : 'transparent'}` }} onClick={() => setPracticeMode(mode)}>
              {mode === 'tulis' ? '✏️ Tulis' : mode === 'sebut' ? '🎤 Sebut' : mode === 'flashcard' ? '🃏 Kad' : mode === 'quiz' ? '❓ Kuiz' : mode === 'matching' ? '🔗 Padan' : mode === 'qalqalah' ? '💥 Qalqalah' : mode === 'speed' ? '⚡ Pantas' : mode === 'ikhfa-iqlab' ? '🫧 Ikhfa/Iqlab' : '🕌 Lam Jalalah'}
            </button>
          ))}
        </div>

        {practiceMode === 'sebut' && (
          <SebutView />
        )}

        {practiceMode === 'tulis' && (
          <IqraWritingPractice writingLetter={writingLetter} setWritingLetter={setWritingLetter} writingFeedback={writingFeedback} setWritingFeedback={setWritingFeedback} addXp={addXp} filteredLetters={filteredLetters.length > 0 ? filteredLetters : ENHANCED_LETTERS} />
        )}

        {practiceMode === 'qalqalah' && (
          <IqraQalqalahPractice playingAudio={playingAudio} playAudio={playAudio} addXp={addXp} />
        )}

        {practiceMode === 'speed' && (
          <IqraSpeedReading iqraBook={iqraBook} playAudio={playAudio} addXp={addXp} />
        )}

        {practiceMode === 'ikhfa-iqlab' && (
          <IqraIkhfaIqlabPractice addXp={addXp} playAudio={playAudio} playingAudio={playingAudio} />
        )}

        {practiceMode === 'lam-jalalah' && (
          <IqraLamJalalahPractice playAudio={playAudio} addXp={addXp} playingAudio={playingAudio} />
        )}

        {practiceMode === 'flashcard' && filteredLetters.length > 0 && (
          <div className="flex flex-col items-center">
            <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-muted)' }}>{flashcardIdx + 1} / {filteredLetters.length}</div>
            <motion.div className="w-full max-w-[280px] aspect-[3/2] rounded-2xl flex flex-col items-center justify-center cursor-pointer" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }} onClick={() => setFlashcardFlipped(!flashcardFlipped)} layout>
              <AnimatePresence mode="wait">
                {!flashcardFlipped ? (
                  <motion.div key="front" className="flex flex-col items-center" initial={{ rotateY: 0 }} animate={{ rotateY: 0 }} exit={{ rotateY: 90 }} transition={{ duration: 0.15 }}>
                    <span className="text-5xl" style={{ color: 'var(--qp-ink)' }}>{filteredLetters[flashcardIdx]?.letter}</span>
                  </motion.div>
                ) : (
                  <motion.div key="back" className="flex flex-col items-center gap-2" initial={{ rotateY: -90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.15 }}>
                    <span className="text-2xl font-semibold" style={{ color: 'var(--qp-gold)' }}>{filteredLetters[flashcardIdx]?.name}</span>
                    <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{filteredLetters[flashcardIdx]?.nameMs}</span>
                    <button className="mt-2 p-2 rounded-full" style={{ background: 'var(--qp-accent-bg)' }} onClick={(e) => { e.stopPropagation(); playAudio(filteredLetters[flashcardIdx]?.name || '', `fc-${flashcardIdx}`) }}><Volume2 className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} /></button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
            <div className="flex gap-3 mt-3">
              <button className="px-4 py-2 rounded-xl text-[11px]" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)', color: 'var(--qp-accent)' }} onClick={() => { setFlashcardIdx(prev => (prev - 1 + filteredLetters.length) % filteredLetters.length); setFlashcardFlipped(false) }}>← Sebelum</button>
              <button className="px-4 py-2 rounded-xl text-[11px]" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-accent)' }} onClick={() => { setFlashcardIdx(prev => (prev + 1) % filteredLetters.length); setFlashcardFlipped(false) }}>Seterusnya →</button>
            </div>
          </div>
        )}

        {practiceMode === 'quiz' && quizQuestion && (
          <div className="flex flex-col items-center">
            <div className="text-5xl mb-4" style={{ color: 'var(--qp-ink)' }}>{quizQuestion.letter}</div>
            <div className="text-[10px] mb-3" style={{ color: 'var(--qp-ink-muted)' }}>Apakah nama huruf ini?</div>
            <div className="grid grid-cols-2 gap-2.5 w-full max-w-[320px]">
              {quizQuestion.options.map((opt, i) => (
                <motion.button key={i} className="py-3 rounded-xl text-[11px] font-medium" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }} whileTap={{ scale: 0.95 }} onClick={() => { if (opt === quizQuestion.answer) { setQuizScore(prev => prev + 1); addXp(10) } generateQuiz() }}>{opt}</motion.button>
              ))}
            </div>
            <div className="mt-3 text-[10px]" style={{ color: 'var(--qp-gold)' }}>Skor: {quizScore}</div>
          </div>
        )}

        {practiceMode === 'matching' && matchingPairs.length > 0 && (
          <div>
            <div className="text-center mb-3"><span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Padankan huruf dengan nama — Skor: {matchScore}</span></div>
            <div className="grid grid-cols-3 gap-2">
              {matchingPairs.map(pair => (
                <motion.button key={pair.id} className="py-3 rounded-xl text-center" style={{ background: pair.matched ? 'var(--qp-emerald-bg)' : selectedMatch === pair.id ? 'var(--qp-gold-bg)' : 'var(--qp-surface)', border: `1px solid ${pair.matched ? 'var(--qp-emerald-bg)' : selectedMatch === pair.id ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`, opacity: pair.matched ? 0.5 : 1 }} disabled={pair.matched} onClick={() => {
                  if (selectedMatch === null) { setSelectedMatch(pair.id) }
                  else if (selectedMatch === pair.id) { setSelectedMatch(null) }
                  else {
                    const selected = matchingPairs.find(p => p.id === selectedMatch)
                    if (selected?.arabic === pair.arabic || selected?.name === pair.name) {
                      setMatchingPairs(prev => prev.map(p => p.id === selectedMatch || p.id === pair.id ? { ...p, matched: true } : p))
                      setMatchScore(prev => prev + 1)
                      addXp(5)
                    }
                    setSelectedMatch(null)
                  }
                }}>
                  <span className="text-xl" style={{ color: 'var(--qp-ink)', direction: 'rtl' }}>{pair.arabic}</span>
                  <span className="text-[9px] block mt-1" style={{ color: 'var(--qp-ink-muted)' }}>{pair.name}</span>
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  function TajwidExplorerView() {
    return (
      <div>
        {/* Tajwid Sub-view Navigation */}
        <div className="flex gap-1 mb-3 overflow-x-auto pb-1">
          {([
            { key: 'explorer', label: '🧭 Hukum', viewKey: 'explorer' },
            { key: 'reading', label: '🎨 Bacaan', viewKey: 'tajwid-reading' },
            { key: 'weak', label: '📊 Analisis', viewKey: 'weak-area' },
          ] as const).map(tab => (
            <button
              key={tab.key}
              className="px-3 py-1.5 rounded-full text-[10px] whitespace-nowrap font-medium transition-all"
              style={{
                background: view === tab.viewKey || (tab.key === 'explorer' && view === 'books') ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                color: view === tab.viewKey || (tab.key === 'explorer' && view === 'books') ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                border: `1px solid ${view === tab.viewKey || (tab.key === 'explorer' && view === 'books') ? 'var(--qp-accent-bg)' : 'transparent'}`,
              }}
              onClick={() => setView(tab.viewKey)}
            >{tab.label}</button>
          ))}
        </div>

        {(view === 'books' || view === 'explorer') && (
          <IqraTajwidExplorer tajwidMastered={tajwidMastered} toggleTajwidMastery={toggleTajwidRuleMastered} playingAudio={playingAudio} playAudio={playAudio} addXp={addXp} />
        )}
        {view === 'tajwid-reading' && (
          <IqraTajwidReadingView iqraBook={iqraBook} playingAudio={playingAudio} playAudio={playAudio} audioSpeed={audioSpeed} addXp={addXp} />
        )}
        {view === 'weak-area' && (
          <IqraWeakAreaDashboard completedPages={completedPages} tajwidMastered={tajwidMastered} bookProgress={bookProgress} xp={xp} streak={streak} />
        )}
      </div>
    )
  }

  function HafazanView() {
    return (
      <div>
        <div className="flex items-center gap-1.5 mb-3">
          <GraduationCap className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Hafazan Surah</span>
          <span className="text-[9px] ml-auto" style={{ color: 'var(--qp-ink-muted)' }}>{hafazanVersesDone}/{totalHafazanVerses} ayat</span>
        </div>
        <div className="space-y-2">
          {HAFAZAN_SURAHS.map(surah => {
            const progress = hafazanProgress[surah.id] || 0
            const isComplete = progress >= surah.verses
            return (
              <motion.div key={surah.id} className="rounded-xl p-3" style={{ background: isComplete ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-2)', border: `1px solid ${isComplete ? 'var(--qp-emerald-bg)' : 'var(--qp-accent-bg)'}` }} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-arabic" style={{ color: isComplete ? 'var(--qp-emerald)' : 'var(--qp-ink)' }}>{surah.name}</span>
                    <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{surah.nameMs}</span>
                  </div>
                  {isComplete && <CheckCircle className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} />}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
                    <motion.div className="h-full rounded-full" style={{ background: isComplete ? 'var(--qp-emerald)' : 'var(--qp-accent)' }} animate={{ width: `${(progress / surah.verses) * 100}%` }} />
                  </div>
                  <span className="text-[9px]" style={{ color: isComplete ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)' }}>{progress}/{surah.verses}</span>
                </div>
                <div className="flex gap-1.5 mt-2">
                  <button className="px-2 py-1 rounded-lg text-[9px]" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-border)' }} onClick={() => playAudio(surah.nameMs, `hafazan-${surah.id}`)}><Volume2 className="h-3 w-3 inline mr-1" />Dengar</button>
                  <button className="px-2 py-1 rounded-lg text-[9px]" style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }} onClick={() => { updateIqraHafazanProgress(surah.id, Math.min(surah.verses, (iqraHafazanProgress[surah.id] || 0) + 1)); addXp(15) }}>+1 Ayat</button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    )
  }

  function ProgressSummary() {
    return (
      <div className="mt-3 space-y-2.5">
        {/* Overall progress */}
        <div className="rounded-xl p-3" style={{ background: 'linear-gradient(135deg, var(--qp-accent-bg), var(--qp-gold-bg))', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-medium" style={{ color: 'var(--qp-ink)' }}>Progres Keseluruhan</span>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-accent)' }}>{overallProgress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
            <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, var(--qp-accent), #d4af37)' }} animate={{ width: `${overallProgress}%` }} />
          </div>
          <div className="flex justify-between mt-2">
            <div className="text-center"><div className="text-xs font-bold" style={{ color: 'var(--qp-accent)' }}>{totalPagesCompleted}</div><div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>Halaman</div></div>
            <div className="text-center"><div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>{tajwidMastered.size}/{totalTajwidRules}</div><div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>Tajwid</div></div>
            <div className="text-center"><div className="text-xs font-bold" style={{ color: 'var(--qp-purple)' }}>{hafazanVersesDone}/{totalHafazanVerses}</div><div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>Hafazan</div></div>
          </div>
        </div>

        {/* Badges */}
        <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Award className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Pencapaian</span>
            <span className="text-[9px] ml-auto" style={{ color: 'var(--qp-ink-muted)' }}>{earnedBadges.length}/{BADGES.length}</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {BADGES.map(badge => {
              const earned = earnedBadges.includes(badge.id)
              return (
                <div key={badge.id} className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm" style={{ background: earned ? 'var(--qp-gold-bg)' : 'var(--qp-surface)', border: `2px solid ${earned ? 'var(--qp-gold)' : 'var(--qp-accent-bg)'}`, boxShadow: earned ? '0 0 8px var(--qp-gold-bg)' : 'none' }}>
                    {earned ? badge.icon : <Lock className="h-3.5 w-3.5" style={{ color: 'var(--qp-ink-muted)' }} />}
                  </div>
                  <span className="text-[9px] text-center max-w-[64px]" style={{ color: earned ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}>{badge.name}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* JAKIM Skill Level */}
        <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <Shield className="h-3.5 w-3.5" style={{ color: jakimLevel.color }} />
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Tahap Kemahiran JAKIM</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
              <div className="h-full rounded-full" style={{ width: `${overallMastery}%`, background: jakimLevel.color }} />
            </div>
            <span className="text-[9px] font-semibold" style={{ color: jakimLevel.color }}>{jakimLevel.level}</span>
          </div>
        </div>

        {/* Daily Challenge */}
        <div className="rounded-xl p-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Cabaran Harian</span>
            <span className="text-[10px] ml-auto px-1.5 py-0.5 rounded-full" style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}>+20 XP</span>
          </div>
          <div className="rounded-lg p-3 text-center" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
            <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>{dailyChallenge.instruction}</div>
            {dailyChallenge.type === 'sebut' ? (
              <>
                <div className="text-5xl font-arabic mb-2" style={{ color: 'var(--qp-gold)' }}>{dailyItem}</div>
                <button className="flex items-center gap-1.5 mx-auto px-3 py-1.5 rounded-lg text-[10px]" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-border)' }} onClick={() => { playAudio(dailyItem, 'daily-challenge'); addXp(20) }}><Volume2 className="h-3 w-3" /> Sebut & Dengar</button>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {(dailyChallenge.instruction.toLowerCase().includes('tanwin')
                  ? ['تَنْوِين فَتْحَة (an)', 'تَنْوِين كَسْرَة (in)', 'تَنْوِين ضَمَّة (un)']
                  : ['فَتْحَة (a)', 'كَسْرَة (i)', 'ضَمَّة (u)']
                ).map((opt, i) => (
                  <button key={i} className="py-2 rounded-lg text-[9px] font-medium" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }} onClick={() => handleHarakatChallenge(opt)}>{opt}</button>
                ))}
              </div>
            )}
          </div>
          {challengeXp > 0 && <div className="text-[9px] mt-1.5 text-right" style={{ color: 'var(--qp-gold)' }}>+{challengeXp} XP hari ini</div>}
        </div>

        <div className="text-center py-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
          <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Sumber: Kementerian Pendidikan Malaysia & JAKIM</span>
        </div>
      </div>
    )
  }
}

// ============ Helper Components ============

// HARAKAT_DATA is now imported from types.ts

function LetterDetailModal({ letter, learningMode, playAudio, onClose, onPrev, onNext }: {
  letter: typeof ENHANCED_LETTERS[number]
  learningMode: 'kids' | 'adult'
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}) {
  const makhraj = MAKHRAJ_DATA.find(m => m.letter === letter.letter)
  const sifat = SIFAT_HURUF.find(s => s.letter === letter.letter)
  const tafsir = TAFSIR_HURUF_FUNGSI.find(t => t.letter === letter.letter)

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'var(--qp-modal-backdrop)' }} onClick={onClose} />
      <motion.div className="relative w-[90%] max-w-[420px] rounded-2xl p-5 max-h-[85vh] overflow-y-auto qp-scroll" style={{ background: 'var(--qp-surface-solid)', border: '1px solid var(--qp-accent-border)' }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
        <button className="absolute top-3 right-3" onClick={onClose}><X className="h-4 w-4" style={{ color: 'var(--qp-ink-muted)' }} /></button>
        {onPrev && <button className="absolute top-3 left-3 p-1 rounded-lg" style={{ background: 'var(--qp-accent-bg)' }} onClick={onPrev}><ChevronLeft className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} /></button>}
        {onNext && <button className="absolute top-3 left-10 p-1 rounded-lg" style={{ background: 'var(--qp-accent-bg)' }} onClick={onNext}><ChevronRight className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} /></button>}

        {/* Letter display */}
        <div className="text-center mb-3">
          <div className={`${learningMode === 'kids' ? 'text-7xl' : 'text-5xl'} font-arabic`} style={{ color: sifat?.thick ? 'var(--qp-gold)' : 'var(--qp-ink)' }}>{letter.letter}</div>
          <div className="text-sm font-semibold mt-1" style={{ color: 'var(--qp-gold)' }}>{letter.name}</div>
          {tafsir && <div className="flex flex-wrap gap-1 mt-1.5 justify-center">
            {tafsir.categories.map((cat, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded-full text-[7px] font-bold" style={{
                background: cat === 'Qalqalah' ? 'var(--qp-rose-bg)' : cat === 'Huruf Madd' || cat === 'Madd' ? 'var(--qp-info-bg)' : cat === 'Syamsiyyah' ? 'var(--qp-gold-bg)' : cat === 'Qamariyyah' ? 'var(--qp-accent-bg)' : 'var(--qp-purple-bg)',
                color: cat === 'Qalqalah' ? 'var(--qp-rose)' : cat === 'Huruf Madd' || cat === 'Madd' ? 'var(--qp-info)' : cat === 'Syamsiyyah' ? 'var(--qp-gold)' : cat === 'Qamariyyah' ? 'var(--qp-accent)' : 'var(--qp-purple)',
                border: `1px solid ${cat === 'Qalqalah' ? 'var(--qp-rose-bg)' : cat === 'Huruf Madd' || cat === 'Madd' ? 'var(--qp-info-bg)' : 'var(--qp-purple-bg)'}`
              }}>{cat}</span>
            ))}
          </div>}
        </div>

        {/* All 4 Letter Forms */}
        <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="text-[10px] font-semibold mb-2" style={{ color: 'var(--qp-purple)' }}>📝 Bentuk Huruf</div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['isolated', 'initial', 'medial', 'final'] as const).map(form => (
              <div key={form} className="rounded-lg p-2 text-center" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
                <div className="text-2xl font-arabic" style={{ color: 'var(--qp-ink)', direction: 'rtl' }}>{letter.forms[form]}</div>
                <div className="text-[7px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>{form === 'isolated' ? 'Tunggal' : form === 'initial' ? 'Depan' : form === 'medial' ? 'Tengah' : 'Belakang'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Color-Coded Harakat grid */}
        <div className="grid grid-cols-5 gap-1.5 mb-3">
          {Object.entries(letter.harakat).map(([key, val]) => {
            const hColor = key === 'fathah' ? HARAKAT_COLORS.fathah : key === 'kasrah' ? HARAKAT_COLORS.kasrah : key === 'dhammah' ? HARAKAT_COLORS.dhammah : key === 'shaddah' ? HARAKAT_COLORS.shaddah : HARAKAT_COLORS.sukun
            return (
              <button key={key} className="rounded-xl p-2 text-center" style={{ background: `color-mix(in srgb, ${hColor} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${hColor} 16%, transparent)` }} onClick={() => playAudio(val, `${letter.id}-${key}`)}>
                <div className="text-2xl font-arabic" style={{ color: hColor }}>{val}</div>
                <div className="text-[7px] capitalize" style={{ color: hColor }}>{key === 'fathah' ? 'Atas' : key === 'kasrah' ? 'Bawah' : key === 'dhammah' ? 'Depan' : key === 'shaddah' ? 'Ganda' : 'Mati'}</div>
              </button>
            )
          })}
        </div>

        {/* Makhraj info */}
        {makhraj && (
          <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
            <div className="text-[10px] font-semibold mb-1" style={{ color: 'var(--qp-accent)' }}>🗣️ Makhraj</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>{makhraj.makhraj}</div>
            <div className="flex items-center gap-1 mt-1">
              <span className="px-1.5 py-0.5 rounded-full text-[8px] font-bold" style={{ background: makhraj.group === 'Halqi' ? 'var(--qp-accent-bg)' : makhraj.group === 'Syafawi' ? 'var(--qp-emerald-bg)' : 'rgba(128,90,182,0.12)', color: makhraj.group === 'Halqi' ? 'var(--qp-accent)' : makhraj.group === 'Syafawi' ? 'var(--qp-emerald)' : 'var(--qp-accent)' }}>{makhraj.group}</span>
              <span className="text-[9px] font-arabic" style={{ color: 'var(--qp-ink-muted)' }}>{makhraj.makhrajAr}</span>
            </div>
          </div>
        )}

        {/* Sifat info */}
        {sifat && (
          <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
            <div className="text-[10px] font-semibold mb-1" style={{ color: 'var(--qp-gold)' }}>✨ Sifat</div>
            <div className="flex flex-wrap gap-1">
              {sifat.sifat.map((s, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded-full text-[8px]" style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }}>{s}</span>
              ))}
              <span className="px-1.5 py-0.5 rounded-full text-[8px] font-bold" style={{ background: sifat.thick ? 'var(--qp-rose-bg)' : 'var(--qp-accent-bg)', color: sifat.thick ? 'var(--qp-rose)' : 'var(--qp-accent)', border: `1px solid ${sifat.thick ? 'var(--qp-rose-bg)' : 'var(--qp-accent-bg)'}` }}>{sifat.thick ? 'Tebal (Tafkhim)' : 'Nipis (Tarqiq)'}</span>
            </div>
          </div>
        )}

        {/* Writing tip */}
        <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="text-[10px] font-semibold mb-1" style={{ color: 'var(--qp-ink)' }}>✏️ Cara Menulis</div>
          <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>{letter.writingTip}</div>
        </div>

        {/* Play all button */}
        <button className="w-full py-2.5 rounded-xl text-[11px] font-medium flex items-center justify-center gap-2" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }} onClick={() => {
          const entries = Object.entries(letter.harakat)
          entries.forEach(([key, val], i) => { setTimeout(() => playAudio(val, `${letter.id}-all-${key}`), i * 1500) })
        }}>
          <Volume2 className="h-3.5 w-3.5" /> Mainkan Semua Baris
        </button>
      </motion.div>
    </motion.div>
  )
}


