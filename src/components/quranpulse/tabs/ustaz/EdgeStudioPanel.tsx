'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Mic,
  MicOff,
  Sparkles,
  BookMarked,
  Copy,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  FileText,
  Search,
  Sliders,
  CheckCircle2,
  Camera,
  ShieldCheck,
  HardDrive,
  Cpu,
  Terminal,
  Play,
  ChevronDown,
  ChevronUp,
  WifiOff,
  ArrowUpRight,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  polishVoiceTranscript,
  synthesizeKuliahNotes,
  USTAZ_AGENT_SKILLS,
  evaluateIqraDecision,
  searchLocalKnowledge,
  buildDefaultLocalKnowledgeDocs,
  UMRAH_OFFLINE_PACKS,
  detectEdgeCapabilities,
  type EloquentTextStyle,
  type IslamicVocabTerm,
  type LocalSearchHit,
  type EdgeCapabilities,
} from '@/lib/edge-ai'
import { getLiteRtRuntimeStatus } from '@/lib/litert-bridge'
import { buildQuranPulseWebMcpTools } from '@/lib/webmcp'
import type { WebMcpSubmitEvent } from '@/types/webmcp'

type EdgeStudioSection = 'eloquent' | 'kuliah' | 'skills-lab' | 'offline-webmcp'

interface EdgeStudioPanelProps {
  onSaveToJournal: (refLabel: string, note: string) => void
  onAskUstaz: (prompt: string) => void
  onOpenSmartSearch: () => void
}

const ELOQUENT_STYLES: Array<{ id: EloquentTextStyle; label: string }> = [
  { id: 'tadabbur', label: 'Tadabbur' },
  { id: 'kuliah', label: 'Kuliah' },
  { id: 'doa', label: 'Doa' },
  { id: 'whatsapp', label: 'WhatsApp' },
]

const SAMPLE_VOICE_RAW =
  'Err hari ini saya baca surah Al-Insyirah ayat 5 dan 6, erm maksud saya waktu lepas subuh tadi, ustaz pesan jaga idgham maal gunnah dan kalkalah kubra dalam bacaan rasam usmani, dan jangan lupa baca al maturat pagi serta semak waktu solat jakim.'

const SAMPLE_KULIAH_BULLETS =
  'Syarat solat musafir 2 marhalah\nPerbezaan jamak taqdim dan takhir\nKepentingan fidyah dan wakaf al-quran'

const SAMPLE_KULIAH_TRANSCRIPT =
  'Assalamualaikum warahmatullah, malam ini kita bincang fiqh musafir mengikut mazhab syafie di Malaysia. Err perjalanan yang melebihi dua marhalah iaitu sekitar 81 kilometer membolehkan jamak kasar. Rujuk juga Surah Al-Baqarah ayat 185 tentang kemudahan dalam syariat serta amalkan wakaf mushaf di nasrul quran dan semak kadar fidyah mai wp bagi yang uzur.'

const DECISION_LAB_PRESETS = [
  {
    id: 'iqra-fathah',
    label: 'Iqra’ 1 · Fathah',
    expected: 'بَ تَ ثَ',
    heard: 'ب ت ث',
    rule: 'Fathah Asas & Makhraj Bibir',
  },
  {
    id: 'qalqalah',
    label: 'Iqra’ 5 · Qalqalah Kubra',
    expected: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    heard: 'قل هو الله أحد',
    rule: 'Qalqalah Kubra (د)',
  },
  {
    id: 'makhraj-check',
    label: 'Uji Semak Makhraj',
    expected: 'صِرَاطَ الْمُسْتَقِيمَ',
    heard: 'سرات المستكيم',
    rule: 'Beza Huruf ص/س dan ط/ت dan ق/ك',
  },
]

const DEFAULT_WEBMCP_TEST_INPUTS: Record<string, Record<string, unknown>> = {
  quranpulse_navigate_tab: { tab: 'ustaz-ai' },
  quranpulse_search_local_knowledge: { query: 'solat musafir 2 marhalah', topK: 3 },
  quranpulse_polish_tadabbur: {
    rawText: 'Err saya belajar idgham maal gunnah dan kalkalah kubra hari ini',
    style: 'tadabbur',
  },
  quranpulse_calculate_fidyah_wakaf: {
    daysMissed: 7,
    yearsDelayed: 1,
    stateId: 'maiwp-standard',
    wakafMushafCopies: 2,
  },
  quranpulse_check_prayer_zone: {},
  quranpulse_save_tadabbur_note: {
    verseRef: 'Al-Insyirah: 5-6',
    note: 'Setiap kesukaran pasti disertai kemudahan daripada Allah SWT.',
  },
  quranpulse_evaluate_iqra_rubric: {
    expected: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    heard: 'قل هو الله أحد',
    tajwidRule: 'Qalqalah Kubra',
  },
}

