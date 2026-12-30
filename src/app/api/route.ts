import { NextResponse } from 'next/server'
import { createApiSuccess } from '@/lib/api-contract'

export async function GET() {
  return NextResponse.json(
    createApiSuccess(
      {
        service: 'QuranPulse API',
        status: 'healthy',
        endpoints: [
          '/api/jakim/solat',
          '/api/jakim/zones',
          '/api/quran/surah',
          '/api/tts',
          '/api/ustaz-ai',
        ],
      },
      { source: 'quranpulse-core' }
    ),
    {
      headers: {
        'Cache-Control': 'public, max-age=300',
      },
    }
  )
}