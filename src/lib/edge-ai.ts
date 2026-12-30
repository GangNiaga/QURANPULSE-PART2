// Pure On-Device Edge AI Engines for QuranPulse (Fasa 1–3)
// Inspired by Google AI Edge Gallery, Eloquent, Foresight & EmbeddingGemma 2.
// Runs 100% locally with zero network roundtrips ("0 Bytes Keluar") and full offline support.

export type EloquentTextStyle = 'tadabbur' | 'kuliah' | 'doa' | 'whatsapp'

export interface IslamicVocabTerm {
  id: string
  canonical: string
  variants: string[]
  category: 'tajwid' | 'fiqh' | 'quran' | 'malaysia' | 'ibadah'
  meaningMs?: string
}

export interface EloquentPolishResult {
  rawText: string
  polishedText: string
  fillersRemoved: number
  restartsCleaned: number
  termsCorrected: number
  correctedTerms: string[]
  wordCount: number
  speakingWpm: number
  style: EloquentTextStyle
}

export interface KuliahSynthesisInput {
  title?: string
  speaker?: string
  shorthandBullets: string
  transcript: string
  customVocab?: IslamicVocabTerm[]
}

export interface KuliahNoteSynthesis {
  id: string
  title: string
  speaker: string
  createdAt: string
  keyTakeaways: string[]
  detectedReferences: string[]
  actionItems: string[]
  polishedSummary: string
  markdownExport: string
}

export interface LocalKnowledgeDoc {
  id: string
  title: string
  category: 'tadabbur' | 'kuliah' | 'kamus' | 'umrah' | 'fiqh'
  content: string
  ref?: string
  tags?: string[]
}

export interface LocalSearchHit {
  doc: LocalKnowledgeDoc
  score: number
  matchedTerms: string[]
}

export interface UstazAgentSkill {
  id: string
  name: string
  category: 'ibadah' | 'quran' | 'ilmu' | 'iqra'
  description: string
  promptContext: string
  defaultEnabled: boolean
}

export interface IqraDecisionInput {
  expected: string
  heard: string
  tajwidRule?: string
}

export interface IqraDecisionResult {
  verdict: 'lancar' | 'perlu-ulang' | 'semak-makhraj'
  pass: boolean
  score: number
  confidence: number
  ruleChecked: string
  nextStepMs: string
}

export interface EdgeCapabilities {
  online: boolean
  webGpu: boolean
  webAssembly: boolean
  chromePromptApi: boolean
  speechRecognition: boolean
  indexedDb: boolean
  webMcp: 'document' | 'navigator' | 'unavailable'
  liteRtNative: boolean
  tier: 'native-npu' | 'webgpu-edge' | 'local-cpu'
}

export interface UmrahOfflinePack {
  id: string
  title: string
  subtitle: string
  sizeKb: number
  entries: Array<{
    title: string
    arabic?: string
    malay: string
    reference?: string
  }>
}

// ─── Personalized Malaysian Islamic Vocabulary Dictionary (Eloquent-inspired) ──

