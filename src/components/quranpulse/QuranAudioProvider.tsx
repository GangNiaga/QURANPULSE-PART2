'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useShallow } from 'zustand/react/shallow'
import { SURAH_LIST } from '@/lib/quran-data'
import {
  buildAyahAudioUrl,
  computeNextPlaybackTarget,
  getReciterMeta,
  type QuranReciterId,
  type QuranRepeatMode,
} from '@/lib/quran-reader-controls'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useMediaSession } from '@/hooks/useMediaSession'

export interface GlobalQuranAudioContextValue {
  active: boolean
  isPlaying: boolean
  isLoading: boolean
  surahId: number
  ayahNumber: number
  currentTime: number
  duration: number
  error: string | null
  reciter: QuranReciterId
  setReciter: (reciter: QuranReciterId) => void
  playbackSpeed: number
  setPlaybackSpeed: (speed: number) => void
  repeatMode: QuranRepeatMode
  setRepeatMode: (mode: QuranRepeatMode) => void
  sleepTimerMinutes: number
  sleepRemainingSec: number | null
  setSleepTimerMinutes: (minutes: number) => void
  playAyah: (surahId: number, ayahNumber: number) => void
  togglePlay: (surahId?: number, ayahNumber?: number) => void
  pauseAudio: () => void
  stopAudio: () => void
  prevAyah: () => void
  nextAyah: () => void
  seekTo: (seconds: number) => void
}

const GlobalQuranAudioContext = createContext<GlobalQuranAudioContextValue | null>(null)

