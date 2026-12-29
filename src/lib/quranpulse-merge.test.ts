import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyTeksQuran, INDEPENDENT_DISCLAIMER_MS } from './jakim-compliance'
import {
  checkIslamicMediaPolicy,
  JAKIM_2024_SYSTEM_GUARDRAILS,
} from './jakim-content-policy'
import { getMalaysiaSeasonalContext } from './malaysia-seasonal'
import {
  calculateDistanceKm,
  buildMusafirGuidance,
  MARHALAH_TWO_KM,
  SYAFII_MUSAFIR_CHECKLIST,
} from './musafir-utils'
import {
  getTahlilStepsForMode,
  buildDoaArwahArabic,
  buildDoaArwahTranslation,
  computeArwahMilestones,
  buildArwahPosterPayload,
} from './tahlil-data'
import {
  createInitialSRSRecord,
  calculateNextReview,
  groupHafazanBySSM,
} from './srs-engine'
import { getSurahMiniQuiz } from './quran/surah-quiz'
import {
  buildWhatsAppTasmikReport,
  buildWhatsAppTasmikUrl,
  createSanitizedProgressRecord,
} from './iqra-book-data'

test('JAKIM compliance verifies Rasm Uthmani Arabic and rejects Rumi on Quran verses', () => {
  const valid = verifyTeksQuran(1, 1, 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ')
  assert.equal(valid.valid, true)
  assert.equal(valid.warnings.length, 0)

  const withRumi = verifyTeksQuran(1, 1, 'بِسْمِ ٱللَّهِ Bismillahirrahmanirrahim')
  assert.equal(withRumi.valid, false)
  assert.ok(withRumi.warnings.some((w) => w.includes('Rumi/Latin')))

  const invalidSurah = verifyTeksQuran(115, 1, 'بِسْمِ ٱللَّهِ')
  assert.equal(invalidSurah.valid, false)
  assert.ok(INDEPENDENT_DISCLAIMER_MS.includes('inisiatif bebas'))
})

test('JAKIM 2024 Clause 7 media policy blocks sacred visual depictions and allows sirah', () => {
  const blocked = checkIslamicMediaPolicy('Tolong jana gambar Nabi Muhammad SAW')
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.violatedClause, 'JAKIM-2024-II-7')
  assert.ok(blocked.refusalMessageMs?.includes('Perkara 7'))

  const blockedEn = checkIslamicMediaPolicy('Please generate an image of Archangel Gabriel')
  assert.equal(blockedEn.allowed, false)

  const allowed = checkIslamicMediaPolicy('Apakah pengajaran hijrah Nabi Muhammad SAW ke Madinah?')
  assert.equal(allowed.allowed, true)
  assert.ok(JAKIM_2024_SYSTEM_GUARDRAILS.includes('Mazhab Al-Syafi'))
})

test('Malaysia seasonal context prioritizes Ramadhan, Jumaat, Syawal, Zulhijjah, and Daily', () => {
  // 2026-03-06 is a Friday (MYT)
  const fridayUtc = new Date('2026-03-06T04:00:00Z')
  const ramadhanFriday = getMalaysiaSeasonalContext(fridayUtc, {
    day: 16,
    month: 9,
    monthNameMs: 'Ramadhan',
    year: 1447,
  })
  assert.equal(ramadhanFriday.kind, 'ramadhan')
  assert.equal(ramadhanFriday.isFriday, true)
  assert.ok(ramadhanFriday.actions.some((a) => a.id === 'read-al-kahfi'))

  const regularFriday = getMalaysiaSeasonalContext(fridayUtc, {
    day: 10,
    month: 8,
    monthNameMs: 'Syaaban',
    year: 1447,
  })
  assert.equal(regularFriday.kind, 'friday')
  assert.ok(regularFriday.actions.some((a) => a.id === 'friday-khutbah'))

  // 2026-03-23 is a Monday (MYT)
  const mondayUtc = new Date('2026-03-23T04:00:00Z')
  const syawal = getMalaysiaSeasonalContext(mondayUtc, {
    day: 4,
    month: 10,
    monthNameMs: 'Syawal',
    year: 1447,
  })
  assert.equal(syawal.kind, 'syawal')
  assert.ok(syawal.actions.some((a) => a.id === 'syawal-qadha'))

  const zulhijjah = getMalaysiaSeasonalContext(mondayUtc, {
    day: 9,
    month: 12,
    monthNameMs: 'Zulhijjah',
    year: 1447,
  })
  assert.equal(zulhijjah.kind, 'zulhijjah')

  const daily = getMalaysiaSeasonalContext(mondayUtc, {
    day: 15,
    month: 4,
    monthNameMs: 'Rabiulakhir',
    year: 1447,
  })
  assert.equal(daily.kind, 'daily')
})

test('Musafir Syafii distance calculator handles > 81km and < 81km cleanly', () => {
  // KL (WPKL01) to George Town, Penang (~300km)
  const klToPenang = buildMusafirGuidance('WPKL01', 5.4141, 100.3288)
  assert.equal(klToPenang.thresholdKm, MARHALAH_TWO_KM)
  assert.equal(klToPenang.exceedsStraightLineReference, true)
  assert.ok(klToPenang.distanceKm > 250)
  assert.equal(klToPenang.checklist.length, SYAFII_MUSAFIR_CHECKLIST.length)

  // KL (WPKL01) to Putrajaya (~25km)
  const klToPutrajaya = buildMusafirGuidance('WPKL01', 2.9264, 101.6964)
  assert.equal(klToPutrajaya.exceedsStraightLineReference, false)
  assert.ok(klToPutrajaya.distanceKm < 40)

  // Identical coords = 0 km
  assert.equal(calculateDistanceKm(3.139, 101.6869, 3.139, 101.6869), 0)
})

