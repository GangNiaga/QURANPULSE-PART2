'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Send,
  User,
  Trash2,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Sparkles,
  AlertCircle,
  Globe,
  Shield,
  MessageSquare,
  BookOpen,
  Copy,
  Check,
  BookmarkPlus,
  Plus,
  Calendar,
  ExternalLink,
  AudioLines,
  Languages,
  FileAudio,
  Search,
  Cpu,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react'
import { QpUstazAiIcon } from '@/components/quranpulse/icons/QuranPulseIcons'
import { useShallow } from 'zustand/react/shallow'
import {
  useQuranPulseStore,
  type UstazSubMode,
  type PersistedUstazMessage,
} from '@/stores/quranpulse-store'
import {
  USTAZ_AGENT_SKILLS,
  buildDefaultLocalKnowledgeDocs,
} from '@/lib/edge-ai'
import { runHybridEdgeAssistant } from '@/lib/litert-bridge'
import type { WebMcpSubmitEvent } from '@/types/webmcp'
import { MobileBottomSheet } from '@/components/quranpulse/MobileBottomSheet'
import { LiveVoicePanel } from './ustaz/LiveVoicePanel'
import { LiveTranslatePanel } from './ustaz/LiveTranslatePanel'
import { AudioTranscribePanel } from './ustaz/AudioTranscribePanel'
import { SmartSearchPanel } from './ustaz/SmartSearchPanel'
import { EdgeStudioPanel } from './ustaz/EdgeStudioPanel'

type TopicFilter = 'semua' | 'hadis' | 'fiqh' | 'tadabbur' | 'tajwid' | 'kanak'
type ModelTier = 'fast' | 'balanced' | 'deep'

const SUB_MODES: Array<{
  id: UstazSubMode
  label: string
  icon: React.ReactNode
}> = [
  { id: 'chat', label: 'Chat', icon: <MessageSquare className="h-4 w-4" aria-hidden="true" /> },
  { id: 'voice', label: 'Suara', icon: <AudioLines className="h-4 w-4" aria-hidden="true" /> },
  { id: 'translate', label: 'Terjemah', icon: <Languages className="h-4 w-4" aria-hidden="true" /> },
  { id: 'transcribe', label: 'Transkrip', icon: <FileAudio className="h-4 w-4" aria-hidden="true" /> },
  { id: 'smart-search', label: 'Pintar', icon: <Search className="h-4 w-4" aria-hidden="true" /> },
  { id: 'edge-studio', label: 'Edge AI', icon: <Cpu className="h-4 w-4" aria-hidden="true" /> },
  { id: 'journal', label: 'Jurnal', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
]

const PERSONAS = [
  { id: 'ustaz', label: 'Ustaz Azhar', desc: 'Fiqh Syafie MY' },
  { id: 'ustazah', label: 'Ustazah Aishah', desc: 'Akidah & Akhlak' },
  { id: 'ustaz-zak', label: 'Ustaz Zak', desc: 'Sirah & Sejarah' },
]

const MODEL_TIERS: Array<{ id: ModelTier; label: string }> = [
  { id: 'fast', label: 'Pantas' },
  { id: 'balanced', label: 'Seimbang' },
  { id: 'deep', label: 'Mendalam' },
]

const TOPIC_FILTERS: { id: TopicFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'hadis', label: 'Semak Hadis JAKIM' },
  { id: 'fiqh', label: 'Fiqh Syafie' },
  { id: 'tadabbur', label: 'Tadabbur' },
  { id: 'tajwid', label: 'Tajwid' },
  { id: 'kanak', label: 'Kanak-kanak' },
]

const SUGGESTION_CHIPS: Array<{ text: string; topic: TopicFilter }> = [
  { text: 'Semak kesahihan hadis tentang puasa bulan Rejab menurut rujukan JAKIM.', topic: 'hadis' },
  { text: 'Terangkan pengajaran hadis setiap amalan bergantung pada niat (Sahih al-Bukhari).', topic: 'hadis' },
  { text: 'Apakah syarat sah solat jamak qasar di Malaysia mengikut mazhab Syafie?', topic: 'fiqh' },
  { text: 'Bagaimana cara kira zakat pendapatan dan nisab semasa di Malaysia?', topic: 'fiqh' },
  { text: 'Terangkan pengajaran utama daripada Surah Al-Insyirah ayat 5-6.', topic: 'tadabbur' },
  { text: 'Apakah rahsia ketenangan hati dalam Surah Ar-Ra’d ayat 28?', topic: 'tadabbur' },
  { text: 'Terangkan perbezaan hukum Izhar Halqi, Idgham dan Ikhfa Haqiqi dengan contoh.', topic: 'tajwid' },
  { text: 'Bagaimana cara mengenal bacaan Qalqalah Kubra dan Sughra?', topic: 'tajwid' },
  { text: 'Ceritakan kisah Nabi Yunus AS dalam bahasa ringkas untuk kanak-kanak.', topic: 'kanak' },
  { text: 'Apakah adab menghormati ibu bapa untuk anak berusia 7 tahun?', topic: 'kanak' },
]

