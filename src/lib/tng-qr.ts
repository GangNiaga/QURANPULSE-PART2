export type TngPaymentPhase =
  | 'ready'
  | 'scanning'
  | 'scan_locked'
  | 'verifying'
  | 'confirmed'
  | 'expired'

export type TngPaymentMode = 'qr' | 'scan'

export interface TngPaymentContext {
  phase: TngPaymentPhase
  mode: TngPaymentMode
  amountRm: number
  title: string
  merchantName: string
  referenceNo: string
  userReferenceNote: string
  errorMessage: string | null
  scanProgress: number
  verifyStepIndex: number
}

export type TngPaymentAction =
  | { type: 'SET_MODE'; mode: TngPaymentMode }
  | { type: 'START_SCAN' }
  | { type: 'SCAN_PROGRESS'; progress: number }
  | { type: 'SCAN_LOCKED' }
  | { type: 'START_VERIFY'; userReferenceNote?: string }
  | { type: 'SET_VERIFY_STEP'; stepIndex: number }
  | { type: 'CONFIRM_SUCCESS' }
  | { type: 'EXPIRE' }
  | { type: 'RESET'; newReferenceNo?: string }
  | { type: 'SET_ERROR'; message: string | null }

export interface TngReceiptData {
  referenceNo: string
  transactionId: string
  amountRm: number
  title: string
  merchantName: string
  methodLabel: string
  paidAtLabel: string
  userReferenceNote?: string
}

/**
 * Computes standard EMVCo CRC-16/CCITT-FALSE checksum (polynomial 0x1021, init 0xFFFF).
 */
export function computeCrc16Ccitt(input: string): string {
  let crc = 0xffff
  for (let i = 0; i < input.length; i++) {
    crc ^= (input.charCodeAt(i) & 0xff) << 8
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff
      } else {
        crc = (crc << 1) & 0xffff
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function tlv(tag: string, value: string): string {
  const clean = value.slice(0, 99)
  const len = String(clean.length).padStart(2, '0')
  return `${tag}${len}${clean}`
}

/**
 * Builds an EMVCo / PayNet DuitNow QR TLV payload string with locked MYR amount and valid CRC-16.
 */
export function buildDuitNowQrPayload(params: {
  merchantName: string
  amountRm: number
  referenceNo: string
  merchantCity?: string
}): string {
  const safeMerchant =
    params.merchantName
      .replace(/[^A-Za-z0-9 \-\/\.]/g, '')
      .trim()
      .slice(0, 25) || 'QURANPULSE MY'
  const safeCity = (params.merchantCity || 'KUALA LUMPUR').slice(0, 15).toUpperCase()
  const safeAmount = Math.max(1, Math.min(1000000, Number.isFinite(params.amountRm) ? params.amountRm : 1)).toFixed(2)
  const safeRef = params.referenceNo.replace(/[^A-Za-z0-9\-]/g, '').slice(0, 24) || 'QP-TNG'

  const merchantAccountInfo = tlv('00', 'MY.PAYNET.DUITNOW') + tlv('01', 'TNG-EWALLET') + tlv('02', safeRef)
  const additionalData = tlv('01', safeRef) + tlv('07', 'TNGQR')

  const bodyWithoutCrc =
    tlv('00', '01') + // Payload Format Indicator
    tlv('01', '12') + // Dynamic QR (12)
    tlv('26', merchantAccountInfo) +
    tlv('52', '8398') + // MCC Charitable / Religious Org
    tlv('53', '458') + // MYR ISO-4217 numeric
    tlv('54', safeAmount) +
    tlv('58', 'MY') +
    tlv('59', safeMerchant) +
    tlv('60', safeCity) +
    tlv('62', additionalData) +
    '6304'

  return `${bodyWithoutCrc}${computeCrc16Ccitt(bodyWithoutCrc)}`
}

/**
 * Generates a deterministic 25x25 QR-style matrix with authentic finder patterns,
 * timing lines, and alignment square seeded from the EMVCo payload.
 */
export function generateQrMatrix(payload: string, size = 25): boolean[][] {
  const dim = Math.max(21, Math.min(33, size))
  const grid: boolean[][] = Array.from({ length: dim }, () => Array<boolean>(dim).fill(false))
  const reserved: boolean[][] = Array.from({ length: dim }, () => Array<boolean>(dim).fill(false))

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r
        const cc = left + c
        if (rr < 0 || rr >= dim || cc < 0 || cc >= dim) continue
        reserved[rr][cc] = true
        const isBorder = r === -1 || r === 7 || c === -1 || c === 7
        if (isBorder) {
          grid[rr][cc] = false
        } else {
          const isOuterRing = r === 0 || r === 6 || c === 0 || c === 6
          const isInnerCore = r >= 2 && r <= 4 && c >= 2 && c <= 4
          grid[rr][cc] = isOuterRing || isInnerCore
        }
      }
    }
  }

  // Standard 3 corner finder patterns
  placeFinder(0, 0)
  placeFinder(0, dim - 7)
  placeFinder(dim - 7, 0)

  // Bottom-right alignment pattern (5x5 centered at dim - 7)
  const alignCenter = dim - 7
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = alignCenter + r
      const cc = alignCenter + c
      if (rr >= 0 && rr < dim && cc >= 0 && cc < dim && !reserved[rr][cc]) {
        reserved[rr][cc] = true
        grid[rr][cc] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)
      }
    }
  }

  // Timing patterns along row 6 and col 6
  for (let i = 8; i < dim - 8; i++) {
    if (!reserved[6][i]) {
      reserved[6][i] = true
      grid[6][i] = i % 2 === 0
    }
    if (!reserved[i][6]) {
      reserved[i][6] = true
      grid[i][6] = i % 2 === 0
    }
  }

  // Reserve a small center 5x5 badge pocket for clean TnG / DuitNow emblem legibility
  const mid = Math.floor(dim / 2)
  for (let r = mid - 2; r <= mid + 2; r++) {
    for (let c = mid - 2; c <= mid + 2; c++) {
      reserved[r][c] = true
      grid[r][c] = false
    }
  }

  // Deterministic PRNG seeded by FNV-1a hash of the payload
  let hash = 2166136261
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let state = (hash >>> 0) || 0x9e3779b9
  const nextBit = (): boolean => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) & 1) === 1
  }

  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      if (!reserved[r][c]) {
        grid[r][c] = nextBit()
      }
    }
  }

  return grid
}

