import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeCrc16Ccitt,
  buildDuitNowQrPayload,
  generateQrMatrix,
  validateOptionalTngReference,
  formatCountdown,
  createInitialTngPaymentContext,
  transitionTngPaymentState,
  createTngReceipt,
  formatTngReceiptText,
} from './tng-qr'

test('computeCrc16Ccitt matches standard CCITT-FALSE test vector', () => {
  assert.equal(computeCrc16Ccitt('123456789'), '29B1')
  assert.equal(computeCrc16Ccitt('0002016304').length, 4)
})

test('buildDuitNowQrPayload encodes MYR currency, locked amount, and valid trailing CRC', () => {
  const payload = buildDuitNowQrPayload({
    merchantName: 'Yayasan Waqaf Malaysia',
    amountRm: 38,
    referenceNo: 'TNG-20261226-ABC123',
  })

  assert.ok(payload.includes('5303458'), 'Must include MYR ISO currency 458')
  assert.ok(payload.includes('540538.00'), 'Must include exact locked amount 38.00')
  assert.ok(payload.includes('MY.PAYNET.DUITNOW'), 'Must include PayNet DuitNow identifier')
  assert.ok(payload.includes('Yayasan Waqaf Malaysia'), 'Must include merchant name')

  const withoutCrc = payload.slice(0, -4)
  const trailingCrc = payload.slice(-4)
  assert.equal(trailingCrc, computeCrc16Ccitt(withoutCrc))
})

test('generateQrMatrix returns deterministic 25x25 matrix with authentic finder corners', () => {
  const payloadA = buildDuitNowQrPayload({
    merchantName: 'YWM',
    amountRm: 38,
    referenceNo: 'TNG-001',
  })
  const payloadB = buildDuitNowQrPayload({
    merchantName: 'YWM',
    amountRm: 70,
    referenceNo: 'TNG-002',
  })

  const matrixA1 = generateQrMatrix(payloadA, 25)
  const matrixA2 = generateQrMatrix(payloadA, 25)
  const matrixB = generateQrMatrix(payloadB, 25)

  assert.equal(matrixA1.length, 25)
  assert.equal(matrixA1[0].length, 25)
  assert.deepEqual(matrixA1, matrixA2, 'Same payload must produce identical QR matrix')
  assert.notDeepEqual(matrixA1, matrixB, 'Different payloads must produce distinct QR matrices')

  // Top-left finder core (2..4, 2..4) must be solid dark modules
  assert.equal(matrixA1[0][0], true)
  assert.equal(matrixA1[3][3], true)
  assert.equal(matrixA1[1][1], false)
  // Top-right finder core
  assert.equal(matrixA1[0][24], true)
  assert.equal(matrixA1[3][21], true)
  // Bottom-left finder core
  assert.equal(matrixA1[24][0], true)
  assert.equal(matrixA1[21][3], true)
})

test('validateOptionalTngReference allows empty or clean alphanumeric reference and rejects invalid input', () => {
  assert.deepEqual(validateOptionalTngReference(''), { valid: true, cleaned: '', error: null })
  assert.deepEqual(validateOptionalTngReference('  TNG-998811  '), {
    valid: true,
    cleaned: 'TNG-998811',
    error: null,
  })
  assert.equal(validateOptionalTngReference('AB').valid, false)
  assert.equal(validateOptionalTngReference('<script>').valid, false)
})

test('formatCountdown formats mm:ss safely including zero/negative clamp', () => {
  assert.equal(formatCountdown(300), '05:00')
  assert.equal(formatCountdown(65), '01:05')
  assert.equal(formatCountdown(0), '00:00')
  assert.equal(formatCountdown(-12), '00:00')
})

test('transitionTngPaymentState completes full scan -> lock -> verify -> confirm journey', () => {
  let state = createInitialTngPaymentContext({
    amountRm: 38,
    title: 'Kempen Wakaf Sejuta Al-Quran',
    merchantName: 'JAKIM / YWM',
    referenceNo: 'TNG-20261226-TEST01',
  })

  assert.equal(state.phase, 'ready')
  assert.equal(state.mode, 'qr')

  state = transitionTngPaymentState(state, { type: 'START_SCAN' })
  assert.equal(state.phase, 'scanning')
  assert.equal(state.mode, 'scan')

  state = transitionTngPaymentState(state, { type: 'SCAN_PROGRESS', progress: 65 })
  assert.equal(state.scanProgress, 65)

  state = transitionTngPaymentState(state, { type: 'SCAN_LOCKED' })
  assert.equal(state.phase, 'scan_locked')
  assert.equal(state.scanProgress, 100)

  state = transitionTngPaymentState(state, { type: 'START_VERIFY' })
  assert.equal(state.phase, 'verifying')
  assert.equal(state.verifyStepIndex, 0)

  state = transitionTngPaymentState(state, { type: 'SET_VERIFY_STEP', stepIndex: 2 })
  assert.equal(state.verifyStepIndex, 2)

  state = transitionTngPaymentState(state, { type: 'CONFIRM_SUCCESS' })
  assert.equal(state.phase, 'confirmed')

  // Cannot expire or switch mode once confirmed
  const afterExpire = transitionTngPaymentState(state, { type: 'EXPIRE' })
  assert.equal(afterExpire.phase, 'confirmed')
})

test('transitionTngPaymentState blocks invalid user reference and supports expiry/reset', () => {
  let state = createInitialTngPaymentContext({
    amountRm: 20,
    title: 'Mushaf Al-Aqsa',
    merchantName: 'Yayasan Restu',
    referenceNo: 'TNG-20261226-TEST02',
  })

  // Short invalid reference keeps phase ready with error message
  state = transitionTngPaymentState(state, { type: 'START_VERIFY', userReferenceNote: '12' })
  assert.equal(state.phase, 'ready')
  assert.ok(state.errorMessage)

  // Valid reference moves into verifying
  state = transitionTngPaymentState(state, { type: 'START_VERIFY', userReferenceNote: 'TNG2026991' })
  assert.equal(state.phase, 'verifying')
  assert.equal(state.errorMessage, null)
  assert.equal(state.userReferenceNote, 'TNG2026991')

  // Expire from ready & reset generates clean state
  let expState = createInitialTngPaymentContext({
    amountRm: 20,
    title: 'Mushaf',
    merchantName: 'Restu',
    referenceNo: 'TNG-OLD',
  })
  expState = transitionTngPaymentState(expState, { type: 'EXPIRE' })
  assert.equal(expState.phase, 'expired')
  expState = transitionTngPaymentState(expState, { type: 'RESET', newReferenceNo: 'TNG-NEW' })
  assert.equal(expState.phase, 'ready')
  assert.equal(expState.referenceNo, 'TNG-NEW')
})

test('createTngReceipt and formatTngReceiptText format Malaysian MYR receipt accurately', () => {
  const receipt = createTngReceipt(
    {
      amountRm: 76,
      title: 'Kempen Wakaf Sejuta Al-Quran',
      merchantName: 'JAKIM / YWM / Yayasan Restu',
      referenceNo: 'TNG-20261226-ABC999',
      userReferenceNote: 'REF-882100',
      mode: 'qr',
    },
    new Date('2026-12-26T10:30:00Z')
  )

  assert.equal(receipt.transactionId, 'REF-882100')
  const text = formatTngReceiptText(receipt)
  assert.ok(text.includes('RM76.00'))
  assert.ok(text.includes('REF-882100'))
  assert.ok(text.includes('Status    : Disahkan'))
})