export const DEFAULT_ISLAMIC_VOCABULARY: IslamicVocabTerm[] = [
  {
    id: 'idgham-maal-ghunnah',
    canonical: "Idgham Ma'al Ghunnah",
    variants: ['idgham maal gunnah', 'idgam maal ghunnah', 'idgham mal gunah', 'idgam mal gunnah'],
    category: 'tajwid',
    meaningMs: 'Memasukkan nun mati/tanwin ke huruf ي ن م و dengan dengung 2 harakat.',
  },
  {
    id: 'ikhfa-haqiqi',
    canonical: "Ikhfa' Haqiqi",
    variants: ['ikhfa hakiki', 'ikfa hakiki', 'ikhfak hakiki', 'ikhfa haqiqi'],
    category: 'tajwid',
    meaningMs: 'Menyamarkan bunyi nun mati/tanwin antara izhar dan idgham berserta dengung.',
  },
  {
    id: 'izhar-halqi',
    canonical: 'Izhar Halqi',
    variants: ['izhar halki', 'izar halqi', 'izar halki'],
    category: 'tajwid',
    meaningMs: 'Membaca nun mati/tanwin dengan jelas tanpa dengung bertemu 6 huruf halkum.',
  },
  {
    id: 'qalqalah-kubra',
    canonical: 'Qalqalah Kubra',
    variants: ['kalkalah kubra', 'qalqalah kobra', 'kalkalah kobra'],
    category: 'tajwid',
    meaningMs: 'Lantunan kuat pada huruf ق ط ب ج د apabila waqaf di hujung ayat.',
  },
  {
    id: 'rasm-uthmani',
    canonical: 'Rasm Uthmani',
    variants: ['rasam usmani', 'rasm usmani', 'resam uthmani'],
    category: 'quran',
    meaningMs: 'Kaedah penulisan mushaf Al-Quran piawaian KDN/JAKIM di Malaysia.',
  },
  {
    id: 'al-mathurat',
    canonical: 'Al-Mathurat',
    variants: ['al maturat', 'almathurat', 'mathurat', 'al-maturat'],
    category: 'ibadah',
    meaningMs: 'Himpunan zikir pagi dan petang bersumberkan Al-Quran dan Hadis sahih.',
  },
  {
    id: 'jamak-qasar',
    canonical: 'Jamak & Qasar',
    variants: ['jamak kasar', 'jama qasar', 'jamak dan qasar', 'solat kasar'],
    category: 'fiqh',
    meaningMs: 'Rukhsah solat musafir mazhab Syafie melebihi 2 marhalah (~81 km).',
  },
  {
    id: 'nasyrul-quran',
    canonical: 'Nasyrul Quran',
    variants: ['nasrul quran', 'nasyrul kuran', 'nasrul kuran'],
    category: 'malaysia',
    meaningMs: 'Kompleks percetakan Al-Quran kedua terbesar di dunia di Putrajaya.',
  },
  {
    id: 'maiwp',
    canonical: 'MAIWP',
    variants: ['mai wp', 'majlis agama kl'],
    category: 'malaysia',
    meaningMs: 'Majlis Agama Islam Wilayah Persekutuan (rujukan zakat & fidyah rasmi).',
  },
  {
    id: 'esolat-jakim',
    canonical: 'e-Solat JAKIM',
    variants: ['esolat jakim', 'e solat jakim', 'waktu solat jakim'],
    category: 'malaysia',
    meaningMs: 'Sumber rasmi waktu solat bagi 60 zon seluruh Malaysia.',
  },
  {
    id: 'tahlil-arwah',
    canonical: 'Tahlil Arwah',
    variants: ['tahlil arwa', 'talil arwah', 'majlis talil'],
    category: 'ibadah',
    meaningMs: 'Bacaan zikir, selawat dan doa menghadiahkan pahala kepada arwah.',
  },
  {
    id: 'sujud-sahwi',
    canonical: 'Sujud Sahwi',
    variants: ['sujud sawi', 'sujud sahui'],
    category: 'fiqh',
    meaningMs: 'Dua sujud sunat sebelum salam apabila terlupa rukun/sunat ab’ad dalam solat.',
  },
  {
    id: 'sabaq-sabqi-manzil',
    canonical: 'Sabaq-Sabqi-Manzil',
    variants: ['sabak sabki manzil', 'sabaq sabqi manzil'],
    category: 'quran',
    meaningMs: 'Kaedah tahfiz klasik untuk hafalan baharu, ulangan mingguan dan murajaah.',
  },
  {
    id: 'mazhab-syafie',
    canonical: 'Mazhab Syafie',
    variants: ['mazhab syafi', 'mazhab shafie', 'mazhab shafi'],
    category: 'fiqh',
    meaningMs: 'Pegangan fiqh rasmi majoriti umat Islam di Malaysia dan Nusantara.',
  },
]

// ─── Fasa 1: Eloquent On-Device Voice Polish Engine ───────────────────────────

