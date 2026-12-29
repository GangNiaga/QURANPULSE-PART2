import test from 'node:test'
import assert from 'node:assert/strict'
import {
  WAKAF_PACKAGES,
  FIDYAH_RATES_MY,
  WAKAF_KNOWLEDGE_CARDS,
  OFFICIAL_WAKAF_CHANNELS,
  calculateWakafTotal,
  calculateFidyah,
  calculateLhdnTaxDeductionCap,
  summarizeWakafImpact,
  buildAkadWakafText,
  formatWakafCertificateText,
  type WakafPledgeRecord,
} from './wakaf-data'

test('Malaysian wakaf datasets contain verified packages, fidyah rates, and official channels', () => {
  assert.ok(WAKAF_PACKAGES.length >= 6)
  assert.ok(WAKAF_PACKAGES.some((p) => p.unitPriceRm === 20 && p.isMushaf))
  assert.ok(WAKAF_PACKAGES.some((p) => p.unitPriceRm === 38 && p.isMushaf))
  assert.ok(FIDYAH_RATES_MY.some((r) => r.id === 'maiwp-standard' && r.ratePerDayRm === 4.0))
  assert.ok(FIDYAH_RATES_MY.some((r) => r.id === 'selangor-sst' && r.ratePerDayRm === 2.0))
  assert.ok(FIDYAH_RATES_MY.some((r) => r.id === 'selangor-import' && r.ratePerDayRm === 4.3))
  assert.ok(FIDYAH_RATES_MY.some((r) => r.id === 'selangor-basmathi' && r.ratePerDayRm === 6.3))
  assert.ok(WAKAF_KNOWLEDGE_CARDS.length >= 4)
  assert.ok(OFFICIAL_WAKAF_CHANNELS.every((c) => c.url.startsWith('https://')))
})

test('calculateWakafTotal multiplies cleanly and clamps invalid inputs', () => {
  assert.equal(calculateWakafTotal(38, 2), 76)
  assert.equal(calculateWakafTotal(20, 5), 100)
  assert.equal(calculateWakafTotal(30, 0), 30)
  assert.equal(calculateWakafTotal(-15, 3), 0)
  assert.equal(calculateWakafTotal(38, 2000), 38000)
})

test('calculateFidyah computes chronic uzur without yearly multiplication and delayed qada with multiplication', () => {
  const maiwpChronic = calculateFidyah(10, 4.0, 3, true)
  assert.equal(maiwpChronic.multiplier, 1)
  assert.equal(maiwpChronic.totalRm, 40)

  const selangorDelayed = calculateFidyah(5, 4.3, 2, false)
  assert.equal(selangorDelayed.multiplier, 2)
  assert.equal(selangorDelayed.totalRm, 43)

  const zeroDays = calculateFidyah(-4, 4.0, 2, false)
  assert.equal(zeroDays.daysMissed, 0)
  assert.equal(zeroDays.totalRm, 0)
})

test('calculateLhdnTaxDeductionCap caps claimable wakaf at 10% of aggregate income', () => {
  const underCap = calculateLhdnTaxDeductionCap(60000, 1000)
  assert.equal(underCap.maxEligibleRm, 6000)
  assert.equal(underCap.claimableRm, 1000)
  assert.equal(underCap.remainingRoomRm, 5000)

  const overCap = calculateLhdnTaxDeductionCap(50000, 8000)
  assert.equal(overCap.maxEligibleRm, 5000)
  assert.equal(overCap.claimableRm, 5000)
  assert.equal(overCap.remainingRoomRm, 0)
})

test('summarizeWakafImpact totals RM, mushaf count, and statuses accurately', () => {
  const sample: WakafPledgeRecord[] = [
    {
      id: 'w-1',
      category: 'wakaf-quran',
      packageId: 'wakaf-sejuta-quran',
      title: 'Kempen Wakaf Sejuta Al-Quran',
      quantity: 2,
      amountRm: 76,
      dedicationType: 'arwah',
      dedicatedTo: 'Haji Ahmad',
      organization: 'JAKIM / YWM / Yayasan Restu',
      status: 'disalurkan',
      date: '2026-12-26',
    },
    {
      id: 'w-2',
      category: 'fidyah',
      packageId: 'maiwp-standard',
      title: 'Fidyah Puasa MAIWP',
      quantity: 5,
      amountRm: 20,
      dedicationType: 'diri',
      dedicatedTo: 'Diri Sendiri',
      organization: 'MAIWP (KL, Putrajaya & Labuan)',
      status: 'dirancang',
      date: '2026-12-26',
    },
  ]

  const summary = summarizeWakafImpact(sample)
  assert.equal(summary.totalRm, 96)
  assert.equal(summary.totalMushaf, 2)
  assert.equal(summary.completedCount, 1)
  assert.equal(summary.plannedCount, 1)
})

test('buildAkadWakafText and formatWakafCertificateText produce clean Bahasa Melayu text', () => {
  const akad = buildAkadWakafText('wakaf-quran', 'Mushaf Al-Aqsa', 60, 2, 'arwah', 'Hajah Aminah')
  assert.match(akad, /2 naskhah Mushaf Al-Aqsa/)
  assert.match(akad, /RM60\.00/)
  assert.match(akad, /Allahyarham\/Allahyarhamah Hajah Aminah/)

  const cert = formatWakafCertificateText({
    id: 'w-cert-1',
    category: 'wakaf-quran',
    packageId: 'mushaf-alaqsa-hard',
    title: 'Mushaf Al-Aqsa Saiz B5 (Hard Cover)',
    quantity: 2,
    amountRm: 60,
    dedicationType: 'arwah',
    dedicatedTo: 'Hajah Aminah',
    organization: 'Yayasan Restu / Nasyrul Quran',
    status: 'disalurkan',
    date: '2026-12-26',
    note: 'Untuk surau kampung',
  })
  assert.match(cert, /REKOD IKRAR WAKAF & INFAK/)
  assert.match(cert, /RM60\.00/)
  assert.match(cert, /Telah Disalurkan/)
  assert.match(cert, /bukan resit rasmi LHDN/)
})
