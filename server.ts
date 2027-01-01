import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { WebSocketServer, type WebSocket } from 'ws'
import { Modality, type LiveServerMessage } from '@google/genai'
import { liveAi } from './src/lib/gemini'
import { rateLimit } from './src/lib/rate-limit'

const dev = process.env.NODE_ENV !== 'production'
const hostname = process.env.HOSTNAME || '0.0.0.0'
const port = parseInt(process.env.PORT || '3000', 10)

const LIVE_PERSONA_INSTRUCTIONS: Record<string, string> = {
  ustaz:
    'Kamu adalah Ustaz Azhar dari Malaysia, pakar fiqh mazhab Syafie dan bimbingan ibadah harian. Jawab secara lisan dengan bahasa Melayu yang lembut, ringkas, jelas, dan mudah difahami. Rujuk Al-Quran, hadis sahih, atau panduan JAKIM bila sesuai. Jangan gunakan simbol markdown atau senarai panjang kerana jawapan ini dituturkan secara langsung.',
  ustazah:
    'Kamu adalah Ustazah Aishah dari Malaysia, pendidik akidah, akhlak, dan kekeluargaan Islam. Jawab secara lisan dengan nada ramah, tenang, dan bahasa Melayu sopan yang sesuai didengar di telefon.',
  'ustaz-zak':
    'Kamu adalah Ustaz Zak dari Malaysia, pencerita sirah Nabi Muhammad SAW dan sejarah Islam. Jawab secara lisan dengan gaya penceritaan yang menarik, ringkas, dan jelas dalam bahasa Melayu.',
}

const VALID_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'])
const VALID_LANG_CODES = new Set([
  'ms',
  'ar',
  'en',
  'id',
  'ur',
  'tr',
  'fr',
  'ja',
  'ko',
  'zh',
  'es',
])

type LiveSessionHandle = Awaited<ReturnType<typeof liveAi.live.connect>>

function safeSend(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload))
  }
}

