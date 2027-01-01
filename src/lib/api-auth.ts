import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from './rate-limit'
import { createApiError } from './api-contract'

/**
 * Extract normalized client IP from reverse proxy headers.
 */
export function extractClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  )
}

/**
 * Check per-route namespaced rate limit for an incoming API request.
 * Keying by `${pathname}:${ip}` prevents one endpoint (e.g., TTS) from
 * exhausting quota for unrelated routes (e.g., Ustaz AI or JAKIM Solat).
 */
export function getRateLimitResponse(
  request: NextRequest,
  limit = 30,
  windowMs = 60000,
  routeNamespace?: string
): NextResponse | null {
  const ip = extractClientIp(request)
  const routeKey = routeNamespace || request.nextUrl?.pathname || 'api'
  const result = rateLimit(`${routeKey}:${ip}`, limit, windowMs)

  if (!result.success) {
    return NextResponse.json(
      createApiError(
        'RATE_LIMITED',
        'Terlalu banyak permintaan. Sila cuba semula sebentar lagi.'
      ),
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(result.resetAt),
        },
      }
    )
  }

  return null
}

/**
 * Map internal upstream errors to safe, user-friendly Bahasa Melayu messages
 * without exposing raw stack traces or provider internals.
 */
export function classifySafeApiError(
  error: unknown,
  fallbackMessage: string
): { status: number; code: 'RATE_LIMITED' | 'UPSTREAM_UNAVAILABLE' | 'INTERNAL_ERROR'; message: string } {
  const raw = error instanceof Error ? error.message : ''
  const lower = raw.toLowerCase()

  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || lower.includes('rate limit')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message:
        'Had kuota API dicapai buat sementara waktu. Sila cuba semula sebentar lagi atau semak Settings > Secrets.',
    }
  }

  if (
    raw.includes('403') ||
    raw.includes('PERMISSION_DENIED') ||
    lower.includes('billing') ||
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('timeout')
  ) {
    return {
      status: 503,
      code: 'UPSTREAM_UNAVAILABLE',
      message: fallbackMessage,
    }
  }

  return {
    status: 500,
    code: 'INTERNAL_ERROR',
    message: fallbackMessage,
  }
}
