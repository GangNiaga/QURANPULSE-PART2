import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clampPlaybackSpeed,
  computeProgressRatio,
  computePulseRingTimings,
  formatAudioTime,
  generateWaveformBars,
} from './audio-waveform'

test('generateWaveformBars produces deterministic, bounded harmonic bars', () => {
  const a = generateWaveformBars(12, 'surah-1-ayah-1', { speed: 1.0 })
  const b = generateWaveformBars(12, 'surah-1-ayah-1', { speed: 1.0 })

  assert.equal(a.length, 12)
  assert.deepEqual(a, b)

  for (const bar of a) {
    assert.ok(bar.minScale >= 0.18 && bar.minScale <= 0.6)
    assert.ok(bar.maxScale > bar.minScale && bar.maxScale <= 1.0)
    assert.ok(bar.durationMs >= 520 && bar.durationMs <= 1650)
    assert.ok(bar.delayMs <= 0)
  }

  // Clamps bar count safely
  assert.equal(generateWaveformBars(1, 'min').length, 3)
  assert.equal(generateWaveformBars(99, 'max').length, 40)
})

test('waveform and pulse timings react smoothly to playback speed and loading state', () => {
  const slowPulse = computePulseRingTimings(0.6)
  const fastPulse = computePulseRingTimings(1.5)
  assert.ok(slowPulse.durationMs > fastPulse.durationMs)
  assert.ok(slowPulse.secondRingDelayMs > 0 && slowPulse.secondRingDelayMs < slowPulse.durationMs)

  const loadingBars = generateWaveformBars(8, 'load', { loading: true })
  assert.ok(loadingBars.every((b) => b.maxScale <= 0.65))

  assert.equal(clampPlaybackSpeed(0), 1.0)
  assert.equal(clampPlaybackSpeed(0.2), 0.5)
  assert.equal(clampPlaybackSpeed(4.0), 2.0)
})

test('formatAudioTime and computeProgressRatio handle edge cases safely', () => {
  assert.equal(formatAudioTime(0), '0:00')
  assert.equal(formatAudioTime(5.8), '0:05')
  assert.equal(formatAudioTime(65), '1:05')
  assert.equal(formatAudioTime(-4), '0:00')
  assert.equal(formatAudioTime(Number.NaN), '0:00')

  assert.equal(computeProgressRatio(0, 10), 0)
  assert.equal(computeProgressRatio(5, 10), 0.5)
  assert.equal(computeProgressRatio(15, 10), 1)
  assert.equal(computeProgressRatio(3, 0), 0)
  assert.equal(computeProgressRatio(Number.NaN, 10), 0)
})