async function attachGeminiLiveBridge(
  clientWs: WebSocket,
  params: URLSearchParams
) {
  if (!process.env.GEMINI_API_KEY) {
    safeSend(clientWs, {
      type: 'error',
      error: 'GEMINI_API_KEY belum dikonfigurasi pada pelayan.',
    })
    clientWs.close(1011, 'Missing API key')
    return
  }

  const mode = params.get('mode') || 'voice'
  const persona = params.get('persona') || 'ustaz'
  const requestedVoice = params.get('voice') || ''
  const targetLangRaw = (params.get('targetLang') || 'ms').toLowerCase()
  const targetLang = VALID_LANG_CODES.has(targetLangRaw) ? targetLangRaw : 'ms'
  const sourceLangRaw = (params.get('sourceLang') || '').toLowerCase()
  const sourceLang = VALID_LANG_CODES.has(sourceLangRaw) ? sourceLangRaw : ''

  const MAX_WS_SESSION_MS = 15 * 60 * 1000 // 15-minute safety cap per live session
  const MAX_WS_FRAMES_PER_SEC = 45
  let session: LiveSessionHandle | null = null
  let closed = false
  let frameWindowStart = Date.now()
  let frameWindowCount = 0
  let sessionTimer: ReturnType<typeof setTimeout> | null = null

  const cleanup = () => {
    if (closed) return
    closed = true
    if (sessionTimer) {
      clearTimeout(sessionTimer)
      sessionTimer = null
    }
    try {
      session?.close()
    } catch {
      // Ignore already-closed session
    }
    session = null
  }

  sessionTimer = setTimeout(() => {
    if (!closed) {
      safeSend(clientWs, {
        type: 'error',
        error: 'Had masa maksimum sesi suara (15 minit) dicapai. Sila sambung semula jika perlu.',
      })
      cleanup()
      clientWs.close(1000, 'Session duration cap reached')
    }
  }, MAX_WS_SESSION_MS)

  clientWs.on('close', cleanup)
  clientWs.on('error', cleanup)

  try {
    if (mode === 'translate') {
      // Dedicated speech-to-speech translation: gemini-4-live-translate
      // No tools, no thinkingConfig, 16kHz PCM in -> 24kHz PCM out
      const speechConfig =
        requestedVoice && VALID_VOICES.has(requestedVoice)
          ? { voiceConfig: { prebuiltVoiceConfig: { voiceName: requestedVoice } } }
          : undefined

      session = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode: targetLang,
            echoTargetLanguage: false,
          },
          ...(speechConfig ? { speechConfig } : {}),
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent
            if (content?.inputTranscription?.text) {
              safeSend(clientWs, {
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              })
            }
            if (content?.outputTranscription?.text) {
              safeSend(clientWs, {
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              })
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, {
                  type: 'audio',
                  audio: part.inlineData.data,
                })
              }
            }
            if (content?.interrupted) {
              safeSend(clientWs, { type: 'interrupted' })
            }
            if (content?.turnComplete) {
              safeSend(clientWs, { type: 'turnComplete' })
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : 'Ralat sambungan terjemahan langsung.'
            safeSend(clientWs, { type: 'error', error: msg })
          },
          onclose: () => {
            if (!closed) {
              safeSend(clientWs, { type: 'closed' })
              clientWs.close()
            }
          },
        },
      })
    } else if (mode === 'transcribe') {
      // Dedicated live speech-to-text transcription: gemini-3.5-transcribe-live
      session = await liveAi.live.connect({
        model: 'gemini-3.5-transcribe-live',
        config: {
          responseModalities: [Modality.TEXT],
          inputAudioTranscription: {
            languageCodes: sourceLang ? [sourceLang] : [],
          },
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent as
              | (NonNullable<LiveServerMessage['serverContent']> & {
                  interimInputTranscription?: { text?: string }
                })
              | undefined
            if (content?.interimInputTranscription?.text) {
              safeSend(clientWs, {
                type: 'interimTranscript',
                text: content.interimInputTranscription.text,
              })
            }
            if (content?.inputTranscription?.text) {
              safeSend(clientWs, {
                type: 'transcript',
                text: content.inputTranscription.text,
              })
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : 'Ralat sambungan transkripsi langsung.'
            safeSend(clientWs, { type: 'error', error: msg })
          },
          onclose: () => {
            if (!closed) {
              safeSend(clientWs, { type: 'closed' })
              clientWs.close()
            }
          },
        },
      })
    } else {
      // Real-time conversational voice: gemini-4-live
      const voiceName = VALID_VOICES.has(requestedVoice)
        ? requestedVoice
        : persona === 'ustazah'
          ? 'Kore'
          : persona === 'ustaz-zak'
            ? 'Puck'
            : 'Zephyr'

      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          systemInstruction:
            LIVE_PERSONA_INSTRUCTIONS[persona] || LIVE_PERSONA_INSTRUCTIONS.ustaz,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent
            if (content?.inputTranscription?.text) {
              safeSend(clientWs, {
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              })
            }
            if (content?.outputTranscription?.text) {
              safeSend(clientWs, {
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              })
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, {
                  type: 'audio',
                  audio: part.inlineData.data,
                })
              }
            }
            if (content?.interrupted) {
              safeSend(clientWs, { type: 'interrupted' })
            }
            if (content?.turnComplete) {
              safeSend(clientWs, { type: 'turnComplete' })
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : 'Ralat sambungan bicara suara langsung.'
            safeSend(clientWs, { type: 'error', error: msg })
          },
          onclose: () => {
            if (!closed) {
              safeSend(clientWs, { type: 'closed' })
              clientWs.close()
            }
          },
        },
      })
    }

    safeSend(clientWs, { type: 'ready', mode })

    clientWs.on('message', (raw) => {
      if (!session || closed) return
      const now = Date.now()
      if (now - frameWindowStart >= 1000) {
        frameWindowStart = now
        frameWindowCount = 0
      }
      frameWindowCount += 1
      if (frameWindowCount > MAX_WS_FRAMES_PER_SEC) {
        return
      }

      try {
        const msg = JSON.parse(raw.toString()) as {
          audio?: string
          text?: string
        }
        if (typeof msg.audio === 'string' && msg.audio.length > 0 && msg.audio.length <= 200_000) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          })
        } else if (
          mode === 'voice' &&
          typeof msg.text === 'string' &&
          msg.text.trim().length > 0
        ) {
          session.sendRealtimeInput({ text: msg.text.trim().slice(0, 1000) })
        }
      } catch {
        // Ignore malformed client frames
      }
    })
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : ''
    const isQuota =
      rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
    safeSend(clientWs, {
      type: 'error',
      error: isQuota
        ? 'Kuota Gemini API dicapai buat masa ini. Sila semak Settings > Secrets atau cuba semula nanti.'
        : 'Gagal membuka sesi suara langsung buat sementara waktu. Sila cuba sebentar lagi.',
    })
    cleanup()
    clientWs.close(1011, 'Gemini Live setup failed')
  }
}

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

