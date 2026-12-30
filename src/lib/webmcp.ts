// Official Chrome WebMCP (Web Model Context Protocol) Integration for QuranPulse
// Spec reference: https://developer.chrome.com/docs/ai/webmcp (Imperative + Declarative APIs)
// Supports both W3C current `document.modelContext` and early origin-trial `navigator.modelContext`.

import {
  polishVoiceTranscript,
  searchLocalKnowledge,
  evaluateIqraDecision,
  type EloquentTextStyle,
  type LocalKnowledgeDoc,
  type IslamicVocabTerm,
} from './edge-ai'
import { calculateFidyah, calculateWakafTotal, FIDYAH_RATES_MY } from './wakaf-data'
import { IQRA_BOOK_THEMES } from './iqra-book-data'

export interface WebMcpToolAnnotations {
  readOnlyHint?: boolean
  consequentialHint?: boolean
  untrustedContentHint?: boolean
  debugging?: boolean
}

export interface WebMcpJsonSchema {
  type: 'object'
  properties: Record<string, Record<string, unknown>>
  required?: string[]
}

export interface WebMcpToolDefinition {
  name: string
  title?: string
  description: string
  inputSchema: WebMcpJsonSchema
  annotations?: WebMcpToolAnnotations
  execute: (
    input: Record<string, unknown>,
    signal?: AbortSignal
  ) => Promise<unknown> | unknown
}

export interface BrowserModelContextLike {
  registerTool: (
    tool: WebMcpToolDefinition,
    options?: { signal?: AbortSignal }
  ) => Promise<void> | void
  unregisterTool?: (name: string) => Promise<void> | void
  addEventListener?: (
    type: 'toolactivated' | 'toolcancel',
    listener: (event: { toolName?: string }) => void
  ) => void
  removeEventListener?: (
    type: 'toolactivated' | 'toolcancel',
    listener: (event: { toolName?: string }) => void
  ) => void
}

export interface QuranPulseWebMcpRuntimeContext {
  navigateTab: (tab: 'home' | 'quran' | 'ustaz-ai' | 'ibadah' | 'iqra') => void
  getLocalDocs: () => LocalKnowledgeDoc[]
  getCustomVocab: () => IslamicVocabTerm[]
  getPrayerSnapshot: () => {
    zone: string
    khatamPagesRead: number
    khatamTargetDays: number
    streak: number
    cachedTimes?: {
      fajr?: string
      dhuhr?: string
      asr?: string
      maghrib?: string
      isha?: string
    } | null
  }
  saveTadabburNote: (verseRef: string, note: string) => void
}

export function getBrowserModelContext(
  targetDoc?: unknown,
  targetNav?: unknown
): { api: BrowserModelContextLike; surface: 'document' | 'navigator' } | null {
  const docObj = (targetDoc ?? (typeof document !== 'undefined' ? document : null)) as
    | { modelContext?: BrowserModelContextLike }
    | null
  if (docObj?.modelContext && typeof docObj.modelContext.registerTool === 'function') {
    return { api: docObj.modelContext, surface: 'document' }
  }

  const navObj = (targetNav ?? (typeof navigator !== 'undefined' ? navigator : null)) as
    | { modelContext?: BrowserModelContextLike }
    | null
  if (navObj?.modelContext && typeof navObj.modelContext.registerTool === 'function') {
    return { api: navObj.modelContext, surface: 'navigator' }
  }

  return null
}

