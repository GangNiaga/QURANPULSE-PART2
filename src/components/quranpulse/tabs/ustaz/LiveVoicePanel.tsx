'use client'

import { useState } from 'react'
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  BookmarkPlus,
  Check,
  Trash2,
  AlertCircle,
  Send,
  Sparkles,
} from 'lucide-react'
import { useGeminiLive } from '@/hooks/use-gemini-live'

interface LiveVoicePanelProps {
  activePersona: string
  onPersonaChange: (id: string) => void
  onSaveToJournal: (refLabel: string, note: string) => void
}

const PERSONA_OPTIONS = [
  { id: 'ustaz', label: 'Ustaz Azhar', role: 'Fiqh Syafie MY', defaultVoice: 'Zephyr' },
  { id: 'ustazah', label: 'Ustazah Aishah', role: 'Akidah & Akhlak', defaultVoice: 'Kore' },
  { id: 'ustaz-zak', label: 'Ustaz Zak', role: 'Sirah & Sejarah', defaultVoice: 'Puck' },
]

const VOICE_OPTIONS = [
  { id: 'Zephyr', label: 'Zephyr' },
  { id: 'Kore', label: 'Kore' },
  { id: 'Puck', label: 'Puck' },
  { id: 'Charon', label: 'Charon' },
  { id: 'Fenrir', label: 'Fenrir' },
]

const QUICK_VOICE_TOPICS = [
  'Boleh terangkan cara solat jamak qasar dengan ringkas?',
  'Berikan doa untuk menenangkan hati yang resah.',
  'Apakah amalan sunnah terbaik sebelum tidur?',
]

