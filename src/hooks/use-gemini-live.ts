'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  base64ToFloat32Pcm,
  computeRmsLevel,
  float32ToBase64Pcm16,
} from '@/lib/pcm-audio'

export type LiveBridgeMode = 'voice' | 'translate' | 'transcribe'
export type LiveConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error'

export interface LiveTranscriptTurn {
  id: string
  role: 'user' | 'model'
  text: string
  timestamp: number
}

export interface StartLiveOptions {
  mode: LiveBridgeMode
  persona?: string
  voice?: string
  targetLang?: string
  sourceLang?: string
}

/**
 * Mobile-first hook bridging browser microphone (16kHz PCM) & speaker (24kHz PCM)
 * to our server-side /api/live-ws WebSocket endpoint for:
 *  - gemini-4-live (voice conversations)
 *  - gemini-4-live-translate (live speech-to-speech translation)
 *  - gemini-3.5-transcribe-live (real-time streaming transcription)
 */
export function useGeminiLive() {
  const [status, setStatus] = useState<LiveConnectionStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isModelSpeaking, setIsModelSpeaking] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [turns, setTurns] = useState<LiveTranscriptTurn[]>([])
  const [liveUserDraft, setLiveUserDraft] = useState('')
  const [liveModelDraft, setLiveModelDraft] = useState('')
  const [interimText, setInterimText] = useState('')
  const [finalTranscripts, setFinalTranscripts] = useState<string[]>([])

  const wsRef = useRef<WebSocket | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const inputCtxRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)

  const outputCtxRef = useRef<AudioContext | null>(null)
  const nextStartTimeRef = useRef<number>(0)
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())

  const isMutedRef = useRef(false)
  const userDraftRef = useRef('')
  const modelDraftRef = useRef('')
  const modeRef = useRef<LiveBridgeMode>('voice')

  const stopScheduledPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop()
      } catch {
        // Ignore already stopped source
      }
    }
    activeSourcesRef.current.clear()
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime
    } else {
      nextStartTimeRef.current = 0
    }
    setIsModelSpeaking(false)
  }, [])

  const scheduleAudioChunk = useCallback((base64Pcm: string) => {
    const outCtx = outputCtxRef.current
    if (!outCtx) return
    if (outCtx.state === 'suspended') {
      void outCtx.resume()
    }

    const floats = base64ToFloat32Pcm(base64Pcm)
    if (!floats.length) return

    const buffer = outCtx.createBuffer(1, floats.length, 24000)
    buffer.getChannelData(0).set(floats)

    const source = outCtx.createBufferSource()
    source.buffer = buffer
    source.connect(outCtx.destination)

    const startTime = Math.max(outCtx.currentTime, nextStartTimeRef.current)
    source.start(startTime)
    nextStartTimeRef.current = startTime + buffer.duration
    activeSourcesRef.current.add(source)
    setIsModelSpeaking(true)

    source.onended = () => {
      activeSourcesRef.current.delete(source)
      if (activeSourcesRef.current.size === 0) {
        setIsModelSpeaking(false)
      }
    }
  }, [])

  const flushDraftsToTurns = useCallback(() => {
    const uText = userDraftRef.current.trim()
    const mText = modelDraftRef.current.trim()
    if (!uText && !mText) return

    const now = Date.now()
    const appended: LiveTranscriptTurn[] = []
    if (uText) {
      appended.push({ id: `u-${now}`, role: 'user', text: uText, timestamp: now })
    }
    if (mText) {
      appended.push({ id: `m-${now + 1}`, role: 'model', text: mText, timestamp: now + 1 })
    }
    userDraftRef.current = ''
    modelDraftRef.current = ''
    setLiveUserDraft('')
    setLiveModelDraft('')
    setTurns((prev) => [...prev.slice(-30), ...appended])
  }, [])

  const stopSession = useCallback(() => {
    flushDraftsToTurns()
    stopScheduledPlayback()

    if (processorRef.current) {
      try {
        processorRef.current.disconnect()
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null
      processorRef.current = null
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect()
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {})
      inputCtxRef.current = null
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {})
      outputCtxRef.current = null
    }

    if (wsRef.current) {
      try {
        wsRef.current.onclose = null
        wsRef.current.onerror = null
        wsRef.current.onmessage = null
        wsRef.current.close()
      } catch {
        // Ignore
      }
      wsRef.current = null
    }

    setMicLevel(0)
    setInterimText('')
    setIsMuted(false)
    isMutedRef.current = false
    setStatus('idle')
  }, [flushDraftsToTurns, stopScheduledPlayback])

  const startSession = useCallback(
    async (options: StartLiveOptions) => {
      stopSession()
      setError(null)
      setStatus('connecting')
      modeRef.current = options.mode

      try {
        if (
          typeof window === 'undefined' ||
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {
          throw new Error('Peranti atau pelayar ini tidak menyokong akses mikrofon.')
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        streamRef.current = stream

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext

        const inputCtx = new AudioCtx({ sampleRate: 16000 })
        inputCtxRef.current = inputCtx

        if (options.mode !== 'transcribe') {
          const outputCtx = new AudioCtx({ sampleRate: 24000 })
          outputCtxRef.current = outputCtx
          nextStartTimeRef.current = outputCtx.currentTime
        }

        const params = new URLSearchParams({ mode: options.mode })
        if (options.persona) params.set('persona', options.persona)
        if (options.voice) params.set('voice', options.voice)
        if (options.targetLang) params.set('targetLang', options.targetLang)
        if (options.sourceLang) params.set('sourceLang', options.sourceLang)

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const wsUrl = `${wsProtocol}//${window.location.host}/api/live-ws?${params.toString()}`
        const ws = new WebSocket(wsUrl)
        wsRef.current = ws

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string
              audio?: string
              text?: string
              error?: string
            }

            if (msg.type === 'ready') {
              setStatus('connected')
              // Begin mic streaming once Gemini Live session is ready
              const source = inputCtx.createMediaStreamSource(stream)
              sourceNodeRef.current = source
              const processor = inputCtx.createScriptProcessor(4096, 1, 1)
              processorRef.current = processor

              processor.onaudioprocess = (e) => {
                const channel = e.inputBuffer.getChannelData(0)
                if (isMutedRef.current) {
                  setMicLevel(0)
                  return
                }
                setMicLevel(computeRmsLevel(channel))
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  const base64Pcm = float32ToBase64Pcm16(channel)
                  wsRef.current.send(JSON.stringify({ audio: base64Pcm }))
                }
              }

              source.connect(processor)
              // Connect to a silent gain node so ScriptProcessor fires without mic loopback
              const silentGain = inputCtx.createGain()
              silentGain.gain.value = 0
              processor.connect(silentGain)
              silentGain.connect(inputCtx.destination)
            } else if (msg.type === 'audio' && msg.audio) {
              scheduleAudioChunk(msg.audio)
            } else if (msg.type === 'interrupted') {
              stopScheduledPlayback()
            } else if (msg.type === 'inputTranscript' && msg.text) {
              userDraftRef.current = `${userDraftRef.current}${msg.text}`
              setLiveUserDraft(userDraftRef.current)
            } else if (msg.type === 'outputTranscript' && msg.text) {
              modelDraftRef.current = `${modelDraftRef.current}${msg.text}`
              setLiveModelDraft(modelDraftRef.current)
            } else if (msg.type === 'turnComplete') {
              flushDraftsToTurns()
            } else if (msg.type === 'interimTranscript' && typeof msg.text === 'string') {
              setInterimText(msg.text)
            } else if (msg.type === 'transcript' && msg.text) {
              const cleaned = msg.text.trim()
              if (cleaned) {
                setFinalTranscripts((prev) => [...prev, cleaned])
              }
              setInterimText('')
            } else if (msg.type === 'error' && msg.error) {
              setError(msg.error)
              setStatus('error')
            } else if (msg.type === 'closed') {
              stopSession()
            }
          } catch {
            // Ignore non-JSON frames
          }
        }

        ws.onerror = () => {
          setError('Sambungan masa nyata terganggu. Sila cuba lagi.')
          setStatus('error')
        }

        ws.onclose = () => {
          setStatus((curr) => (curr === 'error' ? 'error' : 'idle'))
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.name === 'NotAllowedError'
              ? 'Akses mikrofon ditolak. Sila benarkan mikrofon dalam tetapan pelayar peranti anda.'
              : err.message
            : 'Gagal memulakan sesi suara langsung.'
        setError(message)
        setStatus('error')
        // Clean up any partial stream
        if (streamRef.current) {
          for (const t of streamRef.current.getTracks()) t.stop()
          streamRef.current = null
        }
      }
    },
    [flushDraftsToTurns, scheduleAudioChunk, stopScheduledPlayback, stopSession]
  )

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev
      isMutedRef.current = next
      return next
    })
  }, [])

  const sendTextToLive = useCallback((text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: trimmed }))
      setTurns((prev) => [
        ...prev.slice(-30),
        { id: `u-${Date.now()}`, role: 'user', text: trimmed, timestamp: Date.now() },
      ])
    }
  }, [])

  const clearHistory = useCallback(() => {
    userDraftRef.current = ''
    modelDraftRef.current = ''
    setLiveUserDraft('')
    setLiveModelDraft('')
    setTurns([])
    setInterimText('')
    setFinalTranscripts([])
  }, [])

  useEffect(() => {
    return () => {
      stopSession()
    }
  }, [stopSession])

  return {
    status,
    error,
    isMuted,
    isModelSpeaking,
    micLevel,
    turns,
    liveUserDraft,
    liveModelDraft,
    interimText,
    finalTranscripts,
    startSession,
    stopSession,
    toggleMute,
    sendTextToLive,
    clearHistory,
  }
}