const FILLER_PATTERN = /\b(err+|erm+|emm+|umm+|um+|uh+|aaa+|ahh+|hmm+|eh\s+silap|jap\s+jap|macam\s+ni\s+la)\b[,.]*/gi
const SELF_CORRECTION_PATTERN =
  /\b([a-zA-ZÀ-ÿ'-]+(?:\s+[a-zA-ZÀ-ÿ'-]+){0,2})[, ]+(?:maksud saya|eh maksud saya|sebenarnya|betulkan balik|i mean)\s+([^,.!?]{2,48})/gi

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function capitalizeSentences(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim()
    .replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`)
}

export function polishVoiceTranscript(
  rawText: string,
  options: {
    style?: EloquentTextStyle
    customVocab?: IslamicVocabTerm[]
    durationSeconds?: number
  } = {}
): EloquentPolishResult {
  const style = options.style ?? 'tadabbur'
  const vocab = options.customVocab && options.customVocab.length > 0
    ? options.customVocab
    : DEFAULT_ISLAMIC_VOCABULARY

  const trimmedRaw = rawText.trim()
  if (!trimmedRaw) {
    return {
      rawText: '',
      polishedText: '',
      fillersRemoved: 0,
      restartsCleaned: 0,
      termsCorrected: 0,
      correctedTerms: [],
      wordCount: 0,
      speakingWpm: 0,
      style,
    }
  }

  let fillersRemoved = 0
  let working = trimmedRaw.replace(FILLER_PATTERN, () => {
    fillersRemoved += 1
    return ' '
  })

  // Clean spoken self-corrections ("hari Selasa, maksud saya hari Rabu" -> "hari Rabu")
  let restartsCleaned = 0
  working = working.replace(SELF_CORRECTION_PATTERN, (_, _oldPhrase: string, replacement: string) => {
    restartsCleaned += 1
    return replacement.trim()
  })

  // Remove immediate word stutters ("solat solat" -> "solat")
  working = working.replace(/\b([a-zA-ZÀ-ÿ'-]{2,})\s+\1\b/gi, (_, word: string) => {
    restartsCleaned += 1
    return word
  })

  // Apply personalized Islamic vocabulary dictionary in a single non-overlapping pass per term
  const correctedSet = new Set<string>()
  let termsCorrected = 0
  for (const term of vocab) {
    const allPatterns = Array.from(new Set([term.canonical, ...term.variants].filter(Boolean))).toSorted(
      (a, b) => b.length - a.length
    )
    if (allPatterns.length === 0) continue

    const combined = allPatterns.map(escapeRegex).join('|')
    const rx = new RegExp(`(?<![\\p{L}\\p{N}'-])(?:${combined})(?![\\p{L}\\p{N}'-])`, 'giu')
    working = working.replace(rx, (match) => {
      if (match !== term.canonical) {
        termsCorrected += 1
        correctedSet.add(term.canonical)
      }
      return term.canonical
    })
  }

  const cleanBody = capitalizeSentences(working)
  const endedBody = /[.!?]$/.test(cleanBody) ? cleanBody : `${cleanBody}.`

  let polishedText = endedBody
  if (style === 'tadabbur') {
    polishedText = `Refleksi Tadabbur:\n${endedBody}\n\nNiat amalan: Semoga Allah kurniakan kefahaman dan istiqamah dalam beramal.`
  } else if (style === 'kuliah') {
    const clauses = endedBody
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    polishedText = `Ringkasan Kuliah:\n${clauses.map((c) => `• ${c}`).join('\n')}`
  } else if (style === 'doa') {
    polishedText = `Ya Allah, ${endedBody.charAt(0).toLowerCase()}${endedBody.slice(1)} Permudahkanlah urusan kami, rahmatilah keluarga kami, dan teguhkanlah hati kami di atas jalan-Mu. Amin.`
  } else if (style === 'whatsapp') {
    polishedText = `Assalamualaikum, perkongsian ringkas hari ini:\n\n"${endedBody}"\n\n— Dicatat melalui QuranPulse (Privasi Tempatan)`
  }

  const wordCount = endedBody.split(/\s+/).filter(Boolean).length
  const durationMin = Math.max((options.durationSeconds ?? Math.max(wordCount / 2.2, 6)) / 60, 0.1)
  const speakingWpm = Math.min(240, Math.max(60, Math.round(wordCount / durationMin)))

  return {
    rawText: trimmedRaw,
    polishedText,
    fillersRemoved,
    restartsCleaned,
    termsCorrected,
    correctedTerms: Array.from(correctedSet),
    wordCount,
    speakingWpm,
    style,
  }
}

// ─── Fasa 1: Foresight Automated Kuliah Synthesis Engine ──────────────────────

const SURAH_REF_REGEX =
  /\b(?:surah\s+)?(Al-Fatihah|Al-Baqarah|Ali Imran|Al-Kahfi|Yasin|Al-Mulk|Ar-Rahman|Al-Waqiah|Al-Insyirah|Ar-Ra['’]d|Al-Ikhlas|Al-Falaq|An-Nas|Al-Asr|Luqman)(?:\s+ayat\s+\d+(?:\s*[-–]\s*\d+)?)?/gi
const NUMERIC_AYAH_REGEX = /\b(\d{1,3}:\d{1,3}(?:-\d{1,3})?)\b/g

export function synthesizeKuliahNotes(input: KuliahSynthesisInput): KuliahNoteSynthesis {
  const title = input.title?.trim() || 'Nota Kuliah Masjid'
  const speaker = input.speaker?.trim() || 'Penceramah / Ustaz'
  const polished = polishVoiceTranscript(input.transcript, {
    style: 'kuliah',
    customVocab: input.customVocab,
  })

  const shorthandItems = input.shorthandBullets
    .split(/\n|;/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)

  const transcriptSentences = polished.rawText
    ? capitalizeSentences(
        polished.polishedText.replace(/^Ringkasan Kuliah:\n/i, '').replace(/^•\s*/gm, '')
      )
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10)
    : []

  // Fuse shorthand bullets with matching transcript context
  const keyTakeaways: string[] = []
  const usedSentences = new Set<number>()

  for (const bullet of shorthandItems) {
    const tokens = bullet
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3)
    let bestIdx = -1
    let bestOverlap = 0

    transcriptSentences.forEach((sentence, idx) => {
      if (usedSentences.has(idx)) return
      const lower = sentence.toLowerCase()
      const overlap = tokens.filter((t) => lower.includes(t)).length
      if (overlap > bestOverlap) {
        bestOverlap = overlap
        bestIdx = idx
      }
    })

    if (bestIdx >= 0 && bestOverlap > 0) {
      usedSentences.add(bestIdx)
      keyTakeaways.push(`${capitalizeSentences(bullet)} — ${transcriptSentences[bestIdx]}`)
    } else {
      keyTakeaways.push(capitalizeSentences(bullet))
    }
  }

  transcriptSentences.forEach((sentence, idx) => {
    if (!usedSentences.has(idx) && keyTakeaways.length < 6) {
      keyTakeaways.push(sentence)
    }
  })

  const combinedText = `${input.shorthandBullets}\n${polished.polishedText}`
  const refMatches = new Set<string>()
  for (const m of combinedText.matchAll(SURAH_REF_REGEX)) {
    if (m[0]) refMatches.add(m[0].trim())
  }
  for (const m of combinedText.matchAll(NUMERIC_AYAH_REGEX)) {
    if (m[1]) refMatches.add(`Ayat ${m[1]}`)
  }

  const detectedReferences = Array.from(refMatches)
  const actionItems: string[] = []
  const lowerAll = combinedText.toLowerCase()
  if (lowerAll.includes('solat') || lowerAll.includes('jamak') || lowerAll.includes('qasar')) {
    actionItems.push('Semak panduan Solat & Musafir Mazhab Syafie di tab Ibadah.')
  }
  if (lowerAll.includes('fidyah') || lowerAll.includes('wakaf') || lowerAll.includes('zakat')) {
    actionItems.push('Kira anggaran Fidyah/Wakaf rasmi di tab Ibadah → Wakaf.')
  }
  if (detectedReferences.length > 0) {
    actionItems.push(`Buka dan tadabbur semula rujukan: ${detectedReferences.slice(0, 2).join(', ')}.`)
  }
  if (actionItems.length === 0) {
    actionItems.push('Amalkan satu isi utama kuliah minggu ini dan kongsikan dengan keluarga.')
  }

  const polishedSummary =
    keyTakeaways.length > 0
      ? keyTakeaways.slice(0, 3).join(' ')
      : 'Tiada transkrip atau nota ringkas dimasukkan lagi.'

  const createdAt = new Date().toISOString()
  const markdownExport = [
    `# ${title}`,
    `Penceramah: ${speaker}`,
    '',
    '## Isi Penting',
    ...keyTakeaways.map((k) => `- ${k}`),
    ...(detectedReferences.length > 0
      ? ['', '## Rujukan Ayat / Surah', ...detectedReferences.map((r) => `- ${r}`)]
      : []),
    '',
    '## Tindakan Amalan',
    ...actionItems.map((a) => `- [ ] ${a}`),
  ].join('\n')

  return {
    id: `kuliah-${Date.now()}`,
    title,
    speaker,
    createdAt,
    keyTakeaways,
    detectedReferences,
    actionItems,
    polishedSummary,
    markdownExport,
  }
}