export function LiveVoicePanel({
  activePersona,
  onPersonaChange,
  onSaveToJournal,
}: LiveVoicePanelProps) {
  const {
    status,
    error,
    isMuted,
    isModelSpeaking,
    micLevel,
    turns,
    liveUserDraft,
    liveModelDraft,
    startSession,
    stopSession,
    toggleMute,
    sendTextToLive,
    clearHistory,
  } = useGeminiLive()

  const selectedPersona =
    PERSONA_OPTIONS.find((p) => p.id === activePersona) || PERSONA_OPTIONS[0]
  const [selectedVoice, setSelectedVoice] = useState<string>(selectedPersona.defaultVoice)
  const [savedNotice, setSavedNotice] = useState(false)
  const [quickInput, setQuickInput] = useState('')

  const isConnected = status === 'connected'
  const isConnecting = status === 'connecting'

  const handleToggleCall = () => {
    if (isConnected || isConnecting) {
      stopSession()
    } else {
      void startSession({
        mode: 'voice',
        persona: activePersona,
        voice: selectedVoice,
      })
    }
  }

  const handleSaveTranscript = () => {
    const lines = turns.map(
      (t) => `${t.role === 'user' ? 'Saya' : selectedPersona.label}: ${t.text}`
    )
    if (liveModelDraft.trim()) {
      lines.push(`${selectedPersona.label}: ${liveModelDraft.trim()}`)
    }
    const text = lines.join('\n').trim()
    if (!text) return
    onSaveToJournal(`Bicara Suara · ${selectedPersona.label}`, text.slice(0, 700))
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2500)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
      {/* Persona & Voice Configuration */}
      <div className="qp-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
              Bicara Suara Langsung
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
              Berbual secara langsung dua hala tanpa perlu menaip
            </p>
          </div>
          <span
            className="text-xs font-semibold whitespace-nowrap"
            style={{
              color: isConnected
                ? 'var(--qp-emerald)'
                : isConnecting
                  ? 'var(--qp-gold)'
                  : 'var(--qp-ink-muted)',
            }}
          >
            {isConnected
              ? isModelSpeaking
                ? 'Ustaz menjawab'
                : isMuted
                  ? 'Mikrofon bisu'
                  : 'Tersambung'
              : isConnecting
                ? 'Menyambung...'
                : 'Sedia'}
          </span>
        </div>

        {/* Persona Row */}
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {PERSONA_OPTIONS.map((p) => {
            const active = activePersona === p.id
            return (
              <button
                key={p.id}
                type="button"
                disabled={isConnected || isConnecting}
                onClick={() => {
                  onPersonaChange(p.id)
                  setSelectedVoice(p.defaultVoice)
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl text-left whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                  border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                }}
              >
                <div
                  className="text-xs font-semibold leading-tight"
                  style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)' }}
                >
                  {p.label}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  {p.role}
                </div>
              </button>
            )
          })}
        </div>

        {/* Voice Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          <span className="text-xs font-medium shrink-0" style={{ color: 'var(--qp-ink-muted)' }}>
            Nada suara:
          </span>
          {VOICE_OPTIONS.map((v) => {
            const active = selectedVoice === v.id
            return (
              <button
                key={v.id}
                type="button"
                disabled={isConnected || isConnecting}
                onClick={() => setSelectedVoice(v.id)}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 qp-touch"
                style={{
                  background: active ? 'var(--qp-accent-bg)' : 'transparent',
                  color: active ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                  border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                }}
              >
                {v.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Central Thumb-Friendly Voice Stage */}
      <div className="qp-card-hero rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
        <div className="relative flex items-center justify-center">
          {/* Dynamic Audio Energy Ring */}
          <div
            aria-hidden="true"
            className="absolute rounded-full transition-transform duration-100 pointer-events-none"
            style={{
              width: '120px',
              height: '120px',
              background: isModelSpeaking
                ? 'var(--qp-gold-bg)'
                : isConnected
                  ? 'var(--qp-emerald-bg)'
                  : 'transparent',
              transform: `scale(${isConnected ? 1 + micLevel * 0.35 : 0.92})`,
              opacity: isConnected ? 0.9 : 0,
            }}
          />
          <button
            type="button"
            onClick={handleToggleCall}
            aria-label={
              isConnected || isConnecting
                ? 'Tamatkan sesi bicara suara'
                : 'Mulakan bicara suara langsung'
            }
            className="relative h-24 w-24 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 qp-touch"
            style={{
              background:
                isConnected || isConnecting ? 'var(--qp-rose)' : 'var(--qp-gold-solid)',
              color:
                isConnected || isConnecting ? '#ffffff' : 'var(--qp-gold-ink)',
            }}
          >
            {isConnected || isConnecting ? (
              <PhoneOff className="h-9 w-9" aria-hidden="true" />
            ) : (
              <Mic className="h-9 w-9" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="space-y-1 max-w-sm">
          <p className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
            {isConnected
              ? isModelSpeaking
                ? `${selectedPersona.label} sedang berbicara...`
                : isMuted
                  ? 'Mikrofon dibisukan'
                  : 'Sila bercakap — anda boleh mencelah bila-bila masa'
              : isConnecting
                ? 'Menyambung ke sesi suara...'
                : `Ketik mikrofon untuk berbual dengan ${selectedPersona.label}`}
          </p>
          <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            Audio 16kHz masuk · Suara respons langsung 24kHz · Boleh guna earphone
          </p>
        </div>

        {/* Active Call Controls */}
        {isConnected && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap qp-touch"
              style={{
                background: isMuted ? 'var(--qp-rose-bg)' : 'var(--qp-surface-elevated)',
                color: isMuted ? 'var(--qp-rose)' : 'var(--qp-ink)',
                border: `1px solid ${isMuted ? 'var(--qp-rose-border)' : 'var(--qp-border)'}`,
              }}
            >
              {isMuted ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isMuted ? 'Nyahbisu Mikrofon' : 'Bisu Mikrofon'}</span>
            </button>

            <button
              type="button"
              onClick={stopSession}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap qp-touch"
              style={{
                background: 'var(--qp-rose-bg)',
                color: 'var(--qp-rose)',
                border: '1px solid var(--qp-rose-border)',
              }}
            >
              <PhoneOff className="h-4 w-4" aria-hidden="true" />
              <span>Tamat Sesi</span>
            </button>
          </div>
        )}

        {/* Quick Text Nudge while connected */}
        {isConnected && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!quickInput.trim()) return
              sendTextToLive(quickInput)
              setQuickInput('')
            }}
            className="w-full max-w-md flex items-center gap-2 pt-2"
          >
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Atau taip soalan pantas dalam sesi suara..."
              className="flex-1 min-w-0 min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm outline-none"
              style={{
                background: 'var(--qp-surface-solid)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />
            <button
              type="submit"
              disabled={!quickInput.trim()}
              aria-label="Hantar mesej teks ke sesi suara"
              className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center disabled:opacity-40 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>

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

      {/* Starter Ideas when idle and empty */}
      {!isConnected && turns.length === 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-ink-muted)' }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <span>Contoh soalan untuk disebut</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {QUICK_VOICE_TOPICS.map((topic) => (
              <div
                key={topic}
                className="qp-card rounded-xl p-3 text-xs leading-relaxed"
                style={{ color: 'var(--qp-ink-secondary)' }}
              >
                &ldquo;{topic}&rdquo;
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Transcript Log */}
      {(turns.length > 0 || liveUserDraft || liveModelDraft) && (
        <div className="qp-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
              <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <span>Transkrip Perbualan Langsung</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveTranscript}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                {savedNotice ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{savedNotice ? 'Disimpan' : 'Simpan Jurnal'}</span>
              </button>
              <button
                type="button"
                onClick={clearHistory}
                aria-label="Kosongkan transkrip suara"
                className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center qp-touch"
                style={{ background: 'var(--qp-rose-bg)', color: 'var(--qp-rose)' }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto qp-scroll pr-1">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  turn.role === 'user' ? 'ml-6' : 'mr-6'
                }`}
                style={{
                  background:
                    turn.role === 'user'
                      ? 'var(--qp-accent-bg)'
                      : 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: `1px solid ${
                    turn.role === 'user' ? 'var(--qp-accent-border)' : 'var(--qp-border)'
                  }`,
                }}
              >
                <div
                  className="text-[11px] font-semibold mb-0.5"
                  style={{
                    color: turn.role === 'user' ? 'var(--qp-accent)' : 'var(--qp-gold)',
                  }}
                >
                  {turn.role === 'user' ? 'Anda' : selectedPersona.label}
                </div>
                <p className="whitespace-pre-wrap">{turn.text}</p>
              </div>
            ))}

            {liveUserDraft && (
              <div
                className="ml-6 rounded-xl px-3.5 py-2 text-xs italic"
                style={{
                  background: 'var(--qp-accent-bg)',
                  color: 'var(--qp-ink-secondary)',
                }}
              >
                Anda: {liveUserDraft}
              </div>
            )}

            {liveModelDraft && (
              <div
                className="mr-6 rounded-xl px-3.5 py-2 text-xs"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink-secondary)',
                }}
              >
                {selectedPersona.label}: {liveModelDraft}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
