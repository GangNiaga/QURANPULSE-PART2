import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildQuranPulseWebMcpTools,
  getBrowserModelContext,
  registerQuranPulseWebMcp,
  type BrowserModelContextLike,
  type WebMcpToolDefinition,
} from './webmcp'
import { DEFAULT_ISLAMIC_VOCABULARY, buildDefaultLocalKnowledgeDocs } from './edge-ai'

function createMockRuntimeContext() {
  const navigated: string[] = []
  const savedNotes: Array<{ verseRef: string; note: string }> = []
  const docs = buildDefaultLocalKnowledgeDocs([], [], DEFAULT_ISLAMIC_VOCABULARY)

  return {
    navigated,
    savedNotes,
    ctx: {
      navigateTab: (tab: 'home' | 'quran' | 'ustaz-ai' | 'ibadah' | 'iqra') => {
        navigated.push(tab)
      },
      getLocalDocs: () => docs,
      getCustomVocab: () => DEFAULT_ISLAMIC_VOCABULARY,
      getPrayerSnapshot: () => ({
        zone: 'WPKL01',
        khatamPagesRead: 12,
        khatamTargetDays: 30,
        streak: 7,
        cachedTimes: { fajr: '05:55', dhuhr: '13:15', asr: '16:35', maghrib: '19:15', isha: '20:28' },
      }),
      saveTadabburNote: (verseRef: string, note: string) => {
        savedNotes.push({ verseRef, note })
      },
    },
  }
}

test('buildQuranPulseWebMcpTools exposes 7 schema-valid tools and executes them accurately', async () => {
  const { ctx, navigated, savedNotes } = createMockRuntimeContext()
  const tools = buildQuranPulseWebMcpTools(ctx)

  assert.equal(tools.length, 7)
  for (const tool of tools) {
    assert.ok(tool.name.startsWith('quranpulse_'))
    assert.equal(tool.inputSchema.type, 'object')
    assert.equal(typeof tool.execute, 'function')
  }

  const navTool = tools.find((t) => t.name === 'quranpulse_navigate_tab')!
  const navRes = (await navTool.execute({ tab: 'iqra' })) as { ok: boolean; navigatedTo: string }
  assert.equal(navRes.ok, true)
  assert.equal(navRes.navigatedTo, 'iqra')
  assert.deepEqual(navigated, ['iqra'])

  const fidyahTool = tools.find((t) => t.name === 'quranpulse_calculate_fidyah_wakaf')!
  const fidyahRes = (await fidyahTool.execute({
    daysMissed: 5,
    yearsDelayed: 2,
    stateId: 'wp-maiwp',
    wakafMushafCopies: 3,
  })) as { ok: boolean; fidyahTotalRm: number; wakafTotalRm: number }
  assert.equal(fidyahRes.ok, true)
  assert.ok(fidyahRes.fidyahTotalRm > 0)
  assert.equal(fidyahRes.wakafTotalRm, 60)

  const saveTool = tools.find((t) => t.name === 'quranpulse_save_tadabbur_note')!
  const saveRes = (await saveTool.execute({
    verseRef: 'Al-Insyirah: 5-6',
    note: 'Setiap kesukaran disertai kemudahan.',
  })) as { ok: boolean; saved: boolean }
  assert.equal(saveRes.ok, true)
  assert.equal(savedNotes.length, 1)

  const searchTool = tools.find((t) => t.name === 'quranpulse_search_local_knowledge')!
  const searchRes = (await searchTool.execute({ query: 'talbiyah umrah' })) as {
    ok: boolean
    bytesSentOut: number
    count: number
  }
  assert.equal(searchRes.ok, true)
  assert.equal(searchRes.bytesSentOut, 0)
  assert.ok(searchRes.count >= 1)
})

test('registerQuranPulseWebMcp detects document.modelContext, registers tools with AbortSignal, and cleans up cleanly', async () => {
  const { ctx } = createMockRuntimeContext()
  const tools = buildQuranPulseWebMcpTools(ctx)

  const registered: WebMcpToolDefinition[] = []
  const signals: Array<AbortSignal | undefined> = []
  const activatedEvents: string[] = []
  const listenerBox: { activated: ((e: { toolName?: string }) => void) | null } = {
    activated: null,
  }

  const mockModelContext: BrowserModelContextLike = {
    registerTool: (tool, opts) => {
      registered.push(tool)
      signals.push(opts?.signal)
    },
    addEventListener: (type, listener) => {
      if (type === 'toolactivated') listenerBox.activated = listener
    },
    removeEventListener: (type) => {
      if (type === 'toolactivated') listenerBox.activated = null
    },
  }

  const detected = getBrowserModelContext({ modelContext: mockModelContext }, {})
  assert.equal(detected?.surface, 'document')

  const handle = await registerQuranPulseWebMcp(tools, {
    targetDoc: { modelContext: mockModelContext },
    targetNav: {},
    onToolActivated: (name) => activatedEvents.push(name),
  })

  assert.equal(handle.registered, true)
  assert.equal(handle.surface, 'document')
  assert.equal(registered.length, 7)
  assert.equal(signals[0]?.aborted, false)

  listenerBox.activated?.({ toolName: 'quranpulse_check_prayer_zone' })
  assert.deepEqual(activatedEvents, ['quranpulse_check_prayer_zone'])

  handle.unregister()
  assert.equal(signals[0]?.aborted, true)
  assert.equal(listenerBox.activated, null)
})

test('registerQuranPulseWebMcp falls back gracefully when WebMCP is unavailable', async () => {
  const { ctx } = createMockRuntimeContext()
  const tools = buildQuranPulseWebMcpTools(ctx)
  const handle = await registerQuranPulseWebMcp(tools, { targetDoc: {}, targetNav: {} })
  assert.equal(handle.registered, false)
  assert.equal(handle.surface, 'unavailable')
  assert.equal(handle.toolNames.length, 7)
})
