'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useGlobalQuranAudio } from '@/components/quranpulse/QuranAudioProvider'
import type { VerseData } from './types'

interface UseQuranAudioParams {
  selectedSurah: number
  setSelectedSurah: (id: number) => void
  verses: VerseData[]
  ayahRefs: React.RefObject<Record<number, HTMLDivElement | null>>
}

export function useQuranAudio({
  selectedSurah,
  setSelectedSurah,
  verses,
  ayahRefs,
}: UseQuranAudioParams) {
  const globalAudio = useGlobalQuranAudio()

  // Local UI state for reader settings sheet, voice-follow, word highlight & AI Tajwid
  const [showAudioSettings, setShowAudioSettings] = useState(false)
  const [isVoiceFollowing, setIsVoiceFollowing] = useState(false)
  const [voiceFollowAyah, setVoiceFollowAyah] = useState<number | null>(null)
  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null)
  const [aiTajweedFeedback, setAiTajweedFeedback] = useState<string | null>(null)
  const [isFetchingFeedback, setIsFetchingFeedback] = useState(false)

  const voiceFollowRef = useRef<MediaRecorder | null>(null)
  const voiceFollowStreamRef = useRef<MediaStream | null>(null)
  const wordHighlightTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isCurrentSurahAudio = globalAudio.active && globalAudio.surahId === selectedSurah
  const isPlayingCurrentSurah = isCurrentSurahAudio && globalAudio.isPlaying
  const currentPlayingAyah = isCurrentSurahAudio ? globalAudio.ayahNumber : null

  const togglePlay = useCallback(
    (ayah?: number) => {
      if (ayah !== undefined) {
        globalAudio.togglePlay(selectedSurah, ayah)
      } else if (globalAudio.active) {
        globalAudio.togglePlay(globalAudio.surahId, globalAudio.ayahNumber)
      } else {
        globalAudio.togglePlay(selectedSurah, 1)
      }
    },
    [globalAudio, selectedSurah]
  )

  // Keep selectedSurah synced when continuous repeat advances to the next surah while reading
  useEffect(() => {
    if (
      globalAudio.active &&
      globalAudio.isPlaying &&
      globalAudio.repeatMode === 'continuous' &&
      globalAudio.surahId !== selectedSurah
    ) {
      setSelectedSurah(globalAudio.surahId)
    }
  }, [
    globalAudio.active,
    globalAudio.isPlaying,
    globalAudio.repeatMode,
    globalAudio.surahId,
    selectedSurah,
    setSelectedSurah,
  ])

  // Auto-scroll gently to actively playing ayah when viewing its surah
  useEffect(() => {
    if (isPlayingCurrentSurah && currentPlayingAyah && ayahRefs.current[currentPlayingAyah]) {
      ayahRefs.current[currentPlayingAyah]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [isPlayingCurrentSurah, currentPlayingAyah, ayahRefs])

  // ─── Voice-Following Recitation ─────────────────────────────
  const startVoiceFollowing = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      voiceFollowStreamRef.current = stream
      setIsVoiceFollowing(true)
      setVoiceFollowAyah(1)
      setCurrentWordIndex(null)

      const processChunk = async () => {
        if (!voiceFollowStreamRef.current) return
        const mediaRecorder = new MediaRecorder(voiceFollowStreamRef.current)
        const chunks: BlobPart[] = []
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
        mediaRecorder.onstop = async () => {
          if (!voiceFollowStreamRef.current) return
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
                const transcribed = data.text.trim()
                for (let i = 0; i < verses.length; i++) {
                  const verseWords = verses[i].arabic.split(/\s+/).filter(Boolean)
                  const matchCount = verseWords.filter(
                    (w) =>
                      transcribed.includes(w) ||
                      transcribed.includes(w.replace(/[\u064B-\u065F\u0670]/g, ''))
                  ).length
                  if (matchCount >= Math.ceil(verseWords.length * 0.3)) {
                    setVoiceFollowAyah(verses[i].verseNumber)
                    break
                  }
                }
              }
            } catch {
              /* ASR failed, continue */
            }
            if (voiceFollowStreamRef.current) {
              setTimeout(processChunk, 300)
            }
          }
          reader.readAsDataURL(blob)
        }
        mediaRecorder.start()
        setTimeout(() => {
          if (mediaRecorder.state === 'recording') mediaRecorder.stop()
        }, 4000)
      }
      void processChunk()
    } catch {
      setIsVoiceFollowing(false)
    }
  }, [verses])

  const stopVoiceFollowing = useCallback(() => {
    setIsVoiceFollowing(false)
    setVoiceFollowAyah(null)
    if (voiceFollowStreamRef.current) {
      voiceFollowStreamRef.current.getTracks().forEach((t) => t.stop())
      voiceFollowStreamRef.current = null
    }
    if (voiceFollowRef.current) {
      voiceFollowRef.current = null
    }
  }, [])

  // ─── Synchronized Word-by-Word Audio Highlighting ───────────
  useEffect(() => {
    if (wordHighlightTimerRef.current) {
      clearInterval(wordHighlightTimerRef.current)
      wordHighlightTimerRef.current = null
    }
    let initTimer: ReturnType<typeof setTimeout> | null = null
    if (isPlayingCurrentSurah && currentPlayingAyah && !globalAudio.isLoading) {
      const verse = verses.find((v) => v.verseNumber === currentPlayingAyah)
      if (!verse) return
      const words = verse.arabic.split(/\s+/).filter(Boolean)
      if (words.length === 0) return
      const durationMs =
        globalAudio.duration > 0.5
          ? (globalAudio.duration * 1000) / globalAudio.playbackSpeed
          : 4000 / globalAudio.playbackSpeed
      const intervalPerWord = Math.max(180, durationMs / words.length)
      let wordIdx = 0
      initTimer = setTimeout(() => setCurrentWordIndex(0), 0)
      wordHighlightTimerRef.current = setInterval(() => {
        wordIdx++
        if (wordIdx < words.length) {
          setCurrentWordIndex(wordIdx)
        } else {
          setCurrentWordIndex(null)
          if (wordHighlightTimerRef.current) clearInterval(wordHighlightTimerRef.current)
        }
      }, intervalPerWord)
    } else {
      initTimer = setTimeout(() => setCurrentWordIndex(null), 0)
    }
    return () => {
      if (initTimer) clearTimeout(initTimer)
      if (wordHighlightTimerRef.current) clearInterval(wordHighlightTimerRef.current)
    }
  }, [
    isPlayingCurrentSurah,
    currentPlayingAyah,
    globalAudio.isLoading,
    globalAudio.duration,
    globalAudio.playbackSpeed,
    verses,
  ])

  // Cleanup voice-following microphone stream only on unmount (keep global audio alive!)
  useEffect(() => {
    return () => {
      if (voiceFollowStreamRef.current) {
        voiceFollowStreamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  // ─── AI Tajweed Feedback ────────────────────────────────────
  const fetchAiTajweedFeedback = useCallback(async (transcription: string, expectedText: string) => {
    setIsFetchingFeedback(true)
    setAiTajweedFeedback(null)
    try {
      const res = await fetch('/api/ustaz-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Sila analisis tajwid bacaan saya.\n\nAyat sebenar: ${expectedText}\nTranskripsi saya: ${transcription}\n\nBerikan analisis tajwid terperinci dalam Bahasa Melayu. Nyatakan kesilapan tajwid, sebutan yang perlu diperbaiki, dan cadangan penambahbaikan. Hadkan kepada 3-4 ayat.`,
          persona: 'ustaz-azhar',
        }),
      })
      const data = await res.json()
      if (data.success && data.response) {
        setAiTajweedFeedback(data.response)
      } else {
        setAiTajweedFeedback('Analisis tajwid tidak tersedia buat masa ini. Sila cuba lagi.')
      }
    } catch {
      setAiTajweedFeedback('Gagal menyambung ke Ustaz AI. Sila cuba lagi.')
    } finally {
      setIsFetchingFeedback(false)
    }
  }, [])

  return {
    // Persistent global audio state
    audioActive: globalAudio.active,
    audioSurahId: globalAudio.surahId,
    audioAyahNumber: globalAudio.ayahNumber,
    isPlaying: globalAudio.isPlaying,
    isPlayingCurrentSurah,
    currentPlayingAyah,
    reciter: globalAudio.reciter,
    setReciter: globalAudio.setReciter,
    playbackSpeed: globalAudio.playbackSpeed,
    setPlaybackSpeed: globalAudio.setPlaybackSpeed,
    repeatMode: globalAudio.repeatMode,
    setRepeatMode: globalAudio.setRepeatMode,
    sleepTimerMinutes: globalAudio.sleepTimerMinutes,
    sleepRemainingSec: globalAudio.sleepRemainingSec,
    setSleepTimerMinutes: globalAudio.setSleepTimerMinutes,
    showAudioSettings,
    setShowAudioSettings,
    isAudioLoading: globalAudio.isLoading,
    audioError: globalAudio.error,
    audioCurrentTime: globalAudio.currentTime,
    audioDuration: globalAudio.duration,
    isVoiceFollowing,
    voiceFollowAyah,
    currentWordIndex,
    aiTajweedFeedback,
    isFetchingFeedback,

    // Actions
    togglePlay,
    prevAyah: globalAudio.prevAyah,
    nextAyah: globalAudio.nextAyah,
    stopAudio: globalAudio.stopAudio,
    seekTo: globalAudio.seekTo,
    resetAudio: globalAudio.stopAudio,
    startVoiceFollowing,
    stopVoiceFollowing,
    fetchAiTajweedFeedback,
  }
}
