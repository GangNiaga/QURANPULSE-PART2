// ─── QuranPulse Malaysia Seasonal & Friday Context Engine ──────────────
// Pure, deterministic context selector for Malaysian Islamic calendar moments
// (Ramadhan, Hari Jumaat, Syawal Puasa 6, Awal Zulhijjah, & Daily Tabayyun).

export type SeasonalContextKind = 'friday' | 'ramadhan' | 'syawal' | 'zulhijjah' | 'daily'

export type IbadahDeepLinkView =
  | 'hadith'
  | 'khutbah'
  | 'prayer'
  | 'tracker'
  | 'tasbih'
  | 'tahlil'
  | 'qadha'
  | 'musafir'

export type SeasonalActionTarget =
  | { type: 'quran'; surahId?: number; ayah?: number }
  | { type: 'ibadah'; view: IbadahDeepLinkView }

export interface SeasonalContextAction {
  id: string
  label: string
  target: SeasonalActionTarget
}

export interface SeasonalContextCard {
  kind: SeasonalContextKind
  badge: string
  title: string
  subtitle: string
  isFriday: boolean
  fridayNote?: string
  actions: SeasonalContextAction[]
}

export interface HijriDateInput {
  day: number
  month: number
  monthNameMs: string
  year: number
}

const SURAH_AL_KAHFI_ACTION: SeasonalContextAction = {
  id: 'read-al-kahfi',
  label: 'Baca Surah Al-Kahfi',
  target: { type: 'quran', surahId: 18, ayah: 1 },
}

/**
 * Determine day of week in Asia/Kuala_Lumpur (0 = Sun .. 5 = Fri .. 6 = Sat)
 * so Malaysian Jumaat detection stays exact even if user device clock differs.
 */
export function getMalaysiaWeekdayIndex(date: Date): number {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kuala_Lumpur',
      weekday: 'short',
    }).format(date)
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    }
    return map[weekday] ?? date.getDay()
  } catch {
    return date.getDay()
  }
}

/**
 * Determines the active Malaysian Islamic seasonal / Friday context card.
 * Priority: Ramadhan > Hari Jumaat > Syawal (Puasa 6) > Awal Zulhijjah (1–13) > Daily Tabayyun.
 */
export function getMalaysiaSeasonalContext(
  date: Date,
  hijri: HijriDateInput
): SeasonalContextCard {
  const isFriday = getMalaysiaWeekdayIndex(date) === 5

  // 1. Bulan Ramadhan (Hijri month 9)
  if (hijri.month === 9) {
    const actions: SeasonalContextAction[] = [
      {
        id: 'ramadhan-imsak-berbuka',
        label: 'Waktu Imsak & Berbuka',
        target: { type: 'ibadah', view: 'prayer' },
      },
      {
        id: 'ramadhan-tadarus',
        label: 'Tadarus 30 Juz',
        target: { type: 'quran' },
      },
      {
        id: 'ramadhan-tahlil',
        label: 'Tahlil & Doa Arwah',
        target: { type: 'ibadah', view: 'tahlil' },
      },
    ]
    if (isFriday) {
      actions.push(SURAH_AL_KAHFI_ACTION)
    }

    return {
      kind: 'ramadhan',
      badge: 'MOD RAMADHAN MALAYSIA',
      title: 'Ramadhan Kareem — Tadarus & Berbuka',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Semak waktu imsak, berbuka & sasaran tadarus harian`,
      isFriday,
      fridayNote: isFriday
        ? 'Jumaat di bulan Ramadhan · Hidupkan sunnah Surah Al-Kahfi, perbanyakkan selawat & dengarkan Khutbah Jumaat.'
        : undefined,
      actions,
    }
  }

  // 2. Hari Jumaat (Sayyidul Ayyam)
  if (isFriday) {
    return {
      kind: 'friday',
      badge: 'SUNNAH HARI JUMAAT',
      title: 'Hidupkan Sunnah Hari Jumaat',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Sayyidul Ayyam — Al-Kahfi, khutbah & selawat`,
      isFriday: true,
      actions: [
        SURAH_AL_KAHFI_ACTION,
        {
          id: 'friday-khutbah',
          label: 'e-Khutbah Jumaat',
          target: { type: 'ibadah', view: 'khutbah' },
        },
        {
          id: 'friday-tahlil',
          label: 'Tahlil & Doa Arwah',
          target: { type: 'ibadah', view: 'tahlil' },
        },
      ],
    }
  }

  // 3. Bulan Syawal (Hijri month 10)
  if (hijri.month === 10) {
    return {
      kind: 'syawal',
      badge: 'SYAWAL · PUASA 6 & QADHA',
      title: 'Kejar Pahala Puasa Sunat 6 Syawal',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Ganjaran seumpama berpuasa sepanjang tahun`,
      isFriday: false,
      actions: [
        {
          id: 'syawal-qadha',
          label: 'Jejak Qadha & Puasa 6',
          target: { type: 'ibadah', view: 'qadha' },
        },
        {
          id: 'syawal-hadith',
          label: 'Semak Hadis Syawal',
          target: { type: 'ibadah', view: 'hadith' },
        },
      ],
    }
  }

  // 4. Awal Zulhijjah & Hari Tasyrik (Hijri month 12, days 1-13)
  if (hijri.month === 12 && hijri.day >= 1 && hijri.day <= 13) {
    return {
      kind: 'zulhijjah',
      badge: 'ZULHIJJAH · TAKBIR & ARAFAH',
      title: '10 Hari Terbaik Zulhijjah & Arafah',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Perbanyakkan takbir, tahmid, tahlil & puasa Arafah`,
      isFriday: false,
      actions: [
        {
          id: 'zulhijjah-tasbih',
          label: 'Tasbih & Takbir',
          target: { type: 'ibadah', view: 'tasbih' },
        },
        {
          id: 'zulhijjah-prayer',
          label: 'Waktu Solat',
          target: { type: 'ibadah', view: 'prayer' },
        },
      ],
    }
  }

  // 5. Default Daily · Tabayyun & Tahlil Keluarga
  return {
    kind: 'daily',
    badge: '1 HARI 1 SUNNAH · MALAYSIA',
    title: 'Tahlil Keluarga, Musafir & Semak Hadis',
    subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Amalkan tabayyun & hidupkan amalan sunnah harian`,
    isFriday: false,
    actions: [
      {
        id: 'daily-tahlil',
        label: 'Tahlil 13 Langkah',
        target: { type: 'ibadah', view: 'tahlil' },
      },
      {
        id: 'daily-musafir',
        label: 'Panduan Musafir',
        target: { type: 'ibadah', view: 'musafir' },
      },
      {
        id: 'daily-hadith-tabayyun',
        label: 'Semak Hadis Sahih',
        target: { type: 'ibadah', view: 'hadith' },
      },
    ],
  }
}
