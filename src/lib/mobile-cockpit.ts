import type { ActiveTab, IbadahSubTab } from '@/stores/quranpulse-store'

export type HomeDeckTabId = 'ayat' | 'hikmah' | 'hadis' | 'sunnah'

export interface HomeDeckTabMeta {
  id: HomeDeckTabId
  label: string
  shortLabel: string
}

export const HOME_DECK_TABS: readonly HomeDeckTabMeta[] = [
  { id: 'ayat', label: 'Ayat Hari Ini', shortLabel: 'Ayat' },
  { id: 'hikmah', label: 'Hikmah Sahabat', shortLabel: 'Hikmah' },
  { id: 'hadis', label: 'Hadis Harian', shortLabel: 'Hadis' },
  { id: 'sunnah', label: 'Sunnah MY', shortLabel: 'Sunnah' },
] as const

/**
 * Cycles the Home daily card deck forward (+1) or backward (-1) with wrap-around.
 */
export function cycleHomeDeckTab(current: HomeDeckTabId, delta: 1 | -1): HomeDeckTabId {
  const idx = HOME_DECK_TABS.findIndex((t) => t.id === current)
  const safeIdx = idx === -1 ? 0 : idx
  const nextIdx = (safeIdx + delta + HOME_DECK_TABS.length) % HOME_DECK_TABS.length
  return HOME_DECK_TABS[nextIdx].id
}

/**
 * Formats a compact 1-based position label (e.g. "1/4") for the active daily inspiration deck tab.
 */
export function getHomeDeckIndexLabel(current: HomeDeckTabId): string {
  const idx = HOME_DECK_TABS.findIndex((t) => t.id === current)
  const pos = idx === -1 ? 1 : idx + 1
  return `${pos}/${HOME_DECK_TABS.length}`
}

export type HomeQuickDockId = 'fahami' | 'wakaf-qr' | 'hadith' | 'edge-ai'

export interface HomeQuickDockItem {
  id: HomeQuickDockId
  label: string
  ariaLabel: string
  accent: 'gold' | 'featured-gold' | 'emerald' | 'accent'
}

/**
 * Unified 4-slot thumb-zone command dock at the bottom of the mobile Home cockpit.
 * Theme-harmonized (no hardcoded clashing brand slabs) and ordered by daily Malaysian usage.
 */
export const HOME_QUICK_DOCK_ITEMS: readonly HomeQuickDockItem[] = [
  {
    id: 'fahami',
    label: 'Fahami',
    ariaLabel: 'Buka latihan kosa kata Fahami Solat',
    accent: 'gold',
  },
  {
    id: 'wakaf-qr',
    label: 'Wakaf QR',
    ariaLabel: 'Buka imbasan pantas Wakaf Al-Quran QR TnG',
    accent: 'featured-gold',
  },
  {
    id: 'hadith',
    label: 'myHadith',
    ariaLabel: 'Buka rujukan dan semakan hadis myHadith',
    accent: 'emerald',
  },
  {
    id: 'edge-ai',
    label: 'Edge AI',
    ariaLabel: 'Buka studio Edge AI dan WebMCP tempatan',
    accent: 'accent',
  },
] as const

export type IbadahToolKey = Exclude<IbadahSubTab, 'hub'>

export interface IbadahHubItem {
  key: IbadahToolKey
  label: string
  shortLabel: string
  groupId: 'solat' | 'amalan' | 'fiqh'
  accent: 'gold' | 'accent' | 'emerald' | 'terracotta'
}

export interface IbadahHubGroup {
  id: 'solat' | 'amalan' | 'fiqh'
  title: string
  items: readonly IbadahHubItem[]
}

/**
 * Organized 3x4 Mobile Zero-Scroll Ibadah Hub (12 tools grouped into 3 semantic rows of 4).
 */
export const IBADAH_HUB_GROUPS: readonly IbadahHubGroup[] = [
  {
    id: 'solat',
    title: 'Solat & Harian',
    items: [
      { key: 'prayer', label: 'Waktu Solat', shortLabel: 'Waktu', groupId: 'solat', accent: 'gold' },
      { key: 'tracker', label: 'Rekod Solat', shortLabel: 'Rekod', groupId: 'solat', accent: 'emerald' },
      { key: 'qibla', label: 'Arah Kiblat', shortLabel: 'Kiblat', groupId: 'solat', accent: 'accent' },
      { key: 'tasbih', label: 'Tasbih Digital', shortLabel: 'Tasbih', groupId: 'solat', accent: 'terracotta' },
    ],
  },
  {
    id: 'amalan',
    title: 'Amalan & Ilmu',
    items: [
      { key: 'amalan', label: 'Doa & Zikir', shortLabel: 'Amalan', groupId: 'amalan', accent: 'accent' },
      { key: 'tahlil', label: 'Tahlil & Arwah', shortLabel: 'Tahlil', groupId: 'amalan', accent: 'gold' },
      { key: 'hadith', label: 'myHadith', shortLabel: 'Hadis', groupId: 'amalan', accent: 'emerald' },
      { key: 'khutbah', label: 'e-Khutbah', shortLabel: 'Khutbah', groupId: 'amalan', accent: 'terracotta' },
    ],
  },
  {
    id: 'fiqh',
    title: 'Fiqh & Sumbangan',
    items: [
      { key: 'musafir', label: 'Solat Musafir', shortLabel: 'Musafir', groupId: 'fiqh', accent: 'accent' },
      { key: 'qadha', label: 'Qadha Puasa', shortLabel: 'Qadha', groupId: 'fiqh', accent: 'terracotta' },
      { key: 'wakaf', label: 'Wakaf & Fidyah', shortLabel: 'Wakaf', groupId: 'fiqh', accent: 'gold' },
      { key: 'kalendar', label: 'Kalendar Hijri', shortLabel: 'Kalendar', groupId: 'fiqh', accent: 'emerald' },
    ],
  },
] as const

