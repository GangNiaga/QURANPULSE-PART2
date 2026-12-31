import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QP_ICON_SYSTEM,
  QP_ICON_CATALOG,
  getQpIconMeta,
  getQpIconsByCategory,
  validateQpIconCatalog,
} from './icon-system'
import { IBADAH_HUB_GROUPS } from './mobile-cockpit'

test('QuranPulse icon system defines a unified 24px / 1.75px rounded grid spec', () => {
  assert.equal(QP_ICON_SYSTEM.gridSize, 24)
  assert.equal(QP_ICON_SYSTEM.strokeWidth, 1.75)
  assert.equal(QP_ICON_SYSTEM.lineCap, 'round')
  assert.equal(QP_ICON_SYSTEM.lineJoin, 'round')
  assert.ok(QP_ICON_SYSTEM.activeFillOpacity > QP_ICON_SYSTEM.inactiveFillOpacity)
  assert.ok(QP_ICON_SYSTEM.coreMotifs.length >= 3)
})

test('catalog passes integrity audit with zero duplicates and all 21 required icons present', () => {
  const audit = validateQpIconCatalog()
  assert.equal(audit.valid, true)
  assert.deepEqual(audit.duplicateIds, [])
  assert.deepEqual(audit.missingRequiredIds, [])
  assert.equal(audit.totalCount, 21)
})

test('all 5 primary navigation icons and all 12 Ibadah Hub tools have bespoke icon metadata', () => {
  const navIcons = getQpIconsByCategory('nav')
  assert.deepEqual(
    navIcons.map((i) => i.id),
    ['home', 'quran', 'ustaz-ai', 'ibadah', 'iqra']
  )

  const ibadahToolKeys = IBADAH_HUB_GROUPS.flatMap((g) => g.items.map((item) => item.key))
  assert.equal(ibadahToolKeys.length, 12)
  for (const key of ibadahToolKeys) {
    const meta = getQpIconMeta(key)
    assert.equal(meta.category, 'ibadah')
    assert.ok(meta.labelMs.length > 0)
    assert.ok(meta.pulseMotifMs.length > 0)
  }
})

test('every catalog entry defines Malay label, visual metaphor, and pulse-wave motif', () => {
  for (const entry of QP_ICON_CATALOG) {
    assert.ok(entry.labelMs.trim().length > 0, `Missing label for ${entry.id}`)
    assert.ok(entry.visualMetaphorMs.trim().length > 10, `Weak metaphor for ${entry.id}`)
    assert.ok(entry.pulseMotifMs.trim().length > 10, `Weak pulse motif for ${entry.id}`)
  }
})