export function buildQuranPulseWebMcpTools(
  ctx: QuranPulseWebMcpRuntimeContext
): WebMcpToolDefinition[] {
  return [
    {
      name: 'quranpulse_navigate_tab',
      title: 'Navigasi Tab QuranPulse',
      description:
        'Navigate the visible QuranPulse interface to a primary tab: home, quran, ustaz-ai, ibadah, or iqra.',
      inputSchema: {
        type: 'object',
        properties: {
          tab: {
            type: 'string',
            enum: ['home', 'quran', 'ustaz-ai', 'ibadah', 'iqra'],
            description: 'Target tab identifier to display in QuranPulse.',
          },
        },
        required: ['tab'],
      },
      annotations: {
        readOnlyHint: false,
        consequentialHint: false,
      },
      execute: async (input) => {
        const tab = String(input.tab || '')
        const allowed = ['home', 'quran', 'ustaz-ai', 'ibadah', 'iqra'] as const
        if (!allowed.includes(tab as (typeof allowed)[number])) {
          return { ok: false, error: `Tab tidak sah: ${tab}` }
        }
        ctx.navigateTab(tab as (typeof allowed)[number])
        return { ok: true, navigatedTo: tab }
      },
    },
    {
      name: 'quranpulse_search_local_knowledge',
      title: 'Carian Pustaka Tempatan (0 Bytes)',
      description:
        'Search local on-device QuranPulse knowledge (Tadabbur notes, Kuliah notes, Malaysian Islamic glossary, and offline Umrah/Musafir guides) with zero cloud upload.',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Natural language query in Bahasa Melayu, English, or Arabic.',
          },
          topK: {
            type: 'number',
            description: 'Maximum results to return (1-10, default 5).',
          },
        },
        required: ['query'],
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
      },
      execute: async (input) => {
        const query = String(input.query || '').trim()
        const topK = Math.min(10, Math.max(1, Number(input.topK) || 5))
        if (!query) {
          return { ok: false, error: 'Sila masukkan kata kunci carian.' }
        }
        const hits = searchLocalKnowledge(query, ctx.getLocalDocs(), topK)
        return {
          ok: true,
          bytesSentOut: 0,
          count: hits.length,
          results: hits.map((h) => ({
            id: h.doc.id,
            title: h.doc.title,
            category: h.doc.category,
            ref: h.doc.ref || null,
            score: h.score,
            excerpt: h.doc.content.slice(0, 220),
          })),
        }
      },
    },
    {
      name: 'quranpulse_polish_tadabbur',
      title: 'Rapikan Teks Tadabbur (Eloquent Edge)',
      description:
        'Clean spoken Malay/Islamic transcript by removing speech fillers, normalizing Malaysian Islamic terminology, and formatting into tadabbur, kuliah, doa, or whatsapp style.',
      inputSchema: {
        type: 'object',
        properties: {
          rawText: {
            type: 'string',
            description: 'Raw spoken transcript text to polish.',
          },
          style: {
            type: 'string',
            enum: ['tadabbur', 'kuliah', 'doa', 'whatsapp'],
            description: 'Target writing style.',
          },
        },
        required: ['rawText'],
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
      },
      execute: async (input) => {
        const rawText = String(input.rawText || '').trim()
        const styleInput = String(input.style || 'tadabbur') as EloquentTextStyle
        const validStyles: EloquentTextStyle[] = ['tadabbur', 'kuliah', 'doa', 'whatsapp']
        const style = validStyles.includes(styleInput) ? styleInput : 'tadabbur'
        const res = polishVoiceTranscript(rawText, {
          style,
          customVocab: ctx.getCustomVocab(),
        })
        return { ok: true, bytesSentOut: 0, ...res }
      },
    },
    {
      name: 'quranpulse_calculate_fidyah_wakaf',
      title: 'Kira Fidyah & Wakaf Malaysia',
      description:
        'Calculate official Malaysian Fidyah (MAIWP/Selangor state rates) and Wakaf Mushaf total in MYR.',
      inputSchema: {
        type: 'object',
        properties: {
          daysMissed: {
            type: 'number',
            description: 'Number of missed fasting days (0-365).',
          },
          yearsDelayed: {
            type: 'number',
            description: 'Number of Ramadhan cycles delayed (1-20).',
          },
          stateId: {
            type: 'string',
            enum: FIDYAH_RATES_MY.map((r) => r.id),
            description: 'Malaysian state fidyah rate identifier (e.g. maiwp-standard, selangor-import).',
          },
          wakafMushafCopies: {
            type: 'number',
            description: 'Optional number of Wakaf Mushaf copies at RM20 each.',
          },
        },
        required: ['daysMissed'],
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
      },
      execute: async (input) => {
        const daysMissed = Math.max(0, Math.min(365, Number(input.daysMissed) || 0))
        const yearsDelayed = Math.max(1, Math.min(20, Number(input.yearsDelayed) || 1))
        const stateRate =
          FIDYAH_RATES_MY.find((r) => r.id === String(input.stateId || 'maiwp-standard')) ??
          FIDYAH_RATES_MY[0]
        const fidyah = calculateFidyah(daysMissed, stateRate.ratePerDayRm, yearsDelayed, false)
        const wakafCopies = Math.max(0, Math.min(1000, Number(input.wakafMushafCopies) || 0))
        const wakafTotalRm = wakafCopies > 0 ? calculateWakafTotal(20, wakafCopies) : 0

        return {
          ok: true,
          state: stateRate.label,
          authority: stateRate.authority,
          ratePerDayRm: stateRate.ratePerDayRm,
          fidyahTotalRm: fidyah.totalRm,
          effectiveMultiplier: fidyah.multiplier,
          wakafCopies,
          wakafTotalRm,
        }
      },
    },
    {
      name: 'quranpulse_check_prayer_zone',
      title: 'Semak Zon Solat & Khatam',
      description:
        'Return the active Malaysian JAKIM e-Solat zone, cached prayer times, daily streak, and Khatam Al-Quran progress.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
      },
      execute: async () => {
        const snap = ctx.getPrayerSnapshot()
        return {
          ok: true,
          ...snap,
          khatamTotalPages: 604,
        }
      },
    },
    {
      name: 'quranpulse_save_tadabbur_note',
      title: 'Simpan Nota ke Jurnal Tadabbur',
      description:
        'Save a polished reflection or lecture takeaway into the user’s local/synced Tadabbur Journal.',
      inputSchema: {
        type: 'object',
        properties: {
          verseRef: {
            type: 'string',
            description: 'Quran Surah/Ayat reference or lecture title (max 120 chars).',
          },
          note: {
            type: 'string',
            description: 'Tadabbur reflection content (max 2000 chars).',
          },
        },
        required: ['note'],
      },
      annotations: {
        readOnlyHint: false,
        consequentialHint: true,
        untrustedContentHint: true,
      },
      execute: async (input) => {
        const note = String(input.note || '').trim().slice(0, 2000)
        const verseRef = String(input.verseRef || '').trim().slice(0, 120)
        if (!note) {
          return { ok: false, error: 'Catatan tadabbur tidak boleh kosong.' }
        }
        ctx.saveTadabburNote(verseRef, note)
        return { ok: true, saved: true, verseRef: verseRef || 'Tadabbur Umum', length: note.length }
      },
    },
    {
      name: 'quranpulse_evaluate_iqra_rubric',
      title: 'Nilai Pantas Bacaan Iqra’ (Decision Lab)',
      description:
        'Evaluate an Iqra’ or Tajwid drill attempt in a single zero-token rubric pass and return score, verdict, and Malaysian guidance.',
      inputSchema: {
        type: 'object',
        properties: {
          expected: {
            type: 'string',
            description: 'Expected Arabic or syllable target text.',
          },
          heard: {
            type: 'string',
            description: 'Transcribed or attempted recitation text.',
          },
          tajwidRule: {
            type: 'string',
            description: 'Optional Tajwid rule focus (e.g. Qalqalah Kubra, Fathah Asas).',
          },
        },
        required: ['expected', 'heard'],
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
      },
      execute: async (input) => {
        const result = evaluateIqraDecision({
          expected: String(input.expected || ''),
          heard: String(input.heard || ''),
          tajwidRule: input.tajwidRule ? String(input.tajwidRule) : undefined,
        })
        return {
          ok: true,
          booksAvailable: IQRA_BOOK_THEMES.length,
          ...result,
        }
      },
    },
  ]
}

