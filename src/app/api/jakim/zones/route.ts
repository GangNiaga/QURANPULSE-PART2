import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/zones
// List all JAKIM prayer time zones in Malaysia
export async function GET(request: NextRequest) {
  const rl = getRateLimitResponse(request, 60, 60_000)
  if (rl) return rl
  try {
    const zones = jakimService.getZones()

    // Group by state for easier navigation using Baseline Object.groupBy
    const groupedByState = Object.groupBy(zones, (zone) => zone.state)

    return NextResponse.json(
      {
        success: true,
        total: zones.length,
        data: zones,
        groupedByState,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        },
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch zones'
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}
