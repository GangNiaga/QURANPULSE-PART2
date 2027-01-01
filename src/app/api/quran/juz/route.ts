import { NextRequest, NextResponse } from 'next/server'
import { quranService } from '@/lib/quran-service'
import { classifySafeApiError, getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

const QURAN_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
}

// GET /api/quran/juz?number=1
// Fetch juz data with all ayahs
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 90, 60_000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const numberParam = searchParams.get('number')

    if (!numberParam) {
      // If no number, return full juz list
      const juzList = await quranService.getJuzList()
      return NextResponse.json(
        {
          success: true,
          data: juzList,
        },
        { headers: QURAN_CACHE_HEADERS }
      )
    }

    const juzNumber = parseInt(numberParam, 10)

    if (isNaN(juzNumber) || juzNumber < 1 || juzNumber > 30) {
      return NextResponse.json(
        { success: false, error: 'Juz number must be between 1 and 30' },
        { status: 400 }
      )
    }

    const result = await quranService.getJuz(juzNumber)

    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { headers: QURAN_CACHE_HEADERS }
    )
  } catch (error) {
    const safe = classifySafeApiError(error, 'Gagal memuatkan data juz buat sementara waktu.')
    return NextResponse.json(
      { success: false, error: safe.message, code: safe.code },
      { status: safe.status }
    )
  }
}
