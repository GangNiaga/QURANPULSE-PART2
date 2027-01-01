import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAyahAudioUrl,
  computeKhatamSummary,
  computeNextPlaybackTarget,
  formatSleepTimerRemaining,
  getAbsoluteAyahId,
  getArabicTypographySpec,
  getReciterMeta,
  getTranslationTypographySpec,
} from './quran-reader-controls'

test('getArabicTypographySpec scales monotonically and applies senior mode boost safely', () => {
  const sm = getArabicTypographySpec('small', false)
  const md = getArabicTypographySpec('medium', false)
  const lg = getArabicTypographySpec('large', false)
  const xl = getArabicTypographySpec('x-large', false)

  assert.ok(sm.fontSizePx < md.fontSizePx)
  assert.ok(md.fontSizePx < lg.fontSizePx)
  assert.ok(lg.fontSizePx < xl.fontSizePx)

  const seniorXl = getArabicTypographySpec('x-large', true)
  assert.ok(seniorXl.fontSizePx > xl.fontSizePx)
  assert.ok(seniorXl.fontSizePx <= 46)
})

test('getTranslationTypographySpec scales properly with and without senior mode', () => {
  const sm = getTranslationTypographySpec('small', false)
  const lg = getTranslationTypographySpec('large', false)
  const seniorLg = getTranslationTypographySpec('large', true)

  assert.ok(sm.fontSizePx < lg.fontSizePx)
  assert.ok(seniorLg.fontSizePx > lg.fontSizePx)
})

test('buildAyahAudioUrl builds valid Islamic Network CDN URLs and falls back on unknown reciter', () => {
  assert.equal(getAbsoluteAyahId(1, 1), 1)
  assert.equal(getAbsoluteAyahId(1, 7), 7)
  assert.equal(getAbsoluteAyahId(2, 1), 8)

  assert.equal(
    buildAyahAudioUrl('ar.husary', 2, 1),
    'https://cdn.islamic.network/quran/audio/128/ar.husary/8.mp3'
  )
  assert.equal(getReciterMeta('ar.husary').nameMs, 'Syeikh Al-Husary')
  assert.equal(getReciterMeta('invalid.reciter').id, 'ar.alafasy')
})

test('computeNextPlaybackTarget handles single, surah, continuous, and none repeat modes accurately', () => {
  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 1, ayahNumber: 3, totalAyahs: 7, repeatMode: 'single' }),
    { action: 'replay-current', surahId: 1, ayahNumber: 3 }
  )

  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 1, ayahNumber: 3, totalAyahs: 7, repeatMode: 'none' }),
    { action: 'play', surahId: 1, ayahNumber: 4 }
  )

  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 1, ayahNumber: 7, totalAyahs: 7, repeatMode: 'none' }),
    { action: 'stop', surahId: 1, ayahNumber: 7 }
  )

  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 1, ayahNumber: 7, totalAyahs: 7, repeatMode: 'surah' }),
    { action: 'play', surahId: 1, ayahNumber: 1 }
  )

  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 1, ayahNumber: 7, totalAyahs: 7, repeatMode: 'continuous' }),
    { action: 'play', surahId: 2, ayahNumber: 1 }
  )

  assert.deepEqual(
    computeNextPlaybackTarget({ surahId: 114, ayahNumber: 6, totalAyahs: 6, repeatMode: 'continuous' }),
    { action: 'stop', surahId: 114, ayahNumber: 6 }
  )
})

test('computeKhatamSummary calculates remaining pages, daily pace, solat pace, and next unread page', () => {
  const empty = computeKhatamSummary([], 30)
  assert.equal(empty.pagesReadCount, 0)
  assert.equal(empty.remainingPages, 604)
  assert.equal(empty.pagesPerDay, 21)
  assert.equal(empty.pagesPerSolat, 4.2)
  assert.equal(empty.nextUnreadPage, 1)

  const partial = computeKhatamSummary([1, 2, 4, 2, 999], 30)
  assert.equal(partial.pagesReadCount, 3)
  assert.equal(partial.nextUnreadPage, 3)

  const allPages = Array.from({ length: 604 }, (_, i) => i + 1)
  const done = computeKhatamSummary(allPages, 30)
  assert.equal(done.percent, 100)
  assert.equal(done.remainingPages, 0)
  assert.equal(done.nextUnreadPage, null)
})

test('formatSleepTimerRemaining formats MM:SS cleanly and returns empty for inactive timer', () => {
  assert.equal(formatSleepTimerRemaining(null), '')
  assert.equal(formatSleepTimerRemaining(0), '')
  assert.equal(formatSleepTimerRemaining(65), '1:05')
  assert.equal(formatSleepTimerRemaining(600), '10:00')
})
