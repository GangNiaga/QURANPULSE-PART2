'use client'

import { useEffect } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { buildDefaultLocalKnowledgeDocs } from '@/lib/edge-ai'
import {
  buildQuranPulseWebMcpTools,
  registerQuranPulseWebMcp,
  type WebMcpRegistrationHandle,
} from '@/lib/webmcp'

function getMalaysiaDateLabel(): string {
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

/**
 * Global Chrome WebMCP Bridge mounted once in AppShell.
 * Automatically registers all 7 QuranPulse Model Context Protocol tools with
 * `document.modelContext` (or `navigator.modelContext`) when supported by the browser,
 * and cleans up cleanly via AbortSignal on unmount.
 */
export function WebMcpBridge() {
  useEffect(() => {
    let active = true
    let handle: WebMcpRegistrationHandle | null = null

    // Inject Chrome WebMCP declarative pseudo-class styles at runtime so static CSS bundlers stay warning-free
    const styleId = 'qp-webmcp-declarative-styles'
    let injectedStyle: HTMLStyleElement | null = null
    if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
      injectedStyle = document.createElement('style')
      injectedStyle.id = styleId
      injectedStyle.textContent = [
        'form:tool-form-active { outline: 2px solid var(--qp-gold-solid); outline-offset: 3px; box-shadow: 0 0 0 4px var(--qp-gold-bg); }',
        'button:tool-submit-active, input[type="submit"]:tool-submit-active { outline: 2px solid var(--qp-emerald); outline-offset: 2px; }',
      ].join('\n')
      document.head.appendChild(injectedStyle)
    }

    const tools = buildQuranPulseWebMcpTools({
      navigateTab: (tab) => {
        useQuranPulseStore.getState().setActiveTab(tab)
      },
      getLocalDocs: () => {
        const s = useQuranPulseStore.getState()
        return buildDefaultLocalKnowledgeDocs(
          s.tadabburJournal,
          s.kuliahNotes,
          s.customIslamicVocab
        )
      },
      getCustomVocab: () => useQuranPulseStore.getState().customIslamicVocab,
      getPrayerSnapshot: () => {
        const s = useQuranPulseStore.getState()
        return {
          zone: s.selectedZone,
          khatamPagesRead: s.khatamPages.length,
          khatamTargetDays: s.khatamTargetDays,
          streak: s.streak,
          cachedTimes: s.cachedPrayerTimes?.data ?? null,
        }
      },
      saveTadabburNote: (verseRef, note) => {
        const s = useQuranPulseStore.getState()
        s.addJournalEntry({
          date: getMalaysiaDateLabel(),
          verseRef: verseRef || undefined,
          note,
        })
        s.addXp(10)
      },
    })

    void registerQuranPulseWebMcp(tools, {
      onToolActivated: (toolName) => {
        if (!active) return
        const prev = useQuranPulseStore.getState().webMcpStatus
        useQuranPulseStore.getState().setWebMcpStatus({
          ...prev,
          lastEvent: `Aktif: ${toolName}`,
        })
      },
      onToolCancel: (toolName) => {
        if (!active) return
        const prev = useQuranPulseStore.getState().webMcpStatus
        useQuranPulseStore.getState().setWebMcpStatus({
          ...prev,
          lastEvent: `Dibatalkan: ${toolName}`,
        })
      },
    }).then((res) => {
      if (!active) {
        res.unregister()
        return
      }
      handle = res
      useQuranPulseStore.getState().setWebMcpStatus({
        surface: res.surface,
        registeredCount: res.registered ? res.toolNames.length : 0,
        lastEvent: null,
      })
    })

    return () => {
      active = false
      handle?.unregister()
      injectedStyle?.remove()
    }
  }, [])

  return null
}
