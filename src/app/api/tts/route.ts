import { NextRequest, NextResponse } from 'next/server'
import { audioAi } from '@/lib/gemini'
import { classifySafeApiError, getRateLimitResponse } from '@/lib/api-auth'
import { createApiError } from '@/lib/api-contract'

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { text, voice } = (await req.json()) as {
      text?: unknown
      voice?: string
    }

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json(
        createApiError('VALIDATION_ERROR', 'Teks diperlukan', { field: 'text' }),
        { status: 400 }
      )
    }

    if (text.length > 1024) {
      return NextResponse.json(
        createApiError('VALIDATION_ERROR', 'Teks terlalu panjang (maksimum 1024 aksara)', {
          field: 'text',
          maxLength: 1024,
        }),
        { status: 400 }
      )
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        createApiError('UPSTREAM_UNAVAILABLE', 'GEMINI_API_KEY belum dikonfigurasi'),
        { status: 503 }
      )
    }

    const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']
    const selectedVoice = voice && validVoices.includes(voice) ? voice : 'Kore'

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.trim(),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Clear, calm, and articulate pronunciation',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            voice: selectedVoice,
          },
        ],
      },
      store: false,
    })

    const audioData = interaction.output_audio?.data
    if (!audioData) {
      return NextResponse.json(
        createApiError('UPSTREAM_UNAVAILABLE', 'Gagal menjana audio daripada Gemini TTS'),
        { status: 502 }
      )
    }

    const wavBuffer = Buffer.from(audioData, 'base64')

    return new NextResponse(wavBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': wavBuffer.length.toString(),
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    const safe = classifySafeApiError(error, 'Gagal menjana audio buat sementara waktu.')
    return NextResponse.json(
      createApiError(safe.code, safe.message),
      { status: safe.status }
    )
  }
}
