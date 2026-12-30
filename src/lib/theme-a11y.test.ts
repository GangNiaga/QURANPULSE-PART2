import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getContrastRatio,
  getPrayerAtmosphere,
  getTasbihMilestoneAnnouncement,
  THEME_CONTRAST_TOKENS,
  type ThemeId,
} from './theme-a11y'

test('all 4 QuranPulse themes satisfy WCAG AA (>= 4.5:1) for body, muted, accent, gold, and terracotta pairs', () => {
  const themeIds: ThemeId[] = ['dark', 'sepia', 'light', 'contrast']

  for (const id of themeIds) {
    const t = THEME_CONTRAST_TOKENS[id]
    assert.ok(
      getContrastRatio(t.ink, t.canvas) >= 7.0,
      `${id}: primary ink on canvas should meet AAA (>= 7:1)`
    )
    assert.ok(
      getContrastRatio(t.ink, t.surface) >= 7.0,
      `${id}: primary ink on surface should meet AAA (>= 7:1)`
    )
    assert.ok(
      getContrastRatio(t.inkSecondary, t.surface) >= 4.5,
      `${id}: secondary ink on surface must meet AA (>= 4.5:1)`
    )
    assert.ok(
      getContrastRatio(t.inkMuted, t.surface) >= 4.5,
      `${id}: muted ink on surface must meet AA (>= 4.5:1)`
    )
    assert.ok(
      getContrastRatio(t.accent, t.surface) >= 4.5,
      `${id}: accent on surface must meet AA (>= 4.5:1)`
    )
    assert.ok(
      getContrastRatio(t.goldInk, t.goldSolid) >= 4.5,
      `${id}: gold button ink must meet AA (>= 4.5:1)`
    )
    assert.ok(
      getContrastRatio(t.terracottaInk, t.terracotta) >= 4.5,
      `${id}: terracotta button ink must meet AA (>= 4.5:1)`
    )
  }

  // High-contrast theme should achieve extra-high contrast (>= 12:1) on primary text and >= 9:1 on muted text
  const hc = THEME_CONTRAST_TOKENS.contrast
  assert.ok(getContrastRatio(hc.ink, hc.surface) >= 15)
  assert.ok(getContrastRatio(hc.inkMuted, hc.surface) >= 10)
})

test('getPrayerAtmosphere maps all 6 Malay prayer phases accurately', () => {
  assert.equal(getPrayerAtmosphere('Subuh').phaseId, 'fajr')
  assert.equal(getPrayerAtmosphere('Subuh').isNight, true)
  assert.equal(getPrayerAtmosphere('Syuruk').phaseId, 'syuruk')
  assert.equal(getPrayerAtmosphere('Zohor').phaseId, 'dhuhr')
  assert.equal(getPrayerAtmosphere('Asar').phaseId, 'asr')
  assert.equal(getPrayerAtmosphere('Maghrib').phaseId, 'maghrib')
  assert.equal(getPrayerAtmosphere('Maghrib').isNight, false)
  assert.equal(getPrayerAtmosphere('Isyak').phaseId, 'isha')
  assert.equal(getPrayerAtmosphere('Isyak').isNight, true)
})

test('getTasbihMilestoneAnnouncement announces target completion and meaningful intervals only', () => {
  assert.equal(getTasbihMilestoneAnnouncement(0, 33), null)
  assert.equal(getTasbihMilestoneAnnouncement(1, 33), null)
  assert.equal(getTasbihMilestoneAnnouncement(10, 33), 'Kiraan zikir 10 daripada 33.')
  assert.equal(getTasbihMilestoneAnnouncement(33, 33), 'Alhamdulillah, sasaran 33 zikir selesai.')
  assert.equal(getTasbihMilestoneAnnouncement(33, 99), 'Kiraan zikir 33 daripada 99.')
  assert.equal(getTasbihMilestoneAnnouncement(99, 99), 'Alhamdulillah, sasaran 99 zikir selesai.')
})