export const ALL_IBADAH_HUB_ITEMS: readonly IbadahHubItem[] = IBADAH_HUB_GROUPS.flatMap((g) => g.items)

export function getIbadahToolMeta(view: IbadahSubTab): IbadahHubItem | null {
  if (view === 'hub') return null
  return ALL_IBADAH_HUB_ITEMS.find((item) => item.key === view) ?? null
}

/**
 * Determines whether the mobile shell should lock to an exact 100dvh zero-page-scroll frame
 * (where internal regions handle their own scroll if needed, like Chat messages or Quran lists).
 */
export function isLockedMobileViewport(activeTab: ActiveTab, ibadahView: IbadahSubTab): boolean {
  if (activeTab === 'home') return true
  if (activeTab === 'ustaz-ai') return true
  if (activeTab === 'quran') return true
  if (activeTab === 'ibadah' && (ibadahView === 'hub' || ibadahView === 'tasbih')) return true
  return false
}

/**
 * Evaluates whether a mobile Home layout's aggregate sticky chrome stays within the 15% cap.
 */
export function computeStickyChromeRatio(fixedChromeHeightPx: number, viewportHeightPx: number): number {
  if (viewportHeightPx <= 0) return 1
  return Number((fixedChromeHeightPx / viewportHeightPx).toFixed(4))
}

/**
 * Computes Malaysian Waktu Dhuha start time from Syuruk (+28 min per JAKIM / Pejabat Mufti WP guideline).
 */
export function computeDhuhaTime(syurukTime: string, offsetMinutes = 28): string {
  const match = /^(\d{1,2}):(\d{2})/.exec((syurukTime || '').trim())
  if (!match) return '07:36'
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours > 23 || minutes > 59) {
    return '07:36'
  }
  const total = (hours * 60 + minutes + offsetMinutes) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export type IbadahChecklistItemId = 'solat-5' | 'tilawah' | 'dhuha' | 'zikir' | 'mathurat'

export interface IbadahChecklistItem {
  id: IbadahChecklistItemId
  label: string
  category: string
  xp: number
}

/**
 * Daily Ibaadah Checklist inspired by QalbyApp, adapted for Malaysian daily routine.
 */
export const IBADAH_CHECKLIST_ITEMS: readonly IbadahChecklistItem[] = [
  { id: 'solat-5', label: 'Solat 5 Waktu Tepat Masa', category: 'Wajib', xp: 20 },
  { id: 'tilawah', label: 'Bacaan Al-Quran Harian', category: 'Mushaf', xp: 15 },
  { id: 'dhuha', label: 'Solat Sunat Dhuha', category: 'Sunnah', xp: 15 },
  { id: 'zikir', label: 'Zikir & Tasbih 33x', category: 'Zikir', xp: 10 },
  { id: 'mathurat', label: 'Al-Mathurat / Doa Harian', category: 'Pelindung', xp: 15 },
] as const

export function summarizeIbadahChecklist(completedIds: readonly string[]): {
  completed: number
  total: number
  percent: number
} {
  const validSet = new Set<string>(IBADAH_CHECKLIST_ITEMS.map((item) => item.id))
  const uniqueCompleted = new Set(completedIds.filter((id) => validSet.has(id)))
  const total = IBADAH_CHECKLIST_ITEMS.length
  const completed = uniqueCompleted.size
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0
  return { completed, total, percent }
}

export interface QuickJumpSurahCandidate {
  id: number
  nameMs: string
  nameEn?: string
  versesCount: number
}

export interface QuickJumpMatch {
  surahId: number
  surahNameMs: string
  ayahNumber: number
  versesCount: number
}

export interface QuickJumpPreset {
  label: string
  subtitle: string
  surahId: number
  ayahNumber: number
}

export const POPULAR_QUICK_JUMP_SURAHS: readonly QuickJumpPreset[] = [
  { label: 'Ayat Kursi', subtitle: 'Al-Baqarah · 2:255', surahId: 2, ayahNumber: 255 },
  { label: 'Al-Kahfi', subtitle: 'Jumaat · 18:1', surahId: 18, ayahNumber: 1 },
  { label: 'Yasin', subtitle: 'Hati Quran · 36:1', surahId: 36, ayahNumber: 1 },
  { label: 'Al-Waqiah', subtitle: 'Rezeki · 56:1', surahId: 56, ayahNumber: 1 },
  { label: 'Al-Mulk', subtitle: 'Sebelum Tidur · 67:1', surahId: 67, ayahNumber: 1 },
  { label: 'Al-Ikhlas', subtitle: '3 Qul · 112:1', surahId: 112, ayahNumber: 1 },
] as const

function normalizeSurahToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’`-]/g, '')
    .replace(/\s+/g, '')
}

const MALAY_SURAH_ALIASES: Readonly<Record<string, { surahId: number; defaultAyah?: number }>> = {
  ayatkursi: { surahId: 2, defaultAyah: 255 },
  kursi: { surahId: 2, defaultAyah: 255 },
  alkahfi: { surahId: 18 },
  kahfi: { surahId: 18 },
  yasin: { surahId: 36 },
  yaasin: { surahId: 36 },
  yaseen: { surahId: 36 },
  arrahman: { surahId: 55 },
  rahman: { surahId: 55 },
  alwaqiah: { surahId: 56 },
  waqiah: { surahId: 56 },
  almulk: { surahId: 67 },
  mulk: { surahId: 67 },
  adduha: { surahId: 93 },
  dhuha: { surahId: 93 },
  alinsyirah: { surahId: 94 },
  insyirah: { surahId: 94 },
  alikhlas: { surahId: 112 },
  ikhlas: { surahId: 112 },
}

/**
 * Parses flexible Malaysian Quick Jump queries such as "2:255", "18 10", "Al-Kahfi 10", "Yasin", or "67".
 */
export function parseQuranQuickJump(
  rawInput: string,
  surahs: readonly QuickJumpSurahCandidate[]
): QuickJumpMatch | null {
  const cleaned = rawInput.trim()
  if (!cleaned || surahs.length === 0) return null

  // Pattern 1: Numeric "surah:ayah" or "surah ayah" or "surah"
  const numMatch = /^(\d{1,3})(?:[:\s.,/-]+(\d{1,3}))?$/.exec(cleaned)
  if (numMatch) {
    const surahId = Number(numMatch[1])
    const surah = surahs.find((s) => s.id === surahId)
    if (!surah) return null
    const requestedAyah = numMatch[2] ? Number(numMatch[2]) : 1
    const ayahNumber = Math.max(1, Math.min(surah.versesCount, requestedAyah))
    return {
      surahId: surah.id,
      surahNameMs: surah.nameMs,
      ayahNumber,
      versesCount: surah.versesCount,
    }
  }

  // Pattern 2: Name + optional ayah number (e.g. "Al-Kahfi 10", "Baqarah:255", "Yasin")
  const textMatch = /^(.+?)(?:[:\s]+(\d{1,3}))?$/.exec(cleaned)
  if (!textMatch) return null
  const namePart = normalizeSurahToken(textMatch[1])
  if (!namePart) return null

  const alias = MALAY_SURAH_ALIASES[namePart]
  if (alias) {
    const aliasedSurah = surahs.find((s) => s.id === alias.surahId)
    if (aliasedSurah) {
      const requestedAyah = textMatch[2] ? Number(textMatch[2]) : (alias.defaultAyah ?? 1)
      const ayahNumber = Math.max(1, Math.min(aliasedSurah.versesCount, requestedAyah))
      return {
        surahId: aliasedSurah.id,
        surahNameMs: aliasedSurah.nameMs,
        ayahNumber,
        versesCount: aliasedSurah.versesCount,
      }
    }
  }

  const trimmedStem = namePart.length > 4 && namePart.endsWith('i') ? namePart.slice(0, -1) : namePart

  const found =
    surahs.find((s) => normalizeSurahToken(s.nameMs) === namePart) ||
    surahs.find((s) => normalizeSurahToken(s.nameMs).includes(namePart)) ||
    surahs.find((s) => normalizeSurahToken(s.nameMs).includes(trimmedStem)) ||
    surahs.find((s) => s.nameEn && normalizeSurahToken(s.nameEn).includes(namePart))

  if (!found) return null
  const requestedAyah = textMatch[2] ? Number(textMatch[2]) : 1
  const ayahNumber = Math.max(1, Math.min(found.versesCount, requestedAyah))
  return {
    surahId: found.id,
    surahNameMs: found.nameMs,
    ayahNumber,
    versesCount: found.versesCount,
  }
}

/**
 * Approved bespoke 3D smoked-glass & molten-gold emblems (deployed at 40px-64px hero/modal scale;
 * never scaled down into 24px bottom navigation tabs).
 */
export const BESPOKE_3D_ASSETS = {
  qibla: '/assets/aistudio/image_6_c4ea7c70.png',
  azan: '/assets/aistudio/image_3_720cfcf9.png',
  tasbih: '/assets/aistudio/image_7_2e3ca6d3.png',
  quickJump: '/assets/aistudio/image_5_7388940e.png',
  themeMedallion: '/assets/aistudio/image_4_677ac025.png',
  khatamEmblem: '/assets/aistudio/image_8_e819008d.png',
} as const