export interface WebMcpRegistrationHandle {
  registered: boolean
  surface: 'document' | 'navigator' | 'unavailable'
  toolNames: string[]
  unregister: () => void
}

/**
 * Registers all QuranPulse WebMCP tools with the browser's native ModelContext API
 * using AbortSignal lifecycle management (Chrome 149+ / 153+ spec).
 * Degrades cleanly on browsers without WebMCP while still exposing tools for in-app testing.
 */
export async function registerQuranPulseWebMcp(
  tools: WebMcpToolDefinition[],
  options: {
    targetDoc?: unknown
    targetNav?: unknown
    onToolActivated?: (toolName: string) => void
    onToolCancel?: (toolName: string) => void
  } = {}
): Promise<WebMcpRegistrationHandle> {
  const detected = getBrowserModelContext(options.targetDoc, options.targetNav)
  if (!detected) {
    return {
      registered: false,
      surface: 'unavailable',
      toolNames: tools.map((t) => t.name),
      unregister: () => {},
    }
  }

  const controller = new AbortController()
  const registeredNames: string[] = []

  const onActivated = (ev: { toolName?: string }) => {
    if (ev?.toolName) options.onToolActivated?.(ev.toolName)
  }
  const onCancel = (ev: { toolName?: string }) => {
    if (ev?.toolName) options.onToolCancel?.(ev.toolName)
  }

  detected.api.addEventListener?.('toolactivated', onActivated)
  detected.api.addEventListener?.('toolcancel', onCancel)

  for (const tool of tools) {
    try {
      await detected.api.registerTool(tool, { signal: controller.signal })
      registeredNames.push(tool.name)
    } catch {
      // Skip duplicate or rejected tool registration gracefully
    }
  }

  return {
    registered: registeredNames.length > 0,
    surface: detected.surface,
    toolNames: registeredNames,
    unregister: () => {
      controller.abort()
      detected.api.removeEventListener?.('toolactivated', onActivated)
      detected.api.removeEventListener?.('toolcancel', onCancel)
      if (detected.api.unregisterTool) {
        for (const name of registeredNames) {
          try {
            void detected.api.unregisterTool(name)
          } catch {
            // Already unregistered via AbortSignal
          }
        }
      }
    },
  }
}
