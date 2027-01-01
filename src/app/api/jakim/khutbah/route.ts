import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export async function GET(request: NextRequest) {
  const rl = getRateLimitResponse(request, 60, 60_000)
  if (rl) return rl
  try {
    const { searchParams } = request.nextUrl
    const date = searchParams.get('date') || undefined

    const khutbahList = await jakimService.getKhutbah(date)

    return NextResponse.json(
      {
        success: true,
        data: khutbahList,
        count: khutbahList.length,
        source: 'JAKIM e-Khutbah',
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch {
    return NextResponse.json(
      {
        success: false,
        data: [],
        error: 'Gagal mendapatkan data khutbah',
      },
      { status: 500 }
    )
  }
}