export function generateTngReferenceNo(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, 'X')
  return `TNG-${y}${m}${d}-${suffix}`
}

export function validateOptionalTngReference(input: string): { valid: boolean; cleaned: string; error: string | null } {
  const cleaned = input.trim()
  if (!cleaned) {
    return { valid: true, cleaned: '', error: null }
  }
  if (cleaned.length < 4) {
    return {
      valid: false,
      cleaned,
      error: 'Nombor rujukan TnG mestilah sekurang-kurangnya 4 aksara (atau biarkan kosong).',
    }
  }
  if (!/^[A-Za-z0-9\-\s_#\/]+$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Gunakan huruf, nombor atau sengkang sahaja untuk nombor rujukan.',
    }
  }
  return { valid: true, cleaned: cleaned.slice(0, 40), error: null }
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function createInitialTngPaymentContext(params: {
  amountRm: number
  title: string
  merchantName: string
  referenceNo?: string
  initialMode?: TngPaymentMode
}): TngPaymentContext {
  return {
    phase: 'ready',
    mode: params.initialMode || 'qr',
    amountRm: Math.max(1, Math.round((Number.isFinite(params.amountRm) ? params.amountRm : 1) * 100) / 100),
    title: params.title.trim() || 'Sumbangan Wakaf Al-Quran',
    merchantName: params.merchantName.trim() || 'QuranPulse Malaysia',
    referenceNo: params.referenceNo || generateTngReferenceNo(),
    userReferenceNote: '',
    errorMessage: null,
    scanProgress: 0,
    verifyStepIndex: 0,
  }
}

/**
 * Pure state machine controlling the TNG QR display, live scan animation,
 * verification sequence, expiry, and success confirmation feedback.
 */
export function transitionTngPaymentState(
  state: TngPaymentContext,
  action: TngPaymentAction
): TngPaymentContext {
  switch (action.type) {
    case 'SET_MODE': {
      if (state.phase === 'verifying' || state.phase === 'confirmed') return state
      return {
        ...state,
        mode: action.mode,
        phase: state.phase === 'expired' ? 'expired' : 'ready',
        scanProgress: 0,
        errorMessage: null,
      }
    }

    case 'START_SCAN': {
      if (state.phase === 'verifying' || state.phase === 'confirmed') return state
      return {
        ...state,
        mode: 'scan',
        phase: 'scanning',
        scanProgress: 12,
        errorMessage: null,
      }
    }

    case 'SCAN_PROGRESS': {
      if (state.phase !== 'scanning') return state
      const clamped = Math.max(0, Math.min(100, Math.round(action.progress)))
      return {
        ...state,
        scanProgress: clamped,
      }
    }

    case 'SCAN_LOCKED': {
      if (state.phase !== 'scanning') return state
      return {
        ...state,
        phase: 'scan_locked',
        scanProgress: 100,
        errorMessage: null,
      }
    }

    case 'START_VERIFY': {
      if (state.phase === 'confirmed' || state.phase === 'expired') return state
      const refCheck = validateOptionalTngReference(action.userReferenceNote ?? state.userReferenceNote)
      if (!refCheck.valid) {
        return {
          ...state,
          errorMessage: refCheck.error,
        }
      }
      return {
        ...state,
        phase: 'verifying',
        userReferenceNote: refCheck.cleaned,
        verifyStepIndex: 0,
        errorMessage: null,
      }
    }

    case 'SET_VERIFY_STEP': {
      if (state.phase !== 'verifying') return state
      return {
        ...state,
        verifyStepIndex: Math.max(0, Math.min(2, action.stepIndex)),
      }
    }

    case 'CONFIRM_SUCCESS': {
      if (state.phase !== 'verifying' && state.phase !== 'scan_locked') return state
      return {
        ...state,
        phase: 'confirmed',
        verifyStepIndex: 2,
        errorMessage: null,
      }
    }

    case 'EXPIRE': {
      if (state.phase === 'confirmed' || state.phase === 'verifying') return state
      return {
        ...state,
        phase: 'expired',
        scanProgress: 0,
      }
    }

    case 'SET_ERROR': {
      return {
        ...state,
        errorMessage: action.message,
      }
    }

    case 'RESET': {
      return {
        ...state,
        phase: 'ready',
        referenceNo: action.newReferenceNo || state.referenceNo,
        scanProgress: 0,
        verifyStepIndex: 0,
        errorMessage: null,
      }
    }

    default:
      return state
  }
}

export const TNG_VERIFY_STEPS = [
  'Menyemak kod DuitNow / TnG QR...',
  'Mengesahkan amaun bayaran tepat...',
  'Merekod pengesahan & ganjaran XP...',
] as const

export function createTngReceipt(
  ctx: Pick<TngPaymentContext, 'amountRm' | 'title' | 'merchantName' | 'referenceNo' | 'userReferenceNote' | 'mode'>,
  now = new Date()
): TngReceiptData {
  const paidAtLabel = now.toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  return {
    referenceNo: ctx.referenceNo,
    transactionId: ctx.userReferenceNote || ctx.referenceNo,
    amountRm: ctx.amountRm,
    title: ctx.title,
    merchantName: ctx.merchantName,
    methodLabel: ctx.mode === 'scan' ? 'Imbasan QR TnG eWallet (DuitNow)' : 'DuitNow QR · Touch ’n Go eWallet',
    paidAtLabel,
    userReferenceNote: ctx.userReferenceNote || undefined,
  }
}

export function formatTngReceiptText(receipt: TngReceiptData): string {
  const lines = [
    '════════════════════════════════',
    '  PENGESAHAN BAYARAN QR TnG',
    '  QuranPulse Malaysia',
    '════════════════════════════════',
    `Program   : ${receipt.title}`,
    `Penerima  : ${receipt.merchantName}`,
    `Jumlah    : RM${receipt.amountRm.toFixed(2)}`,
    `Kaedah    : ${receipt.methodLabel}`,
    `Rujukan   : ${receipt.transactionId}`,
    `Tarikh    : ${receipt.paidAtLabel}`,
    'Status    : Disahkan',
    '────────────────────────────────',
    'Semoga amalan ini diterima sebagai sedekah jariah.',
  ]
  return lines.join('\n')
}
