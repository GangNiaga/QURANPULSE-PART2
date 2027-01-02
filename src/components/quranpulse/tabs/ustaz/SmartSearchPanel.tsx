'use client'

import { useRef, useState } from 'react'
import {
  Search,
  Sparkles,
  Paperclip,
  X,
  MessageSquare,
  BookmarkPlus,
  Check,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  FileAudio,
} from 'lucide-react'
import type { SemanticCategory, SemanticMatch } from '@/lib/semantic-search'

interface SmartSearchPanelProps {
  onAskUstaz: (prompt: string) => void
  onSaveToJournal: (refLabel: string, note: string) => void
}

const CATEGORIES: Array<{ id: SemanticCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'quran', label: 'Al-Quran' },
  { id: 'hadith', label: 'Hadis' },
  { id: 'doa', label: 'Doa' },
  { id: 'fiqh', label: 'Fiqh Syafie' },
]

const CATEGORY_LABELS: Record<SemanticCategory, string> = {
  quran: 'Al-Quran',
  hadith: 'Hadis Sahih',
  doa: 'Doa Harian',
  fiqh: 'Fiqh Syafie',
}

const QUICK_SITUATIONS = [
  'Hati gelisah, stres kerja dan sukar tidur malam',
  'Syarat solat jamak dan qasar balik kampung',
  'Doa hadapi temuduga kerja dan peperiksaan',
  'Masalah kewangan, hutang dan pintu rezeki',
]

export function SmartSearchPanel({
  onAskUstaz,
  onSaveToJournal,
}: SmartSearchPanelProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SemanticCategory | 'all'>('all')
  const [attachment, setAttachment] = useState<{
    name: string
    mimeType: string
    base64: string
  } | null>(null)
  const [results, setResults] = useState<SemanticMatch[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)

  const attachInputRef = useRef<HTMLInputElement>(null)

  const handleAttachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    if (file.size > 8 * 1024 * 1024) {
      setError('Lampiran melebihi had 8MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        base64: String(reader.result || ''),
      })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const runSearch = async (overrideQuery?: string, overrideCategory?: SemanticCategory | 'all') => {
    const activeQuery = (overrideQuery ?? query).trim()
    const activeCategory = overrideCategory ?? category
    if (!activeQuery && !attachment) return

    setLoading(true)
    setError(null)
    setHasSearched(true)

    try {
      const res = await fetch('/api/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQuery,
          category: activeCategory,
          topK: 6,
          attachment: attachment
            ? { base64: attachment.base64, mimeType: attachment.mimeType }
            : null,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Carian pintar gagal dijalankan.')
      }
      setResults(Array.isArray(data.matches) ? data.matches : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ralat rangkaian semasa carian pintar.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveMatch = (item: SemanticMatch) => {
    onSaveToJournal(
      item.reference,
      `${item.title}\n\n${item.arabic}\n\n${item.translationMs}`
    )
    setSavedId(item.id)
    setTimeout(() => setSavedId((curr) => (curr === item.id ? null : curr)), 2200)
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
      {/* Search Card */}
      <div className="qp-card rounded-2xl p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
            <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            Carian Semantik &amp; Padanan Pintar
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
            Cari ayat, hadis, doa &amp; hukum mengikut maksud, emosi, gambar atau audio
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runSearch()
          }}
          className="space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <input
              ref={attachInputRef}
              type="file"
              accept="image/*,audio/*"
              onChange={handleAttachFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => attachInputRef.current?.click()}
              aria-label="Lampirkan gambar atau audio untuk carian multimodal"
              className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center shrink-0 qp-touch"
              style={{
                background: attachment ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                color: attachment ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${attachment ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
              }}
            >
              <Paperclip className="h-4 w-4" aria-hidden="true" />
            </button>

            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ceritakan situasi anda (cth: rasa risau, musafir)..."
              className="flex-1 min-w-0 min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm outline-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />

            <button
              type="submit"
              disabled={loading || (!query.trim() && !attachment)}
              className="min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Cari</span>
            </button>
          </div>

          {attachment && (
            <div
              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
              style={{
                background: 'var(--qp-gold-bg)',
                border: '1px solid var(--qp-gold-border)',
                color: 'var(--qp-ink)',
              }}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {attachment.mimeType.startsWith('image/') ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                ) : (
                  <FileAudio className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                )}
                <span className="truncate">{attachment.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Buang lampiran"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl qp-touch"
                style={{ color: 'var(--qp-ink-muted)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </form>

        {/* Category Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          {CATEGORIES.map((cat) => {
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id)
                  if (query.trim() || attachment) {
                    void runSearch(undefined, cat.id)
                  }
                }}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors qp-touch"
                style={{
                  background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface-elevated)',
                  color: active ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                  border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                }}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick Situational Prompts */}
      {!hasSearched && (
        <div className="space-y-2">
          <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink-muted)' }}>
            Cuba padanan situasi pantas
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUICK_SITUATIONS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt)
                  void runSearch(prompt, category)
                }}
                className="qp-card min-h-[48px] rounded-xl p-3.5 text-left text-xs sm:text-sm font-medium leading-snug qp-touch"
                style={{ color: 'var(--qp-ink-secondary)' }}
              >
                {prompt}
              </button>
            ))}
          </div>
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

      {/* Results List */}
      {loading && (
        <div className="space-y-3" aria-busy="true">
          <div className="qp-skeleton h-32 w-full rounded-2xl" />
          <div className="qp-skeleton h-32 w-full rounded-2xl" />
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          {results.map((item) => (
            <article key={item.id} className="qp-card rounded-2xl p-4 space-y-2.5">
              {/* Clean unboxed metadata header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                  {item.matchPercent}% padanan · {CATEGORY_LABELS[item.category]}
                </span>
                <span className="font-medium" style={{ color: 'var(--qp-gold)' }}>
                  {item.reference}
                </span>
              </div>

              <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                {item.title}
              </h4>

              <p
                className="font-arabic text-right text-xl leading-[2.1]"
                style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                lang="ar"
              >
                {item.arabic}
              </p>

              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                {item.translationMs}
              </p>

              <div className="flex flex-wrap gap-2 pt-1.5" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <button
                  type="button"
                  onClick={() =>
                    onAskUstaz(
                      `Tolong huraikan lebih lanjut tentang "${item.title}" (${item.reference}) dan bagaimana mengamalkannya dalam kehidupan harian di Malaysia.`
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
                  <span>Tanya Ustaz AI</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveMatch(item)}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
                  style={{
                    background: 'var(--qp-gold-bg)',
                    color: 'var(--qp-gold)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  {savedId === item.id ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{savedId === item.id ? 'Disimpan' : 'Simpan Jurnal'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && hasSearched && results.length === 0 && !error && (
        <div className="qp-card rounded-2xl p-6 text-center space-y-1">
          <p className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
            Tiada padanan ditemui untuk kategori ini
          </p>
          <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            Cuba pilih kategori &ldquo;Semua&rdquo; atau gunakan ayat persoalan yang lebih umum.
          </p>
        </div>
      )}
    </div>
  )
}
