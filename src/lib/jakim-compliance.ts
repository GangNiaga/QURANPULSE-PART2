// ─── QuranPulse Malaysia JAKIM / KDN Compliance Helper ──────────────
// Deterministic verifier for Quranic Arabic text integrity & KDN Act 326 discipline.

export interface VerificationResult {
  valid: boolean
  surah: number
  ayah: number
  normalizedLength: number
  warnings: string[]
}

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/
const LATIN_CHAR_REGEX = /[A-Za-z]/

/**
 * Verifies that a Quranic verse payload contains valid Arabic script,
 * has valid surah/ayah coordinates, and does not accidentally embed Rumi/Latin
 * transliteration inside the mushaf Arabic field (KDN Act 326 / JAKIM 2024 Perkara 6(d)).
 */
export function verifyTeksQuran(
  surah: number,
  ayah: number,
  text: string
): VerificationResult {
  const warnings: string[] = []
  const trimmed = (text || '').trim()

  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    warnings.push('Nombor surah tidak sah (mesti antara 1 hingga 114).')
  }

  if (!Number.isInteger(ayah) || ayah < 1) {
    warnings.push('Nombor ayat tidak sah (mesti >= 1).')
  }

  if (!trimmed) {
    warnings.push('Teks ayat Al-Quran kosong.')
  } else {
    if (!ARABIC_CHAR_REGEX.test(trimmed)) {
      warnings.push('Teks tidak mengandungi aksara Arab Rasm Uthmani.')
    }
    if (LATIN_CHAR_REGEX.test(trimmed)) {
      warnings.push(
        'Teks mushaf Al-Quran mengandungi aksara Rumi/Latin yang tidak dibenarkan di bawah Garis Panduan JAKIM 2024 Perkara 6(d).'
      )
    }
  }

  return {
    valid: warnings.length === 0,
    surah,
    ayah,
    normalizedLength: trimmed.length,
    warnings,
  }
}

export const INDEPENDENT_DISCLAIMER_MS =
  'QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Panduan disediakan berpandukan manhaj Ahli Sunnah Wal Jamaah (Mazhab Al-Syafi‘i) untuk rujukan harian.'
