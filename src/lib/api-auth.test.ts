import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { classifySafeApiError } from './api-auth'
import { rateLimit } from './rate-limit'

describe('api-auth & rate-limit security invariants', () => {
  it('isolates rate-limit buckets across different route namespaces for the same IP', () => {
    const ip = '203.0.113.42'
    const r1 = rateLimit(`/api/tts:${ip}`, 2, 60000)
    const r2 = rateLimit(`/api/tts:${ip}`, 2, 60000)
    const r3 = rateLimit(`/api/tts:${ip}`, 2, 60000)
    assert.equal(r1.success, true)
    assert.equal(r2.success, true)
    assert.equal(r3.success, false)

    // Unrelated route for the same IP must remain unaffected
    const otherRoute = rateLimit(`/api/jakim/solat:${ip}`, 2, 60000)
    assert.equal(otherRoute.success, true)
  })

  it('maps 429 / RESOURCE_EXHAUSTED upstream errors to 429 RATE_LIMITED without leaking raw error', () => {
    const res = classifySafeApiError(
      new Error('429 RESOURCE_EXHAUSTED: apiKey=AIzaSecretLeak quota exceeded for project 12345'),
      'Fallback selamat.'
    )
    assert.equal(res.status, 429)
    assert.equal(res.code, 'RATE_LIMITED')
    assert.ok(!res.message.includes('AIzaSecretLeak'))
    assert.ok(!res.message.includes('12345'))
  })

  it('maps network/billing/permission errors to 503 UPSTREAM_UNAVAILABLE with safe fallback', () => {
    const res = classifySafeApiError(
      new Error('403 PERMISSION_DENIED billing account disabled internal-host.svc.local'),
      'Perkhidmatan tidak tersedia buat sementara waktu.'
    )
    assert.equal(res.status, 503)
    assert.equal(res.code, 'UPSTREAM_UNAVAILABLE')
    assert.equal(res.message, 'Perkhidmatan tidak tersedia buat sementara waktu.')
  })

  it('maps unknown internal errors to 500 INTERNAL_ERROR without exposing stack or message', () => {
    const res = classifySafeApiError(
      new Error('SQLITE_CORRUPT: /var/secret/db.sqlite'),
      'Ralat pelayan dalaman.'
    )
    assert.equal(res.status, 500)
    assert.equal(res.code, 'INTERNAL_ERROR')
    assert.equal(res.message, 'Ralat pelayan dalaman.')
  })
})
