'use client'

import { useState, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Navigation,
  MapPin,
  CheckSquare,
  Square,
  Compass,
  ExternalLink,
  BookOpen,
  ShieldCheck,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { JAKIM_ZONE_COORDS, getZoneCoordinates } from './qibla-utils'
import {
  MARHALAH_TWO_KM,
  MUSAFIR_GUIDE_TITLE_MS,
  JAMAK_QASAR_GUIDE,
  JAMAK_QASAR_SOURCE_CITATION,
  buildMusafirGuidance,
} from '@/lib/musafir-utils'

const ZONE_OPTIONS = Object.entries(JAKIM_ZONE_COORDS).map(([code, coords]) => ({
  code,
  label: `${code} — ${coords.label}`,
}))

export function MusafirView() {
  const { musafirHomeZone, setMusafirHomeZone, prayerZone } = useQuranPulseStore(
    useShallow((s) => ({
      musafirHomeZone: s.musafirHomeZone,
      setMusafirHomeZone: s.setMusafirHomeZone,
      prayerZone: s.prayerZone,
    }))
  )

  const [destZoneCode, setDestZoneCode] = useState<string>(
    prayerZone && prayerZone !== musafirHomeZone ? prayerZone : 'PNG01'
  )
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsStatus, setGpsStatus] = useState<string | null>(null)
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({})

  const activeCoords = useMemo(() => {
    if (gpsCoords) return gpsCoords
    const dest = getZoneCoordinates(destZoneCode)
    return { lat: dest.lat, lng: dest.lon }
  }, [gpsCoords, destZoneCode])

  const guidance = useMemo(
    () => buildMusafirGuidance(musafirHomeZone, activeCoords.lat, activeCoords.lng),
    [musafirHomeZone, activeCoords]
  )

  const checkedCount = useMemo(
    () => guidance.checklist.filter((item) => Boolean(checkedIds[item.id])).length,
    [guidance.checklist, checkedIds]
  )

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('GPS tidak disokong pada pelayar ini. Sila pilih zon destinasi.')
      return
    }
    setGpsStatus('Mengesan lokasi GPS...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setGpsStatus('Lokasi GPS dikemas kini.')
      },
      () => {
        setGpsStatus('Izin lokasi ditolak. Menggunakan zon destinasi dipilih.')
      },
      { enableHighAccuracy: false, timeout: 8000 }
    )
  }

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 md:px-6 pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Hero Card */}
        <section
          aria-label="Panduan Musafir Mazhab Syafi'i"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-4"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>{MUSAFIR_GUIDE_TITLE_MS} · Rujukan 2 Marhalah ({MARHALAH_TWO_KM} km)</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                Kalkulator Jarak &amp; Panduan Solat Jamak Qasar
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Semak anggaran jarak garis lurus dari zon bermastautin anda dan sahkan sendiri 4 syarat sah musafir Mazhab Al-Syafi&apos;i sebelum mendirikan Jamak &amp; Qasar.
              </p>
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
              style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Guna GPS Semasa</span>
            </button>
          </div>

          {/* Zone Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="musafir-home-zone" className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                Zon Asal (Tempat Bermastautin)
              </label>
              <select
                id="musafir-home-zone"
                value={musafirHomeZone}
                onChange={(e) => setMusafirHomeZone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl px-3 text-xs font-semibold outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                {ZONE_OPTIONS.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="musafir-dest-zone" className="block text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                Zon Destinasi / Lokasi Semasa
              </label>
              <select
                id="musafir-dest-zone"
                value={destZoneCode}
                onChange={(e) => {
                  setGpsCoords(null)
                  setGpsStatus(null)
                  setDestZoneCode(e.target.value)
                }}
                className="w-full min-h-[44px] rounded-xl px-3 text-xs font-semibold outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                {ZONE_OPTIONS.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {gpsStatus && (
            <p className="text-xs font-medium" style={{ color: 'var(--qp-accent)' }}>
              {gpsStatus}
            </p>
          )}

          {/* Distance Result Box */}
          <div
            className="rounded-2xl p-4 space-y-2"
            style={{
              background: guidance.exceedsStraightLineReference
                ? 'var(--qp-emerald-bg)'
                : 'var(--qp-surface-elevated)',
              border: `1px solid ${guidance.exceedsStraightLineReference ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
            }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--qp-ink-secondary)' }}>
                <MapPin className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>
                  {guidance.homeZoneCode} → {guidance.nearestZoneCode} ({guidance.nearestZoneLabel})
                </span>
              </div>
              <div
                className="text-2xl font-bold tabular-nums"
                style={{ color: guidance.exceedsStraightLineReference ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
              >
                ~{guidance.straightLineDistanceKm.toFixed(1)} km
              </div>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
              {guidance.summaryMs}
            </p>
          </div>
        </section>

        {/* 4-Point Interactive Syafi'i Self-Verification Checklist */}
        <section aria-label="Senarai Semak 4 Syarat Sah Musafir" className="qp-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Semakan Kendiri 4 Syarat Sah Musafir (Mazhab Al-Syafi&apos;i)
              </h4>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Tandakan setiap syarat yang dipenuhi perjalanan anda.
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
              {checkedCount}/{guidance.checklist.length} Disemak
            </span>
          </div>

          <div className="space-y-2">
            {guidance.checklist.map((item) => {
              const checked = Boolean(checkedIds[item.id])
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() =>
                    setCheckedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="w-full rounded-xl p-3.5 text-left flex items-start gap-3 transition-colors qp-touch"
                  style={{
                    background: checked ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                    border: `1px solid ${checked ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs sm:text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                      {item.titleMs}
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                      {item.detailMs}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Jamak Taqdim, Jamak Ta'khir & Qasar Guides */}
        <section aria-label="Panduan Pelaksanaan Jamak dan Qasar" className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {JAMAK_QASAR_GUIDE.map((section) => (
            <article
              key={section.id}
              className="qp-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                    <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                      {section.titleMs}
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold whitespace-nowrap" style={{ color: 'var(--qp-accent)' }}>
                    {section.badgeMs}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                  {section.pointsMs.map((pt, i) => (
                    <li key={i}>• {pt}</li>
                  ))}
                </ul>
              </div>
              <p className="text-[11px] pt-2" style={{ color: 'var(--qp-ink-muted)', borderTop: '1px solid var(--qp-border)' }}>
                Rujukan: {section.referenceMs}
              </p>
            </article>
          ))}
        </section>

        {/* Consultation & Official Reference Note */}
        <footer
          className="qp-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--qp-emerald)' }}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{JAMAK_QASAR_SOURCE_CITATION.authorityMs}</span>
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
              {guidance.consultationNoteMs}
            </p>
          </div>
          <a
            href={JAMAK_QASAR_SOURCE_CITATION.url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 rounded-xl font-semibold inline-flex items-center gap-1.5 qp-touch"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}
          >
            <span>muftiwp.gov.my</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  )
}