// ─── Fasa 1: Gallery Agent Skills & Decision Lab ──────────────────────────────

export const USTAZ_AGENT_SKILLS: UstazAgentSkill[] = [
  {
    id: 'esolat-waktu',
    name: 'Waktu Solat e-Solat JAKIM',
    category: 'ibadah',
    description: 'Suntik konteks zon waktu solat Malaysia & hukum solat musafir Syafie.',
    promptContext: 'Rujuk piawaian zon e-Solat JAKIM dan Mazhab Syafie untuk persoalan waktu solat dan musafir.',
    defaultEnabled: true,
  },
  {
    id: 'wakaf-fidyah',
    name: 'Kalkulator Fidyah & Wakaf MY',
    category: 'ibadah',
    description: 'Gunakan kadar fidyah rasmi MAIWP/Selangor dan panduan Wakaf Mushaf Nasyrul Quran.',
    promptContext: 'Sertakan kiraan kadar fidyah Malaysia (MAIWP/Selangor) dan adab wakaf tunai/mushaf apabila ditanya.',
    defaultEnabled: true,
  },
  {
    id: 'tafsir-ayat',
    name: 'Tafsir Pimpinan Ar-Rahman',
    category: 'quran',
    description: 'Pautkan jawapan dengan Surah/Ayat Rasm Uthmani tanpa transliterasi Rumi (Akta 326).',
    promptContext: 'Utamakan petikan ayat Al-Quran dalam Rasm Uthmani bersama terjemahan Melayu tanpa huruf Rumi.',
    defaultEnabled: true,
  },
  {
    id: 'kamus-islamik',
    name: 'Kamus Istilah & Tajwid MY',
    category: 'iqra',
    description: 'Gunakan ejaan istilah tajwid, Iqra’ Darul Fikir dan fiqh Nusantara yang tepat.',
    promptContext: 'Jelaskan istilah tajwid (Izhar, Idgham, Ikhfa’, Qalqalah) dengan contoh huruf yang jelas.',
    defaultEnabled: false,
  },
  {
    id: 'hadis-semakan',
    name: 'Semakan Hadis Berhati-hati',
    category: 'ilmu',
    description: 'Nyatakan perawi & status hadis atau saranan rujuk semakhadis.islam.gov.my.',
    promptContext: 'Berhati-hati dalam memetik hadis; nyatakan kitab perawi dan cadangkan semakan rasmi jika tidak pasti.',
    defaultEnabled: true,
  },
]