export function QuranAudioProvider({ children }: { children: ReactNode }) {
  const {
    reciter,
    setReciterStore,
    playbackSpeed,
    setPlaybackSpeedStore,
    repeatMode,
    setRepeatModeStore,
    sleepTimerMinutes,
    setSleepTimerStore,
    setLastRead,
    addXp,
  } = useQuranPulseStore(
    useShallow((s) => ({
      reciter: s.quranReciter,
      setReciterStore: s.setQuranReciter,
      playbackSpeed: s.quranPlaybackSpeed,
      setPlaybackSpeedStore: s.setQuranPlaybackSpeed,
      repeatMode: s.quranRepeatMode,
      setRepeatModeStore: s.setQuranRepeatMode,
      sleepTimerMinutes: s.audioSleepTimer,
      setSleepTimerStore: s.setAudioSleepTimer,
      setLastRead: s.setLastRead,
      addXp: s.addXp,
    }))
  )

  const [active, setActive] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [surahId, setSurahId] = useState(1)
  const [ayahNumber, setAyahNumber] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const lastTimeUpdateRef = useRef<number>(0)
  const repeatModeRef = useRef<QuranRepeatMode>(repeatMode)
  const playbackSpeedRef = useRef<number>(playbackSpeed)
  const reciterRef = useRef<QuranReciterId>(reciter)
  const activeSessionRef = useRef({ surahId, ayahNumber, isPlaying, active })
  const startPlaybackRef = useRef<(targetSurah: number, targetAyah: number, reciterOverride?: QuranReciterId) => void>(() => {})

  useEffect(() => {
    repeatModeRef.current = repeatMode
  }, [repeatMode])

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed
    }
  }, [playbackSpeed])

  useEffect(() => {
    reciterRef.current = reciter
  }, [reciter])

  useEffect(() => {
    activeSessionRef.current = { surahId, ayahNumber, isPlaying, active }
  }, [surahId, ayahNumber, isPlaying, active])

  const destroyAudioElement = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onloadedmetadata = null
      audioRef.current.ontimeupdate = null
      audioRef.current.oncanplaythrough = null
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.removeAttribute('src')
      audioRef.current.load()
      audioRef.current = null
    }
  }, [])

  const startPlayback = useCallback(
    (targetSurah: number, targetAyah: number, reciterOverride?: QuranReciterId) => {
      destroyAudioElement()

      const useReciter = reciterOverride || reciterRef.current
      const url = buildAyahAudioUrl(useReciter, targetSurah, targetAyah)

      setActive(true)
      setSurahId(targetSurah)
      setAyahNumber(targetAyah)
      setIsPlaying(true)
      setIsLoading(true)
      setError(null)
      setCurrentTime(0)
      setDuration(0)
      setLastRead(targetSurah, targetAyah)

      const audio = new Audio(url)
      audio.playbackRate = playbackSpeedRef.current
      audioRef.current = audio

      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration)
        }
      }

      audio.ontimeupdate = () => {
        const now = performance.now()
        if (now - lastTimeUpdateRef.current < 250 && audio.currentTime < (audio.duration || Infinity) - 0.2) {
          return
        }
        lastTimeUpdateRef.current = now
        setCurrentTime(audio.currentTime || 0)
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration)
        }
      }

      audio.oncanplaythrough = () => {
        if (audioRef.current !== audio) return
        setIsLoading(false)
        audio.play().catch(() => {
          if (audioRef.current !== audio) return
          setError('Gagal memainkan audio')
          setIsPlaying(false)
          setIsLoading(false)
        })
      }

      audio.onended = () => {
        if (audioRef.current !== audio) return
        const surah = SURAH_LIST.find((s) => s.id === targetSurah)
        if (!surah) {
          setIsPlaying(false)
          return
        }
        const next = computeNextPlaybackTarget({
          surahId: targetSurah,
          ayahNumber: targetAyah,
          totalAyahs: surah.versesCount,
          repeatMode: repeatModeRef.current,
        })

        if (next.action === 'replay-current') {
          audio.currentTime = 0
          setCurrentTime(0)
          audio.play().catch(() => {
            setIsPlaying(false)
          })
        } else if (next.action === 'play') {
          startPlaybackRef.current(next.surahId, next.ayahNumber)
        } else {
          setIsPlaying(false)
          setCurrentTime(0)
        }
      }

      audio.onerror = () => {
        if (audioRef.current !== audio) return
        setError('Gagal memuatkan audio')
        setIsLoading(false)
        setIsPlaying(false)
      }

      audio.load()
    },
    [destroyAudioElement, setLastRead]
  )

  useEffect(() => {
    startPlaybackRef.current = startPlayback
  }, [startPlayback])

  const playAyah = useCallback(
    (targetSurah: number, targetAyah: number) => {
      addXp(2)
      startPlayback(targetSurah, targetAyah)
    },
    [addXp, startPlayback]
  )

  const pauseAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
    }
    setIsPlaying(false)
    setIsLoading(false)
  }, [])

  const stopAudio = useCallback(() => {
    destroyAudioElement()
    setActive(false)
    setIsPlaying(false)
    setIsLoading(false)
    setError(null)
    setCurrentTime(0)
    setDuration(0)
    setSleepRemainingSec(null)
    setSleepTimerStore(0)
  }, [destroyAudioElement, setSleepTimerStore])

  const togglePlay = useCallback(
    (requestedSurah?: number, requestedAyah?: number) => {
      const current = activeSessionRef.current
      const targetSurah = requestedSurah ?? current.surahId
      const targetAyah = requestedAyah ?? current.ayahNumber
      const isSameTarget =
        current.active && targetSurah === current.surahId && targetAyah === current.ayahNumber

      if (isSameTarget && current.isPlaying) {
        pauseAudio()
        return
      }

      if (isSameTarget && !current.isPlaying && audioRef.current && audioRef.current.src) {
        setIsPlaying(true)
        setError(null)
        audioRef.current.playbackRate = playbackSpeedRef.current
        audioRef.current.play().catch(() => {
          // Reload stream cleanly if resume failed
          startPlayback(targetSurah, targetAyah)
        })
        return
      }

      playAyah(targetSurah, targetAyah)
    },
    [pauseAudio, playAyah, startPlayback]
  )

  const prevAyah = useCallback(() => {
    const current = activeSessionRef.current
    if (current.ayahNumber > 1) {
      startPlayback(current.surahId, current.ayahNumber - 1)
    } else if (audioRef.current) {
      audioRef.current.currentTime = 0
      setCurrentTime(0)
    }
  }, [startPlayback])

  const nextAyah = useCallback(() => {
    const current = activeSessionRef.current
    const surah = SURAH_LIST.find((s) => s.id === current.surahId)
    if (!surah) return

    if (current.ayahNumber < surah.versesCount) {
      startPlayback(current.surahId, current.ayahNumber + 1)
    } else if (repeatModeRef.current === 'surah') {
      startPlayback(current.surahId, 1)
    } else if (repeatModeRef.current === 'continuous' && current.surahId < 114) {
      startPlayback(current.surahId + 1, 1)
    } else {
      pauseAudio()
    }
  }, [pauseAudio, startPlayback])

  const seekTo = useCallback((seconds: number) => {
    if (!audioRef.current || !Number.isFinite(seconds)) return
    const maxTime = Number.isFinite(audioRef.current.duration) ? audioRef.current.duration : seconds
    const clamped = Math.max(0, Math.min(seconds, maxTime))
    audioRef.current.currentTime = clamped
    setCurrentTime(clamped)
  }, [])

  const setReciter = useCallback(
    (nextReciter: QuranReciterId) => {
      setReciterStore(nextReciter)
      reciterRef.current = nextReciter
      const current = activeSessionRef.current
      if (current.active && current.isPlaying) {
        startPlayback(current.surahId, current.ayahNumber, nextReciter)
      }
    },
    [setReciterStore, startPlayback]
  )

  const setPlaybackSpeed = useCallback(
    (speed: number) => {
      setPlaybackSpeedStore(speed)
      playbackSpeedRef.current = speed
      if (audioRef.current) {
        audioRef.current.playbackRate = speed
      }
    },
    [setPlaybackSpeedStore]
  )

  const setRepeatMode = useCallback(
    (mode: QuranRepeatMode) => {
      setRepeatModeStore(mode)
      repeatModeRef.current = mode
    },
    [setRepeatModeStore]
  )

  const setSleepTimerMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(0, Math.floor(minutes))
      setSleepTimerStore(clamped)
      setSleepRemainingSec(clamped > 0 ? clamped * 60 : null)
    },
    [setSleepTimerStore]
  )

  // Live 1-second sleep timer countdown (auto-pauses playback gently on expiry)
  const hasActiveSleepTimer = sleepRemainingSec !== null && sleepRemainingSec > 0
  useEffect(() => {
    if (!hasActiveSleepTimer || !isPlaying) return
    const timer = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null
        if (prev <= 1) {
          pauseAudio()
          setSleepTimerStore(0)
          return null
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [hasActiveSleepTimer, isPlaying, pauseAudio, setSleepTimerStore])

  // Cleanup only when entire AppShell unmounts
  useEffect(() => {
    return () => {
      destroyAudioElement()
    }
  }, [destroyAudioElement])

  // Global MediaSession API controls
  const activeSurahMeta = SURAH_LIST.find((s) => s.id === surahId)
  const reciterMeta = getReciterMeta(reciter)
  useMediaSession(
    active
      ? {
          title: `${activeSurahMeta?.nameMs || `Surah ${surahId}`} · Ayat ${ayahNumber}`,
          artist: reciterMeta.name,
          album: 'QuranPulse Malaysia',
          isPlaying,
          onPlay: () => {
            if (!activeSessionRef.current.isPlaying) {
              togglePlay(activeSessionRef.current.surahId, activeSessionRef.current.ayahNumber)
            }
          },
          onPause: () => {
            if (activeSessionRef.current.isPlaying) pauseAudio()
          },
          onNext: nextAyah,
          onPrevious: prevAyah,
        }
      : null
  )

  const value = useMemo<GlobalQuranAudioContextValue>(
    () => ({
      active,
      isPlaying,
      isLoading,
      surahId,
      ayahNumber,
      currentTime,
      duration,
      error,
      reciter,
      setReciter,
      playbackSpeed,
      setPlaybackSpeed,
      repeatMode,
      setRepeatMode,
      sleepTimerMinutes,
      sleepRemainingSec,
      setSleepTimerMinutes,
      playAyah,
      togglePlay,
      pauseAudio,
      stopAudio,
      prevAyah,
      nextAyah,
      seekTo,
    }),
    [
      active,
      isPlaying,
      isLoading,
      surahId,
      ayahNumber,
      currentTime,
      duration,
      error,
      reciter,
      setReciter,
      playbackSpeed,
      setPlaybackSpeed,
      repeatMode,
      setRepeatMode,
      sleepTimerMinutes,
      sleepRemainingSec,
      setSleepTimerMinutes,
      playAyah,
      togglePlay,
      pauseAudio,
      stopAudio,
      prevAyah,
      nextAyah,
      seekTo,
    ]
  )

  return (
    <GlobalQuranAudioContext.Provider value={value}>
      {children}
    </GlobalQuranAudioContext.Provider>
  )
}

export function useGlobalQuranAudio(): GlobalQuranAudioContextValue {
  const ctx = useContext(GlobalQuranAudioContext)
  if (!ctx) {
    throw new Error('useGlobalQuranAudio must be used inside QuranAudioProvider')
  }
  return ctx
}
