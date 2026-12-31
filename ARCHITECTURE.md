# QuranPulse System Architecture

> **Living Blueprint:** This document describes the production architecture, runtime boundaries, data-sync lifecycle, and core Architecture Decision Records (ADRs) of **QuranPulse**.

---

## 1. High-Level System Overview

QuranPulse uses a **Local-First PWA** architecture backed by a custom Node.js + Next.js 16 server (`server.ts`) that serves both the React 19 UI/API routes and a hardened WebSocket bridge (`/api/live-ws`) for real-time Google Gemini Live audio sessions.

```mermaid
flowchart TB
    subgraph Client["Browser / Mobile PWA (Next.js 16 + React 19)"]
        UI["AppShell & 5 Primary Tabs\n(Home, Quran, Ustaz AI, Ibadah, Iqra)"]
        Cockpit["HomeMobileCockpit\n(Zero-Scroll 390x844 + 6-Phase Prayer Sky)"]
        Store["Zustand Store\n(localStorage persist)"]
        EdgeAI["Edge AI & Chrome WebMCP\n(7 zero-cloud browser tools)"]
        SyncProvider["FirebaseSyncProvider\n(Debounced Diff-Cached Sync)"]
        UI --> Store
        Cockpit --> Store
        EdgeAI --> Store
        SyncProvider <--> Store
    end

    subgraph Server["Custom Runtime Server (server.ts, Port 3000)"]
        NextAPI["Next.js App Router APIs\n/api/ustaz-ai · /api/tts · /api/asr\n/api/semantic-search"]
        WSBridge["Hardened WebSocket Bridge\nWS /api/live-ws\n(Origin + RateLimit + 3/IP Cap + 256KB)"]
        Guardrails["JAKIM 2024 Policy Guardrails\n& Per-IP Rate Limiter"]
        NextAPI --> Guardrails
    end

    subgraph Cloud["External & Cloud Services"]
        Gemini["Google Gemini SDK (@google/genai)\nInteractions · Live Audio · Embeddings"]
        Firebase["Firebase Auth (Google) &\nCloud Firestore (7 Collections)"]
        IslamicAPIs["Islamic Data Sources\ne-Solat JAKIM · myHadith · Al-Quran Cloud"]
    end

    UI -->|"HTTPS JSON"| NextAPI
    UI -->|"WSS 16kHz PCM / 24kHz PCM"| WSBridge
    SyncProvider <-->|"Owner-Scoped SDK\n(Opt-in Signed-In Only)"| Firebase
    NextAPI --> Gemini
    WSBridge <--> Gemini
    NextAPI --> IslamicAPIs
    UI --> IslamicAPIs
```

---

## 2. Annotated Directory Structure

