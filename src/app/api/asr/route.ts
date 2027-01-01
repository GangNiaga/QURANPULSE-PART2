import { NextRequest, NextResponse } from 'next/server'
import { audioAi } from '@/lib/gemini'
import { classifySafeApiError, getRateLimitResponse } from '@/lib/api-auth'

const MAX_AUDIO_BASE64_LEN = 16 * 1024 * 1024 // ~12MB binary
const LANGUAGE_HINTS: Record<string, string> = {
  auto: 'Transcribe this audio accurately in Bahasa Melayu, Arabic, or English as spoken. Preserve Arabic phrases and Islamic terminology accurately.',
  ms: 'Transcribe this audio accurately in Bahasa Melayu, preserving any Arabic/Islamic terms or Quranic phrases.',
  ar: 'Transcribe this audio accurately in Arabic script with proper spelling.',
  en: 'Transcribe this audio accurately in English, preserving any Arabic/Islamic terms.',
}

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 20, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { audioBase64, mimeType, languageHint } = (await req.json()) as {
      audioBase64?: unknown
      mimeType?: string
      languageHint?: string
    }

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Fail atau rakaman audio diperlukan.' },
        { status: 400 }
      )
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY belum dikonfigurasi' },
        { status: 503 }
      )
    }

    const cleanBase64 = audioBase64.includes(',')
      ? audioBase64.split(',')[1]
      : audioBase64

    if (cleanBase64.length > MAX_AUDIO_BASE64_LEN) {
      return NextResponse.json(
        { success: false, error: 'Saiz fail audio terlalu besar (maksimum 12MB).' },
        { status: 413 }
      )
    }

    const resolvedMime =
      typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType === 'audio/m4a' || mimeType === 'audio/x-m4a'
          ? 'audio/mp4'
          : mimeType
        : 'audio/webm'

    const promptText =
      LANGUAGE_HINTS[languageHint || 'auto'] || LANGUAGE_HINTS.auto

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanBase64,
          mime_type: resolvedMime,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      store: false,
    })

    return NextResponse.json({
      success: true,
      model: 'gemini-3.5-transcribe',
      text: interaction.output_text?.trim() || '',
    })
  } catch (error) {
    const safe = classifySafeApiError(error, 'Gagal menranskrip audio buat sementara waktu.')
    return NextResponse.json(
      {
        success: false,
        error: safe.message,
        code: safe.code,
      },
      { status: safe.status }
    )
  }
}
