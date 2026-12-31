import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cyclePrayerPreviewPhase,
  getContrastRatio,
  getPrayerAtmosphere,
  getPrayerSlotVisual,
  getTasbihMilestoneAnnouncement,
  resolveActivePrayerSchedule,
  THEME_CONTRAST_TOKENS,
  THEME_IDENTITIES,
  type ThemeId,
} from './theme-a11y'

test('all 4 QuranPulse themes satisfy WCAG AA (>= 4.5:1) for body, muted, accent, gold, terracotta, and hero pairs', () => {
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

    // Theme-aware prayer hero legibility check
    const hero = getPrayerAtmosphere('Asar', id)
    assert.ok(
      getContrastRatio(hero.primaryText, t.heroBgSample) >= 7.0,
      `${id}: prayer hero primary text must meet AAA (>= 7:1)`
    )
    assert.ok(
      getContrastRatio(hero.goldText, t.heroBgSample) >= 4.5,
      `${id}: prayer hero gold countdown must meet AA (>= 4.5:1)`
    )
  }

  // High-contrast theme should achieve extra-high contrast (>= 15:1) on primary text and >= 10:1 on muted text
  const hc = THEME_CONTRAST_TOKENS.contrast
  assert.ok(getContrastRatio(hc.ink, hc.surface) >= 15)
  assert.ok(getContrastRatio(hc.inkMuted, hc.surface) >= 10)
})

test('all 4 themes define distinct display, body, and Arabic typography identities', () => {
  const themeIds: ThemeId[] = ['dark', 'sepia', 'light', 'contrast']
  const displayFonts = new Set(themeIds.map((id) => THEME_IDENTITIES[id].displayFontName))
  const bodyFonts = new Set(themeIds.map((id) => THEME_IDENTITIES[id].bodyFontName))
  const arabicFonts = new Set(themeIds.map((id) => THEME_IDENTITIES[id].arabicFontName))

  assert.equal(displayFonts.size, 4, 'Each theme must have its own display font')
  assert.equal(bodyFonts.size, 4, 'Each theme must have its own body font')
  assert.equal(arabicFonts.size, 4, 'Each theme must have its own Arabic font')
})

