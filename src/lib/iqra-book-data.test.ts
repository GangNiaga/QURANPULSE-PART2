import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALL_IQRA_BOOK_PAGES,
  IQRA_BOOK_THEMES,
  TOTAL_IQRA_PAGES,
  PAGES_PER_BOOK,
  getIqraBookPage,
  getPagesForBook,
  toArabicIndic,
  flattenPageCells,
  stepPointerIndex,
  toggleStuckCellId,
  getStuckCellsForPage,
  computeBookProgressStats,
  createSanitizedProgressRecord,
  getPageTajwidTags,
} from './iqra-book-data'

test('all 6 books have Malaysian Darul Fikir metadata and 32 pages each (192 total)', () => {
  assert.equal(IQRA_BOOK_THEMES.length, 6)
  assert.equal(ALL_IQRA_BOOK_PAGES.length, TOTAL_IQRA_PAGES)
  assert.equal(TOTAL_IQRA_PAGES, 192)

  const expectedColors = ['Kulit Merah', 'Kulit Hijau', 'Kulit Oren', 'Kulit Biru', 'Kulit Ungu', 'Kulit Kuning']
  IQRA_BOOK_THEMES.forEach((book, idx) => {
    assert.equal(book.id, idx + 1)
    assert.equal(book.pages, PAGES_PER_BOOK)
    assert.equal(book.colorNameMs, expectedColors[idx])

    const pages = getPagesForBook(book.id)
    assert.equal(pages.length, 32, `Book ${book.id} should have 32 pages`)
    pages.forEach((p, pi) => {
      assert.equal(p.page, pi + 1)
      assert.ok(p.pokokBahasan.display.length >= 1, `Book ${book.id} p.${p.page} needs Pokok Bahasan`)
      assert.ok(p.rows.length >= 6 && p.rows.length <= 8, `Book ${book.id} p.${p.page} should have 6-8 rows, got ${p.rows.length}`)
      assert.ok(p.teacherNote.length > 10, `Book ${book.id} p.${p.page} needs teacherNote`)
    })
  })
})

test('Iqra 1 strictly enforces Fathah-only invariant on pages 1-31 (no kasrah/dhammah/tanwin) and has EBTA on p.31 + reference on p.32', () => {
  const forbiddenInBook1 = /[\u064B\u064C\u064D\u064F\u0650\u0652\u0651]/ // tanwin, dhammah, kasrah, sukun, shaddah
  for (let p = 1; p <= 31; p++) {
    const page = getIqraBookPage(1, p)
    const cells = flattenPageCells(page)
    assert.ok(cells.length >= 18, `Book 1 p.${p} should have at least 18 cells`)
    for (const cell of cells) {
      assert.equal(
        forbiddenInBook1.test(cell.arabic),
        false,
        `Book 1 p.${p} cell "${cell.arabic}" must not contain non-Fathah diacritics`
      )
      assert.equal(cell.rumi.includes('alifa'), false, 'No broken "alifa" transliteration bug')
    }
  }
  const p1 = getIqraBookPage(1, 1)
  assert.deepEqual(p1.pokokBahasan.display, ['اَ', 'بَ'])

  const p31 = getIqraBookPage(1, 31)
  assert.equal(p31.isEvaluasi, true)

  const p32 = getIqraBookPage(1, 32)
  assert.equal(p32.isReferenceChart, true)
  assert.equal(flattenPageCells(p32).length, 28)
})

test('Books 2-6 cover authentic Ustaz Asad Humam progression and each ends with EBTA on page 32', () => {
  // Book 2 p.17 introduces Mad Asli Fathah
  const b2p17 = getIqraBookPage(2, 17)
  assert.ok(getPageTajwidTags(b2p17).includes('mad'))
  assert.equal(getIqraBookPage(2, 32).isEvaluasi, true)

  // Book 3 p.1 introduces Kasrah (ِ) and p.17 introduces Dhammah (ُ)
  const b3p1Text = flattenPageCells(getIqraBookPage(3, 1)).map((c) => c.arabic).join(' ')
  assert.ok(b3p1Text.includes('\u0650'), 'Book 3 p.1 should contain Kasrah')
  assert.equal(getIqraBookPage(3, 32).isEvaluasi, true)

  // Book 4 introduces Tanwin and Qalqalah
  assert.ok(getPageTajwidTags(getIqraBookPage(4, 1)).includes('tanwin'))
  assert.ok(getPageTajwidTags(getIqraBookPage(4, 23)).includes('qalqalah'))
  assert.equal(getIqraBookPage(4, 32).isEvaluasi, true)

  // Book 5 introduces Alif Lam, Waqaf, Ghunnah, Idgham
  assert.ok(getPageTajwidTags(getIqraBookPage(5, 1)).includes('lam'))
  assert.ok(getPageTajwidTags(getIqraBookPage(5, 6)).includes('waqaf'))
  assert.ok(getPageTajwidTags(getIqraBookPage(5, 11)).includes('ghunnah'))
  assert.equal(getIqraBookPage(5, 32).isEvaluasi, true)

  // Book 6 introduces Iqlab, Ikhfa, Quran verses, and Final EBTA
  assert.ok(getPageTajwidTags(getIqraBookPage(6, 1)).includes('iqlab'))
  assert.ok(getPageTajwidTags(getIqraBookPage(6, 6)).includes('ikhfa'))
  assert.equal(getIqraBookPage(6, 32).isEvaluasi, true)
})

test('Arabic-Indic numeral conversion and RTL pointer stepping work cleanly', () => {
  assert.equal(toArabicIndic(1), '١')
  assert.equal(toArabicIndic(32), '٣٢')
  assert.equal(toArabicIndic(105), '١٠٥')

  assert.equal(stepPointerIndex(null, 18, 1), 0)
  assert.equal(stepPointerIndex(0, 18, 1), 1)
  assert.equal(stepPointerIndex(17, 18, 1), 17)
  assert.equal(stepPointerIndex(0, 18, -1), 0)
  assert.equal(stepPointerIndex(5, 18, -1), 4)
})

test('stuck-cell toggling, book progress stats, and progress card sanitization work deterministically', () => {
  const p1 = getIqraBookPage(1, 1)
  const firstId = p1.rows[0][0].id
  let stuck: string[] = []
  stuck = toggleStuckCellId(stuck, firstId)
  assert.deepEqual(stuck, [firstId])
  assert.equal(getStuckCellsForPage(p1, stuck).length, 1)
  stuck = toggleStuckCellId(stuck, firstId)
  assert.deepEqual(stuck, [])

  const stats = computeBookProgressStats(1, ['1-1', '1-2', '1-3', '1-4', '2-1'], [1])
  assert.equal(stats.completedCount, 4)
  assert.equal(stats.totalPages, 32)
  assert.equal(stats.percent, 13)
  assert.equal(stats.ebtaPassed, true)

  const rec = createSanitizedProgressRecord({
    profileId: 'child-123!@#',
    profileName: '  Adam  ',
    book: 99,
    page: 0,
    status: 'lancar',
    stuckCount: 3,
    note: 'A'.repeat(250),
  })
  assert.equal(rec.profileId, 'child-123')
  assert.equal(rec.profileName, 'Adam')
  assert.equal(rec.book, 6)
  assert.equal(rec.page, 1)
  assert.equal(rec.note.length, 200)
  assert.equal(rec.stuckCount, 3)
  assert.ok(rec.id.startsWith('iqr-'))
})