```text
.
├── server.ts                          # Custom HTTP + Next.js + WS /api/live-ws server entry
├── firebase-blueprint.json            # Canonical Firestore entity & collection schema
├── firestore.rules                    # Deployed owner-isolated Firestore Security Rules
├── security_spec.md                   # Formal Firestore + API security invariants & attack suite
├── src/
│   ├── app/                           # Next.js 16 App Router
│   │   ├── api/                       # Server-side AI proxy routes (secrets stay server-side)
│   │   │   ├── route.ts               # GET /api health endpoint
│   │   │   ├── ustaz-ai/route.ts      # POST Ustaz AI (myHadith + JAKIM guardrails + Web Search)
│   │   │   ├── tts/route.ts           # POST Gemini TTS -> audio/wav
│   │   │   ├── asr/route.ts           # POST Gemini ASR audio transcription
│   │   │   └── semantic-search/route.ts # POST multimodal gemini-embedding-2 vector search
│   │   ├── globals.css                # 4-theme semantic CSS variables + typography tokens
│   │   ├── layout.tsx                 # Root fonts, metadata, PWA registration, Toaster
│   │   ├── manifest.ts                # Dynamic PWA Web App Manifest (/manifest.webmanifest)
│   │   ├── page.tsx                   # Entry shell (SplashScreen + AppShell)
│   │   └── privacy/page.tsx           # PDPA 2024 & Zero-Ads transparency statement
│   ├── components/
│   │   ├── quranpulse/
│   │   │   ├── AppShell.tsx           # Desktop sidebar + mobile header/bottom nav + Settings modal
│   │   │   ├── HomeMobileCockpit.tsx  # Zero-scroll mobile dashboard + Khatam/Checklist sheet
│   │   │   ├── PrayerCountdownCard.tsx# 6-phase dynamic Prayer-Time Sky Hero + 5 micro-sky tiles
│   │   │   ├── FirebaseSyncProvider.tsx # Auth listener, initial merge, debounced cloud push
│   │   │   ├── WebMcpBridge.tsx       # Chrome WebMCP tool registration lifecycle
│   │   │   ├── TngQrPaymentModal.tsx  # DuitNow / Touch 'n Go QR payment & receipt modal
│   │   │   ├── VersePosterModal.tsx   # 1080p shareable Quran verse poster renderer
│   │   │   ├── icons/QuranPulseIcons.tsx # Bespoke "Nadi Wahyu" SVG icons + 3D asset mapping
│   │   │   └── tabs/                  # 5 primary tabs (Home, Quran, UstazAI, Ibadah, Iqra)
│   │   └── ui/                        # Minimal Radix Toast primitives
│   ├── hooks/                         # use-gemini-live, useMediaSession, useWakeLock, use-toast
│   ├── stores/
│   │   └── quranpulse-store.ts        # Persisted Zustand state (local-first source of truth)
│   └── lib/                           # Decoupled pure domain logic + 15 node:test suites
│       ├── firebase.ts                # Firebase App, Auth & named Firestore DB initialization
│       ├── firebase-sync.ts           # Smart cloud pull/merge/push + per-UID diff cache
│       ├── gemini.ts                  # Server-side @google/genai client instances
│       ├── theme-a11y.ts              # 4 themes, WCAG contrast math, 6-phase sky engine
│       ├── icon-system.ts             # Nadi Wahyu icon catalog & audit validators
│       ├── webmcp.ts                  # 7 Chrome WebMCP tools + AbortSignal registration
│       ├── edge-ai.ts                 # Zero-cloud transcript polishing, local RAG, Iqra rubric
│       ├── wakaf-data.ts & tng-qr.ts  # Malaysian Wakaf/Fidyah/LHDN math & EMVCo DuitNow QR
│       ├── jakim-*.ts & myhadith-*.ts # JAKIM e-Solat, content guardrails, myHadith parser
│       ├── srs-engine.ts & khatam-planner.ts # SM-2 spaced repetition & 604-page Mushaf planner
│       └── *.test.ts                  # 86 deterministic unit tests (node:test via tsx)
└── public/
    ├── icons/                         # Standard & maskable PWA icons (192px, 512px)
    ├── assets/aistudio/               # 6 compressed 256x256 RGBA 3D emblems (~148 KB total)
    └── sw.js                          # Offline Service Worker
```

---

## 3. State Management & Cloud Sync Lifecycle

QuranPulse operates **Local-First**: every user action updates Zustand (`localStorage`) immediately at 0ms latency. Cloud sync via Firebase Firestore activates **only** if the user signs in with a verified Google account.

```mermaid
sequenceDiagram
    participant User
    participant Store as Zustand (localStorage)
    participant Sync as FirebaseSyncProvider
    participant Cache as syncCacheByUid (Memory)
    participant FS as Cloud Firestore

    User->>Store: Instant interaction (Khatam, Checklist, Theme)
    Note over Store: Persisted immediately offline

    User->>Sync: Signs in via Google Auth
    Sync->>FS: Parallel Promise.all pull (UserProfile + 6 subcollections)
    FS-->>Sync: Remote documents
    Sync->>Store: Deterministic smart merge (union arrays, max XP/streak, latest logs)
    Sync->>Cache: Seed per-UID document hash cache

    User->>Store: Subsequent update (e.g. toggles 1 checklist item)
    Store-->>Sync: Fingerprint changes -> 2s debounce
    Sync->>Cache: Diff against cached doc hashes
    Note over Sync,Cache: Skips unchanged docs (0 redundant reads/writes)
    Sync->>FS: Write ONLY changed document(s) with serverTimestamp()
```

### Quota Efficiency
- **Initial Sync:** Pulls `/users/{uid}` and all 6 subcollections in parallel via `Promise.all`.
- **Incremental Sync:** `src/lib/firebase-sync.ts` maintains a per-UID in-memory diff cache (`syncCacheByUid`), cleared immediately on sign-out (`clearSyncCache()`). Unchanged subcollection entries (`journal`, `children`, `prayerLogs`, `ibadahChecklists`, `wakafPledges`, `iqraRecords`) are skipped completely, reducing incremental Firestore operations from ~80+ `getDoc` reads down to only modified documents.

---

## 4. AI, Voice & Browser-Agent Pipeline

