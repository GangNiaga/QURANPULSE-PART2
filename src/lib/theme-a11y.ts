/**
 * Pure color-contrast, time-of-day atmospheric hero theme, and accessibility announcement utilities.
 * Decoupled from React components for deterministic WCAG AA/AAA unit testing.
 */

export type ThemeId = 'dark' | 'sepia' | 'light' | 'contrast'

export interface PrayerAtmosphere {
  phaseId: 'fajr' | 'syuruk' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
  phaseLabelMs: string
  gradient: string
  arcStart: string
  arcMid: string
  arcEnd: string
  orbFill: string
  isNight: boolean
}

const PRAYER_ATMOSPHERES: Record<PrayerAtmosphere['phaseId'], PrayerAtmosphere> = {
  fajr: {
    phaseId: 'fajr',
    phaseLabelMs: 'Fajar Subuh',
    gradient: 'linear-gradient(155deg, #133B3F 0%, #0C252C 56%, #08181D 100%)',
    arcStart: '#6CD6C8',
    arcMid: '#E2B34E',
    arcEnd: '#F28B50',
    orbFill: '#F5E9D3',
    isNight: true,
  },
  syuruk: {
    phaseId: 'syuruk',
    phaseLabelMs: 'Sinar Pagi',
    gradient: 'linear-gradient(155deg, #19473F 0%, #10312C 58%, #0A201D 100%)',
    arcStart: '#7CE0CE',
    arcMid: '#F0C451',
    arcEnd: '#F26430',
    orbFill: '#F0C451',
    isNight: false,
  },
  dhuhr: {
    phaseId: 'dhuhr',
    phaseLabelMs: 'Tengah Hari',
    gradient: 'linear-gradient(155deg, #164840 0%, #0E312C 58%, #09201D 100%)',
    arcStart: '#6CD6C8',
    arcMid: '#E8BE5A',
    arcEnd: '#F26430',
    orbFill: '#F26430',
    isNight: false,
  },
  asr: {
    phaseId: 'asr',
    phaseLabelMs: 'Petang Tenang',
    gradient: 'linear-gradient(155deg, #1E443A 0%, #122E29 58%, #0A1E1B 100%)',
    arcStart: '#6CD6C8',
    arcMid: '#E2B34E',
    arcEnd: '#EA6B35',
    orbFill: '#E2B34E',
    isNight: false,
  },
  maghrib: {
    phaseId: 'maghrib',
    phaseLabelMs: 'Senja Maghrib',
    gradient: 'linear-gradient(155deg, #2C3633 0%, #172726 56%, #0B1918 100%)',
    arcStart: '#E2B34E',
    arcMid: '#EA743B',
    arcEnd: '#C2410C',
    orbFill: '#F26430',
    isNight: false,
  },
  isha: {
    phaseId: 'isha',
    phaseLabelMs: 'Malam Isyak',
    gradient: 'linear-gradient(155deg, #103330 0%, #0A2220 58%, #061514 100%)',
    arcStart: '#6CD6C8',
    arcMid: '#ECC46C',
    arcEnd: '#A3D6CC',
    orbFill: '#F5E9D3',
    isNight: true,
  },
}

/**
 * Returns a calm, time-of-day Nusantara atmospheric palette for the Celestial Prayer Arc Hero.
 * Every gradient keeps high luminance contrast with cream `#F7F1E3` and gold `#ECC46C`.
 */
export function getPrayerAtmosphere(prayerName: string): PrayerAtmosphere {
  const normalized = prayerName.trim().toLowerCase()
  if (normalized.includes('subuh') || normalized.includes('fajr')) return PRAYER_ATMOSPHERES.fajr
  if (normalized.includes('syuruk') || normalized.includes('sunrise')) return PRAYER_ATMOSPHERES.syuruk
  if (normalized.includes('zohor') || normalized.includes('dhuhr')) return PRAYER_ATMOSPHERES.dhuhr
  if (normalized.includes('asar') || normalized.includes('asr')) return PRAYER_ATMOSPHERES.asr
  if (normalized.includes('maghrib')) return PRAYER_ATMOSPHERES.maghrib
  return PRAYER_ATMOSPHERES.isha
}

/**
 * Computes WCAG 2.1 relative luminance for a 6-digit hex color string.
 */
export function getRelativeLuminance(hex: string): number {
  const cleaned = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    throw new Error(`Invalid hex color: ${hex}`)
  }
  const r = parseInt(cleaned.slice(0, 2), 16) / 255
  const g = parseInt(cleaned.slice(2, 4), 16) / 255
  const b = parseInt(cleaned.slice(4, 6), 16) / 255

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

/**
 * Computes WCAG 2.1 contrast ratio between two 6-digit hex colors (range 1..21).
 */
export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = getRelativeLuminance(foregroundHex)
  const l2 = getRelativeLuminance(backgroundHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

/**
 * Canonical palette tokens mirrored from globals.css for automated WCAG AA verification.
 */
export const THEME_CONTRAST_TOKENS: Record<
  ThemeId,
  {
    canvas: string
    surface: string
    ink: string
    inkSecondary: string
    inkMuted: string
    goldSolid: string
    goldInk: string
    terracotta: string
    terracottaInk: string
    accent: string
  }
> = {
  dark: {
    canvas: '#0a1f1d',
    surface: '#12312e',
    ink: '#f7f1e3',
    inkSecondary: '#d5e4df',
    inkMuted: '#99b5ae',
    goldSolid: '#e2b34e',
    goldInk: '#091a18',
    terracotta: '#f26430',
    terracottaInk: '#091a18',
    accent: '#6cd6c8',
  },
  sepia: {
    canvas: '#f6efe0',
    surface: '#fcf8ef',
    ink: '#152926',
    inkSecondary: '#2d423e',
    inkMuted: '#4b5e59',
    goldSolid: '#8a5805',
    goldInk: '#fffdf7',
    terracotta: '#b83d12',
    terracottaInk: '#fffdf9',
    accent: '#0f6b60',
  },
  light: {
    canvas: '#f6f8f7',
    surface: '#ffffff',
    ink: '#0d2422',
    inkSecondary: '#2e4844',
    inkMuted: '#465d59',
    goldSolid: '#8a5600',
    goldInk: '#ffffff',
    terracotta: '#c2410c',
    terracottaInk: '#ffffff',
    accent: '#0f6b60',
  },
  contrast: {
    canvas: '#05110f',
    surface: '#0a1d1b',
    ink: '#ffffff',
    inkSecondary: '#e8f4f1',
    inkMuted: '#bdd4ce',
    goldSolid: '#ffd666',
    goldInk: '#05110f',
    terracotta: '#ff7a45',
    terracottaInk: '#05110f',
    accent: '#52f2df',
  },
}

/**
 * Generates polite screen-reader milestone announcements for Tasbih without announcing every single tap.
 */
export function getTasbihMilestoneAnnouncement(count: number, target: number): string | null {
  if (count <= 0) return null
  if (count === target) {
    return `Alhamdulillah, sasaran ${target} zikir selesai.`
  }
  if (count === 33 || count === 66 || count === 99 || (count % 10 === 0 && count < target)) {
    return `Kiraan zikir ${count} daripada ${target}.`
  }
  return null
}
