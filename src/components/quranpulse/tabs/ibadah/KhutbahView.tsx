'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  BookOpen,
  ExternalLink,
  RefreshCw,
  Loader2,
  CheckSquare,
  Square,
  Calendar,
} from 'lucide-react'
import type { KhutbahEntry } from './types'

const OFFICIAL_KHUTBAH_PORTALS = [
  {
    name: 'e-Khutbah JAKIM (Kebangsaan)',
    state: 'Persekutuan',
    url: 'https://www.islam.gov.my/ms/e-khutbah',
  },
  {
    name: 'Khutbah Jumaat JAIS',
    state: 'Selangor',
    url: 'https://e-masjid.jais.gov.my/index.php/ekhutbah',
  },
  {
    name: 'Khutbah Jumaat JAWI',
    state: 'WP Kuala Lumpur & Putrajaya',
    url: 'https://www.jawi.gov.my',
  },
  {
    name: 'e-Khutbah MAIK',
    state: 'Kelantan',
    url: 'https://www.e-maik.my',
  },
] as const

const SUNNAH_JUMAAT_ITEMS = [
  'Mandi sunat Jumaat & memakai pakaian bersih',
  'Membaca Surah Al-Kahfi (malam atau siang Jumaat)',
  'Memperbanyakkan selawat ke atas Nabi Muhammad SAW',
  'Hadir awal ke masjid & mendengar khutbah dengan tekun',
  'Berdoa di waktu mustajab (selepas Asar sebelum Maghrib)',
] as const

export function KhutbahView() {
  const [khutbahList, setKhutbahList] = useState<KhutbahEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [checkedSunnah, setCheckedSunnah] = useState<Record<number, boolean>>({})

  const fetchKhutbahItems = useCallback(async (): Promise<KhutbahEntry[]> => {
    const res = await fetch('/api/jakim/khutbah')
    if (!res.ok) throw new Error('Failed')
    const json = await res.json()
    return Array.isArray(json.data)
      ? json.data
      : Array.isArray(json.khutbah)
        ? json.khutbah
        : []
  }, [])

  const loadKhutbah = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const items = await fetchKhutbahItems()
      setKhutbahList(items)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [fetchKhutbahItems])

  useEffect(() => {
    let active = true
    fetchKhutbahItems()
      .then((items) => {
        if (!active) return
        setKhutbahList(items)
        setError(false)
      })
      .catch(() => {
        if (!active) return
        setError(true)
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchKhutbahItems])

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 md:px-6 pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Header */}
        <section
          aria-label="Khutbah Jumaat Malaysia"
          className="qp-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>e-Khutbah Jumaat &amp; Amalan Sayyidul Ayyam</span>
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--qp-ink)' }}>
              Teks Khutbah Jumaat Rasmi Malaysia
            </h3>
            <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
              Rujukan terus ke portal e-Khutbah JAKIM &amp; Jabatan Agama Islam Negeri.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadKhutbah()}
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
            style={{
              background: 'var(--qp-gold-bg)',
              color: 'var(--qp-gold)',
              border: '1px solid var(--qp-gold-border)',
            }}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Muat Semula</span>
          </button>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Live Khutbah Feed */}
          <div className="lg:col-span-7 space-y-3">
            {loading && (
              <div className="qp-card rounded-2xl py-10 text-center">
                <Loader2 className="h-6 w-6 animate-spin mx-auto" style={{ color: 'var(--qp-gold)' }} />
                <p className="text-xs mt-2" style={{ color: 'var(--qp-ink-muted)' }}>
                  Memuatkan senarai khutbah terkini...
                </p>
              </div>
            )}

            {!loading && (error || khutbahList.length === 0) && (
              <div className="qp-card rounded-2xl p-5 space-y-2.5 text-center">
                <BookOpen className="h-7 w-7 mx-auto" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <p className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Buka Teks Khutbah Terkini di Portal Rasmi
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                  Suapan automatik e-Khutbah sedang diselenggara atau luar talian. Anda masih boleh mengakses teks penuh terus melalui portal rasmi di sebelah.
                </p>
                <a
                  href="https://www.islam.gov.my/ms/e-khutbah"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-xl text-xs font-bold qp-touch"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  <span>Layari e-Khutbah JAKIM</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {!loading && khutbahList.length > 0 && (
              <div className="space-y-2.5">
                {khutbahList.map((entry, idx) => (
                  <article key={entry.id || entry.title || idx} className="qp-card rounded-2xl p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-sm font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                          {entry.titleMs || entry.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--qp-gold)' }}>
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {entry.date} {entry.source ? `· ${entry.source}` : ''}
                          </span>
                        </div>
                      </div>
                      {entry.contentUrl && (
                        <a
                          href={entry.contentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shrink-0 qp-touch"
                          style={{
                            background: 'var(--qp-gold-bg)',
                            color: 'var(--qp-gold)',
                            border: '1px solid var(--qp-gold-border)',
                          }}
                        >
                          <span>Baca</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Right: Official State Portals + Sunnah Jumaat Checklist */}
          <div className="lg:col-span-5 space-y-4">
            <section className="qp-card rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                Portal Rasmi e-Khutbah Negeri
              </h4>
              <div className="space-y-2">
                {OFFICIAL_KHUTBAH_PORTALS.map((portal) => (
                  <a
                    key={portal.name}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 qp-touch"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                        {portal.name}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                        {portal.state}
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>

            <section className="qp-card rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold" style={{ color: 'var(--qp-emerald)' }}>
                Senarai Semak Sunnah Hari Jumaat
              </h4>
              <div className="space-y-1.5">
                {SUNNAH_JUMAAT_ITEMS.map((item, idx) => {
                  const checked = Boolean(checkedSunnah[idx])
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        setCheckedSunnah((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center gap-2.5 text-xs qp-touch"
                      style={{
                        background: checked ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                        color: checked ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                        border: `1px solid ${checked ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                      }}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{item}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