1. **Text & Grounded Fiqh (`POST /api/ustaz-ai`):**
   - Runs per-IP rate limiting (`20 req/min`).
   - Executes deterministic pre-LLM **JAKIM 2024 Clause 7** screening (`checkIslamicMediaPolicy`) before calling any model.
   - Queries JAKIM `myHadith` (bounded `<= 2.6s`) for authentic Malaysian hadith grounding.
   - Uses `@google/genai` Interactions API (`gemini-helium` or `gemini-3.5-flash-lite` with automatic quota fallback and optional `google_search` tool).
2. **Real-Time Audio (`WS /api/live-ws` in `server.ts`):**
   - Supports 3 modes over a single hardened WebSocket endpoint:
     - `voice` (`gemini-4-live`) — 16kHz PCM in / 24kHz PCM out bidirectional Ustaz conversation.
     - `translate` (`gemini-4-live-translate`) — Live Khutbah & Umrah speech-to-speech translator across 11 languages.
     - `transcribe` (`gemini-3.5-transcribe-live`) — Real-time interim + final speech transcription.
3. **Multimodal Semantic Search (`POST /api/semantic-search`):**
   - Embeds text, image, or audio queries with `gemini-embedding-2` and ranks cosine similarity against a cached in-memory Islamic corpus (`quran`, `hadith`, `doa`, `fiqh`).
4. **Zero-Cloud Edge AI & Chrome WebMCP (`src/lib/webmcp.ts`, `src/lib/edge-ai.ts`):**
   - Registers 7 schema-validated tools onto `document.modelContext` (with fallback to `navigator.modelContext`) using `AbortSignal` lifecycle cleanup, allowing AI-capable browsers to navigate tabs, polish tadabbur transcripts, search local notes (`0 bytes sent`), calculate Malaysian Fidyah/Wakaf, and grade Iqra drills locally.

---

## 5. Architecture Decision Records (ADRs)

### ADR-001: Custom `server.ts` Entry Point over Default `next start`
- **Decision:** Run Next.js 16 inside a custom Node HTTP server (`server.ts`) executing via `tsx`.
- **Rationale:** Real-time Gemini Live voice (`WS /api/live-ws`) requires raw HTTP `upgrade` handling to proxy bidirectional PCM streams without exposing `GEMINI_API_KEY` to the browser. This also allows strict Origin validation, per-IP rate limiting, concurrent connection caps (`3/IP`), and `256 KB` payload limits at the upgrade boundary.

### ADR-002: Local-First Zustand Store with Opt-In Firebase Cloud Sync
- **Decision:** Keep Zustand + `localStorage` as the primary runtime store and treat Firebase Firestore as an opt-in backup/sync layer.
- **Rationale:** Aligns with Malaysia's **PDPA 2024** expectations and mosque/travel offline usage (subways, rural suraus, flights, Umrah). Users never hit a forced login wall to read the Quran or check prayer times.

### ADR-003: Pure-Logic Decoupling & `node:test` Verification
- **Decision:** Extract all non-trivial calculations (WCAG contrast math, prayer phase resolver, EMVCo CRC-16 DuitNow QR, SM-2 spaced repetition, Fidyah/LHDN math, sync merge logic, WebMCP schemas, icon catalog audit) into pure TypeScript modules under `src/lib/*.ts` paired with `src/lib/*.test.ts`.
- **Rationale:** Enables sub-5-second deterministic regression testing (`86/86` passing tests) via built-in `node:test` without DOM or network flakiness.

### ADR-004: 4-Theme Semantic Token Engine + 6-Phase Atmospheric Sky
- **Decision:** Drive every surface, ink, border, font family, and dynamic prayer-time sky through CSS custom properties (`.qp-theme-dark`, `.qp-theme-sepia`, `.qp-theme-light`, `.qp-theme-contrast`) verified mathematically in `src/lib/theme-a11y.test.ts`.
- **Rationale:** Eliminates hardcoded color drift across 5 complex tabs and guarantees `>= 4.5:1` WCAG AA (and `>= 15:1` OLED AAA on `Kontras`) across all themes and prayer phases.

### ADR-005: Compressed 256×256 3D Emblems & Zero-Scroll Mobile Cockpit
- **Decision:** Compress all 6 active 3D PNG emblems in `public/assets/aistudio/` to `256×256` RGBA PNGs (`~148 KB` total, down 99.2% from 18 MB) and enforce a zero-scroll primary home viewport (`390×844`) with secondary controls tucked into accessible bottom sheets.
- **Rationale:** Ensures instant mobile loading over Malaysian 4G/5G networks and single-thumb ergonomics during daily prayer checks.
