import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDailySolatKhatamPlan,
  claimHalaqahJuz,
  compareRecitedArabicWords,
  createHalaqahCircle,
  formatHalaqahWhatsAppSummary,
  normalizeArabicForCheck,
  OFFLINE_SURAH_PACKS,
  searchGlobalCommandPalette,
  summarizeHalaqahCircle,
  toggleHalaqahJuzComplete,
} from './smart-khatam'

test('buildDailySolatKhatamPlan distributes 30-day Khatam pages evenly across 5 daily prayers', () => {
  const plan = buildDailySolatKhatamPlan({
    khatamPages: [],
    khatamTargetDays: 30,
    menstruationPause: false,
  })

  assert.equal(plan.pagesPerDay, 21)
  assert.equal(plan.slots.length, 5)
  assert.equal(plan.slots[0].id, 'subuh')
  assert.equal(plan.slots[0].pages.length, 5) // 21 / 5 = 4 rem 1 -> Subuh gets 5
  assert.equal(plan.slots[1].pages.length, 4)
  assert.equal(plan.slots[4].id, 'isyak')
  assert.equal(plan.slots[0].startPage, 1)
  assert.equal(plan.slots[4].endPage, 21)
  assert.equal(plan.pausedForUzur, false)
})

test('buildDailySolatKhatamPlan respects Mod Uzur pause and shifts remaining pages cleanly', () => {
  const readPages = Array.from({ length: 100 }, (_, i) => i + 1)
  const plan = buildDailySolatKhatamPlan({
    khatamPages: readPages,
    khatamTargetDays: 30,
    menstruationPause: true,
  })

  assert.equal(plan.pagesReadCount, 100)
  assert.equal(plan.remainingPages, 504)
  assert.equal(plan.pausedForUzur, true)
  assert.equal(plan.todayTargetPages, 0)
  assert.equal(plan.slots[0].startPage, 101)
})

test('Halaqah 30-Juz Circle supports create, claim, unclaim, completion toggle, and WhatsApp report', () => {
  let circle = createHalaqahCircle('Tadarus Keluarga Ahmad', 'QP-AHMD-2026')
  assert.equal(circle.inviteCode, 'QP-AHMD-2026')

  circle = claimHalaqahJuz(circle, 1, 'Aiman')
  circle = claimHalaqahJuz(circle, 2, 'Siti')
  circle = toggleHalaqahJuzComplete(circle, 1, 'Aiman')

  const stats = summarizeHalaqahCircle(circle)
  assert.equal(stats.claimedCount, 2)
  assert.equal(stats.completedCount, 1)
  assert.equal(stats.openCount, 28)

  const report = formatHalaqahWhatsAppSummary(circle)
  assert.ok(report.includes('Tadarus Keluarga Ahmad'))
  assert.ok(report.includes('Juz 01: [Selesai] Aiman'))
  assert.ok(report.includes('Juz 02: [Ditempah] Siti'))

  // Same member tapping unclaimed/incomplete Juz 2 releases it
  circle = claimHalaqahJuz(circle, 2, 'Siti')
  assert.equal(circle.claims[2], undefined)
})

test('compareRecitedArabicWords ignores diacritics and handles minor skipped words accurately', () => {
  const expected = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
  const spoken = 'بسم الله الرحمن الرحيم'
  const result = compareRecitedArabicWords(expected, spoken)
  assert.equal(result.accuracy, 100)
  assert.equal(result.matchedCount, 4)

  const partial = compareRecitedArabicWords(expected, 'بسم الله الرحيم')
  assert.equal(partial.matchedCount, 3)
  assert.equal(partial.words[2].matched, false)
  assert.equal(partial.words[3].matched, true)
  assert.equal(normalizeArabicForCheck('ٱلْحَمْدُ'), 'الحمد')
})

test('searchGlobalCommandPalette finds Surahs, direct surah:ayah jumps, Ibadah tools, and Iqra books', () => {
  const kahfi = searchGlobalCommandPalette('kahfi')
  assert.ok(kahfi.some((i) => i.action.type === 'surah' && i.action.surahId === 18))

  const tahlil = searchGlobalCommandPalette('tahlil')
  assert.ok(tahlil.some((i) => i.action.type === 'ibadah' && i.action.view === 'tahlil'))

  const iqra3 = searchGlobalCommandPalette('iqra 3')
  assert.ok(iqra3.some((i) => i.action.type === 'iqra' && i.action.book === 3))

  const directJump = searchGlobalCommandPalette('2:255')
  assert.equal(directJump.length, 1)
  assert.deepEqual(directJump[0].action, { type: 'surah', surahId: 2, ayahNumber: 255 })

  assert.ok(OFFLINE_SURAH_PACKS.length >= 6)
})