function normalizeArabicOrMalay(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic harakat for base comparison
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
}

export function evaluateIqraDecision(input: IqraDecisionInput): IqraDecisionResult {
  const expectedNorm = normalizeArabicOrMalay(input.expected)
  const heardNorm = normalizeArabicOrMalay(input.heard)
  const ruleChecked = input.tajwidRule?.trim() || 'Makhraj & Harakat Asas'

  if (!expectedNorm || !heardNorm) {
    return {
      verdict: 'perlu-ulang',
      pass: false,
      score: 0,
      confidence: 0.95,
      ruleChecked,
      nextStepMs: 'Sebut semula kalimah dengan jelas supaya penilaian pantas dapat dilakukan.',
    }
  }

  if (expectedNorm === heardNorm) {
    return {
      verdict: 'lancar',
      pass: true,
      score: 98,
      confidence: 0.96,
      ruleChecked,
      nextStepMs: 'Bacaan tepat dan lancar! Teruskan ke kotak latihan seterusnya.',
    }
  }

  // Character-level Jaccard + positional match for deterministic single-pass makhraj rubric
  const expCompact = expectedNorm.replace(/\s/g, '')
  const heardCompact = heardNorm.replace(/\s/g, '')
  const expChars = new Set(expCompact.split(''))
  const heardChars = new Set(heardCompact.split(''))
  let overlap = 0
  for (const ch of expChars) {
    if (heardChars.has(ch)) overlap += 1
  }
  const union = new Set([...expChars, ...heardChars]).size || 1
  const jaccard = overlap / union

  const maxLen = Math.max(expCompact.length, heardCompact.length) || 1
  let positionalMatches = 0
  for (let i = 0; i < Math.min(expCompact.length, heardCompact.length); i += 1) {
    if (expCompact[i] === heardCompact[i]) positionalMatches += 1
  }
  const positionalRatio = positionalMatches / maxLen
  const score = Math.round((jaccard * 0.45 + positionalRatio * 0.55) * 100)

  if (score >= 82) {
    return {
      verdict: 'lancar',
      pass: true,
      score,
      confidence: Number((0.78 + (score - 82) * 0.01).toFixed(2)),
      ruleChecked,
      nextStepMs: 'Sebutan hampir sempurna. Kekalkan rentak panjang pendek (mad) yang sekata.',
    }
  }

  if (score >= 52) {
    return {
      verdict: 'semak-makhraj',
      pass: false,
      score,
      confidence: 0.84,
      ruleChecked,
      nextStepMs: `Perhatikan makhraj huruf dan hukum ${ruleChecked}. Dengar audio contoh sekali lagi kemudian ulang.`,
    }
  }

  return {
    verdict: 'perlu-ulang',
    pass: false,
    score,
    confidence: 0.9,
    ruleChecked,
    nextStepMs: 'Ulang bacaan perlahan-lahan mengikut Penunjuk Lidi Digital dan semak baris fathah/kasrah/dhammah.',
  }
}

