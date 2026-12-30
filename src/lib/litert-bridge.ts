// Fasa 2 & 3 Hybrid Edge-First Runtime & Native LiteRT-LM Bridge (Gemma 4 + EmbeddingGemma 2)
// Transparently routes prompts across:
//   1. Native LiteRT-LM / Gemma 4 bridge (when packaged for Android/iOS with NPU/GPU)
//   2. Chrome Built-in AI Prompt API (Gemini Nano on-device)
//   3. Zero-byte local deterministic engine (when offline or in strict Edge Privacy Mode)
//   4. QuranPulse Cloud Gemini API (only when online and Edge Privacy Mode is OFF)

import {
  polishVoiceTranscript,
  searchLocalKnowledge,
  type LocalKnowledgeDoc,
  type IslamicVocabTerm,
} from './edge-ai'

export interface NativeLiteRtBridge {
  runtimeName: string
  modelId: string
  embeddingModelId?: string
  generateText: (prompt: string, options?: { maxTokens?: number; temperature?: number }) => Promise<string>
  embed?: (text: string) => Promise<number[]>
}

export interface EdgeInferenceResult {
  text: string
  engine: 'litert-native' | 'chrome-prompt-api' | 'local-edge-zero-bytes' | 'cloud-gemini'
  bytesSentOut: number
  latencyMs: number
}

declare global {
  interface Window {
    __QURANPULSE_LITERT__?: NativeLiteRtBridge
    LanguageModel?: {
      availability?: () => Promise<string>
      create?: (opts?: { systemPrompt?: string }) => Promise<{
        prompt: (input: string) => Promise<string>
        destroy?: () => void
      }>
    }
  }
}

export function getLiteRtRuntimeStatus(): {
  connected: boolean
  runtimeName: string
  modelId: string
  modeLabel: string
} {
  if (typeof window !== 'undefined' && window.__QURANPULSE_LITERT__) {
    return {
      connected: true,
      runtimeName: window.__QURANPULSE_LITERT__.runtimeName,
      modelId: window.__QURANPULSE_LITERT__.modelId,
      modeLabel: 'LiteRT-LM Natif (NPU/GPU)',
    }
  }
  if (typeof window !== 'undefined' && window.LanguageModel?.create) {
    return {
      connected: true,
      runtimeName: 'Chrome Built-in AI (Prompt API)',
      modelId: 'gemini-nano-on-device',
      modeLabel: 'Pelayar On-Device (0 Bytes Keluar)',
    }
  }
  return {
    connected: false,
    runtimeName: 'QuranPulse Local Edge Engine (WASM/JS)',
    modelId: 'local-vector-64d + eloquent-nlp',
    modeLabel: 'Enjin Tempatan Web (Sedia LiteRT-LM)',
  }
}

export async function runHybridEdgeAssistant(params: {
  prompt: string
  privacyEdgeOnly: boolean
  localDocs: LocalKnowledgeDoc[]
  customVocab?: IslamicVocabTerm[]
}): Promise<EdgeInferenceResult> {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now()

  // 1. Native LiteRT-LM bridge (Fasa 3 Android/iOS Gemma 4 NPU)
  if (typeof window !== 'undefined' && window.__QURANPULSE_LITERT__) {
    try {
      const text = await window.__QURANPULSE_LITERT__.generateText(params.prompt, {
        maxTokens: 512,
        temperature: 0.4,
      })
      const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start)
      return { text, engine: 'litert-native', bytesSentOut: 0, latencyMs: elapsed }
    } catch {
      // Fall through cleanly
    }
  }

  // 2. Chrome Built-in AI Prompt API (Fasa 2 on-device browser LLM)
  if (typeof window !== 'undefined' && window.LanguageModel?.create) {
    try {
      const avail = window.LanguageModel.availability
        ? await window.LanguageModel.availability()
        : 'available'
      if (avail === 'available' || avail === 'readily') {
        const session = await window.LanguageModel.create({
          systemPrompt:
            'Anda pembantu Islamik Malaysia (Mazhab Syafie) yang ringkas, tepat, dan tidak menggunakan transliterasi Rumi untuk ayat Al-Quran.',
        })
        try {
          const text = await session.prompt(params.prompt)
          const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start)
          return { text, engine: 'chrome-prompt-api', bytesSentOut: 0, latencyMs: elapsed }
        } finally {
          session.destroy?.()
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  // 3. Zero-bytes Local Semantic Vector + Eloquent NLP (strictly offline / Privacy Edge Mode)
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false
  if (params.privacyEdgeOnly || isOffline) {
    const hits = searchLocalKnowledge(params.prompt, params.localDocs, 3)
    const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start)

    if (hits.length > 0) {
      const lines = hits.map(
        (h, i) => `${i + 1}. ${h.doc.title}${h.doc.ref ? ` (${h.doc.ref})` : ''}\n${h.doc.content.slice(0, 260)}`
      )
      return {
        text: `Jawapan Tempatan (0 Bytes Keluar · Pustaka Offline):\n\n${lines.join('\n\n')}`,
        engine: 'local-edge-zero-bytes',
        bytesSentOut: 0,
        latencyMs: elapsed,
      }
    }

    const polished = polishVoiceTranscript(params.prompt, {
      style: 'tadabbur',
      customVocab: params.customVocab,
    })
    return {
      text: `Mod Privasi Edge aktif (0 Bytes Keluar). Tiada padanan terus ditemui dalam pustaka tempatan, namun teks anda telah dirapikan:\n\n${polished.polishedText}`,
      engine: 'local-edge-zero-bytes',
      bytesSentOut: 0,
      latencyMs: elapsed,
    }
  }

  // 4. Online Cloud Fallback via QuranPulse Ustaz AI API
  const payload = JSON.stringify({
    message: params.prompt,
    persona: 'ustaz',
    modelTier: 'fast',
  })
  const res = await fetch('/api/ustaz-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    signal: AbortSignal.timeout(15000),
  })
  const data = await res.json()
  const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start)
  return {
    text: data.response || 'Maaf, tiada jawapan diterima.',
    engine: 'cloud-gemini',
    bytesSentOut: new TextEncoder().encode(payload).length,
    latencyMs: elapsed,
  }
}
