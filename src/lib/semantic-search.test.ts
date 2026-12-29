import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SEMANTIC_CORPUS,
  cosineSimilarity,
  normalizeScore,
  rankSemanticMatches,
} from './semantic-search'
import {
  float32ToInt16Pcm,
  int16PcmToBase64,
  base64ToFloat32Pcm,
  computeRmsLevel,
} from './pcm-audio'

test('cosineSimilarity computes exact similarity and handles edge cases', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1)
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0)
  assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1)
  assert.equal(cosineSimilarity([], []), 0)
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0)
  assert.equal(cosineSimilarity([1, 2], [1]), 0)
})

test('normalizeScore bounds similarity into 0..99 range', () => {
  assert.equal(normalizeScore(0), 0)
  assert.equal(normalizeScore(-0.5), 0)
  assert.equal(normalizeScore(0.99), 99)
  assert.ok(normalizeScore(0.6) > 40 && normalizeScore(0.6) < 60)
})

test('rankSemanticMatches filters by category and sorts descending', () => {
  const sampleCorpus = SEMANTIC_CORPUS.slice(0, 4).map((item, idx) => ({
    item: {
      ...item,
      category: idx % 2 === 0 ? ('quran' as const) : ('doa' as const),
    },
    vector: idx === 0 ? [1, 0] : idx === 1 ? [0.9, 0.1] : idx === 2 ? [0.4, 0.9] : [0, 1],
  }))

  const allMatches = rankSemanticMatches([1, 0], sampleCorpus, { topK: 2 })
  assert.equal(allMatches.length, 2)
  assert.equal(allMatches[0].id, sampleCorpus[0].item.id)
  assert.equal(allMatches[1].id, sampleCorpus[1].item.id)
  assert.ok(allMatches[0].similarity > allMatches[1].similarity)

  const doaOnly = rankSemanticMatches([1, 0], sampleCorpus, {
    category: 'doa',
    topK: 5,
  })
  assert.equal(doaOnly.length, 2)
  assert.ok(doaOnly.every((m) => m.category === 'doa'))
})

test('SEMANTIC_CORPUS has valid entries across all four Islamic categories', () => {
  const categories = new Set(SEMANTIC_CORPUS.map((i) => i.category))
  assert.deepEqual(categories, new Set(['quran', 'hadith', 'doa', 'fiqh']))
  for (const item of SEMANTIC_CORPUS) {
    assert.ok(item.id.length > 0)
    assert.ok(item.title.length > 0)
    assert.ok(item.arabic.length > 0)
    assert.ok(item.translationMs.length > 0)
    assert.ok(item.embedText.length > 10)
  }
})

test('PCM audio conversion round-trips Float32 -> Int16 -> Base64 -> Float32', () => {
  const original = new Float32Array([-1, -0.5, 0, 0.5, 1])
  const int16 = float32ToInt16Pcm(original)
  assert.equal(int16[0], -32768)
  assert.equal(int16[2], 0)
  assert.equal(int16[4], 32767)

  const b64 = int16PcmToBase64(int16)
  const decoded = base64ToFloat32Pcm(b64)
  assert.equal(decoded.length, original.length)
  for (let i = 0; i < original.length; i++) {
    assert.ok(Math.abs(decoded[i] - original[i]) < 0.001)
  }
})

test('computeRmsLevel returns 0 for silence and bounded <=1 for loud audio', () => {
  assert.equal(computeRmsLevel(new Float32Array(0)), 0)
  assert.equal(computeRmsLevel(new Float32Array([0, 0, 0, 0])), 0)
  const loud = computeRmsLevel(new Float32Array([0.9, -0.9, 0.9, -0.9]))
  assert.equal(loud, 1)
  const mid = computeRmsLevel(new Float32Array([0.1, -0.1, 0.1, -0.1]))
  assert.ok(mid > 0.2 && mid < 0.5)
})
