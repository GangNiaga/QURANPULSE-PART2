import { SURAH_LIST } from './quran-data'

export type ArabicFontSizeKey = 'small' | 'medium' | 'large' | 'x-large'
export type TranslationFontSizeKey = 'small' | 'medium' | 'large'
export type QuranReciterId = 'ar.alafasy' | 'ar.husary' | 'ar.abdurrahmaansudais' | 'ar.hudhaify'
export type QuranRepeatMode = 'none' | 'single' | 'surah' | 'continuous' | 'ab-repeat'

export interface ArabicTypographySpec {
  id: ArabicFontSizeKey
  label: string
  fontSizePx: number
  lineHeight: number
}

export interface TranslationTypographySpec {
  id: TranslationFontSizeKey
  label: string
  fontSizePx: number
  lineHeight: number
}

export const ARABIC_FONT_SPECS: Record<ArabicFontSizeKey, ArabicTypographySpec> = {
  small: { id: 'small', label: 'Kecil', fontSizePx: 22, lineHeight: 2.15 },
  medium: { id: 'medium', label: 'Sederhana', fontSizePx: 27, lineHeight: 2.3 },
  large: { id: 'large', label: 'Besar', fontSizePx: 33, lineHeight: 2.4 },
  'x-large': { id: 'x-large', label: 'Sangat Besar', fontSizePx: 40, lineHeight: 2.5 },
}

export const TRANSLATION_FONT_SPECS: Record<TranslationFontSizeKey, TranslationTypographySpec> = {
  small: { id: 'small', label: 'Kecil', fontSizePx: 13, lineHeight: 1.65 },
  medium: { id: 'medium', label: 'Sederhana', fontSizePx: 15, lineHeight: 1.7 },
  large: { id: 'large', label: 'Besar', fontSizePx: 18, lineHeight: 1.75 },
}

export const PLAYBACK_SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5] as const
export const SLEEP_TIMER_OPTIONS = [0, 5, 10, 15, 30] as const

export const QURAN_RECITERS: Array<{
  id: QuranReciterId
  name: string
  nameMs: string
  style: string
}> = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', nameMs: 'Mishary Alafasy', style: 'Murattal Jelas' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', nameMs: 'Syeikh Al-Husary', style: 'Tartil Tajwid' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahman As-Sudais', nameMs: 'Syeikh As-Sudais', style: 'Imam Haramain' },
  { id: 'ar.hudhaify', name: 'Ali Bin Abdurrahman Al-Hudhaify', nameMs: 'Syeikh Al-Hudhaify', style: 'Imam Madinah' },
]

export function getArabicTypographySpec(
  size: ArabicFontSizeKey,
  seniorMode = false
): ArabicTypographySpec {
  const base = ARABIC_FONT_SPECS[size] || ARABIC_FONT_SPECS.medium
  if (!seniorMode) return base
  return {
    ...base,
    fontSizePx: Math.min(46, base.fontSizePx + 4),
    lineHeight: Math.min(2.6, Number((base.lineHeight + 0.05).toFixed(2))),
  }
}

export function getTranslationTypographySpec(
  size: TranslationFontSizeKey,
  seniorMode = false
): TranslationTypographySpec {
  const base = TRANSLATION_FONT_SPECS[size] || TRANSLATION_FONT_SPECS.medium
  if (!seniorMode) return base
  return {
    ...base,
    fontSizePx: Math.min(22, base.fontSizePx + 3),
  }
}

export function getReciterMeta(reciterId: string) {
  return QURAN_RECITERS.find((r) => r.id === reciterId) || QURAN_RECITERS[0]
}

export function getAbsoluteAyahId(surahId: number, ayahNumber: number): number {
  let total = 0
  for (let i = 0; i < surahId - 1 && i < SURAH_LIST.length; i++) {
    total += SURAH_LIST[i].versesCount
  }
  return total + Math.max(1, ayahNumber)
}

export function buildAyahAudioUrl(reciter: QuranReciterId, surahId: number, ayahNumber: number): string {
  const validReciter = QURAN_RECITERS.some((r) => r.id === reciter) ? reciter : 'ar.alafasy'
  const absoluteAyah = getAbsoluteAyahId(surahId, ayahNumber)
  return `https://cdn.islamic.network/quran/audio/128/${validReciter}/${absoluteAyah}.mp3`
}

export interface NextPlaybackResult {
  action: 'play' | 'replay-current' | 'stop'
  surahId: number
  ayahNumber: number
}

export function computeNextPlaybackTarget(params: {
  surahId: number
  ayahNumber: number
  totalAyahs: number
  repeatMode: QuranRepeatMode
  totalSurahs?: number
}): NextPlaybackResult {
  const { surahId, ayahNumber, totalAyahs, repeatMode, totalSurahs = 114 } = params

  if (repeatMode === 'single') {
    return { action: 'replay-current', surahId, ayahNumber }
  }

  if (ayahNumber < totalAyahs) {
    return { action: 'play', surahId, ayahNumber: ayahNumber + 1 }
  }

  if (repeatMode === 'surah') {
    return { action: 'play', surahId, ayahNumber: 1 }
  }

  if (repeatMode === 'continuous' && surahId < totalSurahs) {
    return { action: 'play', surahId: surahId + 1, ayahNumber: 1 }
  }

  return { action: 'stop', surahId, ayahNumber }
}

export interface KhatamProgressSummary {
  pagesReadCount: number
  totalPages: number
  remainingPages: number
  percent: number
  pagesPerDay: number
  pagesPerSolat: number
  nextUnreadPage: number | null
}

export function computeKhatamSummary(
  khatamPages: number[],
  targetDays: number,
  totalPages = 604
): KhatamProgressSummary {
  const uniqueRead = new Set(
    khatamPages.filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPages)
  )
  const pagesReadCount = uniqueRead.size
  const remainingPages = Math.max(0, totalPages - pagesReadCount)
  const percent = Math.round((pagesReadCount / totalPages) * 100)
  const safeDays = Math.max(1, targetDays)
  const pagesPerDay = remainingPages === 0 ? 0 : Math.max(1, Math.ceil(remainingPages / safeDays))
  const pagesPerSolat = pagesPerDay === 0 ? 0 : Number((pagesPerDay / 5).toFixed(1))

  let nextUnreadPage: number | null = null
  for (let p = 1; p <= totalPages; p++) {
    if (!uniqueRead.has(p)) {
      nextUnreadPage = p
      break
    }
  }

  return {
    pagesReadCount,
    totalPages,
    remainingPages,
    percent,
    pagesPerDay,
    pagesPerSolat,
    nextUnreadPage,
  }
}

export function formatSleepTimerRemaining(totalSeconds: number | null): string {
  if (totalSeconds === null || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return ''
  }
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
