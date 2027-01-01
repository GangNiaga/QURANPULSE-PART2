import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { createApiError, createApiSuccess, isValidZoneCode } from '@/lib/api-contract'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/solat?zone=WPKL01&date=2024-01-15
// JAKIM prayer times for a specific zone and date
export async function GET(request: NextRequest) {
  const rl = getRateLimitResponse(request, 60, 60_000)
  if (rl) return rl
  try {
    const { searchParams } = request.nextUrl
    const zone = searchParams.get('zone')
    const date = searchParams.get('date') || undefined

    if (!zone) {
      return NextResponse.json(
        createApiError(
          'VALIDATION_ERROR',
          'Zone parameter is required. Use /api/jakim/zones to get available zones.',
          { field: 'zone' }
        ),
        { status: 400 }
      )
    }

    const normalizedZone = zone.trim().toUpperCase()
    if (!isValidZoneCode(normalizedZone)) {
      return NextResponse.json(
        createApiError(
          'VALIDATION_ERROR',
          `Malformed zone code: "${zone}". Expected format like WLY01 or SGR01.`,
          { field: 'zone', value: zone }
        ),
        { status: 400 }
      )
    }

    // Validate zone exists in JAKIM Malaysia zone list
    const validZones = jakimService.getZones()
    const zoneExists = validZones.some((z) => z.code === normalizedZone)

    if (!zoneExists) {
      return NextResponse.json(
        createApiError(
          'NOT_FOUND',
          `Unknown zone code: "${zone}". Use /api/jakim/zones to get available zones.`,
          { field: 'zone', value: normalizedZone }
        ),
        { status: 404 }
      )
    }

    // Validate date format if provided
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        createApiError('VALIDATION_ERROR', 'Date must be in YYYY-MM-DD format', {
          field: 'date',
          value: date,
        }),
        { status: 400 }
      )
    }

    const prayerTimes = await jakimService.getPrayerTimes(normalizedZone, date)

    return NextResponse.json(
      createApiSuccess(prayerTimes, { source: 'jakim-esolat', zone: normalizedZone }),
      {
        headers: {
          'Cache-Control': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch prayer times'
    return NextResponse.json(
      createApiError('UPSTREAM_UNAVAILABLE', message),
      { status: 500 }
    )
  }
}
