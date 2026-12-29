'use client'

import { useState } from 'react'
import {
  Languages,
  Mic,
  MicOff,
  Square,
  Volume2,
  BookmarkPlus,
  Copy,
  Check,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import { useGeminiLive } from '@/hooks/use-gemini-live'

interface LiveTranslatePanelProps {
  onSaveToJournal: (refLabel: string, note: string) => void
}

const TARGET_LANGUAGES = [
  { code: 'ms', label: 'Bahasa Melayu', native: 'Melayu' },
  { code: 'ar', label: 'Bahasa Arab', native: 'العربية' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'id', label: 'Indonesia', native: 'Indonesia' },
  { code: 'ur', label: 'Urdu', native: 'اردو' },
  { code: 'tr', label: 'Turki', native: 'Türkçe' },
]

const SCENARIO_PRESETS = [
  { label: 'Khutbah Arab → Melayu', targetLang: 'ms', desc: 'Terjemah kuliah/khutbah Arab ke suara Melayu' },
  { label: 'Umrah: Melayu → Arab', targetLang: 'ar', desc: 'Bercakap Melayu untuk komunikasi di Makkah & Madinah' },
  { label: 'Kuliah Inggeris → Melayu', targetLang: 'ms', desc: 'Dengar ceramah Inggeris dalam Bahasa Melayu' },
  { label: 'Melayu → English', targetLang: 'en', desc: 'Terjemah perbualan Melayu ke Inggeris' },
]

const TRANSLATE_VOICES = [
  { id: '', label: 'Suara Asal Penutur' },
  { id: 'Kore', label: 'Kore' },
  { id: 'Zephyr', label: 'Zephyr' },
  { id: 'Puck', label: 'Puck' },
  { id: 'Charon', label: 'Charon' },
]

export function LiveTranslatePanel({ onSaveToJournal }: LiveTranslatePanelProps) {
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
    clearHistory,
  } = useGeminiLive()

  const [targetLang, setTargetLang] = useState('ms')
  const [voiceOverride, setVoiceOverride] = useState('')
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  const isConnected = status === 'connected'
  const isConnecting = status === 'connecting'
  const currentLang =
    TARGET_LANGUAGES.find((l) => l.code === targetLang) || TARGET_LANGUAGES[0]

  const handleToggleTranslate = () => {
    if (isConnected || isConnecting) {
      stopSession()
    } else {
      void startSession({
        mode: 'translate',
        targetLang,
        voice: voiceOverride || undefined,
      })
    }
  }

  const buildSummaryText = () => {
    const lines = turns.map((t) =>
      t.role === 'user' ? `Asal: ${t.text}` : `Terjemahan (${currentLang.label}): ${t.text}`
    )
    if (liveModelDraft.trim()) {
      lines.push(`Terjemahan (${currentLang.label}): ${liveModelDraft.trim()}`)
    }
    return lines.join('\n').trim()
  }

  const handleCopyAll = async () => {
    const text = buildSummaryText()
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleSave = () => {
    const text = buildSummaryText()
    if (!text) return
    onSaveToJournal(`Terjemahan Langsung · ${currentLang.label}`, text.slice(0, 700))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
      {/* Header & Quick Scenarios */}
      <div className="qp-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
              <Languages className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              Terjemahan Suara Langsung
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
              Sesuai untuk khutbah Arab, kuliah luar negara &amp; perjalanan Umrah
            </p>
          </div>
          <span
            className="text-xs font-semibold whitespace-nowrap"
            style={{
              color: isConnected ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)',
            }}
          >
            {isConnected ? (isModelSpeaking ? 'Menterjemah...' : 'Mendengar') : isConnecting ? 'Menyambung...' : 'Sedia'}
          </span>
        </div>

        {/* Quick Malaysian Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isConnected || isConnecting}
              onClick={() => setTargetLang(preset.targetLang)}
              className="min-h-[48px] rounded-xl px-3 py-2 text-left transition-colors disabled:opacity-60 qp-touch"
              style={{
                background: 'var(--qp-surface-elevated)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                {preset.label}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                {preset.desc}
              </div>
            </button>
          ))}
        </div>

        {/* Target Language Picker */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>
            Bahasa Sasaran Terjemahan
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {TARGET_LANGUAGES.map((lang) => {
              const active = targetLang === lang.code
              return (
                <button
                  key={lang.code}
                  type="button"
                  disabled={isConnected || isConnecting}
                  onClick={() => setTargetLang(lang.code)}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 qp-touch"
                  style={{
                    background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  {lang.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Output Voice Mode */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          <span className="text-xs font-medium shrink-0" style={{ color: 'var(--qp-ink-muted)' }}>
            Suara output:
          </span>
          {TRANSLATE_VOICES.map((v) => {
            const active = voiceOverride === v.id
            return (
              <button
                key={v.id || 'mirror'}
                type="button"
                disabled={isConnected || isConnecting}
                onClick={() => setVoiceOverride(v.id)}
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

      {/* Primary Action Card */}
      <div className="qp-card-hero rounded-2xl p-5 flex flex-col items-center text-center space-y-3.5">
        <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
          Pengesanan Bahasa Automatik → {currentLang.label} ({currentLang.native})
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleToggleTranslate}
            className="min-h-[52px] px-6 rounded-2xl text-sm font-bold inline-flex items-center gap-2.5 shadow-md whitespace-nowrap qp-touch"
            style={{
              background: isConnected || isConnecting ? 'var(--qp-rose)' : 'var(--qp-gold-solid)',
              color: isConnected || isConnecting ? '#ffffff' : 'var(--qp-gold-ink)',
            }}
          >
            {isConnected || isConnecting ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Henti Terjemahan</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" aria-hidden="true" />
                <span>Mula Terjemahan Langsung</span>
              </>
            )}
          </button>

          {isConnected && (
            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[52px] px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap qp-touch"
              style={{
                background: isMuted ? 'var(--qp-rose-bg)' : 'var(--qp-surface-elevated)',
                color: isMuted ? 'var(--qp-rose)' : 'var(--qp-ink)',
                border: `1px solid ${isMuted ? 'var(--qp-rose-border)' : 'var(--qp-border)'}`,
              }}
            >
              {isMuted ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
              <span>{isMuted ? 'Nyahbisu' : 'Bisu'}</span>
            </button>
          )}
        </div>

        {/* Live Level Bar */}
        {isConnected && (
          <div className="w-full max-w-xs space-y-1">
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ background: 'var(--qp-surface-elevated)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${Math.max(8, Math.round(micLevel * 100))}%`,
                  background: isModelSpeaking ? 'var(--qp-gold-solid)' : 'var(--qp-emerald)',
                }}
              />
            </div>
            <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
              {isModelSpeaking
                ? 'Memainkan audio terjemahan...'
                : 'Halakan telefon ke arah penutur atau mula bercakap'}
            </p>
          </div>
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

      {/* Dual Transcript Feed */}
      {(turns.length > 0 || liveUserDraft || liveModelDraft) && (
        <div className="qp-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
              <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <span>Rekod Terjemahan</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyAll()}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{copied ? 'Disalin' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                {saved ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{saved ? 'Disimpan' : 'Jurnal'}</span>
              </button>
              <button
                type="button"
                onClick={clearHistory}
                aria-label="Kosongkan rekod terjemahan"
                className="min-h-[38px] min-w-[38px] rounded-xl inline-flex items-center justify-center qp-touch"
                style={{ background: 'var(--qp-rose-bg)', color: 'var(--qp-rose)' }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto qp-scroll pr-1">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className="rounded-xl p-3 text-xs sm:text-sm leading-relaxed"
                style={{
                  background:
                    turn.role === 'user' ? 'var(--qp-surface-elevated)' : 'var(--qp-gold-bg)',
                  border: `1px solid ${
                    turn.role === 'user' ? 'var(--qp-border)' : 'var(--qp-gold-border)'
                  }`,
                  color: 'var(--qp-ink)',
                }}
              >
                <div
                  className="text-[11px] font-semibold mb-0.5"
                  style={{
                    color: turn.role === 'user' ? 'var(--qp-ink-muted)' : 'var(--qp-gold)',
                  }}
                >
                  {turn.role === 'user' ? 'Pertuturan Asal' : `Terjemahan · ${currentLang.label}`}
                </div>
                <p className="whitespace-pre-wrap">{turn.text}</p>
              </div>
            ))}

            {liveUserDraft && (
              <div
                className="rounded-xl p-3 text-xs italic"
                style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink-secondary)' }}
              >
                Asal: {liveUserDraft}
              </div>
            )}

            {liveModelDraft && (
              <div
                className="rounded-xl p-3 text-xs font-medium"
                style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-ink)' }}
              >
                Terjemahan: {liveModelDraft}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
