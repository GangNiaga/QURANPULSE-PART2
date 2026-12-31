# API, WebSocket & WebMCP Reference

> **Base URL (Local):** `http://localhost:3000`  
> **Authentication / Rate Limiting:** Server AI endpoints enforce per-IP sliding-window throttling (`src/lib/rate-limit.ts`). `GEMINI_API_KEY` is strictly server-side.

---

## 1. HTTP API Endpoints

### `GET /api` — Service Health
Returns basic service health metadata (`Cache-Control: public, max-age=300`).

```json
{
  "success": true,
  "data": {
    "service": "QuranPulse API",
    "status": "healthy"
  }
}
```

---

### `POST /api/ustaz-ai` — Grounded Malaysian Islamic Q&A
- **Rate Limit:** `20 requests / minute / IP`
- **Model:** `gemini-helium` (`balanced`/`deep` tier) or `gemini-3.5-flash-lite` (`fast` tier & automatic `429` quota fallback) via `@google/genai` Interactions API (`store: false`).
- **Safety & Grounding:**
  1. Deterministic pre-LLM **JAKIM 2024 Clause 7** check (`checkIslamicMediaPolicy`).
  2. Live JAKIM `myHadith` & `Manhal` grounding query (bounded `<= 2.6s`).
  3. Optional Google Search grounding (`tools: [{ type: 'google_search' }]`).

#### Request Body
```json
{
  "message": "Apakah syarat sah jamak taqdim ketika musafir?",
  "persona": "ustaz",
  "modelTier": "balanced",
  "enableWebSearch": false,
  "history": [
    { "role": "user", "content": "Assalamualaikum Ustaz" },
    { "role": "assistant", "content": "Waalaikumussalam warahmatullah..." }
  ]
}
```

| Field | Type | Constraints / Values |
| :--- | :--- | :--- |
| `message` | `string` (required) | Non-empty user question. Prefix `[Web Search Enabled]` also toggles web search. |
| `persona` | `string` | `'ustaz'` (Ustaz Azhar — Fiqh Syafie, default), `'ustazah'` (Ustazah Aishah — Akidah/Akhlak), `'ustaz-zak'` (Ustaz Zak — Sirah). |
| `modelTier` | `string` | `'fast'` (`minimal` thinking), `'balanced'` (`low` thinking, default), `'deep'` (`medium` thinking). |
| `enableWebSearch` | `boolean` | Enables Google Search tool and URL citation extraction. |
| `history` | `Array<{ role, content }>` | Optional multi-turn context (server slices latest `10` turns). |

#### Response (`200 OK`)
```json
{
  "success": true,
  "response": "...",
  "persona": "ustaz",
  "modelUsed": "gemini-helium",
  "searched": true,
  "myhadithGrounded": true,
  "sources": [{ "url": "https://...", "title": "myHadith JAKIM: ..." }]
}
```

---