// ─── Fasa 2: Local On-Device Semantic Vector Search (EmbeddingGemma 2 inspired) ──

function fnv1aHash(token: string): number {
  let hash = 2166136261
  for (let i = 0; i < token.length; i += 1) {
    hash ^= token.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function tokenizeSemantic(text: string): string[] {
  const clean = normalizeArabicOrMalay(text)
  if (!clean) return []
  const words = clean.split(' ').filter((w) => w.length >= 2)
  const features: string[] = []

  for (const word of words) {
    features.push(`w:${word}`)
    // Character trigrams provide resilient fuzzy matching across Malay/Arabic spelling variants
    if (word.length >= 4) {
      for (let i = 0; i <= word.length - 3; i += 1) {
        features.push(`g:${word.slice(i, i + 3)}`)
      }
    }
  }
  return features
}

export function embedTextLocal(text: string, dims = 64): number[] {
  const vec = new Array<number>(dims).fill(0)
  const features = tokenizeSemantic(text)
  if (features.length === 0) return vec

  for (const feat of features) {
    const h = fnv1aHash(feat)
    const idx = h % dims
    const sign = (h & 1) === 0 ? 1 : -1
    const weight = feat.startsWith('w:') ? 2.0 : 0.65
    vec[idx] += sign * weight
  }

  let mag = 0
  for (let i = 0; i < dims; i += 1) mag += vec[i] * vec[i]
  const norm = Math.sqrt(mag)
  if (norm === 0) return vec
  return vec.map((v) => v / norm)
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length)
  if (len === 0) return 0
  let dot = 0
  let magA = 0
  let magB = 0
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB)
  return denom === 0 ? 0 : dot / denom
}

export function searchLocalKnowledge(
  query: string,
  docs: LocalKnowledgeDoc[],
  topK = 5
): LocalSearchHit[] {
  const trimmed = query.trim()
  if (!trimmed || docs.length === 0) return []

  const qVec = embedTextLocal(trimmed)
  const qWords = normalizeArabicOrMalay(trimmed)
    .split(' ')
    .filter((w) => w.length >= 2)

  const scored: LocalSearchHit[] = docs.map((doc) => {
    const haystack = `${doc.title} ${doc.ref ?? ''} ${(doc.tags ?? []).join(' ')} ${doc.content}`
    const dVec = embedTextLocal(haystack)
    const vectorScore = Math.max(0, cosineSimilarity(qVec, dVec))

    const lowerHaystack = normalizeArabicOrMalay(haystack)
    const matchedTerms = qWords.filter((w) => lowerHaystack.includes(w))
    const lexicalBoost = qWords.length > 0 ? (matchedTerms.length / qWords.length) * 0.45 : 0
    const score = Number(Math.min(1, vectorScore * 0.72 + lexicalBoost).toFixed(3))

    return { doc, score, matchedTerms }
  })

  return scored
    .filter((hit) => hit.score >= 0.14)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, topK)
}

