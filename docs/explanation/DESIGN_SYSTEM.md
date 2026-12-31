# QuranPulse Design System & Visual Constitution

> **Source of Truth:** [`src/app/globals.css`](../../src/app/globals.css) · [`src/lib/theme-a11y.ts`](../../src/lib/theme-a11y.ts) · [`src/lib/icon-system.ts`](../../src/lib/icon-system.ts) · [`src/components/quranpulse/icons/QuranPulseIcons.tsx`](../../src/components/quranpulse/icons/QuranPulseIcons.tsx)

---

## 1. Unified 4-Theme Color & Typography System

Every surface, border, ink, icon, and font stack in QuranPulse adapts uniformly via CSS custom properties (`--qp-*`) toggled by `.qp-theme-dark`, `.qp-theme-sepia`, `.qp-theme-light`, and `.qp-theme-contrast`.

| Theme ID | Malay Label | Mood & Use Case | Swatches (Canvas / Surface / Primary) | Display · Body · Arabic Fonts |
| :--- | :--- | :--- | :--- | :--- |
| `dark` | **Gelap** | Nusantara Malam · Tenang (Default) | `#0a1f1d` · `#12312e` · `#e2b34e` | **Fraunces** · Plus Jakarta Sans · **Amiri** |
| `sepia` | **Sepia** | Mushaf Klasik · Kertas Hangat | `#f6efe0` · `#fcf8ef` · `#8a5805` | **Cormorant Garamond** · Lora · **Scheherazade New** |
| `light` | **Terang** | Siang Cerah · Kontemporari | `#f6f8f7` · `#ffffff` · `#0f6b60` | **Outfit** · DM Sans · **Noto Naskh Arabic** |
| `contrast` | **Kontras** | OLED AAA · Kejelasan Maksimum | `#05110f` · `#0a1d1b` · `#ffd666` | **Lexend** · Lexend · **Noto Sans Arabic** |

### Mathematical WCAG Guarantees (`src/lib/theme-a11y.test.ts`)
- **Primary Ink on Canvas & Surface:** Verified `>= 7.0:1` (**WCAG AAA**) across all 4 themes.
- **Secondary Ink, Muted Ink, Accent, Gold CTA, Terracotta CTA, Prayer Hero Gold:** Verified `>= 4.5:1` (**WCAG AA**) across all 4 themes.
- **`Kontras` Theme Extra Floor:** Primary ink `>= 15.0:1` and muted ink `>= 10.0:1` for low-vision and senior readers.

---

## 2. Dynamic 6-Phase Prayer-Time Atmospheric Sky Engine

`getPrayerAtmosphere(prayerName, themeId)` and `getPrayerSlotVisual(prayerName, themeId, state)` in `src/lib/theme-a11y.ts` synchronize the Prayer Hero card (`PrayerCountdownCard.tsx`) with live JAKIM Malaysian prayer phases:

| Phase ID | Prayer | Visual Atmosphere | Celestial Elements |
| :--- | :--- | :--- | :--- |
| `fajr` | **Subuh** | Deep indigo-emerald dawn twilight | High starfield (`> 0.5`), subtle horizon dawn glow, crescent orb |
| `syuruk` | **Syuruk** | Warm golden-rose sunrise mist | Rising orb, soft clouds, layered hill silhouettes |
| `dhuhr` | **Zohor** | Clear midday sky (`starOpacity: 0`) | Sun rays (`sunRayOpacity > 0`), bright zenith arc |
| `asr` | **Asar** | Amber afternoon slant | Warm afternoon gradient & angled sun glow |
| `maghrib` | **Maghrib** | Crimson-terracotta sunset horizon | Dusk horizon glow, descending orb, darkening foreground hill |
| `isha` | **Isyak** | Nocturnal sanctuary night sky | Bright starfield (`> 0.7`), deep midnight gradient, glowing moon |

- **Interactive Preview:** Tapping the sky phase pill cycles cleanly through `Auto` → `Subuh` → `Syuruk` → `Zohor` → `Asar` → `Maghrib` → `Isyak` → `Auto` (`cyclePrayerPreviewPhase`).
- **5 Micro-Sky Prayer Tiles:** Each of the 5 fardhu slots (`Subuh`, `Zohor`, `Asar`, `Maghrib`, `Isyak`) renders its own micro-sky gradient with elevated border/glow states for `default`, `next`, and `active`.

---

## 3. "Nadi Wahyu" Brand & Icon System

QuranPulse uses a custom icon constitution defined in `src/lib/icon-system.ts` and validated by `src/lib/icon-system.test.ts`:

- **Optical Grid:** `24×24` viewBox, `1.75px` stroke width, `round` line caps & joins.
- **Core Motifs:**
  1. **Oktagram Rub el Hizb** (8-point Nusantara Islamic geometric star).
  2. **Gelombang Nadi Tilawah** (5-bar / 3-bar harmonic audio pulse-wave).
  3. **Lengkung Mihrab & Rehal Mushaf** (open Quran stand & mosque arch).
- **Coverage:** **21 bespoke SVG icons** (`1` brand logo mark, `5` primary navigation tabs, `12` Ibadah hub tools, `3` Home shortcuts) using `currentColor` and duotone fills (`0.18` active / `0.08` inactive) so icons stay 100% theme-uniform.

### Compressed 3D Emblems (`public/assets/aistudio/`)
Six bespoke transparent 3D emblems enrich focal headers (Khatam, Theme Switcher, Qibla, Tasbih, Azan/Notifications, Iqra Excellence). All 6 are optimized to **`256×256` RGBA PNGs** (`palette: true`, `quality: 92`, `compressionLevel: 9`) totaling **`~148 KB`** combined (down 99.2% from 18 MB) for instant mobile rendering.

---

## 4. Mobile Zero-Scroll Cockpit & Inclusivity

- **Mobile Home (`390×844`):** `HomeMobileCockpit.tsx` keeps the entire primary dashboard inside a single viewport (`scrollHeight <= innerHeight + 2`) with zero horizontal overflow; Khatam Planner and **Senarai Semak Ibadah Harian** slide smoothly into an accessible `MobileBottomSheet`.
- **Mod Warga Emas (Senior Mode):** Scales body & Arabic typography upward, boosts contrast emphasis, and hides distracting XP/gamification clutter for elderly users.
- **Mod Uzur / Haid:** Respectfully pauses streak loss and adapts daily prayer/fasting prompts for Muslimat users without judgmental warnings.