interface SpeechRecognitionAlternativeLike {
  transcript?: string
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionInstanceLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtorLike = new () => SpeechRecognitionInstanceLike

export function EdgeStudioPanel({
  onSaveToJournal,
  onAskUstaz,
  onOpenSmartSearch,
}: EdgeStudioPanelProps) {
  const {
    tadabburJournal,
    customIslamicVocab,
    addCustomIslamicVocab,
    removeCustomIslamicVocab,
    resetIslamicVocab,
    kuliahNotes,
    addKuliahNote,
    deleteKuliahNote,
    enabledAgentSkills,
    toggleAgentSkill,
    edgePrivacyOnly,
    setEdgePrivacyOnly,
    cachedUmrahPackIds,
    toggleCachedUmrahPack,
    cacheAllUmrahPacks,
    webMcpStatus,
    selectedZone,
    khatamPages,
    khatamTargetDays,
    streak,
    cachedPrayerTimes,
    setActiveTab,
    addXp,
  } = useQuranPulseStore(
    useShallow((s) => ({
      tadabburJournal: s.tadabburJournal,
      customIslamicVocab: s.customIslamicVocab,
      addCustomIslamicVocab: s.addCustomIslamicVocab,
      removeCustomIslamicVocab: s.removeCustomIslamicVocab,
      resetIslamicVocab: s.resetIslamicVocab,
      kuliahNotes: s.kuliahNotes,
      addKuliahNote: s.addKuliahNote,
      deleteKuliahNote: s.deleteKuliahNote,
      enabledAgentSkills: s.enabledAgentSkills,
      toggleAgentSkill: s.toggleAgentSkill,
      edgePrivacyOnly: s.edgePrivacyOnly,
      setEdgePrivacyOnly: s.setEdgePrivacyOnly,
      cachedUmrahPackIds: s.cachedUmrahPackIds,
      toggleCachedUmrahPack: s.toggleCachedUmrahPack,
      cacheAllUmrahPacks: s.cacheAllUmrahPacks,
      webMcpStatus: s.webMcpStatus,
      selectedZone: s.selectedZone,
      khatamPages: s.khatamPages,
      khatamTargetDays: s.khatamTargetDays,
      streak: s.streak,
      cachedPrayerTimes: s.cachedPrayerTimes,
      setActiveTab: s.setActiveTab,
      addXp: s.addXp,
    }))
  )

  const [section, setSection] = useState<EdgeStudioSection>('eloquent')

  // ── Fasa 1: Eloquent Tadabbur Suara state ──
  const [rawSpeech, setRawSpeech] = useState('')
  const [textStyle, setTextStyle] = useState<EloquentTextStyle>('tadabbur')
  const [compareView, setCompareView] = useState<'polished' | 'raw'>('polished')
  const [isDictating, setIsDictating] = useState(false)
  const [dictationError, setDictationError] = useState<string | null>(null)
  const [copiedPolished, setCopiedPolished] = useState(false)
  const [savedPolished, setSavedPolished] = useState(false)
  const [showVocabDrawer, setShowVocabDrawer] = useState(false)
  const [newVocabTerm, setNewVocabTerm] = useState('')
  const [newVocabVariants, setNewVocabVariants] = useState('')
  const [newVocabCategory, setNewVocabCategory] = useState<IslamicVocabTerm['category']>('tajwid')
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null)

  // ── Fasa 1–2: Foresight Teman Kuliah & Local Semantic Search state ──
  const [kuliahTitle, setKuliahTitle] = useState('')
  const [kuliahSpeaker, setKuliahSpeaker] = useState('')
  const [kuliahBullets, setKuliahBullets] = useState('')
  const [kuliahTranscript, setKuliahTranscript] = useState('')
  const [copiedKuliahId, setCopiedKuliahId] = useState<string | null>(null)
  const [localQuery, setLocalQuery] = useState('')
  const [localHits, setLocalHits] = useState<LocalSearchHit[]>([])
  const [hasSearchedLocal, setHasSearchedLocal] = useState(false)

  // ── Fasa 1: Gallery Decision Lab & Ask Image state ──
  const [expectedRecitation, setExpectedRecitation] = useState(DECISION_LAB_PRESETS[0].expected)
  const [heardRecitation, setHeardRecitation] = useState(DECISION_LAB_PRESETS[0].heard)
  const [tajwidRuleFocus, setTajwidRuleFocus] = useState(DECISION_LAB_PRESETS[0].rule)
  const [askImagePreview, setAskImagePreview] = useState<string | null>(null)
  const [askImageName, setAskImageName] = useState<string>('')
  const [askImageQuestion, setAskImageQuestion] = useState(
    'Jelaskan maksud ayat atau hukum tajwid utama daripada paparan mushaf/doa ini.'
  )
  const imageInputRef = useRef<HTMLInputElement | null>(null)

  // ── Fasa 2–3: Umrah Offline & WebMCP Inspector state ──
  const [expandedPackId, setExpandedPackId] = useState<string | null>('doa-umrah')
  const [capabilities, setCapabilities] = useState<EdgeCapabilities | null>(null)
  const [liteRtStatus, setLiteRtStatus] = useState<ReturnType<typeof getLiteRtRuntimeStatus> | null>(null)
  const [runningToolName, setRunningToolName] = useState<string | null>(null)
  const [toolOutputs, setToolOutputs] = useState<Record<string, string>>({})

  useEffect(() => {
    const timer = setTimeout(() => {
      setCapabilities(detectEdgeCapabilities())
      setLiteRtStatus(getLiteRtRuntimeStatus())
    }, 0)
    return () => {
      clearTimeout(timer)
      recognitionRef.current?.stop()
    }
  }, [])