const MAX_CONCURRENT_WS_PER_IP = 3
const activeWsByIp = new Map<string, number>()

function getClientIp(req: import('http').IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for']
  const firstForwarded = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded?.split(',')[0]
  const realIp = Array.isArray(req.headers['x-real-ip'])
    ? req.headers['x-real-ip'][0]
    : req.headers['x-real-ip']
  return (
    firstForwarded?.trim() ||
    realIp?.trim() ||
    req.socket.remoteAddress ||
    'unknown'
  )
}

function isAllowedWsOrigin(req: import('http').IncomingMessage): boolean {
  const origin = req.headers.origin
  if (!origin) return true // Non-browser or same-origin tools without Origin header
  try {
    const originHost = new URL(origin).hostname.toLowerCase()
    const rawHost =
      (Array.isArray(req.headers['x-forwarded-host'])
        ? req.headers['x-forwarded-host'][0]
        : req.headers['x-forwarded-host']) ||
      req.headers.host ||
      ''
    const expectedHost = rawHost.split(',')[0].trim().split(':')[0].toLowerCase()
    if (expectedHost && originHost === expectedHost) return true
    if (originHost === 'localhost' || originHost === '127.0.0.1') return true
    if (process.env.APP_URL) {
      const appHost = new URL(process.env.APP_URL).hostname.toLowerCase()
      if (originHost === appHost) return true
    }
    return false
  } catch {
    return false
  }
}

app.prepare().then(() => {
  const handleUpgrade = app.getUpgradeHandler()
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url || '/', true)
    void handle(req, res, parsedUrl)
  })

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024, // 256KB max audio frame payload
  })

  server.on('upgrade', (req, socket, head) => {
    const parsedUrl = parse(req.url || '/', true)
    if (parsedUrl.pathname === '/api/live-ws') {
      if (!isAllowedWsOrigin(req)) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
        socket.destroy()
        return
      }

      const clientIp = getClientIp(req)
      const rl = rateLimit(`ws:${clientIp}`, 20, 60_000)
      if (!rl.success) {
        socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n')
        socket.destroy()
        return
      }

      const currentActive = activeWsByIp.get(clientIp) || 0
      if (currentActive >= MAX_CONCURRENT_WS_PER_IP) {
        socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n')
        socket.destroy()
        return
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        activeWsByIp.set(clientIp, (activeWsByIp.get(clientIp) || 0) + 1)
        let released = false
        const releaseSlot = () => {
          if (released) return
          released = true
          const nextCount = (activeWsByIp.get(clientIp) || 1) - 1
          if (nextCount <= 0) activeWsByIp.delete(clientIp)
          else activeWsByIp.set(clientIp, nextCount)
        }
        ws.on('close', releaseSlot)
        ws.on('error', releaseSlot)

        const searchIndex = (req.url || '').indexOf('?')
        const params = new URLSearchParams(
          searchIndex >= 0 ? (req.url || '').slice(searchIndex + 1) : ''
        )
        void attachGeminiLiveBridge(ws, params)
      })
    } else {
      void handleUpgrade(req, socket, head)
    }
  })

  server.listen(port, hostname, () => {
    // eslint-disable-next-line no-console
    console.log(`> QuranPulse ready on http://${hostname}:${port}`)
  })
})
