'use client'

import {
  getAbsoluteAyahNumber,
  type VerseData,
} from '@/components/quranpulse/tabs/quran/types'

const DB_NAME = 'quranpulse-offline-v1'
const DB_VERSION = 1
const SURAH_STORE = 'surah_verses'
const AUDIO_CACHE_NAME = 'qp-sw-v1-media'

export interface CachedSurahRecord {
  surahId: number
  verses: VerseData[]
  savedAt: number
  audioDownloaded?: boolean
  reciter?: string
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(SURAH_STORE)) {
          db.createObjectStore(SURAH_STORE, { keyPath: 'surahId' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function getCachedSurah(surahId: number): Promise<CachedSurahRecord | null> {
  const db = await openOfflineDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SURAH_STORE, 'readonly')
      const store = tx.objectStore(SURAH_STORE)
      const req = store.get(surahId)
      req.onsuccess = () => {
        const record = req.result as CachedSurahRecord | undefined
        resolve(record && Array.isArray(record.verses) && record.verses.length > 0 ? record : null)
      }
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function saveCachedSurah(record: CachedSurahRecord): Promise<boolean> {
  const db = await openOfflineDb()
  if (!db) return false
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SURAH_STORE, 'readwrite')
      const store = tx.objectStore(SURAH_STORE)
      store.put(record)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    } catch {
      resolve(false)
    }
  })
}

export async function deleteCachedSurah(surahId: number): Promise<boolean> {
  const db = await openOfflineDb()
  if (!db) return false
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SURAH_STORE, 'readwrite')
      const store = tx.objectStore(SURAH_STORE)
      store.delete(surahId)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    } catch {
      resolve(false)
    }
  })
}

export async function listCachedSurahs(): Promise<CachedSurahRecord[]> {
  const db = await openOfflineDb()
  if (!db) return []
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SURAH_STORE, 'readonly')
      const store = tx.objectStore(SURAH_STORE)
      const req = store.getAll()
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as CachedSurahRecord[]) : []
        resolve(rows.sort((a, b) => a.surahId - b.surahId))
      }
      req.onerror = () => resolve([])
    } catch {
      resolve([])
    }
  })
}

/**
 * Download a Surah's full text + optional Qari audio into IndexedDB & Cache Storage
 * so users can read and listen on flights, trains, or areas without coverage.
 */
export async function downloadSurahOfflinePack(
  surahId: number,
  options: {
    includeAudio?: boolean
    reciter?: string
    onProgress?: (pct: number) => void
  } = {}
): Promise<{ ok: boolean; verseCount: number; audioCached: number }> {
  const { includeAudio = false, reciter = 'ar.alafasy', onProgress } = options
  onProgress?.(10)

  const res = await fetch(`/api/quran/surah?number=${surahId}`)
  const data = (await res.json()) as {
    success?: boolean
    data?: {
      ayahs?: Array<{
        numberInSurah: number
        text: string
        translationMs?: string
        translationEn?: string
      }>
    }
  }

  if (!res.ok || !data.success || !Array.isArray(data.data?.ayahs) || data.data.ayahs.length === 0) {
    throw new Error(`Gagal memuat turun Surah ${surahId}.`)
  }

  const verses: VerseData[] = data.data.ayahs.map((a) => ({
    verseNumber: a.numberInSurah,
    arabic: a.text,
    translation: a.translationMs || a.translationEn || '',
    translationEn: a.translationEn || '',
  }))

  onProgress?.(includeAudio ? 40 : 85)

  let audioCached = 0
  if (includeAudio && typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME)
      const maxAudioAyahs = verses.slice(0, 30)
      for (let i = 0; i < maxAudioAyahs.length; i++) {
        const v = maxAudioAyahs[i]
        const absNum = getAbsoluteAyahNumber(surahId, v.verseNumber)
        const audioUrl = `https://cdn.islamic.network/quran/audio/128/${reciter}/${absNum}.mp3`
        try {
          const resp = await fetch(audioUrl, { mode: 'no-cors' })
          await cache.put(audioUrl, resp)
          audioCached++
        } catch {
          // Continue caching remaining ayahs if one fails
        }
        onProgress?.(40 + Math.round(((i + 1) / maxAudioAyahs.length) * 55))
      }
    } catch {
      // Cache Storage optional
    }
  }

  await saveCachedSurah({
    surahId,
    verses,
    savedAt: Date.now(),
    audioDownloaded: audioCached > 0,
    reciter,
  })

  onProgress?.(100)
  return { ok: true, verseCount: verses.length, audioCached }
}