const JOURNAL_PROMPTS = [
  'Ayat atau pengajaran yang paling menyentuh hati hari ini:',
  'Satu amalan kecil yang saya niat istiqamah minggu ini:',
  'Perkara yang saya syukuri kepada Allah hari ini:',
]

function getMalaysiaDateLabel(): string {
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

export function UstazAITab() {
  const {
    addXp,
    ustazDraftPrompt,
    setUstazDraftPrompt,
    ustazInitialMode,
    setUstazInitialMode,
    ustazChatHistory,
    addUstazChatMessage,
    clearUstazChatHistory,
    tadabburJournal,
    addJournalEntry,
    deleteJournalEntry,
    enabledAgentSkills,
    edgePrivacyOnly,
    kuliahNotes,
    customIslamicVocab,
  } = useQuranPulseStore(
    useShallow((s) => ({
      addXp: s.addXp,
      ustazDraftPrompt: s.ustazDraftPrompt,
      setUstazDraftPrompt: s.setUstazDraftPrompt,
      ustazInitialMode: s.ustazInitialMode,
      setUstazInitialMode: s.setUstazInitialMode,
      ustazChatHistory: s.ustazChatHistory,
      addUstazChatMessage: s.addUstazChatMessage,
      clearUstazChatHistory: s.clearUstazChatHistory,
      tadabburJournal: s.tadabburJournal,
      addJournalEntry: s.addJournalEntry,
      deleteJournalEntry: s.deleteJournalEntry,
      enabledAgentSkills: s.enabledAgentSkills,
      edgePrivacyOnly: s.edgePrivacyOnly,
      kuliahNotes: s.kuliahNotes,
      customIslamicVocab: s.customIslamicVocab,
    }))
  )

  const [viewMode, setViewMode] = useState<UstazSubMode>('chat')
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activePersona, setActivePersona] = useState('ustaz')
  const [modelTier, setModelTier] = useState<ModelTier>('balanced')
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('semua')
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [savedToJournalId, setSavedToJournalId] = useState<string | null>(null)
  const [showPersonaSheet, setShowPersonaSheet] = useState(false)
  const [showToolsSheet, setShowToolsSheet] = useState(false)

  // Journal form state
  const [journalVerseRef, setJournalVerseRef] = useState('')
  const [journalNote, setJournalNote] = useState('')

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)

  // Consume deep-link sub-mode from HomeTab
  useEffect(() => {
    if (!ustazInitialMode) return
    const timer = setTimeout(() => {
      setViewMode(ustazInitialMode)
      setUstazInitialMode(null)
    }, 0)
    return () => clearTimeout(timer)
  }, [ustazInitialMode, setUstazInitialMode])

  // Consume handoff prompt from Home / QuranTab / SmartSearch / Transcribe
  useEffect(() => {
    if (!ustazDraftPrompt) return
    const timer = setTimeout(() => {
      setViewMode('chat')
      setInput(ustazDraftPrompt)
      setUstazDraftPrompt(null)
      inputRef.current?.focus()
    }, 0)
    return () => clearTimeout(timer)
  }, [ustazDraftPrompt, setUstazDraftPrompt])

  useEffect(() => {
    if (viewMode === 'chat' && ustazChatHistory.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [ustazChatHistory, viewMode])

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }
    }
  }, [])

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const textToSend = (overrideText ?? input).trim()
      if (!textToSend || isLoading) return

      const userMessage: PersistedUstazMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: textToSend,
        persona: activePersona,
        timestamp: new Date().toISOString(),
      }

      addUstazChatMessage(userMessage)
      if (!overrideText) setInput('')
      setIsLoading(true)
      setError(null)

      try {
        const activeSkillInstructions = USTAZ_AGENT_SKILLS.filter((s) =>
          enabledAgentSkills.includes(s.id)
        )
          .map((s) => s.promptContext)
          .join(' ')

        // Mod Privasi Edge (0 Bytes Keluar): Route strictly through On-Device Edge Engine
        if (edgePrivacyOnly) {
          const localDocs = buildDefaultLocalKnowledgeDocs(
            tadabburJournal,
            kuliahNotes,
            customIslamicVocab
          )
          const edgeRes = await runHybridEdgeAssistant({
            prompt: textToSend,
            privacyEdgeOnly: true,
            localDocs,
            customVocab: customIslamicVocab,
          })
          const aiMessage: PersistedUstazMessage = {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: edgeRes.text,
            persona: activePersona,
            timestamp: new Date().toISOString(),
            modelUsed: `${edgeRes.engine} (${edgeRes.bytesSentOut} bytes)`,
            searched: false,
            myhadithGrounded: false,
            sources: [],
          }
          addUstazChatMessage(aiMessage)
          addXp(10)
          return
        }

        const historyPayload = ustazChatHistory.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        }))

        const enrichedMessage = activeSkillInstructions
          ? `${textToSend}\n\n[Konteks Kemahiran Aktif: ${activeSkillInstructions}]`
          : textToSend

        const res = await fetch('/api/ustaz-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: enrichedMessage,
            persona: activePersona,
            history: historyPayload,
            enableWebSearch: webSearchEnabled,
            modelTier,
          }),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Gagal mendapatkan jawapan daripada Ustaz AI.')
        }

        const aiMessage: PersistedUstazMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.response,
          persona: activePersona,
          timestamp: new Date().toISOString(),
          modelUsed: data.modelUsed,
          searched: Boolean(data.searched),
          myhadithGrounded: Boolean(data.myhadithGrounded),
          sources: Array.isArray(data.sources) ? data.sources : [],
        }

        addUstazChatMessage(aiMessage)
        addXp(10)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ralat rangkaian. Sila cuba lagi.')
      } finally {
        setIsLoading(false)
      }
    },
    [
      input,
      isLoading,
      activePersona,
      ustazChatHistory,
      webSearchEnabled,
      modelTier,
      enabledAgentSkills,
      edgePrivacyOnly,
      tadabburJournal,
      kuliahNotes,
      customIslamicVocab,
      addUstazChatMessage,
      addXp,
    ]
  )

  const handlePlayTTS = async (msg: PersistedUstazMessage) => {
    if (playingAudioId === msg.id) {
      currentAudioRef.current?.pause()
      currentAudioRef.current = null
      setPlayingAudioId(null)
      return
    }

    if (currentAudioRef.current) {
      currentAudioRef.current.pause()
      currentAudioRef.current = null
    }

    setPlayingAudioId(msg.id)
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.content.slice(0, 600), voice: 'Kore' }),
      })
      if (!res.ok) throw new Error('TTS gagal')
      const contentType = res.headers.get('content-type') || ''
      let audioSrc: string
      let revokeAfter = false
      if (contentType.includes('audio/')) {
        const blob = await res.blob()
        audioSrc = URL.createObjectURL(blob)
        revokeAfter = true
      } else {
        const data = await res.json()
        if (!data.audioBase64) throw new Error('TTS gagal')
        audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
      }

      const audio = new Audio(audioSrc)
      currentAudioRef.current = audio
      audio.onended = () => {
        if (revokeAfter) URL.revokeObjectURL(audioSrc)
        setPlayingAudioId(null)
      }
      audio.onerror = () => setPlayingAudioId(null)
      await audio.play()
    } catch {
      setPlayingAudioId(null)
    }
  }

  const handleToggleVoiceInput = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Pelayar anda tidak menyokong rakaman mikrofon.')
      return
    }

    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })
        const reader = new FileReader()
        reader.onloadend = async () => {
          try {
            const base64 = typeof reader.result === 'string' ? reader.result : ''
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
              }),
            })
            const data = await res.json()
            if (data.success && data.text) {
              setInput(data.text)
              inputRef.current?.focus()
            } else {
              setError(data.error || 'Suara tidak dapat ditranskrip. Sila cuba lagi.')
            }
          } catch {
            setError('Gagal menghantar rakaman suara.')
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
    } catch {
      setError('Kebenaran mikrofon ditolak. Sila benarkan mikrofon dalam tetapan pelayar.')
    }
  }

  const handleCopyMessage = async (msg: PersistedUstazMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content)
      setCopiedId(msg.id)
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleSaveEntry = useCallback(
    (refLabel: string, note: string) => {
      addJournalEntry({
        date: getMalaysiaDateLabel(),
        verseRef: refLabel,
        note,
      })
      addXp(10)
    },
    [addJournalEntry, addXp]
  )

  const handleSaveMessageToJournal = (msg: PersistedUstazMessage) => {
    handleSaveEntry(
      `Nota ${PERSONAS.find((p) => p.id === msg.persona)?.label || 'Ustaz AI'}`,
      msg.content.slice(0, 600)
    )
    setSavedToJournalId(msg.id)
    setTimeout(() => setSavedToJournalId((prev) => (prev === msg.id ? null : prev)), 2500)
  }

  const handleAddJournalEntry = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmedNote = journalNote.trim()
    const trimmedRef = journalVerseRef.trim()
    if (!trimmedNote) return
    addJournalEntry({
      date: getMalaysiaDateLabel(),
      verseRef: trimmedRef || undefined,
      note: trimmedNote,
    })
    setJournalVerseRef('')
    setJournalNote('')
    addXp(10)

    const nativeEvent = e.nativeEvent as WebMcpSubmitEvent
    if (nativeEvent.agentInvoked && typeof nativeEvent.respondWith === 'function') {
      nativeEvent.respondWith(
        Promise.resolve({
          ok: true,
          saved: true,
          verseRef: trimmedRef || 'Tadabbur Umum',
          length: trimmedNote.length,
        })
      )
    }
  }

  const handleHandoffToChat = useCallback((prompt: string) => {
    setViewMode('chat')
    setInput(prompt)
    setTimeout(() => inputRef.current?.focus(), 60)
  }, [])

  const visibleSuggestions =
    topicFilter === 'semua'
      ? SUGGESTION_CHIPS.slice(0, 6)
      : SUGGESTION_CHIPS.filter((c) => c.topic === topicFilter)

  const activePersonaMeta = PERSONAS.find((p) => p.id === activePersona) || PERSONAS[0]
  const activeTierMeta = MODEL_TIERS.find((t) => t.id === modelTier) || MODEL_TIERS[1]
  const activeModeMeta = SUB_MODES.find((m) => m.id === viewMode) || SUB_MODES[0]

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
      {/* MOBILE COMPACT 1-ROW HEADER (< lg) — Saves ~175px so ~80% of phone screen belongs to chat */}
      <div
        className="flex lg:hidden items-center justify-between gap-1.5 px-3 py-1.5 shrink-0"
        style={{ borderBottom: '1px solid var(--qp-border)', background: 'var(--qp-canvas)' }}
      >
        <button
          type="button"
          onClick={() => setShowPersonaSheet(true)}
          aria-label={`Tukar persona atau tahap AI (kini ${activePersonaMeta.label}, ${activeTierMeta.label})`}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl px-2.5 inline-flex items-center justify-between gap-1.5 text-left qp-touch"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <span className="min-w-0">
            <span className="block text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              {activePersonaMeta.label}
            </span>
            <span className="block text-[10.5px] truncate" style={{ color: 'var(--qp-gold)' }}>
              {activeTierMeta.label} · {edgePrivacyOnly ? 'Edge 0B' : webSearchEnabled ? 'Web Aktif' : 'Syafie'}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowToolsSheet(true)}
          aria-label={`Pilih mod Ustaz AI (kini ${activeModeMeta.label})`}
          className="min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-gold-solid)',
            color: 'var(--qp-gold-ink)',
          }}
        >
          {activeModeMeta.icon}
          <span>{activeModeMeta.label}</span>
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {viewMode === 'chat' && ustazChatHistory.length > 0 && (
          <button
            type="button"
            onClick={clearUstazChatHistory}
            className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center shrink-0 qp-touch"
            style={{
              background: 'var(--qp-rose-bg)',
              color: 'var(--qp-rose)',
              border: '1px solid var(--qp-rose-border)',
            }}
            aria-label="Padam sejarah perbualan"
            title="Padam perbualan"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* DESKTOP EXPANDED HEADER (>= lg) */}
      <div
        className="hidden lg:block px-6 pt-3 pb-2.5 space-y-2.5 shrink-0"
        style={{ borderBottom: '1px solid var(--qp-border)', background: 'var(--qp-canvas)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1
              className="text-lg font-bold flex items-center gap-1.5 truncate"
              style={{ color: 'var(--qp-ink)' }}
            >
              <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <span>Ustaz AI &amp; Suara Pintar</span>
            </h1>
            <p className="text-xs truncate" style={{ color: 'var(--qp-ink-muted)' }}>
              Chat, bicara suara, terjemahan langsung, transkrip &amp; carian pintar
            </p>
          </div>
          {viewMode === 'chat' && ustazChatHistory.length > 0 && (
            <button
              type="button"
              onClick={clearUstazChatHistory}
              className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center shrink-0 qp-touch"
              style={{
                background: 'var(--qp-rose-bg)',
                color: 'var(--qp-rose)',
                border: '1px solid var(--qp-rose-border)',
              }}
              aria-label="Padam sejarah perbualan"
              title="Padam perbualan"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Horizontal Touch-Friendly Mode Bar */}
        <div
          role="tablist"
          aria-label="Mod Ustaz AI"
          className="flex gap-1.5 overflow-x-auto pb-0.5"
          style={{ scrollbarWidth: 'none' }}
        >
          {SUB_MODES.map((mode) => {
            const active = viewMode === mode.id
            const label =
              mode.id === 'journal' && tadabburJournal.length > 0
                ? `${mode.label} (${tadabburJournal.length})`
                : mode.label
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(mode.id)}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
              >
                {mode.icon}
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Persona & Model Tier Row (Chat mode only) */}
        {viewMode === 'chat' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
              {PERSONAS.map((persona) => {
                const active = activePersona === persona.id
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => setActivePersona(persona.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-left whitespace-nowrap shrink-0 transition-colors qp-touch"
                    style={{
                      background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                      border: `1px solid ${active ? 'var(--qp-border-strong)' : 'var(--qp-border)'}`,
                    }}
                  >
                    <div
                      className="text-xs font-semibold leading-tight"
                      style={{ color: 'var(--qp-ink)' }}
                    >
                      {persona.label}
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}
                    >
                      {persona.desc}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Model Tier Selector */}
            <div
              className="inline-flex items-center gap-1 rounded-xl p-1"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
              role="group"
              aria-label="Tahap jawapan AI"
            >
              {MODEL_TIERS.map((tier) => {
                const active = modelTier === tier.id
                return (
                  <button
                    key={tier.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setModelTier(tier.id)}
                    className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors"
                    style={{
                      background: active ? 'var(--qp-gold-bg)' : 'transparent',
                      color: active ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
                    }}
                  >
                    {tier.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quiet JAKIM Disclaimer Strip (Desktop only — shown inside Persona Sheet on mobile) */}
      <div
        className="hidden lg:flex px-6 py-1.5 items-center gap-1.5 shrink-0"
        style={{ background: 'var(--qp-gold-bg)', borderBottom: '1px solid var(--qp-border)' }}
      >
        <Shield className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
        <p className="text-[11px] leading-snug" style={{ color: 'var(--qp-ink-secondary)' }}>
          Rujukan umum AI berasaskan Mazhab Syafie &amp; JAKIM. Rujuk mufti bertauliah untuk fatwa rasmi.
        </p>
      </div>

      {/* ─── VIEW 1: USTAZ AI MULTI-TURN CHAT ─── */}
      {viewMode === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-6 py-4 space-y-3.5 qp-scroll">
            {ustazChatHistory.length === 0 && (
              <div className="space-y-4 py-2">
                <div className="text-center">
                  <div
                    className="h-14 w-14 mx-auto rounded-2xl flex items-center justify-center mb-2.5"
                    style={{
                      background: 'var(--qp-gold-bg)',
                      border: '1px solid var(--qp-gold-border)',
                    }}
                  >
                    <QpUstazAiIcon size={28} className="h-7 w-7" style={{ color: 'var(--qp-gold)' }} active />
                  </div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Assalamualaikum! Ada soalan hari ini?
                  </h2>
                  <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: 'var(--qp-ink-muted)' }}>
                    Pilih topik pantas Malaysia di bawah atau taip soalan anda tentang Al-Quran, fiqh Syafie, atau hadis.
                  </p>
                </div>

                {/* Topic Filter Tabs */}
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:justify-center" style={{ scrollbarWidth: 'none' }}>
                  {TOPIC_FILTERS.map((topic) => {
                    const active = topicFilter === topic.id
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => setTopicFilter(topic.id)}
                        className="min-h-[40px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors qp-touch"
                        style={{
                          background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                          border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                          color: active ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                        }}
                      >
                        {topic.label}
                      </button>
                    )
                  })}
                </div>

                {/* Suggestion Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {visibleSuggestions.map((chip) => (
                    <button
                      key={chip.text}
                      type="button"
                      onClick={() => void sendMessage(chip.text)}
                      className="qp-card text-left rounded-xl p-3.5 min-h-[52px] text-xs sm:text-sm leading-snug transition-colors qp-touch"
                      style={{ color: 'var(--qp-ink)' }}
                    >
                      {chip.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Messages */}
            {ustazChatHistory.map((msg) => {
              const isUser = msg.role === 'user'
              const personaObj = PERSONAS.find((p) => p.id === msg.persona) || PERSONAS[0]
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'var(--qp-gold-bg)',
                        border: '1px solid var(--qp-gold-border)',
                        color: 'var(--qp-gold)',
                      }}
                    >
                      <QpUstazAiIcon size={17} className="h-4 w-4" active />
                    </div>
                  )}

                  <div
                    className="max-w-[86%] sm:max-w-[78%] rounded-2xl px-4 py-3"
                    style={{
                      background: isUser ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                      border: `1px solid ${
                        isUser ? 'var(--qp-accent-border)' : 'var(--qp-border)'
                      }`,
                      color: 'var(--qp-ink)',
                    }}
                  >
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold mb-1">
                        <span style={{ color: 'var(--qp-gold)' }}>{personaObj.label}</span>
                        {msg.myhadithGrounded && (
                          <span style={{ color: 'var(--qp-emerald)' }}>· Rujukan myHadith JAKIM</span>
                        )}
                      </div>
                    )}

                    <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--qp-ink)' }}>
                      {msg.content}
                    </p>

                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div
                        className="mt-2.5 flex flex-wrap gap-1.5 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        {msg.sources.slice(0, 3).map((src, idx) => (
                          <a
                            key={`${src.url}-${idx}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium hover:underline qp-touch"
                            style={{
                              background: src.url.includes('myhadith.islam.gov.my')
                                ? 'var(--qp-emerald-bg)'
                                : 'var(--qp-accent-bg)',
                              color: src.url.includes('myhadith.islam.gov.my')
                                ? 'var(--qp-emerald)'
                                : 'var(--qp-accent)',
                              border: `1px solid ${
                                src.url.includes('myhadith.islam.gov.my')
                                  ? 'var(--qp-emerald-border)'
                                  : 'var(--qp-accent-border)'
                              }`,
                            }}
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="max-w-[220px] truncate">{src.title || src.url}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {!isUser && (
                      <div
                        className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <button
                          type="button"
                          onClick={() => void handlePlayTTS(msg)}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                          style={{
                            background: 'var(--qp-surface-elevated)',
                            color: 'var(--qp-ink-secondary)',
                          }}
                        >
                          {playingAudioId === msg.id ? (
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{playingAudioId === msg.id ? 'Henti' : 'Dengar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg)}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                          style={{
                            background: 'var(--qp-surface-elevated)',
                            color: 'var(--qp-ink-secondary)',
                          }}
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{copiedId === msg.id ? 'Disalin' : 'Salin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveMessageToJournal(msg)}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                          style={{
                            background: 'var(--qp-gold-bg)',
                            color: 'var(--qp-gold)',
                          }}
                        >
                          {savedToJournalId === msg.id ? (
                            <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                          ) : (
                            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{savedToJournalId === msg.id ? 'Disimpan' : 'Simpan Jurnal'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div
                      className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'var(--qp-gold-bg)',
                        color: 'var(--qp-gold)',
                      }}
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </motion.div>
              )
            })}

            {isLoading && (
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2.5 rounded-xl"
                style={{
                  background: 'var(--qp-surface)',
                  border: '1px solid var(--qp-border)',
                  color: 'var(--qp-gold)',
                }}
              >
                <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" />
                <span>Sedang menyusun jawapan...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl p-3.5 flex items-start gap-2.5 text-xs"
                style={{
                  background: 'var(--qp-rose-bg)',
                  border: '1px solid var(--qp-rose-border)',
                  color: 'var(--qp-rose)',
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Mobile-First Thumb-Zone Chat Composer */}
          <div
            className="px-3 sm:px-6 py-2 shrink-0"
            style={{
              borderTop: '1px solid var(--qp-border)',
              background: 'var(--qp-canvas-subtle)',
            }}
          >
            {/* Desktop Quick Toggles (on mobile these live inside Persona & Settings Bottom Sheet) */}
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWebSearchEnabled((prev) => !prev)}
                  disabled={edgePrivacyOnly}
                  className="min-h-[36px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-50 qp-touch"
                  style={{
                    background: webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                    border: `1px solid ${
                      webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald-border)' : 'var(--qp-border)'
                    }`,
                    color: webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)',
                  }}
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {edgePrivacyOnly
                      ? 'Privasi Edge · 0 Bytes Keluar'
                      : `Carian Web Rasmi: ${webSearchEnabled ? 'Aktif' : 'Tutup'}`}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setViewMode('edge-studio')}
                className="min-h-[36px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edge AI ({enabledAgentSkills.length} Skills)</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage()
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => void handleToggleVoiceInput()}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
                style={{
                  background: isRecording ? 'var(--qp-rose-bg)' : 'var(--qp-surface)',
                  border: `1px solid ${
                    isRecording ? 'var(--qp-rose-border)' : 'var(--qp-border)'
                  }`,
                  color: isRecording ? 'var(--qp-rose)' : 'var(--qp-accent)',
                }}
                aria-label={isRecording ? 'Henti rakaman suara' : 'Rakam soalan suara'}
              >
                {isRecording ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya soalan fiqh, tafsir ayat, atau hadis..."
                className="flex-1 min-w-0 min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Hantar soalan"
                className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl flex items-center justify-center gap-1 text-xs font-bold disabled:opacity-40 qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </>
      )}

      {/* ─── VIEW 2: LIVE VOICE CONVERSATION (gemini-4-live) ─── */}
      {viewMode === 'voice' && (
        <LiveVoicePanel
          activePersona={activePersona}
          onPersonaChange={setActivePersona}
          onSaveToJournal={handleSaveEntry}
        />
      )}

      {/* ─── VIEW 3: LIVE TRANSLATION (gemini-4-live-translate) ─── */}
      {viewMode === 'translate' && (
        <LiveTranslatePanel onSaveToJournal={handleSaveEntry} />
      )}

      {/* ─── VIEW 4: AUDIO TRANSCRIPTION (gemini-3.5-transcribe-live & gemini-3.5-transcribe) ─── */}
      {viewMode === 'transcribe' && (
        <AudioTranscribePanel
          onAskUstaz={handleHandoffToChat}
          onSaveToJournal={handleSaveEntry}
        />
      )}

      {/* ─── VIEW 5: SMART SEMANTIC SEARCH (gemini-embedding-2) ─── */}
      {viewMode === 'smart-search' && (
        <SmartSearchPanel
          onAskUstaz={handleHandoffToChat}
          onSaveToJournal={handleSaveEntry}
        />
      )}

      {/* ─── VIEW 5B: EDGE AI STUDIO & CHROME WEBMCP HUB (FASA 1–3) ─── */}
      {viewMode === 'edge-studio' && (
        <EdgeStudioPanel
          onSaveToJournal={handleSaveEntry}
          onAskUstaz={handleHandoffToChat}
          onOpenSmartSearch={() => setViewMode('smart-search')}
        />
      )}

      {/* ─── VIEW 6: JURNAL TADABBUR (WebMCP Declarative Form) ─── */}
      {viewMode === 'journal' && (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
          <form
            onSubmit={handleAddJournalEntry}
            toolname="quranpulse_save_tadabbur_note"
            tooldescription="Simpan refleksi tadabbur baharu ke Jurnal Tadabbur QuranPulse."
            className="qp-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Tulis Refleksi Tadabbur Baharu
              </h2>
              <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                +10 XP
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {JOURNAL_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() =>
                    setJournalNote((prev) => (prev ? `${prev}\n${prompt} ` : `${prompt} `))
                  }
                  className="min-h-[40px] text-xs px-3 py-1.5 rounded-xl text-left qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink-secondary)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  + {prompt.slice(0, 34)}...
                </button>
              ))}
            </div>

            <input
              type="text"
              name="verseRef"
              value={journalVerseRef}
              onChange={(e) => setJournalVerseRef(e.target.value)}
              toolparamdescription="Rujukan Surah dan Ayat atau tajuk kuliah (cth: Al-Insyirah: 5-6)."
              placeholder="Rujukan ayat / tajuk (cth: Al-Insyirah: 5-6)"
              className="w-full min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm outline-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />

            <textarea
              rows={3}
              name="note"
              value={journalNote}
              onChange={(e) => setJournalNote(e.target.value)}
              toolparamdescription="Isi kandungan catatan tadabbur, doa atau pengajaran harian."
              placeholder="Catatkan tadabbur, doa, atau pengajaran yang anda peroleh hari ini..."
              className="w-full rounded-xl p-3.5 text-base sm:text-sm outline-none resize-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />

            <button
              type="submit"
              disabled={!journalNote.trim()}
              className="w-full min-h-[48px] rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Simpan ke Jurnal Tadabbur</span>
            </button>
          </form>

          {/* Saved Entries */}
          <div className="space-y-2.5">
            {tadabburJournal.length === 0 ? (
              <div className="qp-card rounded-2xl p-6 text-center">
                <BookOpen className="h-8 w-8 mx-auto mb-2" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <p className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
                  Jurnal Tadabbur masih kosong
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                  Simpan catatan harian, transkrip, terjemahan, atau jawapan Ustaz AI untuk rujukan semula.
                </p>
              </div>
            ) : (
              tadabburJournal.map((entry) => (
                <article key={entry.id} className="qp-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                      <span style={{ color: 'var(--qp-ink-muted)' }}>{entry.date}</span>
                      {entry.verseRef && (
                        <>
                          <span aria-hidden="true" style={{ color: 'var(--qp-ink-muted)' }}>·</span>
                          <span className="font-semibold" style={{ color: 'var(--qp-gold)' }}>
                            {entry.verseRef}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteJournalEntry(entry.id)}
                      className="min-h-[42px] min-w-[42px] rounded-xl inline-flex items-center justify-center qp-touch"
                      style={{ color: 'var(--qp-rose)' }}
                      aria-label="Padam catatan jurnal"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--qp-ink)' }}>
                    {entry.note}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET 1: Persona, Tahap Jawapan & Rujukan JAKIM */}
      <MobileBottomSheet
        open={showPersonaSheet}
        onClose={() => setShowPersonaSheet(false)}
        title="Persona & Tahap Ustaz AI"
        subtitle="Laraskan gaya bimbingan, kelajuan & carian rasmi"
        icon={<SlidersHorizontal className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
      >
        <div className="space-y-2">
          <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
            Pilih Persona Bimbingan
          </div>
          <div className="space-y-1.5">
            {PERSONAS.map((persona) => {
              const active = activePersona === persona.id
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => setActivePersona(persona.id)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 qp-touch"
                  style={{
                    background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface-elevated)',
                    border: `1px solid ${active ? 'var(--qp-border-strong)' : 'var(--qp-border)'}`,
                  }}
                >
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                      {persona.label}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                      {persona.desc}
                    </div>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
            Tahap Jawapan AI
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MODEL_TIERS.map((tier) => {
              const active = modelTier === tier.id
              return (
                <button
                  key={tier.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setModelTier(tier.id)}
                  className="min-h-[44px] rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  {tier.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setWebSearchEnabled((prev) => !prev)}
            disabled={edgePrivacyOnly}
            className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 qp-touch"
            style={{
              background: webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
              color: webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald)' : 'var(--qp-ink)',
              border: `1px solid ${webSearchEnabled && !edgePrivacyOnly ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
            }}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{webSearchEnabled ? 'Web: Aktif' : 'Web: Tutup'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPersonaSheet(false)
              setViewMode('edge-studio')
            }}
            className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 qp-touch"
            style={{
              background: 'var(--qp-gold-bg)',
              color: 'var(--qp-gold)',
              border: '1px solid var(--qp-gold-border)',
            }}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edge AI ({enabledAgentSkills.length})</span>
          </button>
        </div>

        <div
          className="rounded-xl p-3 flex items-start gap-2 text-[11px] leading-relaxed"
          style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)', color: 'var(--qp-ink-secondary)' }}
        >
          <Shield className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <span>
            Rujukan umum AI berasaskan Mazhab Syafie &amp; JAKIM. Sila rujuk pejabat mufti bertauliah untuk fatwa rasmi.
          </span>
        </div>
      </MobileBottomSheet>

      {/* MOBILE BOTTOM SHEET 2: 7 Alat Ustaz AI */}
      <MobileBottomSheet
        open={showToolsSheet}
        onClose={() => setShowToolsSheet(false)}
        title="Pilih Alat Ustaz AI"
        subtitle="7 mod pintar untuk mengaji, terjemah & tadabbur"
        icon={<Sparkles className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
      >
        <div className="grid grid-cols-2 gap-2">
          {SUB_MODES.map((mode) => {
            const active = viewMode === mode.id
            const label =
              mode.id === 'journal' && tadabburJournal.length > 0
                ? `${mode.label} (${tadabburJournal.length})`
                : mode.label
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setViewMode(mode.id)
                  setShowToolsSheet(false)
                }}
                className="min-h-[54px] px-3.5 py-2.5 rounded-xl text-left flex items-center gap-2.5 qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                  border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
              >
                <span className="shrink-0">{mode.icon}</span>
                <span className="text-xs font-bold truncate">{label}</span>
              </button>
            )
          })}
        </div>
      </MobileBottomSheet>
    </div>
  )
}
