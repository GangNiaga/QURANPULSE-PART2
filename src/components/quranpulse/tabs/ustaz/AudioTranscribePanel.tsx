'use client'

import { useRef, useState } from 'react'
import {
  FileAudio,
  Mic,
  Square,
  Upload,
  Copy,
  Check,
  BookmarkPlus,
  MessageSquare,
  Trash2,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { useGeminiLive } from '@/hooks/use-gemini-live'

interface AudioTranscribePanelProps {
  onAskUstaz: (prompt: string) => void
  onSaveToJournal: (refLabel: string, note: string) => void
}

type TranscribeMode = 'live' | 'upload'

const LANG_OPTIONS = [
  { id: 'auto', label: 'Auto (BM / Arab / EN)' },
  { id: 'ms', label: 'Bahasa Melayu' },
  { id: 'ar', label: 'Bahasa Arab' },
  { id: 'en', label: 'English' },
]

export function AudioTranscribePanel({
  onAskUstaz,
  onSaveToJournal,
}: AudioTranscribePanelProps) {
  const {
    status,
    error: liveError,
    micLevel,
    interimText,
    finalTranscripts,
    startSession,
    stopSession,
    clearHistory,
  } = useGeminiLive()

  const [subMode, setSubMode] = useState<TranscribeMode>('live')
  const [languageHint, setLanguageHint] = useState('auto')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadedTranscript, setUploadedTranscript] = useState('')
  const [uploadLoading, setUploadLoading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const isLiveRunning = status === 'connected' || status === 'connecting'
  const liveFullText = [
    ...finalTranscripts,
    ...(interimText.trim() ? [interimText.trim()] : []),
  ]
    .join(' ')
    .trim()

  const activeText = subMode === 'live' ? liveFullText : uploadedTranscript.trim()

  const handleToggleLiveTranscribe = () => {
    if (isLiveRunning) {
      stopSession()
    } else {
      void startSession({
        mode: 'transcribe',
        sourceLang: languageHint === 'auto' ? undefined : languageHint,
      })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError(null)
    if (file.size > 12 * 1024 * 1024) {
      setUploadError('Saiz fail melebihi had 12MB. Sila pilih fail audio yang lebih kecil.')
      return
    }
    setSelectedFile(file)
  }

  const handleTranscribeFile = async () => {
    if (!selectedFile || uploadLoading) return
    setUploadLoading(true)
    setUploadError(null)

    try {
      const base64DataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Gagal membaca fail audio.'))
        reader.readAsDataURL(selectedFile)
      })

      const res = await fetch('/api/asr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64DataUrl,
          mimeType: selectedFile.type || 'audio/mpeg',
          languageHint,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menranskrip fail audio.')
      }
      setUploadedTranscript(data.text || '')
      if (!data.text) {
        setUploadError('Tiada pertuturan dikesan dalam rakaman audio ini.')
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Ralat menranskrip fail audio.')
    } finally {
      setUploadLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!activeText) return
    try {
      await navigator.clipboard.writeText(activeText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore
    }
  }

  const handleSave = () => {
    if (!activeText) return
    onSaveToJournal(
      subMode === 'live' ? 'Transkrip Langsung' : `Transkrip · ${selectedFile?.name || 'Audio'}`,
      activeText.slice(0, 750)
    )
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleClear = () => {
    if (subMode === 'live') {
      clearHistory()
    } else {
      setUploadedTranscript('')
      setSelectedFile(null)
      setUploadError(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
      {/* Mode & Language Card */}
      <div className="qp-card rounded-2xl p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
            <FileAudio className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            Transkripsi Audio &amp; Kuliah
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
            Tukar ucapan langsung atau rakaman kuliah (MP3/WAV/M4A) kepada teks
          </p>
        </div>

        {/* 2-Way Segmented Switch */}
        <div
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl"
          style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
        >
          <button
            type="button"
            onClick={() => setSubMode('live')}
            className="min-h-[44px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors qp-touch"
            style={{
              background: subMode === 'live' ? 'var(--qp-gold-solid)' : 'transparent',
              color: subMode === 'live' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
            }}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Mikrofon Langsung</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLiveRunning) stopSession()
              setSubMode('upload')
            }}
            className="min-h-[44px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors qp-touch"
            style={{
              background: subMode === 'upload' ? 'var(--qp-gold-solid)' : 'transparent',
              color: subMode === 'upload' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
            }}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Muat Naik Audio</span>
          </button>
        </div>

        {/* Language Hint Row */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          {LANG_OPTIONS.map((opt) => {
            const active = languageHint === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLiveRunning || uploadLoading}
                onClick={() => setLanguageHint(opt.id)}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 qp-touch"
                style={{
                  background: active ? 'var(--qp-accent-bg)' : 'transparent',
                  color: active ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                  border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Mode 1: Real-time Microphone Streaming (gemini-3.5-transcribe-live) */}
      {subMode === 'live' && (
        <div className="qp-card-hero rounded-2xl p-5 flex flex-col items-center text-center space-y-3.5">
          <button
            type="button"
            onClick={handleToggleLiveTranscribe}
            className="min-h-[52px] px-6 rounded-2xl text-sm font-bold inline-flex items-center gap-2.5 shadow-md whitespace-nowrap qp-touch"
            style={{
              background: isLiveRunning ? 'var(--qp-rose)' : 'var(--qp-gold-solid)',
              color: isLiveRunning ? '#ffffff' : 'var(--qp-gold-ink)',
            }}
          >
            {isLiveRunning ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Henti Transkrip Langsung</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" aria-hidden="true" />
                <span>Mula Rakam &amp; Transkrip</span>
              </>
            )}
          </button>

          {isLiveRunning && (
            <div className="w-full max-w-xs space-y-1">
              <div
                className="h-2 w-full rounded-full overflow-hidden"
                style={{ background: 'var(--qp-surface-elevated)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${Math.max(8, Math.round(micLevel * 100))}%`,
                    background: 'var(--qp-emerald)',
                  }}
                />
              </div>
              <p className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                {status === 'connecting'
                  ? 'Menyambung enjin transkripsi...'
                  : 'Sedang mendengar — teks muncul secara masa nyata'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Pre-recorded Audio File Upload (gemini-3.5-transcribe) */}
      {subMode === 'upload' && (
        <div className="qp-card rounded-2xl p-5 space-y-3.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[112px] rounded-2xl border-2 border-dashed p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors qp-touch"
            style={{
              borderColor: 'var(--qp-border-strong)',
              background: 'var(--qp-surface-elevated)',
            }}
          >
            <Upload className="h-6 w-6" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <div className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
              {selectedFile ? selectedFile.name : 'Ketik untuk pilih fail rakaman audio'}
            </div>
            <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
              {selectedFile
                ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · ${selectedFile.type || 'audio'}`
                : 'MP3, WAV, M4A, WebM atau OGG (maksimum 12MB)'}
            </div>
          </button>

          <button
            type="button"
            disabled={!selectedFile || uploadLoading}
            onClick={() => void handleTranscribeFile()}
            className="w-full min-h-[48px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 qp-touch"
            style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
          >
            {uploadLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menranskrip audio...</span>
              </>
            ) : (
              <>
                <FileAudio className="h-4 w-4" aria-hidden="true" />
                <span>Transkrip Fail Audio</span>
              </>
            )}
          </button>
        </div>
      )}

      {(liveError || uploadError) && (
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
          <span>{liveError || uploadError}</span>
        </div>
      )}

      {/* Transcript Output Area */}
      <div className="qp-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
            Hasil Transkripsi
          </span>
          {activeText && (
            <button
              type="button"
              onClick={handleClear}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 qp-touch"
              style={{ color: 'var(--qp-rose)' }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kosongkan</span>
            </button>
          )}
        </div>

        <div
          className="min-h-[120px] rounded-xl p-3.5 text-sm leading-relaxed whitespace-pre-wrap"
          style={{
            background: 'var(--qp-surface-elevated)',
            border: '1px solid var(--qp-border)',
            color: activeText ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
          }}
        >
          {subMode === 'live' ? (
            finalTranscripts.length > 0 || interimText ? (
              <>
                <span>{finalTranscripts.join(' ')}</span>
                {interimText && (
                  <span className="italic opacity-75">
                    {finalTranscripts.length > 0 ? ' ' : ''}
                    {interimText}
                  </span>
                )}
              </>
            ) : (
              'Teks transkrip akan dipaparkan di sini secara langsung...'
            )
          ) : uploadedTranscript ? (
            uploadedTranscript
          ) : (
            'Muat naik rakaman kuliah, tazkirah, atau nota suara untuk mendapatkan transkrip penuh.'
          )}
        </div>

        {activeText && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            >
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              <span>{copied ? 'Disalin' : 'Salin Teks'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onAskUstaz(
                  `Tolong ringkaskan isi penting dan beri panduan berdasarkan transkrip ini:\n\n"${activeText.slice(0, 700)}"`
                )
              }
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
              style={{
                background: 'var(--qp-accent-bg)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-accent-border)',
              }}
            >
              <MessageSquare className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <span>Ringkaskan dgn Ustaz AI</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
              style={{
                background: 'var(--qp-gold-bg)',
                color: 'var(--qp-gold)',
                border: '1px solid var(--qp-gold-border)',
              }}
            >
              {saved ? <Check className="h-4 w-4" aria-hidden="true" /> : <BookmarkPlus className="h-4 w-4" aria-hidden="true" />}
              <span>{saved ? 'Disimpan' : 'Simpan Jurnal'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