// ─── Fasa 3: Offline Umrah & Haji Edge Packs (Zero Rumi on Quran Verses) ──────

export const UMRAH_OFFLINE_PACKS: UmrahOfflinePack[] = [
  {
    id: 'doa-umrah',
    title: 'Doa & Talbiyah Umrah (Offline)',
    subtitle: 'Lafaz niat miqat, talbiyah, doa tawaf & sa’i',
    sizeKb: 42,
    entries: [
      {
        title: 'Lafaz Talbiyah',
        arabic: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ لَا شَرِيكَ لَكَ',
        malay: 'Hamba-Mu datang menyahut panggilan-Mu ya Allah, tiada sekutu bagi-Mu. Sesungguhnya segala pujian, nikmat dan kerajaan adalah milik-Mu.',
        reference: 'Sahih Al-Bukhari & Muslim',
      },
      {
        title: 'Doa Antara Rukun Yamani & Hajarul Aswad',
        arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        malay: 'Wahai Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan peliharalah kami daripada azab neraka.',
        reference: 'Surah Al-Baqarah: 201',
      },
      {
        title: 'Niat Umrah di Miqat',
        arabic: 'نَوَيْتُ الْعُمْرَةَ وَأَحْرَمْتُ بِهَا لِلَّهِ تَعَالَى',
        malay: 'Sahaja aku mengerjakan umrah dan aku berihram dengannya kerana Allah Taala.',
        reference: 'Panduan Tabung Haji Malaysia',
      },
    ],
  },
  {
    id: 'panduan-musafir',
    title: 'Panduan Solat Musafir & Pesawat (Syafie)',
    subtitle: 'Syarat Jamak Taqdim, Jamak Takhir & Qasar 2 marhalah',
    sizeKb: 36,
    entries: [
      {
        title: 'Syarat Sah Solat Qasar & Jamak',
        malay: 'Perjalanan melebihi 2 marhalah (~81 km mengikut pandangan muktamad Mazhab Syafie di Malaysia), bertujuan baik bukan maksiat, dan telah melepasi sempadan mukim.',
        reference: 'Pejabat Mufti WP · Mazhab Syafie',
      },
      {
        title: 'Solat Hormat Waktu dalam Pesawat',
        malay: 'Jika tidak dapat menghadap kiblat atau berwuduk sempurna sepanjang penerbangan, tunaikan solat mengikut kemampuan (duduk/tayamum jika tiada air) dan qada semula apabila tiba jika tidak cukup syarat sempurna.',
        reference: 'Irsyad Al-Fatwa Malaysia',
      },
    ],
  },
  {
    id: 'surah-lazim-ringkas',
    title: 'Surah Lazim & Ayat Kursi (Rasm Uthmani)',
    subtitle: 'Bacaan perlindungan musafir & solat tanpa internet',
    sizeKb: 54,
    entries: [
      {
        title: 'Surah Al-Ikhlas (112:1–4)',
        arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ۝ ٱللَّهُ ٱلصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
        malay: 'Katakanlah: Dialah Allah Yang Maha Esa. Allah tempat bergantung segala sesuatu. Dia tidak beranak dan tidak pula diperanakkan. Dan tidak ada sesuatu pun yang setara dengan-Nya.',
        reference: 'Surah Al-Ikhlas · Rasm Uthmani',
      },
      {
        title: 'Surah Al-Insyirah (94:5–6)',
        arabic: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
        malay: 'Maka sesungguhnya beserta kesusahan itu ada kemudahan. Sesungguhnya beserta kesusahan itu ada kemudahan.',
        reference: 'Surah Al-Insyirah: 5–6',
      },
    ],
  },
  {
    id: 'tajwid-ringkas',
    title: 'Rujukan Pantas Tajwid & Iqra’ 1–6',
    subtitle: 'Hukum Nun Mati, Mim Mati, Qalqalah & Mad Asli',
    sizeKb: 28,
    entries: [
      {
        title: 'Ringkasan 4 Hukum Nun Mati & Tanwin',
        malay: 'Izhar Halqi (jelas: ء ه ع ح غ خ), Idgham Ma’al Ghunnah (dengung: ي ن م و), Idgham Bila Ghunnah (tanpa dengung: ل ر), Iqlab (tukar mim: ب), dan Ikhfa’ Haqiqi (samar pada 15 huruf berbaki).',
        reference: 'Silabus Iqra’ 5–6 Darul Fikir',
      },
      {
        title: 'Huruf Qalqalah (ق ط ب ج د)',
        malay: 'Sughra: mati di tengah kalimah dengan lantunan sederhana. Kubra: berhenti (waqaf) di hujung ayat dengan lantunan lebih kuat dan jelas.',
        reference: 'Asas Tajwid Malaysia',
      },
    ],
  },
]