  const polishedResult = useMemo(
    () =>
      polishVoiceTranscript(rawSpeech, {
        style: textStyle,
        customVocab: customIslamicVocab,
      }),
    [rawSpeech, textStyle, customIslamicVocab]
  )

  const localDocs = useMemo(
    () => buildDefaultLocalKnowledgeDocs(tadabburJournal, kuliahNotes, customIslamicVocab),
    [tadabburJournal, kuliahNotes, customIslamicVocab]
  )

  const decisionResult = useMemo(
    () =>
      evaluateIqraDecision({
        expected: expectedRecitation,
        heard: heardRecitation,
        tajwidRule: tajwidRuleFocus,
      }),
    [expectedRecitation, heardRecitation, tajwidRuleFocus]
  )

  const webMcpTools = useMemo(
    () =>
      buildQuranPulseWebMcpTools({
        navigateTab: (tab) => setActiveTab(tab),
        getLocalDocs: () => localDocs,
        getCustomVocab: () => customIslamicVocab,
        getPrayerSnapshot: () => ({
          zone: selectedZone,
          khatamPagesRead: khatamPages.length,
          khatamTargetDays,
          streak,
          cachedTimes: cachedPrayerTimes?.data ?? null,
        }),
        saveTadabburNote: (verseRef, note) => onSaveToJournal(verseRef || 'WebMCP Tadabbur', note),
      }),
    [
      setActiveTab,
      localDocs,
      customIslamicVocab,
      selectedZone,
      khatamPages.length,
      khatamTargetDays,
      streak,
      cachedPrayerTimes,
      onSaveToJournal,
    ]
  )

