import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { NextRequest, NextResponse } from 'next/server'
import { ai } from '@/lib/gemini'
import { getRateLimitResponse } from '@/lib/api-auth'
import {
  SEMANTIC_CORPUS,
  rankSemanticMatches,
  type SemanticCategory,
  type SemanticCorpusItem,
} from '@/lib/semantic-search'

const EMBEDDING_MODEL = 'gemini-embedding-2'
const ALLOWED_CATEGORIES = new Set<string>(['all', 'quran', 'hadith', 'doa', 'fiqh'])
const MAX_ATTACHMENT_BASE64_LEN = 12 * 1024 * 1024 // ~9MB binary

interface CachedCorpusVector {
  item: SemanticCorpusItem
  vector: number[]
}

const VECTOR_CACHE_FILE = '/tmp/quranpulse-semantic-vectors-v1.json'

let cachedCorpusVectors: CachedCorpusVector[] | null = null
let corpusBuildPromise: Promise<CachedCorpusVector[]> | null = null

function readDiskVectorCache(): CachedCorpusVector[] | null {
  try {
    if (!existsSync(VECTOR_CACHE_FILE)) return null
    const raw = readFileSync(VECTOR_CACHE_FILE, 'utf8')
    const parsed = JSON.parse(raw) as { count?: number; vectors?: number[][] }
    if (
      parsed.count !== SEMANTIC_CORPUS.length ||
      !Array.isArray(parsed.vectors) ||
      parsed.vectors.length !== SEMANTIC_CORPUS.length
    ) {
      return null
    }
    return SEMANTIC_CORPUS.map((item, idx) => ({
      item,
      vector: parsed.vectors![idx] ?? [],
    }))
  } catch {
    return null
  }
}

async function getCorpusVectors(): Promise<CachedCorpusVector[]> {
  if (cachedCorpusVectors) return cachedCorpusVectors
  const diskCached = readDiskVectorCache()
  if (diskCached) {
    cachedCorpusVectors = diskCached
    return diskCached
  }
  if (corpusBuildPromise) return corpusBuildPromise

  corpusBuildPromise = (async () => {
    const vectors: number[][] = []
    const batchSize = 8
    for (let i = 0; i < SEMANTIC_CORPUS.length; i += batchSize) {
      const slice = SEMANTIC_CORPUS.slice(i, i + batchSize)
      const batchVectors = await Promise.all(
        slice.map(async (entry) => {
          const response = await ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: entry.embedText,
          })
          const values = response.embeddings?.[0]?.values ?? []
          if (!values.length) {
            throw new Error(`Vektor embedding kosong untuk ${entry.id}.`)
          }
          return values
        })
      )
      vectors.push(...batchVectors)
    }

    const built = SEMANTIC_CORPUS.map((item, idx) => ({
      item,
      vector: vectors[idx] ?? [],
    }))
    cachedCorpusVectors = built
    try {
      writeFileSync(
        VECTOR_CACHE_FILE,
        JSON.stringify({ count: SEMANTIC_CORPUS.length, vectors }),
        'utf8'
      )
    } catch {
      // Non-fatal if container temp storage is read-only
    }
    return built
  })()

  try {
    return await corpusBuildPromise
  } catch (err) {
    corpusBuildPromise = null
    throw err
  }
}

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY belum dikonfigurasi.' },
        { status: 503 }
      )
    }

    const body = (await req.json()) as {
      query?: unknown
      category?: unknown
      topK?: unknown
      attachment?: { base64?: unknown; mimeType?: unknown } | null
    }

    const rawQuery = typeof body.query === 'string' ? body.query.trim() : ''
    const hasAttachment = Boolean(
      body.attachment &&
        typeof body.attachment.base64 === 'string' &&
        body.attachment.base64.length > 0 &&
        typeof body.attachment.mimeType === 'string' &&
        body.attachment.mimeType.length > 0
    )

    if (!rawQuery && !hasAttachment) {
      return NextResponse.json(
        {
          success: false,
          error: 'Sila masukkan persoalan, situasi, gambar, atau audio untuk carian pintar.',
        },
        { status: 400 }
      )
    }

    if (rawQuery.length > 1000) {
      return NextResponse.json(
        { success: false, error: 'Teks carian terlalu panjang (maksimum 1000 aksara).' },
        { status: 400 }
      )
    }

    const category: SemanticCategory | 'all' =
      typeof body.category === 'string' && ALLOWED_CATEGORIES.has(body.category)
        ? (body.category as SemanticCategory | 'all')
        : 'all'

    const topK =
      typeof body.topK === 'number' && Number.isFinite(body.topK)
        ? Math.max(1, Math.min(12, Math.round(body.topK)))
        : 6

    // Build multimodal or text contents for gemini-embedding-2
    const parts: Array<
      { text: string } | { inlineData: { data: string; mimeType: string } }
    > = []

    if (rawQuery) {
      parts.push({ text: rawQuery })
    }

    if (hasAttachment && body.attachment) {
      const rawB64 = String(body.attachment.base64)
      const cleanB64 = rawB64.includes(',') ? rawB64.split(',')[1] : rawB64
      if (cleanB64.length > MAX_ATTACHMENT_BASE64_LEN) {
        return NextResponse.json(
          { success: false, error: 'Fail lampiran terlalu besar (maksimum 8MB).' },
          { status: 413 }
        )
      }
      const mimeType = String(body.attachment.mimeType)
      if (!mimeType.startsWith('image/') && !mimeType.startsWith('audio/')) {
        return NextResponse.json(
          { success: false, error: 'Hanya fail gambar atau audio disokong untuk carian multimodal.' },
          { status: 400 }
        )
      }
      parts.push({
        inlineData: {
          data: cleanB64,
          mimeType,
        },
      })
    }

    const [queryEmbeddingRes, corpusVectors] = await Promise.all([
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: parts.length === 1 && 'text' in parts[0] ? parts[0].text : [{ parts }],
      }),
      getCorpusVectors(),
    ])

    const queryVector = queryEmbeddingRes.embeddings?.[0]?.values ?? []
    if (!queryVector.length) {
      return NextResponse.json(
        { success: false, error: 'Gagal menjana vektor semantik daripada Gemini.' },
        { status: 502 }
      )
    }

    const matches = rankSemanticMatches(queryVector, corpusVectors, {
      category,
      topK,
    })

    return NextResponse.json({
      success: true,
      model: EMBEDDING_MODEL,
      multimodal: hasAttachment,
      totalCorpus: SEMANTIC_CORPUS.length,
      matches,
    })
  } catch (error) {
    const rawMsg =
      error instanceof Error ? error.message : 'Ralat semasa menjalankan carian pintar.'
    const isQuota =
      rawMsg.includes('429') ||
      rawMsg.includes('RESOURCE_EXHAUSTED') ||
      rawMsg.includes('Rate limit')
    const isBillingOrPermission =
      rawMsg.includes('403') ||
      rawMsg.includes('PERMISSION_DENIED') ||
      rawMsg.toLowerCase().includes('billing')
    return NextResponse.json(
      {
        success: false,
        error: isBillingOrPermission
          ? 'Carian semantik Gemini Embedding memerlukan akaun API berbayar yang layak. Sila kemas kini kunci API di Settings > Secrets untuk mengaktifkan padanan vektor penuh.'
          : isQuota
            ? 'Had kuota Gemini API dicapai buat sementara waktu. Sila cuba sebentar lagi.'
            : 'Gagal menjalankan carian pintar buat masa ini. Sila cuba sebentar lagi.',
      },
      { status: isBillingOrPermission ? 403 : isQuota ? 429 : 500 }
    )
  }
}
