# Contributing to QuranPulse

Thank you for helping improve **QuranPulse** — an independent, ad-free, PDPA 2024-compliant Al-Quran, Iqra, and Ibadah companion for Malaysia.

---

## 1. Local Development Workflow

```bash
# 1. Install packages
npm install

# 2. Copy environment template and add your GEMINI_API_KEY
cp .env.example .env.local

# 3. Run the custom Next.js + WebSocket server
npm run dev
```

### Required Checks Before Every Pull Request

Every PR (whether authored by a human developer or assisted by an AI coding agent) must pass all three checks cleanly:

```bash
# 1. Unit tests (all 86 tests across src/lib/*.test.ts must pass)
npx --yes tsx --test src/lib/*.test.ts

# 2. ESLint (0 errors, 0 warnings — includes Firestore Security Rules lint)
npm run lint

# 3. Production Next.js build & strict TypeScript verification
npm run build
```

---

## 2. Branch & Commit Conventions

Use descriptive branch names:
- `feat/<short-topic>` — new user-facing capabilities
- `fix/<short-topic>` — bug fixes or accessibility repairs
- `docs/<short-topic>` — documentation updates
- `refactor/<short-topic>` — internal cleanup with no behavior change
- `security/<short-topic>` — rule hardening or dependency patches

Follow **[Conventional Commits 1.0.0](https://www.conventionalcommits.org/)**:

```text
feat(ibadah): add daily Senarai Semak cloud sync
fix(a11y): improve offline banner contrast in PWAInstallBanner
docs(api): document WebMCP browser tools and live-ws framing
security(ws): enforce Origin allowlist and 3-session IP cap
```

---

## 3. Engineering & UI Standards

### Code Architecture
- **Strict TypeScript:** Avoid `any`; export typed contracts and interfaces.
- **Decouple Pure Logic:** Place domain calculations, formatters, parsers, and state transitions in pure modules under `src/lib/` paired with deterministic `node:test` specs in `src/lib/*.test.ts`.
- **Server-Side Secrets Only:** Never import or reference `GEMINI_API_KEY` or server credentials in `'use client'` modules or `NEXT_PUBLIC_*` variables.
- **Local-First First:** New user preferences or progress features must persist cleanly to Zustand (`localStorage`) offline before adding optional Firestore sync.

### Theme & Accessibility Discipline
- **Zero Hardcoded Theme Colors:** Always bind UI surfaces, borders, text, and interactive states to semantic `--qp-*` CSS custom properties in `src/app/globals.css` so all 4 themes (`Gelap`, `Sepia`, `Terang`, `Kontras`) stay uniform.
- **WCAG AA / AAA Contrast:** Any change to theme tokens or prayer-sky palettes must pass `src/lib/theme-a11y.test.ts` (`>= 4.5:1` AA, `>= 7:1` primary AAA, `>= 15:1` on `Kontras`).
- **Mobile Zero-Scroll (`390×844`):** Keep the primary Home cockpit free of horizontal overflow and avoid bloating above-the-fold vertical height on mobile; place secondary panels in `MobileBottomSheet`.
- **Accessible Controls:** Use native `<button>`, `<a>`, `<input>` with labels or `aria-label`; never use clickable `<div>` elements.

### Firestore Schema Synchronization
If you add or modify any synced user field or subcollection, you **must** update all four artifacts together:
1. [`firebase-blueprint.json`](./firebase-blueprint.json)
2. [`firestore.rules`](./firestore.rules)
3. [`src/lib/firebase-sync.ts`](./src/lib/firebase-sync.ts) (plus `FirebaseSyncProvider.tsx` fingerprint if needed)
4. [`security_spec.md`](./security_spec.md) & [`docs/reference/FIREBASE_SCHEMA.md`](./docs/reference/FIREBASE_SCHEMA.md)

---

## 4. Malaysian Islamic Content & Compliance Guidelines

- **Language:** Write user-facing UI text in warm, clear **Bahasa Melayu**; write source code, identifiers, and technical docs in English (preserving authentic Malay Islamic terminology).
- **Independent Initiative Disclaimer:** Never present QuranPulse as an official JAKIM application. Maintain the non-fatwa disclaimer directing users to Pejabat Mufti Negeri for formal religious rulings.
- **Quranic Script Integrity:** Preserve Uthmani Arabic script faithfully; **never** add Rumi transliteration over Quranic verses in Tahlil or Mushaf views (enforced by unit tests in `src/lib/quranpulse-features.test.ts`).
- **JAKIM 2024 Media Safety:** Preserve `checkIslamicMediaPolicy` and `JAKIM_2024_SYSTEM_GUARDRAILS` in `src/app/api/ustaz-ai/route.ts`.

---

## 5. AI-Assisted Contributions

AI coding tools are welcome in this repository provided that:
1. The contributor reads and follows [`AGENTS.md`](./AGENTS.md).
2. All generated logic includes or preserves deterministic unit tests (`node:test`).
3. Changes are verified visually (for UI changes) and pass `npm run build`, `npm run lint`, and `npx --yes tsx --test src/lib/*.test.ts` with zero warnings.
