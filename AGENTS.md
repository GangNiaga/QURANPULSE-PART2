# AGENTS.md — AI Coding Agent Guide for QuranPulse

> **Purpose:** Fast-retrieval context, architectural invariants, and verification rules for AI coding assistants working in this repository.

---

## 1. Project Snapshot

- **App:** **QuranPulse** — Local-first Malaysian AI Quran, Iqra & Ibadah PWA.
- **Stack:** Next.js 16 (App Router) + React 19 + TypeScript 5 + Tailwind CSS 4 + Zustand 5 + Framer Motion + Custom Node/TSX server (`server.ts`) + Firebase Auth/Firestore + Google Gemini SDK (`@google/genai`).
- **Port:** Dev and production servers run on port `3000` via `tsx server.ts` (never bypass `server.ts` if WebSocket `/api/live-ws` is needed).

---

## 2. Fast File Retrieval Map

| Task Area | Authoritative Files |
| :--- | :--- |
| **App Shell, Nav, Settings Modal** | `src/components/quranpulse/AppShell.tsx` |
| **Mobile Zero-Scroll Home & Sheet** | `src/components/quranpulse/HomeMobileCockpit.tsx`, `src/lib/mobile-cockpit.ts` |
| **6-Phase Prayer Sky Hero** | `src/components/quranpulse/PrayerCountdownCard.tsx`, `src/lib/theme-a11y.ts` |
| **4-Theme CSS Tokens & Fonts** | `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/theme-a11y.ts` |
| **Nadi Wahyu Icons & 3D Assets** | `src/lib/icon-system.ts`, `src/components/quranpulse/icons/QuranPulseIcons.tsx`, `public/assets/aistudio/` |
| **Client State (Zustand)** | `src/stores/quranpulse-store.ts` |
| **Firebase Auth & Cloud Sync** | `src/lib/firebase.ts`, `src/lib/firebase-sync.ts`, `src/components/quranpulse/FirebaseSyncProvider.tsx` |
| **Firestore Schema & Rules** | `firebase-blueprint.json`, `firestore.rules`, `security_spec.md` |
| **AI HTTP API Routes** | `src/app/api/ustaz-ai/route.ts`, `tts/route.ts`, `asr/route.ts`, `semantic-search/route.ts` |
| **Gemini Live WebSocket Bridge** | `server.ts` (`/api/live-ws`), `src/hooks/use-gemini-live.ts`, `src/lib/pcm-audio.ts` |
| **Chrome WebMCP & Edge AI** | `src/lib/webmcp.ts`, `src/components/quranpulse/WebMcpBridge.tsx`, `src/lib/edge-ai.ts` |
| **PWA Manifest & Offline Banner** | `src/app/manifest.ts`, `public/sw.js`, `src/components/quranpulse/PWAInstallBanner.tsx` |

---

## 3. Non-Negotiable Invariants

1. **No Legacy Stacks:** Supabase, Prisma, OpenClaw, and Caddy were retired and deleted. Do **not** reintroduce them or reference `supabase/` or `prisma/`.
2. **4-Theme Uniformity (`dark`, `sepia`, `light`, `contrast`):**
   - Never hardcode raw hex text/surface colors on general UI components; use `--qp-*` semantic variables from `src/app/globals.css`.
   - Every theme must keep distinct Display, Body, and Arabic fonts and pass `src/lib/theme-a11y.test.ts`.
3. **Mobile Zero-Scroll Home (`390×844`):**
   - Maintain `document.documentElement.scrollHeight <= window.innerHeight + 2` and zero horizontal overflow on Mobile Home (`HomeMobileCockpit`).
4. **Firestore Sync 4-Way Parity:**
   - Any schema change must update `firebase-blueprint.json`, `firestore.rules`, `src/lib/firebase-sync.ts`, and `security_spec.md` together, and preserve the per-UID diff cache (`syncCacheByUid`) and `clearSyncCache()` on sign-out.
   - Never relax `isOwner(userId)` (`email_verified == true && auth.uid == userId`), `parentUserExists(userId)`, or default-deny catch-all rules.
5. **Server-Side Security Boundaries:**
   - `GEMINI_API_KEY` must remain server-only (`server.ts`, `src/app/api/*`).
   - Preserve Origin allowlist, `20/min` IP rate limit, `3` concurrent sessions/IP cap, and `256 KB` `maxPayload` on `WS /api/live-ws`.
   - Keep `checkIslamicMediaPolicy` (JAKIM 2024 Clause 7) active before LLM execution in `src/app/api/ustaz-ai/route.ts`.
6. **Asset Discipline:**
   - Only the 6 compressed `256×256` RGBA PNGs (`~148 KB` total) belong in `public/assets/aistudio/`. Do not commit uncompressed >1 MB reference images or duplicate static `/public/manifest.webmanifest` (manifest is served dynamically by `src/app/manifest.ts`).
7. **Pure-Logic Testing:**
   - Keep business logic decoupled in `src/lib/*.ts` so it stays runnable under `node:test` without browser globals.

---

## 4. Verification Protocol

Run all commands from the project root after code edits:

```bash
# Deterministic unit tests (86 tests across 15 files)
npx --yes tsx --test src/lib/*.test.ts

# ESLint (must return 0 errors, 0 warnings)
npm run lint

# Full Next.js + TypeScript production build
npm run build
```

For UI, layout, theme, or asset changes:
- Restart the server (HMR is disabled in container previews) and verify desktop (`1440×900`) and mobile (`390×844`) viewports with zero console errors.
