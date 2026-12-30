import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DOA_CATEGORIES,
  filterDoaCategories,
  getDoaCategoryById,
  getTotalDoaCount,
} from './doa-catalog'

describe('doa-catalog', () => {
  it('populates all three tabs (utama, harian, emosi) with curated categories', () => {
    const utama = filterDoaCategories('utama')
    const harian = filterDoaCategories('harian')
    const emosi = filterDoaCategories('emosi')

    assert.ok(utama.length >= 6, 'Expected at least 6 utama categories')
    assert.ok(harian.length >= 6, 'Expected at least 6 harian categories')
    assert.ok(emosi.length >= 5, 'Expected at least 5 emosi categories')
    assert.equal(utama.every((c) => c.tab === 'utama'), true)
    assert.equal(harian.every((c) => c.tab === 'harian'), true)
    assert.equal(emosi.every((c) => c.tab === 'emosi'), true)
  })

  it('searches across all tabs when a query is provided', () => {
    const yunusResults = filterDoaCategories('utama', 'yunus')
    assert.ok(yunusResults.some((c) => c.id === 'sedih-diuji'))

    const ruqyahResults = filterDoaCategories('emosi', 'ruqyah')
    assert.ok(ruqyahResults.some((c) => c.id === 'ruqyah-kesihatan'))
  })

  it('resolves category by id and ensures every dua has authentic Arabic, Rumi, Malay, and source', () => {
    const cat = getDoaCategoryById('ruqyah-kesihatan')
    assert.ok(cat)
    assert.equal(cat.wide, true)
    assert.equal(getDoaCategoryById('does-not-exist'), undefined)

    let counted = 0
    for (const category of DOA_CATEGORIES) {
      assert.ok(category.duas.length > 0, `Category ${category.id} must have duas`)
      for (const dua of category.duas) {
        counted += 1
        assert.ok(dua.arabic.trim().length > 5, `Arabic text missing on ${dua.id}`)
        assert.ok(dua.rumi.trim().length > 5, `Rumi text missing on ${dua.id}`)
        assert.ok(dua.meaningMs.trim().length > 10, `Malay translation missing on ${dua.id}`)
        assert.ok(dua.source.trim().length > 3, `Source reference missing on ${dua.id}`)
      }
    }
    assert.equal(getTotalDoaCount(), counted)
  })
})
