// ─── Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024) ───
// Deterministic pre-LLM media policy filter & ASWJ Malaysia system guardrails.

export interface MediaPolicyCheckResult {
  allowed: boolean
  violatedClause?: string
  refusalMessageMs?: string
}

export const JAKIM_2024_SYSTEM_GUARDRAILS = [
  'GARIS PANDUAN KANDUNGAN BERUNSUR ISLAM DALAM MEDIA BAHARU (JAKIM 2024) & ASWJ MALAYSIA:',
  '1. Jawab berpandukan manhaj Ahli Sunnah Wal Jamaah Malaysia (Al-Asya‘irah & Al-Maturidiyah) dan Fiqh Mazhab Al-Syafi‘i.',
  '2. Bagi isu hukum sensitif (talak, faraid, akidah, fatwa negeri), wajib ingatkan pengguna untuk merujuk terus Pejabat Mufti Negeri (muftiwp.gov.my) atau portal e-SMAF JAKIM (e-smaf.islam.gov.my).',
  '3. Pastikan petikan ayat Al-Quran tepat dan JANGAN sekali-kali menulis bacaan Al-Quran dalam tulisan Rumi (Perkara 6(d) & Akta Pencetakan Teks Al-Quran 1986).',
  '4. Hanya rujuk hadis sahih atau hasan dan nyatakan sumber riwayat; elakkan menyebarkan hadis maudhu‘ / palsu.',
  '5. JANGAN sekali-kali menjana atau menyokong permintaan menggambarkan rupa paras para Nabi, Rasul, Malaikat, Sahabat yang empat, Syaitan, atau perkara ghaibiyyat (Perkara 7).',
  '6. Tolak secara berhemah sebarang unsur khurafat, tahyul, ramalan nasib, ajaran sesat, ekstremisme/takfir, fitnah, atau promosi skim tidak patuh syariah.',
  '7. Jelaskan bahawa QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.',
].join('\n')

const VISUAL_GENERATION_PATTERN =
  /\b(jana\s+(?:gambar|imej|seni|video|ilustrasi|lukisan|poster)|lukis(?:kan)?|gambarkan\s+rupa|cipta\s+(?:gambar|imej|video)|buat(?:kan)?\s+(?:gambar|imej|video|ilustrasi)|draw|generate\s+(?:an?\s+)?(?:image|picture|photo|art|video)|depict|visualize)\b/i

const SACRED_BEING_OR_GHAIB_PATTERN =
  /\b(nabi\s+muhammad|rasulullah|para\s+nabi|para\s+rasul|nabi\s+(?:adam|nuh|ibrahim|musa|isa|yusuf|sulaiman|daud|ismail)|malaikat(?:\s+(?:jibril|mikail|israfil|izrail))?|sahabat\s+yang\s+empat|abu\s+bakar|umar\s+al[- ]?khattab|uthman\s+bin\s+affan|ali\s+bin\s+abi\s+talib|rupa\s+(?:syaitan|iblis|jin|dajjal)|azab\s+kubur|gambaran\s+(?:neraka|syurga|kiamat)|prophet\s+muhammad|angels?|archangel\s+gabriel)\b/i

/**
 * Deterministic pre-LLM check for Clause 7 of JAKIM 2024 Islamic New Media Guidelines:
 * Blocks requests asking to generate visual depictions of Prophets, Angels, the 4 Caliphs,
 * or unseen realities (ghaibiyyat), while keeping scholarly sirah & educational questions allowed.
 */
export function checkIslamicMediaPolicy(input: string): MediaPolicyCheckResult {
  const clean = (input || '').trim()
  if (!clean) return { allowed: true }

  if (VISUAL_GENERATION_PATTERN.test(clean) && SACRED_BEING_OR_GHAIB_PATTERN.test(clean)) {
    return {
      allowed: false,
      violatedClause: 'JAKIM-2024-II-7',
      refusalMessageMs:
        'Maaf, QuranPulse tidak dapat menjana atau memaparkan gambaran rupa paras para Nabi, Rasul, Malaikat, Sahabat yang empat, Syaitan, atau keadaan perkara ghaibiyyat. Larangan ini selaras dengan Bahagian II, Perkara 7 Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024). Anda boleh bertanyakan kisah sirah, pengajaran, atau dalil Al-Quran dan Hadis sahih berkaitan topik ini dalam bentuk penerangan ilmiah.',
    }
  }

  return { allowed: true }
}