export function buildDefaultLocalKnowledgeDocs(
  journalEntries: Array<{ id: string; date: string; verseRef?: string; note: string }>,
  kuliahNotes: KuliahNoteSynthesis[],
  vocab: IslamicVocabTerm[]
): LocalKnowledgeDoc[] {
  const docs: LocalKnowledgeDoc[] = []

  for (const j of journalEntries) {
    docs.push({
      id: `journal-${j.id}`,
      title: j.verseRef ? `Tadabbur · ${j.verseRef}` : `Nota Tadabbur (${j.date})`,
      category: 'tadabbur',
      content: j.note,
      ref: j.verseRef || j.date,
      tags: ['tadabbur', 'jurnal', j.date],
    })
  }

  for (const k of kuliahNotes) {
    docs.push({
      id: `kuliah-${k.id}`,
      title: k.title,
      category: 'kuliah',
      content: `${k.speaker}. ${k.keyTakeaways.join(' ')} ${k.detectedReferences.join(' ')}`,
      ref: k.speaker,
      tags: ['kuliah', ...k.detectedReferences],
    })
  }

  for (const v of vocab) {
    docs.push({
      id: `vocab-${v.id}`,
      title: v.canonical,
      category: 'kamus',
      content: `${v.canonical} (${v.variants.join(', ')}): ${v.meaningMs ?? 'Istilah Islamik Malaysia.'}`,
      ref: v.category,
      tags: [v.category, ...v.variants],
    })
  }

  for (const pack of UMRAH_OFFLINE_PACKS) {
    for (let i = 0; i < pack.entries.length; i += 1) {
      const entry = pack.entries[i]
      docs.push({
        id: `umrah-${pack.id}-${i}`,
        title: entry.title,
        category: pack.id === 'panduan-musafir' ? 'fiqh' : 'umrah',
        content: `${entry.malay} ${entry.arabic ?? ''}`,
        ref: entry.reference || pack.title,
        tags: ['offline', pack.id],
      })
    }
  }

  return docs
}

// ─── Real Browser Edge Capability Detection (Fasa 2 & 3) ──────────────────────

export function detectEdgeCapabilities(): EdgeCapabilities {
  if (typeof window === 'undefined') {
    return {
      online: true,
      webGpu: false,
      webAssembly: typeof WebAssembly === 'object',
      chromePromptApi: false,
      speechRecognition: false,
      indexedDb: false,
      webMcp: 'unavailable',
      liteRtNative: false,
      tier: 'local-cpu',
    }
  }

  const nav = navigator as Navigator & {
    gpu?: unknown
    modelContext?: unknown
  }
  const doc = document as Document & { modelContext?: unknown }
  const win = window as Window & {
    LanguageModel?: unknown
    ai?: { languageModel?: unknown }
    SpeechRecognition?: unknown
    webkitSpeechRecognition?: unknown
    __QURANPULSE_LITERT__?: unknown
  }

  const webGpu = Boolean(nav.gpu)
  const webAssembly = typeof WebAssembly === 'object'
  const chromePromptApi = Boolean(win.LanguageModel || win.ai?.languageModel)
  const speechRecognition = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition)
  const indexedDb = typeof indexedDB !== 'undefined'
  const webMcp: EdgeCapabilities['webMcp'] = doc.modelContext
    ? 'document'
    : nav.modelContext
      ? 'navigator'
      : 'unavailable'
  const liteRtNative = Boolean(win.__QURANPULSE_LITERT__)

  const tier: EdgeCapabilities['tier'] = liteRtNative
    ? 'native-npu'
    : webGpu || chromePromptApi
      ? 'webgpu-edge'
      : 'local-cpu'

  return {
    online: navigator.onLine,
    webGpu,
    webAssembly,
    chromePromptApi,
    speechRecognition,
    indexedDb,
    webMcp,
    liteRtNative,
    tier,
  }
}