test('getPrayerAtmosphere maps all 6 Malay prayer phases, hill silhouettes, and adapts per theme', () => {
  assert.equal(getPrayerAtmosphere('Subuh').phaseId, 'fajr')
  assert.equal(getPrayerAtmosphere('Subuh').isNight, true)
  assert.equal(getPrayerAtmosphere('Syuruk').phaseId, 'syuruk')
  assert.equal(getPrayerAtmosphere('Zohor').phaseId, 'dhuhr')
  assert.equal(getPrayerAtmosphere('Asar').phaseId, 'asr')
  assert.equal(getPrayerAtmosphere('Maghrib').phaseId, 'maghrib')
  assert.equal(getPrayerAtmosphere('Maghrib').isNight, false)
  assert.equal(getPrayerAtmosphere('Isyak').phaseId, 'isha')
  assert.equal(getPrayerAtmosphere('Isyak').isNight, true)

  const darkAsar = getPrayerAtmosphere('Asar', 'dark')
  const sepiaAsar = getPrayerAtmosphere('Asar', 'sepia')
  const lightAsar = getPrayerAtmosphere('Asar', 'light')
  const contrastAsar = getPrayerAtmosphere('Asar', 'contrast')
  assert.notEqual(darkAsar.gradient, lightAsar.gradient)
  assert.notEqual(sepiaAsar.gradient, lightAsar.gradient)
  assert.notEqual(darkAsar.primaryText, lightAsar.primaryText)
  assert.notEqual(darkAsar.primaryText, contrastAsar.primaryText)

  // Every theme must provide 6 distinct sky gradients + valid layered hill silhouette colors
  const allPrayers = ['Subuh', 'Syuruk', 'Zohor', 'Asar', 'Maghrib', 'Isyak']
  for (const theme of ['dark', 'sepia', 'light', 'contrast'] as ThemeId[]) {
    const atmospheres = allPrayers.map((p) => getPrayerAtmosphere(p, theme))
    const gradients = new Set(atmospheres.map((a) => a.gradient))
    assert.equal(gradients.size, 6, `${theme}: all 6 prayer times must have distinct sky backgrounds`)
    for (const a of atmospheres) {
      assert.match(a.hillBackColor, /^#[0-9a-fA-F]{6}$/, `${theme}/${a.phaseId}: valid back hill hex`)
      assert.match(a.hillFrontColor, /^#[0-9a-fA-F]{6}$/, `${theme}/${a.phaseId}: valid front hill hex`)
    }
  }
  assert.ok(getPrayerAtmosphere('Isyak', 'dark').starOpacity > 0.7)
  assert.ok(getPrayerAtmosphere('Zohor', 'dark').sunRayOpacity > 0)
  assert.equal(getPrayerAtmosphere('Zohor', 'dark').starOpacity, 0)
})

test('getPrayerSlotVisual provides 5 distinct atmospheric micro-sky tiles with clear state elevation across all 4 themes', () => {
  const fivePrayers = ['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak']
  const themes: ThemeId[] = ['dark', 'sepia', 'light', 'contrast']

  for (const theme of themes) {
    const defaultBgs = new Set(fivePrayers.map((p) => getPrayerSlotVisual(p, theme, 'default').background))
    const nextBgs = new Set(fivePrayers.map((p) => getPrayerSlotVisual(p, theme, 'next').background))
    assert.equal(defaultBgs.size, 5, `${theme}: all 5 prayers must have distinct default slot backgrounds`)
    assert.equal(nextBgs.size, 5, `${theme}: all 5 prayers must have distinct active/next slot backgrounds`)

    // State elevation: default != current != next
    const maghribDefault = getPrayerSlotVisual('Maghrib', theme, 'default')
    const maghribCurrent = getPrayerSlotVisual('Maghrib', theme, 'current')
    const maghribNext = getPrayerSlotVisual('Maghrib', theme, 'next')
    assert.notEqual(maghribDefault.background, maghribCurrent.background)
    assert.notEqual(maghribCurrent.background, maghribNext.background)
    assert.notEqual(maghribDefault.borderColor, maghribNext.borderColor)
    assert.notEqual(maghribDefault.glowShadow, maghribNext.glowShadow)
  }
})

test('resolveActivePrayerSchedule accurately determines current prayer period, next prayer, and progress', () => {
  const sample = [
    { name: 'Subuh', time: '05:55' },
    { name: 'Syuruk', time: '07:10' },
    { name: 'Zohor', time: '13:15' },
    { name: 'Asar', time: '16:30' },
    { name: 'Maghrib', time: '19:20' },
    { name: 'Isyak', time: '20:30' },
  ]

  // 02:00 AM -> currently Isyak night, next is Subuh
  const night = resolveActivePrayerSchedule(2 * 60, sample)
  assert.equal(night.currentPrayer.name, 'Isyak')
  assert.equal(night.nextPrayer.name, 'Subuh')
  assert.ok(night.phaseProgress >= 4 && night.phaseProgress <= 96)

  // 06:15 AM -> currently Subuh dawn, next is Syuruk
  const dawn = resolveActivePrayerSchedule(6 * 60 + 15, sample)
  assert.equal(dawn.currentPrayer.name, 'Subuh')
  assert.equal(dawn.nextPrayer.name, 'Syuruk')

  // 14:30 PM -> currently Zohor midday, next is Asar
  const midday = resolveActivePrayerSchedule(14 * 60 + 30, sample)
  assert.equal(midday.currentPrayer.name, 'Zohor')
  assert.equal(midday.nextPrayer.name, 'Asar')

  // 19:45 PM -> currently Maghrib dusk, next is Isyak
  const dusk = resolveActivePrayerSchedule(19 * 60 + 45, sample)
  assert.equal(dusk.currentPrayer.name, 'Maghrib')
  assert.equal(dusk.nextPrayer.name, 'Isyak')

  // 22:00 PM -> currently Isyak night, next is Subuh
  const late = resolveActivePrayerSchedule(22 * 60, sample)
  assert.equal(late.currentPrayer.name, 'Isyak')
  assert.equal(late.nextPrayer.name, 'Subuh')
})

test('cyclePrayerPreviewPhase loops Auto -> 6 prayer phases -> Auto cleanly', () => {
  let phase = cyclePrayerPreviewPhase(null)
  assert.equal(phase, 'fajr')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, 'syuruk')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, 'dhuhr')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, 'asr')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, 'maghrib')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, 'isha')
  phase = cyclePrayerPreviewPhase(phase)
  assert.equal(phase, null)
})

test('getTasbihMilestoneAnnouncement announces target completion and meaningful intervals only', () => {
  assert.equal(getTasbihMilestoneAnnouncement(0, 33), null)
  assert.equal(getTasbihMilestoneAnnouncement(1, 33), null)
  assert.equal(getTasbihMilestoneAnnouncement(10, 33), 'Kiraan zikir 10 daripada 33.')
  assert.equal(getTasbihMilestoneAnnouncement(33, 33), 'Alhamdulillah, sasaran 33 zikir selesai.')
  assert.equal(getTasbihMilestoneAnnouncement(33, 99), 'Kiraan zikir 33 daripada 99.')
  assert.equal(getTasbihMilestoneAnnouncement(99, 99), 'Alhamdulillah, sasaran 99 zikir selesai.')
})
