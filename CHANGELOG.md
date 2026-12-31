# Changelog

All notable changes to **QuranPulse** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- Complete professional Markdown documentation suite following Standard-Readme, Keep a Changelog, Diátaxis (`docs/`), GitHub Community Health, and AI-Agent (`AGENTS.md`) standards:
  - [`ARCHITECTURE.md`](./ARCHITECTURE.md) with Mermaid diagrams, sync lifecycle, and ADRs.
  - [`SECURITY.md`](./SECURITY.md) with disclosure policy, PDPA 2024 posture, and defense-in-depth controls.
  - [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`AGENTS.md`](./AGENTS.md) for human and AI contributors.
  - [`docs/README.md`](./docs/README.md), [`docs/reference/API.md`](./docs/reference/API.md), [`docs/reference/FIREBASE_SCHEMA.md`](./docs/reference/FIREBASE_SCHEMA.md), and [`docs/explanation/DESIGN_SYSTEM.md`](./docs/explanation/DESIGN_SYSTEM.md).

### Changed
- Rewrote [`README.md`](./README.md) from legacy v6.0 references (Supabase/OpenClaw/Prisma) to accurately reflect the current Next.js 16 + Firebase Firestore + Google Gemini + 4-Theme architecture.
- Updated [`security_spec.md`](./security_spec.md) to cover all 7 Firestore entities, server WebSocket/API boundaries, and 17 attack rejection payloads.

---

## [0.2.0] - 2026-12-30

### Added
- **Unified 4-Theme Design & Typography System:** Added `Kontras` (OLED AAA, Lexend + Noto Sans Arabic) alongside `Gelap`, `Sepia`, and `Terang`, with distinct Display, Body, and Arabic fonts per theme and unit-tested WCAG AA/AAA contrast ratios.
- **Dynamic 6-Phase Prayer-Time Sky Engine:** Live atmospheric backgrounds for `Subuh`, `Syuruk`, `Zohor`, `Asar`, `Maghrib`, and `Isyak` with layered hill silhouettes, starfields, sun rays, 5 micro-sky prayer slot tiles, and interactive preview phase cycling.
- **Nadi Wahyu Brand & Icon System:** 21 bespoke theme-aware SVG icons (`src/lib/icon-system.ts`, `QuranPulseIcons.tsx`) built on a 24×24 grid with Rub el Hizb + Pulse-Wave motifs, paired with 6 bespoke 3D emblems.
- **Zero-Scroll Mobile Cockpit (`390×844`):** Streamlined mobile Home layout with accessible bottom sheets (`MobileBottomSheet`) for Khatam Planner and **Senarai Semak Ibadah Harian**.
- **Cloud Sync Expansion:** Added `ibadahChecklists` subcollection (`/users/{userId}/ibadahChecklists/{dateKey}`) and `'contrast'` theme support across `firebase-blueprint.json`, deployed `firestore.rules`, `src/lib/firebase-sync.ts`, and `FirebaseSyncProvider.tsx`.
- **Edge AI & Chrome WebMCP Integration:** Added 7 browser-native `document.modelContext` tools (`src/lib/webmcp.ts`) and zero-cloud on-device tools (`src/lib/edge-ai.ts`).
- **Malaysian Ibadah & Wakaf Expansion:** Added Wakaf & Fidyah MY with DuitNow/TnG EMVCo QR generator & LHDN deduction calculator, Tahlil 13 Langkah, Musafir Qasar/Jamak (> 81 km) calculator, and Kad Kemajuan Iqra.

### Changed
- **Firestore Quota Optimization:** Introduced a per-UID in-memory diff cache (`syncCacheByUid`) in `src/lib/firebase-sync.ts` and parallel `Promise.all` subcollection reads, skipping unchanged documents during incremental syncs.
- **Mobile 3D Asset Compression:** Resized and palette-compressed all 6 active 3D PNG emblems in `public/assets/aistudio/` to `256×256` RGBA PNGs, reducing total folder payload by **99.2%** (`18 MB` -> `148 KB`).
- **Unified PWA Manifest:** Standardized `src/app/manifest.ts` to `#0a1f1d` theme/background colors, added `display_override`, `dir`, and `categories`, and improved `OfflineIndicator` text contrast.

### Removed
- Removed duplicate `/public/manifest.webmanifest` with conflicting legacy `#1a1a4a` colors and broken asset paths.
- Removed 16 unused reference files in `public/assets/aistudio/`, 7 unreferenced legacy icons/logos in `public/`, legacy `supabase/` and `.tools/` folders, and 5 dead Iqra component/hook files.

### Fixed
- Resolved all 37 pre-existing ESLint warnings down to **0 errors, 0 warnings** (`npm run lint`).
- Fixed `useTasbih` static `VIBRATION_PATTERNS` dependency stability and hook return mapping.
- Fixed offline banner contrast in `PWAInstallBanner.tsx` (`#fffbeb` on `#92400e`).

### Security
- **Hardened WebSocket `/api/live-ws` (`server.ts`):** Added Origin allowlist validation (`403 Forbidden`), per-IP rate limiting (`20 upgrades/min`), max `3` concurrent active sessions per IP (`429 Too Many Requests`), and `256 KB` frame payload cap.
- **Upgraded `sharp` to `^0.35.6`:** Resolved 3 high-severity transitive security advisories.
- **Deployed Hardened `firestore.rules`:** Verified with `@firebase/eslint-plugin-security-rules` (0 errors/warnings) across all 7 collections.

---

## [0.1.0] - 2026-12-01

### Added
- Initial Next.js 16 + React 19 + Tailwind CSS 4 + Zustand local-first foundation for QuranPulse Malaysia.
- Core 5-tab navigation shell (`Utama`, `Quran`, `Ustaz AI`, `Ibadah`, `Iqra`), JAKIM e-Solat integration, Gemini Interactions/Live API routes, and initial Firebase Firestore user profile sync.
