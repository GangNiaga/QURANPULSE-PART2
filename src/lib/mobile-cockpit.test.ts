import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOME_DECK_TABS,
  HOME_QUICK_DOCK_ITEMS,
  cycleHomeDeckTab,
  getHomeDeckIndexLabel,
  IBADAH_HUB_GROUPS,
  ALL_IBADAH_HUB_ITEMS,
  getIbadahToolMeta,
  isLockedMobileViewport,
  computeStickyChromeRatio,
  computeDhuhaTime,
  IBADAH_CHECKLIST_ITEMS,
  summarizeIbadahChecklist,
  parseQuranQuickJump,
  POPULAR_QUICK_JUMP_SURAHS,
  BESPOKE_3D_ASSETS,
} from './mobile-cockpit'
import { SURAH_LIST } from './quran-data'

test('HOME_DECK_TABS exposes 4 compact daily cards, index labels, and cycles cleanly in both directions', () => {
  assert.equal(HOME_DECK_TABS.length, 4)
  assert.equal(cycleHomeDeckTab('ayat', 1), 'hikmah')
  assert.equal(cycleHomeDeckTab('sunnah', 1), 'ayat')
  assert.equal(cycleHomeDeckTab('ayat', -1), 'sunnah')
  assert.equal(cycleHomeDeckTab('hadis', -1), 'hikmah')
  assert.equal(getHomeDeckIndexLabel('ayat'), '1/4')
  assert.equal(getHomeDeckIndexLabel('hikmah'), '2/4')
  assert.equal(getHomeDeckIndexLabel('hadis'), '3/4')
  assert.equal(getHomeDeckIndexLabel('sunnah'), '4/4')
})

test('HOME_QUICK_DOCK_ITEMS defines 4 unique theme-harmonized thumb shortcuts', () => {
  assert.equal(HOME_QUICK_DOCK_ITEMS.length, 4)
  const ids = new Set(HOME_QUICK_DOCK_ITEMS.map((item) => item.id))
  assert.equal(ids.size, 4)
  assert.ok(HOME_QUICK_DOCK_ITEMS.every((item) => item.label.length > 0 && item.ariaLabel.length > 10))
})

test('IBADAH_HUB_GROUPS forms an exact 3x4 grid covering all 12 Ibadah tools without duplicates', () => {
  assert.equal(IBADAH_HUB_GROUPS.length, 3)
  for (const group of IBADAH_HUB_GROUPS) {
    assert.equal(group.items.length, 4, `Group ${group.id} should have 4 items`)
  }
  const uniqueKeys = new Set(ALL_IBADAH_HUB_ITEMS.map((item) => item.key))
  assert.equal(uniqueKeys.size, 12)
  assert.equal(getIbadahToolMeta('hub'), null)
  assert.equal(getIbadahToolMeta('tasbih')?.label, 'Tasbih Digital')
  assert.equal(getIbadahToolMeta('wakaf')?.groupId, 'fiqh')
})

test('isLockedMobileViewport locks zero-scroll cockpit views and leaves scrollable forms natural', () => {
  assert.equal(isLockedMobileViewport('home', 'hub'), true)
  assert.equal(isLockedMobileViewport('ustaz-ai', 'hub'), true)
  assert.equal(isLockedMobileViewport('quran', 'hub'), true)
  assert.equal(isLockedMobileViewport('ibadah', 'hub'), true)
  assert.equal(isLockedMobileViewport('ibadah', 'tasbih'), true)
  assert.equal(isLockedMobileViewport('ibadah', 'wakaf'), false)
  assert.equal(isLockedMobileViewport('iqra', 'hub'), false)
})

test('mobile fixed bottom nav stays strictly under 15% of standard phone heights', () => {
  // Bottom nav is 60px (top header is static/non-fixed inside flex column)
  assert.ok(computeStickyChromeRatio(60, 812) <= 0.15)
  assert.ok(computeStickyChromeRatio(60, 844) <= 0.15)
  assert.ok(computeStickyChromeRatio(60, 667) <= 0.15)
})

test('computeDhuhaTime adds 28 minutes to Syuruk per Malaysian JAKIM guideline', () => {
  assert.equal(computeDhuhaTime('07:08'), '07:36')
  assert.equal(computeDhuhaTime('06:45'), '07:13')
  assert.equal(computeDhuhaTime('07:50'), '08:18')
  assert.equal(computeDhuhaTime('invalid'), '07:36')
})

test('summarizeIbadahChecklist counts unique valid items and calculates percentage accurately', () => {
  assert.equal(IBADAH_CHECKLIST_ITEMS.length, 5)
  assert.deepEqual(summarizeIbadahChecklist([]), { completed: 0, total: 5, percent: 0 })
  assert.deepEqual(summarizeIbadahChecklist(['solat-5', 'dhuha', 'dhuha', 'unknown']), {
    completed: 2,
    total: 5,
    percent: 40,
  })
  assert.deepEqual(
    summarizeIbadahChecklist(['solat-5', 'tilawah', 'dhuha', 'zikir', 'mathurat']),
    { completed: 5, total: 5, percent: 100 }
  )
})

test('parseQuranQuickJump resolves numeric surah:ayah, surah names, and clamps ayah bounds', () => {
  const kursi = parseQuranQuickJump('2:255', SURAH_LIST)
  assert.equal(kursi?.surahId, 2)
  assert.equal(kursi?.ayahNumber, 255)

  const kahfi = parseQuranQuickJump('Al-Kahfi 10', SURAH_LIST)
  assert.equal(kahfi?.surahId, 18)
  assert.equal(kahfi?.ayahNumber, 10)

  const yasin = parseQuranQuickJump('yasin', SURAH_LIST)
  assert.equal(yasin?.surahId, 36)
  assert.equal(yasin?.ayahNumber, 1)

  // Clamps excessively large ayah numbers safely to versesCount
  const clamped = parseQuranQuickJump('112:99', SURAH_LIST)
  assert.equal(clamped?.surahId, 112)
  assert.equal(clamped?.ayahNumber, 4)

  assert.equal(parseQuranQuickJump('999:1', SURAH_LIST), null)
  assert.equal(parseQuranQuickJump('   ', SURAH_LIST), null)
  assert.equal(POPULAR_QUICK_JUMP_SURAHS.length, 6)
})

test('BESPOKE_3D_ASSETS registers all 6 approved 3D emblems and excludes mismatched A+ graduation cap', () => {
  const paths = Object.values(BESPOKE_3D_ASSETS)
  assert.equal(paths.length, 6)
  assert.ok(paths.every((p) => p.startsWith('/assets/aistudio/') && p.endsWith('.png')))
  assert.ok(paths.every((p) => !p.includes('image_1_3d185ad4')))
})

