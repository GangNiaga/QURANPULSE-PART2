import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  API_CONTRACT_VERSION,
  createApiSuccess,
  createApiError,
  isValidZoneCode,
  buildWakafIdempotencyKey,
} from './api-contract'

describe('api-contract', () => {
  it('creates backward-compatible success envelope with ok, success, data, and meta', () => {
    const res = createApiSuccess({ zone: 'WLY01' }, { source: 'jakim' })
    assert.equal(res.ok, true)
    assert.equal(res.success, true)
    assert.deepEqual(res.data, { zone: 'WLY01' })
    assert.equal(res.meta.version, API_CONTRACT_VERSION)
    assert.equal(res.meta.source, 'jakim')
    assert.ok(Date.parse(res.meta.timestamp) > 0)
  })

  it('creates structured error envelope with machine-readable error code', () => {
    const err = createApiError('VALIDATION_ERROR', 'Invalid zone', { field: 'zone' })
    assert.equal(err.ok, false)
    assert.equal(err.success, false)
    assert.equal(err.error.code, 'VALIDATION_ERROR')
    assert.equal(err.error.message, 'Invalid zone')
    assert.equal(err.message, 'Invalid zone')
    assert.deepEqual(err.error.details, { field: 'zone' })
  })

  it('validates Malaysian JAKIM e-Solat zone codes strictly', () => {
    assert.equal(isValidZoneCode('WLY01'), true)
    assert.equal(isValidZoneCode('sgr01'), true)
    assert.equal(isValidZoneCode('WPKL01'), true)
    assert.equal(isValidZoneCode(''), false)
    assert.equal(isValidZoneCode('WLY01; DROP TABLE'), false)
    assert.equal(isValidZoneCode('12345'), false)
    assert.equal(isValidZoneCode('A1'), false)
  })

  it('builds deterministic intent-derived Wakaf idempotency keys', () => {
    const keyA = buildWakafIdempotencyKey('TNG-2026-0091', 'nasyrul-mushaf')
    const keyB = buildWakafIdempotencyKey('  tng-2026-0091 ', 'NASYRUL-MUSHAF')
    const keyC = buildWakafIdempotencyKey('TNG-2026-0092', 'nasyrul-mushaf')

    assert.equal(keyA, 'wakaf:nasyrul-mushaf:TNG-2026-0091')
    assert.equal(keyA, keyB)
    assert.notEqual(keyA, keyC)
    assert.equal(buildWakafIdempotencyKey('   '), 'wakaf:wakaf-general:anon')
  })
})
