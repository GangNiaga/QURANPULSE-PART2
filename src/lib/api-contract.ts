/**
 * Unified API & Interface Contract for QuranPulse
 *
 * Follows /api-and-interface-design principles:
 * - Uniform envelope across all endpoints (`ok` + backward-compatible `success`)
 * - Structured machine-readable error codes
 * - Discriminated union UI async fetch state (`AsyncContractState<T>`)
 * - Deterministic intent-derived idempotency keys for financial/wakaf actions
 */

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'UPSTREAM_UNAVAILABLE'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'INTERNAL_ERROR'

export interface ApiErrorBody {
  code: ApiErrorCode
  message: string
  details?: Record<string, unknown>
}

export interface ApiMeta {
  version: string
  timestamp: string
  source?: string
  cached?: boolean
  [key: string]: unknown
}

export interface ApiSuccessResponse<T> {
  ok: true
  /** Retained alongside `ok` for backward compatibility (Hyrum's Law) */
  success: true
  data: T
  meta: ApiMeta
}

export interface ApiErrorResponse {
  ok: false
  /** Retained alongside `ok` for backward compatibility (Hyrum's Law) */
  success: false
  error: ApiErrorBody
  /** Convenience plain string message for legacy consumers checking `json.error` */
  message: string
  meta: ApiMeta
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

/**
 * Discriminated union for frontend async data loading.
 * Eliminates impossible states like `{ loading: true, error: '...' }`.
 */
export type AsyncContractState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T; updatedAt: number }
  | { status: 'error'; error: ApiErrorBody; fallbackData?: T }

export const API_CONTRACT_VERSION = '1.0'

export function createApiSuccess<T>(
  data: T,
  meta?: Partial<Omit<ApiMeta, 'version' | 'timestamp'>>
): ApiSuccessResponse<T> {
  return {
    ok: true,
    success: true,
    data,
    meta: {
      version: API_CONTRACT_VERSION,
      timestamp: new Date().toISOString(),
      ...meta,
    },
  }
}

export function createApiError(
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>
): ApiErrorResponse {
  return {
    ok: false,
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    message,
    meta: {
      version: API_CONTRACT_VERSION,
      timestamp: new Date().toISOString(),
    },
  }
}

/**
 * Validates Malaysian JAKIM e-Solat zone codes (e.g., WLY01, SGR01, JHR02, WPKL01).
 * Prevents malformed input or query injection at the API boundary.
 */
export function isValidZoneCode(zone: string): boolean {
  if (typeof zone !== 'string') return false
  const normalized = zone.trim().toUpperCase()
  return /^[A-Z]{3,4}\d{2}$/.test(normalized)
}

/**
 * Derives a deterministic idempotency key from a Wakaf/TnG transaction intent so
 * repeated submissions or double-taps never create duplicate pledge records.
 */
export function buildWakafIdempotencyKey(
  transactionId: string,
  packageId = 'wakaf-general'
): string {
  const cleanTx = transactionId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
  const cleanPkg = packageId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')
  if (!cleanTx) {
    return `wakaf:${cleanPkg || 'wakaf-general'}:anon`
  }
  return `wakaf:${cleanPkg || 'wakaf-general'}:${cleanTx}`
}
