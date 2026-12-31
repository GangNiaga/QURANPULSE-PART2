<div align="center">

# بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ

# QuranPulse

### App Mengaji, Tadabbur & Ibadah AI Pertama Malaysia

*Local-First, Ad-Free, PDPA 2024-Compliant Islamic Digital Companion built for Malaysia.*

[![Next.js 16](https://img.shields.io/badge/Next.js-16-0a1f1d?style=flat-square&logo=next.js&logoColor=e2b34e)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-0a1f1d?style=flat-square&logo=react&logoColor=6cd6c8)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-0a1f1d?style=flat-square&logo=typescript&logoColor=7dd3fc)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0a1f1d?style=flat-square&logo=tailwindcss&logoColor=6cd6c8)](https://tailwindcss.com/)
[![Firebase Firestore](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore-0a1f1d?style=flat-square&logo=firebase&logoColor=e2b34e)](https://firebase.google.com/)
[![Gemini SDK](https://img.shields.io/badge/Google_GenAI-Interactions_%2B_Live-0a1f1d?style=flat-square&logo=googlegemini&logoColor=e2b34e)](https://ai.google.dev/)
[![Tests](https://img.shields.io/badge/Unit_Tests-86%2F86_Passing-0f6b60?style=flat-square)](./src/lib)

[Architecture](./ARCHITECTURE.md) · [Documentation Hub](./docs/README.md) · [API Reference](./docs/reference/API.md) · [Design System](./docs/explanation/DESIGN_SYSTEM.md) · [Security Policy](./SECURITY.md) · [Changelog](./CHANGELOG.md)

</div>

---

> [!IMPORTANT]
> **Inisiatif Bebas & Penafian Rasmi:** QuranPulse adalah inisiatif bebas dan **bukan aplikasi rasmi JAKIM**. Waktu solat merujuk data e-Solat JAKIM dan bimbingan fiqh berpandukan Mazhab Syafie Malaysia. Untuk hukum rasmi atau fatwa, sila rujuk Pejabat Mufti Negeri masing-masing.

## Overview

**QuranPulse** is a mobile-first Progressive Web App (PWA) designed specifically for Malaysian Muslims to read, understand, memorize, and practice daily ibadah without ads, trackers, or friction. It pairs a **local-first Zustand persistence engine** with optional **Firebase Google Sign-In & Cloud Firestore sync**, **Google Gemini AI** (text, real-time bidirectional voice, speech-to-speech translation, ASR/TTS, and multimodal semantic search), and **Edge AI / Chrome WebMCP** browser tools.

### Why QuranPulse?

- **100% Ad-Free & Privacy-First (PDPA 2024):** Works completely offline/local-first out of the box with zero third-party ad networks. Cloud backup is opt-in and strictly owner-isolated.
- **4 Harmonized Accessible Themes:** `Gelap` (Nocturnal Sanctuary), `Sepia` (Mushaf Klasik), `Terang` (Daylight), and `Kontras` (OLED AAA) — each with its own curated Display, Body, and Arabic typography stack and unit-tested WCAG AA/AAA contrast ratios.
- **Live Prayer-Time Sky Engine:** Dynamic 6-phase atmospheric skies (`Subuh`, `Syuruk`, `Zohor`, `Asar`, `Maghrib`, `Isyak`) with micro-sky prayer tiles, Azan reminders, and a zero-scroll Mobile Cockpit (`390×844`).
- **Malaysian-First Ibadah & Compliance:** 52 JAKIM e-Solat zones, Mazhab Syafie guidance, myHadith JAKIM grounding, Tahlil 13 Langkah (zero Rumi on Quranic ayahs), Musafir Qasar/Jamak calculator (> 81 km), Wakaf & Fidyah MY with DuitNow/TnG QR, Mod Warga Emas (Senior Mode), and Mod Uzur/Haid.

---

## Core Feature Modules

| Tab / Area | Key Capabilities |
| :--- | :--- |
| **Utama (Home)** | Zero-scroll Mobile Cockpit, live 6-phase Prayer Hero & countdown, Perancang Khatam (604-page Mushaf planner), Senarai Semak Ibadah Harian, streak/XP, Editorial Hikmah card, and Wakaf/Fidyah quick access. |
| **Quran** | 114 Surahs (Uthmani script, Abdullah Basmeih Malay & English translations, Tafsir), multi-Qari audio playback with MediaSession & WakeLock, Fahami Solat vocabulary trainer, Surah Mini Quiz, SM-2 Hafazan SRS, Tadabbur Journal, and 1080p Verse Poster generator. |
| **Ustaz AI** | 3 Malaysian personas (`Ustaz Azhar`, `Ustazah Aishah`, `Ustaz Zak`), myHadith JAKIM grounding, JAKIM 2024 media safety guardrails, Google Search grounding, **Gemini Live** bidirectional voice & live Khutbah translator (`/api/live-ws`), ASR/TTS, Multimodal Semantic Search, and offline Edge AI + Chrome WebMCP tools. |
| **Ibadah** | 12 integrated Malaysian tools: JAKIM Waktu Solat, Rekod Solat 5 Waktu, Kompas Kiblat, Tasbih Digital (haptics + sound + milestones), Amalan Malaysia, Tahlil 13 Langkah, Semak myHadith, Khutbah Jumaat, Solat Musafir (> 81 km), Qadha Puasa + Mod Uzur, Wakaf & Fidyah MY (DuitNow/TnG QR + LHDN cap), and Kalendar Hijri. |
| **Iqra Digital** | Progressive Iqra 1–6 interactive learning, Hijaiyah synthesized/real audio, Tajwid reference, Family Mode child profiles, Kad Kemajuan (parent/teacher progress card), WhatsApp Tasmik report formatter, and zero-token Edge Decision Lab rubric scoring. |

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + Custom `server.ts` | SSR/App Router + custom HTTP/WebSocket upgrade bridge |
| **UI & Styling** | React 19, TypeScript 5, Tailwind CSS 4, Framer Motion | Responsive desktop sidebar + mobile zero-scroll shell |
| **State & Offline** | Zustand 5 (`persist` + `localStorage`) + PWA Manifest | Instant local-first state with offline continuity |
| **Cloud Sync & Auth** | Firebase Auth (Google) + Cloud Firestore | Optional cross-device sync with owner-only rules & diff cache |
| **AI & Voice** | `@google/genai` (Interactions, Live, Embeddings, Audio) | Ustaz AI, Live Voice/Translate/Transcribe, TTS, ASR, Semantic Search |
| **Browser Agents** | Chrome WebMCP (`document.modelContext`) + Edge AI | 7 zero-cloud browser-native tools & on-device text/rubric helpers |
| **Testing & Quality** | `node:test` + `tsx`, ESLint 9, Firebase Security Rules ESLint | 86 deterministic unit tests across 15 test suites; 0 lint warnings |

---

## Quick Start

### Prerequisites

- **Node.js 20+** (or **Bun 1.x**)
- A **Google Gemini API key** (for Ustaz AI, Live Voice, TTS, ASR, and Semantic Search)
- *(Optional)* **Firebase project** (`firebase-applet-config.json` already configured in AI Studio workspaces)

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and set GEMINI_API_KEY and APP_URL

# 3. Start the custom Next.js + WebSocket server (port 3000)
npm run dev
```

Open **`http://localhost:3000`** in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts `server.ts` (`tsx server.ts`) with Next.js + `/api/live-ws` on port `3000`. |
| `npm run build` | Builds the optimized production Next.js bundle and runs TypeScript type checking. |
| `npm run start` | Runs the compiled production app (`NODE_ENV=production tsx server.ts`). |
| `npm run lint` | Runs ESLint across the codebase and Firestore security rules. |
| `npx --yes tsx --test src/lib/*.test.ts` | Executes all **86 unit tests** across 15 pure-logic suites (theme WCAG, sync, WebMCP, Wakaf, DuitNow QR, rate limits, etc.). |

---

## Environment Variables

See [`.env.example`](./.env.example). Never commit `.env.local` or real secrets.

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Yes (AI) | Server-side Google Gemini API key for `/api/ustaz-ai`, `/api/tts`, `/api/asr`, `/api/semantic-search`, and `/api/live-ws`. |
| `APP_URL` | Recommended | Public origin URL of the deployed app (used for WebSocket Origin allowlisting). |
| `PORT` | Optional | Server port (defaults to `3000`). |

---

## Documentation Map

QuranPulse follows the **[Diátaxis](https://diataxis.fr/)** documentation structure combined with standard open-source community health files:

| Document | Audience | Purpose |
| :--- | :--- | :--- |
| **[ARCHITECTURE.md](./ARCHITECTURE.md)** | Engineers & Reviewers | System diagrams, layered directory layout, state/sync lifecycle, and Architecture Decision Records (ADRs). |
| **[docs/README.md](./docs/README.md)** | Everyone | Full Diátaxis documentation portal (How-To, Reference, Explanation). |
| **[docs/reference/API.md](./docs/reference/API.md)** | Full-Stack / AI Devs | Exact HTTP endpoints, `/api/live-ws` WebSocket protocol, rate limits, and 7 WebMCP tools. |
| **[docs/reference/FIREBASE_SCHEMA.md](./docs/reference/FIREBASE_SCHEMA.md)** | Backend / Data Devs | All 7 Firestore entities, validation bounds, Eight Pillars rules, and quota-diff cache. |
| **[docs/explanation/DESIGN_SYSTEM.md](./docs/explanation/DESIGN_SYSTEM.md)** | Designers & UI Devs | 4-theme token architecture, WCAG AA/AAA rules, 6-phase Prayer Sky engine, and Nadi Wahyu icon system. |
| **[SECURITY.md](./SECURITY.md)** | Security & Compliance | Vulnerability reporting, PDPA 2024 posture, API/WebSocket hardening, and Firestore security controls. |
| **[security_spec.md](./security_spec.md)** | Rules Auditors | Formal Firestore data invariants and expanded Attack Payloads verification spec. |
| **[CONTRIBUTING.md](./CONTRIBUTING.md)** | Contributors | Git workflow, Conventional Commits, testing expectations, and JAKIM content guidelines. |
| **[CHANGELOG.md](./CHANGELOG.md)** | Users & Maintainers | Reverse-chronological release history following Keep a Changelog 1.1.0. |
| **[AGENTS.md](./AGENTS.md)** | AI Coding Agents | Repository retrieval map, non-negotiable invariants, and verification protocol. |

---

## Acknowledgements

- **JAKIM (Jabatan Kemajuan Islam Malaysia)** — e-Solat prayer schedules, myHadith portal, and e-Khutbah references.
- **Tafsir Abdullah Basmeih & Al-Quran Cloud** — Uthmani mushaf text, translations, and recitation audio sources.
- **Google Gemini & Firebase** — Server-side AI orchestration, real-time Live audio bridge, and owner-isolated cloud sync.

---

<div align="center">

*بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ*

**QuranPulse** — *Mengaji, Beribadah, Bertanya. Bebas Iklan & Patuh PDPA 2024.*

</div>