  // ── Eloquent Speech Dictation ──
  const handleToggleDictation = () => {
    setDictationError(null)
    if (isDictating) {
      recognitionRef.current?.stop()
      setIsDictating(false)
      return
    }
    const win = window as Window & {
      SpeechRecognition?: SpeechRecognitionCtorLike
      webkitSpeechRecognition?: SpeechRecognitionCtorLike
    }
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!Ctor) {
      setDictationError(
        'Pelayar ini tidak menyokong SpeechRecognition langsung. Anda boleh taip atau guna butang Muat Contoh Suara.'
      )
      return
    }
    try {
      const rec = new Ctor()
      rec.lang = 'ms-MY'
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (event) => {
        if (!event.results) return
        const chunks: string[] = []
        for (let i = 0; i < event.results.length; i += 1) {
          const transcript = event.results[i]?.[0]?.transcript
          if (transcript) chunks.push(transcript)
        }
        setRawSpeech(chunks.join(' '))
      }
      rec.onerror = () => {
        setIsDictating(false)
        setDictationError('Rakaman suara dihentikan atau mikrofon tidak dibenarkan.')
      }
      rec.onend = () => {
        setIsDictating(false)
      }
      recognitionRef.current = rec
      rec.start()
      setIsDictating(true)
    } catch {
      setIsDictating(false)
      setDictationError('Tidak dapat memulakan mikrofon suara tempatan.')
    }
  }

  const handleCopyPolished = async () => {
    if (!polishedResult.polishedText) return
    try {
      await navigator.clipboard.writeText(polishedResult.polishedText)
      setCopiedPolished(true)
      setTimeout(() => setCopiedPolished(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleSavePolished = () => {
    if (!polishedResult.polishedText) return
    onSaveToJournal(`Tadabbur Suara (${textStyle})`, polishedResult.polishedText)
    setSavedPolished(true)
    setTimeout(() => setSavedPolished(false), 2200)
  }

  const handleAddVocab = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newVocabTerm.trim()) return
    const variants = newVocabVariants
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
    addCustomIslamicVocab(newVocabTerm.trim(), variants, newVocabCategory)
    setNewVocabTerm('')
    setNewVocabVariants('')
  }

  // ── Foresight Kuliah Synthesis ──
  const handleSynthesizeKuliah = (e: React.FormEvent) => {
    e.preventDefault()
    if (!kuliahBullets.trim() && !kuliahTranscript.trim()) return
    const synthesized = synthesizeKuliahNotes({
      title: kuliahTitle || 'Nota Kuliah Masjid',
      speaker: kuliahSpeaker || 'Penceramah Masjid',
      shorthandBullets: kuliahBullets,
      transcript: kuliahTranscript,
      customVocab: customIslamicVocab,
    })
    addKuliahNote(synthesized)
    addXp(15)
    setKuliahTitle('')
    setKuliahSpeaker('')
    setKuliahBullets('')
    setKuliahTranscript('')
  }

  const handleCopyKuliahMarkdown = async (id: string, md: string) => {
    try {
      await navigator.clipboard.writeText(md)
      setCopiedKuliahId(id)
      setTimeout(() => setCopiedKuliahId((prev) => (prev === id ? null : prev)), 2000)
    } catch {
      // ignore
    }
  }

  // ── Declarative WebMCP Local Semantic Search Handler ──
  const handleLocalSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const hits = searchLocalKnowledge(localQuery, localDocs, 6)
    setLocalHits(hits)
    setHasSearchedLocal(true)

    const nativeEvent = e.nativeEvent as WebMcpSubmitEvent
    if (nativeEvent.agentInvoked && typeof nativeEvent.respondWith === 'function') {
      nativeEvent.respondWith(
        Promise.resolve({
          ok: true,
          bytesSentOut: 0,
          query: localQuery,
          count: hits.length,
          results: hits.map((h) => ({
            title: h.doc.title,
            category: h.doc.category,
            ref: h.doc.ref || null,
            score: h.score,
            excerpt: h.doc.content.slice(0, 220),
          })),
        })
      )
    }
  }

  // ── Ask Image Local Upload ──
  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAskImageName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAskImagePreview(reader.result)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // ── WebMCP Live Tool Test Runner ──
  const handleRunWebMcpTool = async (toolName: string) => {
    const tool = webMcpTools.find((t) => t.name === toolName)
    if (!tool) return
    setRunningToolName(toolName)
    try {
      const sampleInput = DEFAULT_WEBMCP_TEST_INPUTS[toolName] ?? {}
      const output = await tool.execute(sampleInput)
      setToolOutputs((prev) => ({
        ...prev,
        [toolName]: JSON.stringify(output, null, 2),
      }))
    } catch (err) {
      setToolOutputs((prev) => ({
        ...prev,
        [toolName]: JSON.stringify(
          { ok: false, error: err instanceof Error ? err.message : 'Gagal jalankan tool' },
          null,
          2
        ),
      }))
    } finally {
      setRunningToolName(null)
    }
  }

  const totalCachedKb = UMRAH_OFFLINE_PACKS.filter((p) => cachedUmrahPackIds.includes(p.id)).reduce(
    (acc, p) => acc + p.sizeKb,
    0
  )

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 qp-scroll">
      {/* Compact Sub-View Navigation */}
      <div
        role="tablist"
        aria-label="Bahagian Edge AI Studio"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
      >
        {(
          [
            { id: 'eloquent', label: 'Tadabbur Suara', icon: <Mic className="h-4 w-4" aria-hidden="true" /> },
            { id: 'kuliah', label: 'Teman Kuliah', icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
            { id: 'skills-lab', label: 'Skills & Lab', icon: <Sliders className="h-4 w-4" aria-hidden="true" /> },
            { id: 'offline-webmcp', label: 'Offline & WebMCP', icon: <Cpu className="h-4 w-4" aria-hidden="true" /> },
          ] as const
        ).map((tab) => {
          const active = section === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(tab.id)}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors qp-touch"
              style={{
                background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                color: active ? 'var(--qp-ink)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${active ? 'var(--qp-border-strong)' : 'var(--qp-border)'}`,
              }}
            >
              <span style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}>{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SUB-VIEW 1: FASA 1 — ELOQUENT TADABBUR SUARA & KAMUS ISLAMIK
         ═══════════════════════════════════════════════════════════════ */}
      {section === 'eloquent' && (
        <div className="space-y-4">
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Tadabbur Suara On-Device (Eloquent)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Buang filler &ldquo;err/erm&rdquo;, pembetulan kendiri &amp; eja istilah tajwid Malaysia secara tempatan (0 Bytes Keluar).
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                  style={{
                    background: isDictating ? 'var(--qp-rose-bg)' : 'var(--qp-gold-solid)',
                    color: isDictating ? 'var(--qp-rose)' : 'var(--qp-gold-ink)',
                    border: isDictating ? '1px solid var(--qp-rose-border)' : 'none',
                  }}
                >
                  {isDictating ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
                  <span>{isDictating ? 'Henti Rakam' : 'Rakam Suara'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRawSpeech(SAMPLE_VOICE_RAW)}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Muat Contoh Suara</span>
                </button>
              </div>
            </div>

            {dictationError && (
              <p role="alert" className="text-xs font-medium" style={{ color: 'var(--qp-rose)' }}>
                {dictationError}
              </p>
            )}

            <textarea
              rows={3}
              value={rawSpeech}
              onChange={(e) => setRawSpeech(e.target.value)}
              placeholder="Bercakap atau taip catatan suara mentah di sini (cth: Err hari ini saya baca surah Al-Insyirah dan jaga idgham maal gunnah...)"
              aria-label="Teks suara mentah tadabbur"
              className="w-full rounded-xl p-3.5 text-base sm:text-sm outline-none resize-none"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            />

            {/* Style selector + Raw/Polished switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gaya penulisan teks">
                {ELOQUENT_STYLES.map((st) => {
                  const active = textStyle === st.id
                  return (
                    <button
                      key={st.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTextStyle(st.id)}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold qp-touch"
                      style={{
                        background: active ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                        color: active ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                        border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                      }}
                    >
                      {st.label}
                    </button>
                  )
                })}
              </div>

              <div
                className="inline-flex rounded-xl p-1"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                role="group"
                aria-label="Banding teks asal dan dirapikan"
              >
                {(
                  [
                    { id: 'polished', label: 'Dirapikan' },
                    { id: 'raw', label: 'Asal (Raw)' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={compareView === mode.id}
                    onClick={() => setCompareView(mode.id)}
                    className="min-h-[40px] px-3 rounded-lg text-xs font-semibold qp-touch"
                    style={{
                      background: compareView === mode.id ? 'var(--qp-gold-solid)' : 'transparent',
                      color: compareView === mode.id ? 'var(--qp-gold-ink)' : 'var(--qp-ink-muted)',
                    }}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Output Preview Box */}
            <div
              className="rounded-xl p-3.5 space-y-2.5"
              style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
            >
              {polishedResult.wordCount > 0 ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                      {polishedResult.fillersRemoved} filler dibuang
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                      {polishedResult.termsCorrected} istilah diperbetul
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{polishedResult.speakingWpm} WPM</span>
                    <span aria-hidden="true">·</span>
                    <span>0 Bytes Keluar</span>
                  </div>

                  <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--qp-ink)' }}>
                    {compareView === 'polished' ? polishedResult.polishedText : polishedResult.rawText}
                  </p>

                  {polishedResult.correctedTerms.length > 0 && (
                    <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                      Istilah diperbetul: <strong style={{ color: 'var(--qp-gold)' }}>{polishedResult.correctedTerms.join(', ')}</strong>
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSavePolished}
                      className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                      style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                    >
                      {savedPolished ? <Check className="h-4 w-4" aria-hidden="true" /> : <BookMarked className="h-4 w-4" aria-hidden="true" />}
                      <span>{savedPolished ? 'Disimpan ke Jurnal!' : 'Simpan ke Jurnal (+10 XP)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyPolished()}
                      className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                      style={{
                        background: 'var(--qp-surface)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {copiedPolished ? <Check className="h-4 w-4" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                      <span>{copiedPolished ? 'Disalin' : 'Salin Teks'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                  Tekan <strong>Rakam Suara</strong> atau <strong>Muat Contoh Suara</strong> untuk melihat hasil pembersihan Eloquent secara serta-merta.
                </p>
              )}
            </div>
          </section>

          {/* Editable Kamus Istilah Islamik Malaysia */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowVocabDrawer((prev) => !prev)}
                className="flex-1 min-h-[44px] flex items-center justify-between text-left"
              >
                <div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Kamus Istilah Islamik Malaysia ({customIslamicVocab.length} istilah)
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                    Tambah nama ustaz, istilah tajwid atau nama masjid supaya ejaan suara sentiasa tepat.
                  </p>
                </div>
                {showVocabDrawer ? (
                  <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
                )}
              </button>
            </div>

            {showVocabDrawer && (
              <div className="space-y-3 pt-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <form onSubmit={handleAddVocab} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newVocabTerm}
                    onChange={(e) => setNewVocabTerm(e.target.value)}
                    placeholder="Ejaan rasmi (cth: Qalqalah Sughra)"
                    className="min-h-[44px] rounded-xl px-3 text-sm outline-none"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                  <input
                    type="text"
                    value={newVocabVariants}
                    onChange={(e) => setNewVocabVariants(e.target.value)}
                    placeholder="Varian sebutan (cth: kalkalah sugra)"
                    className="min-h-[44px] rounded-xl px-3 text-sm outline-none"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={newVocabCategory}
                      onChange={(e) => setNewVocabCategory(e.target.value as IslamicVocabTerm['category'])}
                      aria-label="Kategori istilah"
                      className="flex-1 min-h-[44px] rounded-xl px-2.5 text-xs font-semibold outline-none"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      <option value="tajwid">Tajwid</option>
                      <option value="fiqh">Fiqh</option>
                      <option value="quran">Quran</option>
                      <option value="ibadah">Ibadah</option>
                      <option value="malaysia">Malaysia</option>
                    </select>
                    <button
                      type="submit"
                      disabled={!newVocabTerm.trim()}
                      className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 qp-touch"
                      style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Tambah</span>
                    </button>
                  </div>
                </form>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={resetIslamicVocab}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                    style={{ color: 'var(--qp-ink-muted)' }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Set Semula Kamus Asal</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto qp-scroll pr-1">
                  {customIslamicVocab.map((term) => (
                    <div
                      key={term.id}
                      className="rounded-xl p-3 flex items-start justify-between gap-2"
                      style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                          {term.canonical}
                        </div>
                        <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                          {term.category} · {term.variants.join(', ') || 'Tiada varian'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCustomIslamicVocab(term.id)}
                        aria-label={`Padam istilah ${term.canonical}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center shrink-0"
                        style={{ color: 'var(--qp-rose)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-VIEW 2: FASA 1–2 — FORESIGHT TEMAN KULIAH & CARIAN 0-BYTE
         ═══════════════════════════════════════════════════════════════ */}
      {section === 'kuliah' && (
        <div className="space-y-4">
          {/* Foresight Kuliah Synthesizer */}
          <form onSubmit={handleSynthesizeKuliah} className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Teman Kuliah Masjid (Foresight)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Gabungkan catatan ringkas anda dengan transkrip kuliah menjadi nota tersusun + rujukan Surah automatik.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setKuliahTitle('Kuliah Maghrib · Fiqh Musafir & Wakaf')
                  setKuliahSpeaker('Ustaz Azhar (Masjid Putra)')
                  setKuliahBullets(SAMPLE_KULIAH_BULLETS)
                  setKuliahTranscript(SAMPLE_KULIAH_TRANSCRIPT)
                }}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>Muat Contoh Kuliah</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={kuliahTitle}
                onChange={(e) => setKuliahTitle(e.target.value)}
                placeholder="Tajuk kuliah (cth: Kuliah Maghrib Fiqh Musafir)"
                className="min-h-[44px] rounded-xl px-3.5 text-sm outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
              <input
                type="text"
                value={kuliahSpeaker}
                onChange={(e) => setKuliahSpeaker(e.target.value)}
                placeholder="Nama penceramah / masjid"
                className="min-h-[44px] rounded-xl px-3.5 text-sm outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <textarea
                rows={3}
                value={kuliahBullets}
                onChange={(e) => setKuliahBullets(e.target.value)}
                placeholder="Nota pendek anda (satu isi setiap baris)..."
                aria-label="Nota pendek kuliah"
                className="w-full rounded-xl p-3 text-sm outline-none resize-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
              <textarea
                rows={3}
                value={kuliahTranscript}
                onChange={(e) => setKuliahTranscript(e.target.value)}
                placeholder="Transkrip ucapan kuliah (tampal atau salin daripada tab Transkrip)..."
                aria-label="Transkrip kuliah"
                className="w-full rounded-xl p-3 text-sm outline-none resize-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={!kuliahBullets.trim() && !kuliahTranscript.trim()}
              className="w-full min-h-[46px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Sintesis Nota Kuliah (+15 XP · 0 Bytes Keluar)</span>
            </button>
          </form>

          {/* Saved Kuliah Notes */}
          {kuliahNotes.length > 0 && (
            <div className="space-y-2.5">
              {kuliahNotes.map((note) => (
                <article key={note.id} className="qp-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                        {note.title}
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                        {note.speaker} · {note.keyTakeaways.length} isi utama
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteKuliahNote(note.id)}
                      aria-label={`Padam nota ${note.title}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center"
                      style={{ color: 'var(--qp-rose)' }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <ul className="space-y-1 text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                    {note.keyTakeaways.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>

                  {note.detectedReferences.length > 0 && (
                    <p className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                      Rujukan dikesan: {note.detectedReferences.join(' · ')}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyKuliahMarkdown(note.id, note.markdownExport)}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        color: 'var(--qp-ink)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {copiedKuliahId === note.id ? (
                        <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedKuliahId === note.id ? 'Markdown Disalin' : 'Salin Markdown'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveToJournal(note.title, note.markdownExport.slice(0, 600))}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                      style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                    >
                      <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Simpan ke Jurnal</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Fasa 2: Declarative WebMCP Local Semantic Vector Search (0 Bytes Keluar) */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Pustaka Ilmu Tempatan · Carian Vektor 0 Bytes Keluar
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Indeks tempatan ({localDocs.length} dokumen: Jurnal, Nota Kuliah, Kamus &amp; Pek Umrah) dengan borang WebMCP Deklaratif.
              </p>
            </div>

            <form
              onSubmit={handleLocalSearchSubmit}
              toolname="quranpulse_search_local_knowledge"
              tooldescription="Cari nota tadabbur, kuliah masjid, kamus tajwid Malaysia dan panduan umrah offline tanpa muat naik ke awan."
              toolautosubmit=""
              className="flex gap-2"
            >
              <input
                type="text"
                name="query"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                toolparamdescription="Kata kunci carian dalam Bahasa Melayu, Inggeris atau Arab (cth: jamak qasar, qalqalah, doa tawaf)."
                placeholder="Cari secara offline (cth: jamak qasar, qalqalah, doa tawaf)..."
                className="flex-1 min-w-0 min-h-[44px] rounded-xl px-3.5 text-sm outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Cari</span>
              </button>
            </form>

            {hasSearchedLocal && (
              <div className="space-y-2">
                {localHits.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                    Tiada padanan ditemui dalam pustaka tempatan. Cuba kata kunci seperti &ldquo;qalqalah&rdquo;, &ldquo;musafir&rdquo;, atau &ldquo;talbiyah&rdquo;.
                  </p>
                ) : (
                  localHits.map((hit) => (
                    <div
                      key={hit.doc.id}
                      className="rounded-xl p-3 space-y-1"
                      style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold" style={{ color: 'var(--qp-ink)' }}>
                          {hit.doc.title}
                        </span>
                        <span className="font-semibold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                          {Math.round(hit.score * 100)}% padanan
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                        {hit.doc.content.slice(0, 220)}
                      </p>
                      <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                        {hit.doc.category} {hit.doc.ref ? `· ${hit.doc.ref}` : ''} · 0 Bytes Keluar
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-VIEW 3: FASA 1 — GALLERY AGENT SKILLS, DECISION LAB & ASK IMAGE
         ═══════════════════════════════════════════════════════════════ */}
      {section === 'skills-lab' && (
        <div className="space-y-4">
          {/* Ustaz AI Modular Agent Skills */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                Kemahiran Ejen Ustaz AI (Agent Skills · {enabledAgentSkills.length}/{USTAZ_AGENT_SKILLS.length} aktif)
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Aktifkan kemahiran khusus Malaysia yang akan disuntik secara automatik dalam jawapan tab Chat Ustaz AI.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {USTAZ_AGENT_SKILLS.map((skill) => {
                const enabled = enabledAgentSkills.includes(skill.id)
                return (
                  <button
                    key={skill.id}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleAgentSkill(skill.id)}
                    className="rounded-xl p-3.5 text-left flex items-start justify-between gap-3 transition-colors qp-touch"
                    style={{
                      background: enabled ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                      border: `1px solid ${enabled ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                    }}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs sm:text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                        {skill.name}
                      </div>
                      <p className="text-xs leading-snug" style={{ color: 'var(--qp-ink-secondary)' }}>
                        {skill.description}
                      </p>
                    </div>
                    <span
                      className="text-xs font-bold shrink-0"
                      style={{ color: enabled ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)' }}
                    >
                      {enabled ? 'AKTIF' : 'OFF'}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Decision Lab: Single-Pass Iqra' / Tajwid Rubric */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                Decision Lab · Semakan Pantas Iqra’ &amp; Tajwid
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Penilaian rubrik satu laluan (0 token awan) untuk mengesan kelancaran bacaan dan makhraj huruf.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DECISION_LAB_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setExpectedRecitation(preset.expected)
                    setHeardRecitation(preset.heard)
                    setTajwidRuleFocus(preset.rule)
                  }}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink-secondary)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink-muted)' }}>
                  Sasaran Bacaan (Arab)
                </label>
                <input
                  type="text"
                  value={expectedRecitation}
                  onChange={(e) => setExpectedRecitation(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl px-3 text-base font-arabic outline-none"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                    direction: 'rtl',
                  }}
                  lang="ar"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink-muted)' }}>
                  Bacaan Dikesan
                </label>
                <input
                  type="text"
                  value={heardRecitation}
                  onChange={(e) => setHeardRecitation(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl px-3 text-base font-arabic outline-none"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                    direction: 'rtl',
                  }}
                  lang="ar"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink-muted)' }}>
                  Fokus Hukum Tajwid
                </label>
                <input
                  type="text"
                  value={tajwidRuleFocus}
                  onChange={(e) => setTajwidRuleFocus(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl px-3 text-sm outline-none"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                  }}
                />
              </div>
            </div>

            <div
              className="rounded-xl p-3.5 space-y-1.5"
              style={{
                background: decisionResult.pass ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                border: `1px solid ${decisionResult.pass ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ color: decisionResult.pass ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Keputusan:{' '}
                    {decisionResult.verdict === 'lancar'
                      ? 'Lancar (Lulus)'
                      : decisionResult.verdict === 'semak-makhraj'
                        ? 'Semak Makhraj'
                        : 'Perlu Ulang'}
                  </span>
                </span>
                <span className="tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                  Skor {decisionResult.score}% · {decisionResult.ruleChecked}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                {decisionResult.nextStepMs}
              </p>
            </div>
          </section>

          {/* Ask Image (Lensa Mushaf / Iqra' / Doa) */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Ask Image · Lensa Mushaf, Iqra’ &amp; Doa
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Muat naik gambar halaman Iqra’, poster doa, atau ayat Al-Quran untuk semakan pantas.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSmartSearch}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
                style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}
              >
                <span>Buka Carian Gambar Penuh</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Pilih Gambar Tempatan</span>
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImagePick}
              />
              {askImageName && (
                <span className="text-xs truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                  Fail: {askImageName}
                </span>
              )}
            </div>

            {askImagePreview && (
              <div className="space-y-2.5">
                <img
                  src={askImagePreview}
                  alt="Pratonton gambar mushaf atau doa yang dipilih"
                  className="max-h-52 w-full object-contain rounded-xl"
                  style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                />
                <input
                  type="text"
                  value={askImageQuestion}
                  onChange={(e) => setAskImageQuestion(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl px-3.5 text-sm outline-none"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    onAskUstaz(`[Lensa Gambar: ${askImageName || 'Mushaf'}] ${askImageQuestion}`)
                  }
                  className="min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                  style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-ink)', border: '1px solid var(--qp-accent-border)' }}
                >
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Hantar Soalan ke Ustaz AI</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-VIEW 4: FASA 2–3 — PRIVASI EDGE, UMRAH OFFLINE & CHROME WEBMCP
         ═══════════════════════════════════════════════════════════════ */}
      {section === 'offline-webmcp' && (
        <div className="space-y-4">
          {/* Mod Privasi Edge (0 Bytes Keluar) */}
          <section
            className="qp-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              borderColor: edgePrivacyOnly ? 'var(--qp-emerald-border)' : 'var(--qp-border)',
            }}
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                <span>Mod Privasi Edge (0 Bytes Keluar)</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                Apabila aktif, perbualan Chat Ustaz AI hanya diproses secara tempatan melalui LiteRT-LM / Chrome Prompt API / Pustaka Offline tanpa menghantar teks anda ke pelayan awan.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={edgePrivacyOnly}
              onClick={() => setEdgePrivacyOnly(!edgePrivacyOnly)}
              className="min-h-[44px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 qp-touch"
              style={{
                background: edgePrivacyOnly ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                color: edgePrivacyOnly ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${edgePrivacyOnly ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
              }}
            >
              {edgePrivacyOnly ? 'Aktif · 0 Bytes Keluar' : 'Mod Hibrid (Awan + Edge)'}
            </button>
          </section>

          {/* Fasa 3: Pek Offline Umrah & Haji */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
                  <WifiOff className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Pek Offline Umrah &amp; Musafir ({cachedUmrahPackIds.length}/{UMRAH_OFFLINE_PACKS.length} · {totalCachedKb} KB)</span>
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Tersedia tanpa internet dalam pesawat atau di Tanah Suci. Teks Al-Quran mematuhi Rasm Uthmani (tanpa transliterasi Rumi).
                </p>
              </div>
              <button
                type="button"
                onClick={cacheAllUmrahPacks}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold qp-touch"
                style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }}
              >
                Simpan Semua Offline
              </button>
            </div>

            <div className="space-y-2.5">
              {UMRAH_OFFLINE_PACKS.map((pack) => {
                const isCached = cachedUmrahPackIds.includes(pack.id)
                const isOpen = expandedPackId === pack.id
                return (
                  <div
                    key={pack.id}
                    className="rounded-xl p-3.5 space-y-2.5"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedPackId(isOpen ? null : pack.id)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-xs sm:text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                          {pack.title}
                        </div>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                          {pack.subtitle} · {pack.sizeKb} KB · {pack.entries.length} rujukan
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCachedUmrahPack(pack.id)}
                          className="min-h-[38px] px-3 rounded-lg text-xs font-semibold qp-touch"
                          style={{
                            background: isCached ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                            color: isCached ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                            border: `1px solid ${isCached ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                          }}
                        >
                          {isCached ? 'Tersimpan' : 'Simpan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedPackId(isOpen ? null : pack.id)}
                          aria-label={`Buka kandungan ${pack.title}`}
                          className="min-h-[38px] min-w-[38px] rounded-lg inline-flex items-center justify-center"
                          style={{ color: 'var(--qp-ink-muted)' }}
                        >
                          {isOpen ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="space-y-2.5 pt-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
                        {pack.entries.map((entry, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg p-3 space-y-1.5"
                            style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                              <span className="font-bold" style={{ color: 'var(--qp-gold)' }}>
                                {entry.title}
                              </span>
                              {entry.reference && (
                                <span className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                                  {entry.reference}
                                </span>
                              )}
                            </div>
                            {entry.arabic && (
                              <p
                                className="font-arabic text-xl text-right leading-[2.2]"
                                style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                                lang="ar"
                              >
                                {entry.arabic}
                              </p>
                            )}
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                              {entry.malay}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* Hardware Edge Capabilities & LiteRT-LM Bridge Readout */}
          {capabilities && liteRtStatus && (
            <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Keupayaan Peranti &amp; Jambatan LiteRT-LM
                </h3>
              </div>
              <div className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Enjin aktif: <strong style={{ color: 'var(--qp-ink)' }}>{liteRtStatus.runtimeName}</strong> ·{' '}
                <span>{liteRtStatus.modeLabel}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { label: 'WebGPU', ok: capabilities.webGpu },
                  { label: 'WebAssembly', ok: capabilities.webAssembly },
                  { label: 'Chrome Prompt API', ok: capabilities.chromePromptApi },
                  { label: 'LiteRT-LM Natif', ok: capabilities.liteRtNative },
                  { label: 'WebMCP Pelayar', ok: capabilities.webMcp !== 'unavailable' },
                  { label: 'SpeechRecognition', ok: capabilities.speechRecognition },
                  { label: 'IndexedDB', ok: capabilities.indexedDb },
                  { label: 'Status Talian', ok: capabilities.online },
                ].map((cap) => (
                  <div
                    key={cap.label}
                    className="rounded-xl p-2.5"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                      {cap.label}
                    </div>
                    <div
                      className="text-xs font-bold mt-0.5"
                      style={{ color: cap.ok ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)' }}
                    >
                      {cap.ok ? 'Disokong' : 'Sandaran JS'}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chrome WebMCP Tool Inspector & Live Runner */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-ink)' }}>
                  <Terminal className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Chrome WebMCP · Pemeriksa &amp; Ujian Langsung ({webMcpTools.length} Tool)</span>
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Permukaan pelayar: <strong style={{ color: 'var(--qp-ink)' }}>{webMcpStatus.surface}</strong> · Didaftarkan secara automatik pada pelayar yang menyokong WebMCP (Chrome 149+ Origin Trial / flag).
                  {webMcpStatus.lastEvent ? ` · Acara terakhir: ${webMcpStatus.lastEvent}` : ''}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {webMcpTools.map((tool) => {
                const output = toolOutputs[tool.name]
                const isRunning = runningToolName === tool.name
                return (
                  <div
                    key={tool.name}
                    className="rounded-xl p-3.5 space-y-2"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-bold font-mono break-all" style={{ color: 'var(--qp-gold)' }}>
                          {tool.name}
                        </div>
                        <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--qp-ink-secondary)' }}>
                          {tool.description}
                        </p>
                        <div className="text-[11px] mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                          {tool.annotations?.readOnlyHint ? 'Read-Only' : 'Tindakan Aplikasi'}
                          {tool.annotations?.consequentialHint ? ' · Berimpak' : ''}
                          {' · Parameter: '}
                          {Object.keys(tool.inputSchema.properties).join(', ') || 'Tiada'}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => void handleRunWebMcpTool(tool.name)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 qp-touch"
                        style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isRunning ? 'Menjalan...' : 'Uji Tool'}</span>
                      </button>
                    </div>

                    {output && (
                      <pre
                        className="rounded-lg p-3 text-[11px] font-mono overflow-x-auto leading-relaxed"
                        style={{
                          background: 'var(--qp-canvas)',
                          color: 'var(--qp-emerald)',
                          border: '1px solid var(--qp-border)',
                        }}
                      >
                        {output}
                      </pre>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