### `POST /api/tts` — Text-to-Speech Audio (`audio/wav`)
- **Rate Limit:** `30 requests / minute / IP`
- **Model:** `gemini-3.8-flash-lite-tts` (`store: false`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `text` | `string` (required) | `1..1024` characters. |
| `voice` | `string` | `'Puck'`, `'Charon'`, `'Kore'` (default), `'Fenrir'`, `'Zephyr'`. |

- **Success (`200 OK`):** Raw binary `audio/wav` buffer (`Cache-Control: no-cache`).
- **Errors:** Standardized `createApiError` JSON (`400`, `429`, `502`, `503`, `500`).

---

### `POST /api/asr` — Audio Transcription
- **Rate Limit:** `20 requests / minute / IP`
- **Model:** `gemini-3.5-transcribe` (`store: false`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `audioBase64` | `string` (required) | Base64 or Data URL audio payload (max `16 MB` base64 / `~12 MB` binary -> `413` if exceeded). |
| `mimeType` | `string` | Any `audio/*` MIME type (`audio/m4a` normalized to `audio/mp4`; defaults to `audio/webm`). |
| `languageHint` | `string` | `'auto'` (default), `'ms'`, `'ar'`, `'en'`. |

#### Response (`200 OK`)
```json
{
  "success": true,
  "model": "gemini-3.5-transcribe",
  "text": "Bismillahirrahmanirrahim..."
}
```

---

### `POST /api/semantic-search` — Multimodal Islamic Vector Search
- **Rate Limit:** `30 requests / minute / IP`
- **Model:** `gemini-embedding-2` (corpus vectors cached in server memory; cosine similarity ranked via `rankSemanticMatches`).

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `query` | `string` | Optional if `attachment` provided; max `1000` characters. |
| `category` | `string` | `'all'` (default), `'quran'`, `'hadith'`, `'doa'`, `'fiqh'`. |
| `topK` | `number` | Clamped to `1..12` (default `6`). |
| `attachment` | `{ base64, mimeType }` | Optional multimodal image (`image/*`) or audio (`audio/*`), max `12 MB` base64 (`~9 MB` binary). |

---

## 2. Real-Time WebSocket Protocol (`WS /api/live-ws`)

Handled directly in [`server.ts`](../../server.ts) on the HTTP `upgrade` event.

### Security Controls
- **Origin Check:** Must match `Host` / `X-Forwarded-Host`, `localhost`/`127.0.0.1`, or `APP_URL` (`403 Forbidden` otherwise).
- **Rate Limit:** `20` upgrade attempts/min per IP (`429 Too Many Requests`).
- **Concurrency Cap:** Max `3` active concurrent WebSocket sessions per IP (`429 Too Many Requests`).
- **Max Frame Payload:** `256 KB` (`maxPayload: 256 * 1024`).

### Query Parameters

| Param | Values | Default | Notes |
| :--- | :--- | :--- | :--- |
| `mode` | `'voice'`, `'translate'`, `'transcribe'` | `'voice'` | Selects `gemini-4-live`, `gemini-4-live-translate`, or `gemini-3.5-transcribe-live`. |
| `persona` | `'ustaz'`, `'ustazah'`, `'ustaz-zak'` | `'ustaz'` | Used in `voice` mode for system instruction & default voice. |
| `voice` | `'Puck'`, `'Charon'`, `'Kore'`, `'Fenrir'`, `'Zephyr'` | Persona default | Voice timbre for `voice` and `translate` modes. |
| `targetLang` | `ms`, `ar`, `en`, `id`, `ur`, `tr`, `fr`, `ja`, `ko`, `zh`, `es` | `'ms'` | Target language for `translate` mode. |
| `sourceLang` | Same 11 ISO codes | `''` (auto) | Optional source language hint for `transcribe` mode. |

### Frame Contracts (JSON)

- **Client → Server:**
  - `{ "audio": "<base64 16kHz Int16 PCM>" }`
  - `{ "text": "<text prompt>" }` *(only in `mode=voice`)*
- **Server → Client:**
  - `{ "type": "ready", "mode": "voice" | "translate" | "transcribe" }`
  - `{ "type": "audio", "audio": "<base64 24kHz PCM>" }`
  - `{ "type": "inputTranscript" | "outputTranscript" | "interimTranscript" | "transcript", "text": "..." }`
  - `{ "type": "interrupted" }` | `{ "type": "turnComplete" }` | `{ "type": "closed" }`
  - `{ "type": "error", "error": "..." }`

---

## 3. Chrome WebMCP Browser Tools (`src/lib/webmcp.ts`)

When running in a WebMCP-capable browser (`document.modelContext` or `navigator.modelContext`), `WebMcpBridge.tsx` registers **7 schema-validated tools** with `AbortSignal` cleanup:

| Tool Name | Read-Only | Description |
| :--- | :---: | :--- |
| `quranpulse_navigate_tab` | No | Switches active UI tab (`home`, `quran`, `ustaz-ai`, `ibadah`, `iqra`). |
| `quranpulse_search_local_knowledge` | Yes | Searches local Tadabbur/Kuliah notes & Malaysian glossary (`0 bytes` uploaded). |
| `quranpulse_polish_tadabbur` | Yes | Cleans spoken Malay/Islamic transcripts into `tadabbur`, `kuliah`, `doa`, or `whatsapp` format locally. |
| `quranpulse_calculate_fidyah_wakaf` | Yes | Calculates official Malaysian state Fidyah (MAIWP/Selangor) and Wakaf Mushaf totals in MYR. |
| `quranpulse_check_prayer_zone` | Yes | Returns active JAKIM zone, cached prayer times, streak, and Khatam progress. |
| `quranpulse_save_tadabbur_note` | No | Persists a Tadabbur reflection (`<= 2000` chars) to local/synced journal. |
| `quranpulse_evaluate_iqra_rubric` | Yes | Evaluates an Iqra/Tajwid attempt locally in a single zero-token rubric pass. |