test('Tahlil 13 Langkah enforces zero Rumi on Quran steps, dynamic pronouns, and Arwah milestones', () => {
  const lengkap = getTahlilStepsForMode('lengkap')
  assert.equal(lengkap.length, 13)

  const quranSteps = lengkap.filter((s) => s.isQuranVerse)
  assert.ok(quranSteps.length >= 4)
  for (const step of quranSteps) {
    assert.equal(step.rumi, '', `Quran step ${step.id} must not expose Rumi transliteration`)
  }

  assert.ok(buildDoaArwahArabic('male').includes('لَهُ وَارْحَمْهُ'))
  assert.ok(buildDoaArwahArabic('female').includes('لَهَا وَارْحَمْهَا'))
  assert.ok(buildDoaArwahArabic('plural').includes('لَهُمْ وَارْحَمْهُمْ'))

  const trans = buildDoaArwahTranslation('male', ['Haji Ahmad bin Ali'])
  assert.ok(trans.includes('Haji Ahmad bin Ali'))

  const refDate = new Date('2026-04-11T04:00:00Z')
  const summary = computeArwahMilestones('2026-04-04', refDate)
  assert.ok(summary)
  assert.equal(summary.milestones.length, 4)
  const day7 = summary.milestones.find((m) => m.kind === 'day-7')
  assert.ok(day7)
  assert.equal(day7.status, 'today')

  const poster = buildArwahPosterPayload([{ id: '1', name: 'Hajah Aminah' }], 'female')
  assert.ok(poster.dedication.includes('Hajah Aminah'))
})

test('SM-2 SRS engine calculates intervals and groups Sabaq-Sabqi-Manzil accurately', () => {
  const initial = createInitialSRSRecord()
  const r1 = calculateNextReview(5, initial, new Date('2026-04-01T00:00:00Z'))
  assert.equal(r1.repetition, 1)
  assert.equal(r1.interval, 1)

  const r2 = calculateNextReview(4, r1, new Date('2026-04-02T00:00:00Z'))
  assert.equal(r2.repetition, 2)
  assert.equal(r2.interval, 6)

  const r3 = calculateNextReview(5, r2, new Date('2026-04-08T00:00:00Z'))
  assert.equal(r3.repetition, 3)
  assert.ok(r3.interval > 7)

  // Lapsed review resets repetition to 0 and interval to 1
  const lapsed = calculateNextReview(1, r3, new Date('2026-04-25T00:00:00Z'))
  assert.equal(lapsed.repetition, 0)
  assert.equal(lapsed.interval, 1)

  const grouped = groupHafazanBySSM([
    {
      key: '1',
      surahId: 1,
      repetition: lapsed.repetition,
      interval: lapsed.interval,
      easinessFactor: lapsed.easinessFactor,
      nextReviewDate: lapsed.nextReviewDate.toISOString(),
    },
    {
      key: '2',
      surahId: 112,
      repetition: r2.repetition,
      interval: r2.interval,
      easinessFactor: r2.easinessFactor,
      nextReviewDate: r2.nextReviewDate.toISOString(),
    },
    {
      key: '3',
      surahId: 114,
      repetition: r3.repetition,
      interval: r3.interval,
      easinessFactor: r3.easinessFactor,
      nextReviewDate: r3.nextReviewDate.toISOString(),
    },
  ])
  assert.equal(grouped.sabaq.length, 1)
  assert.equal(grouped.sabqi.length, 1)
  assert.equal(grouped.manzil.length, 1)
})

test('Surah Mini Quiz provides 3 curated or metadata questions for any surah 1-114', () => {
  const fatihah = getSurahMiniQuiz(1)
  assert.equal(fatihah.length, 3)
  assert.ok(fatihah[0].questionMs.includes('Al-Fatihah'))

  const kahf = getSurahMiniQuiz(18)
  assert.equal(kahf.length, 3)

  const fallback = getSurahMiniQuiz(50)
  assert.equal(fallback.length, 3)
  assert.ok(fallback.every((q) => q.options.length === 4))
})

test('WhatsApp Tasmik report formatter produces clean shareable text and URL', () => {
  const rec = createSanitizedProgressRecord({
    profileId: 'anak-1',
    profileName: 'Aisyah',
    book: 3,
    page: 14,
    status: 'lancar',
    stuckCount: 1,
    note: 'Bacaan jelas, perkemas mad asli.',
    date: '15 Apr 2026',
  })

  const report = buildWhatsAppTasmikReport({
    profileName: 'Aisyah',
    currentBook: 3,
    currentPage: 14,
    records: [rec],
    dateLabel: '15 Apr 2026',
  })

  assert.ok(report.includes('Aisyah'))
  assert.ok(report.includes("Iqra' 3"))
  assert.ok(report.includes('14/32'))
  assert.ok(report.includes('Lancar (Naik Muka Surat)'))
  assert.ok(report.includes('Bacaan jelas, perkemas mad asli.'))

  const waUrl = buildWhatsAppTasmikUrl({
    profileName: 'Aisyah',
    currentBook: 3,
    currentPage: 14,
    records: [rec],
  })
  assert.ok(waUrl.startsWith('https://wa.me/?text='))
})
