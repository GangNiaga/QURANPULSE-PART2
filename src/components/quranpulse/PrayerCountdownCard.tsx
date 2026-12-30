'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { ChevronRight, BookCheck, HeartHandshake, Shield } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_KL } from '@/lib/quran-data'
import type { PrayerTimes } from '@/lib/jakim-service'
import type { AsyncContractState } from '@/lib/api-contract'
import { IslamicGeometricPattern } from '@/components/quranpulse/BrandMotifs'
import { getPrayerAtmosphere, type PrayerAtmosphere } from '@/lib/theme-a11y'

/**
 * Qaasid-inspired Celestial Solar/Lunar Prayer Arc with mosque skyline silhouette.
 * Moves the warm terracotta-gold celestial orb smoothly along the 180-degree arc
 * from 0% (left horizon) to 100% (right horizon), tinted by the active prayer phase.
 */
function CelestialPrayerArc({ progress, atmosphere }: { progress: number; atmosphere: PrayerAtmosphere }) {
  const clamped = Math.max(4, Math.min(96, progress))
  const cx = 92
  const cy = 84
  const r = 68
  const theta = Math.PI - (clamped / 100) * Math.PI
  const orbX = cx + r * Math.cos(theta)
  const orbY = cy - r * Math.sin(theta)
  const arcLength = Math.PI * r
  const strokeOffset = arcLength - (clamped / 100) * arcLength

  return (
    <svg
      width="184"
      height="100"
      viewBox="0 0 184 100"
      fill="none"
      aria-hidden="true"
      className="w-[152px] sm:w-[184px] h-auto shrink-0"
    >
      <defs>
        <linearGradient id="qp-celestial-arc-grad" x1="24" y1="84" x2="160" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={atmosphere.arcStart} />
          <stop offset="55%" stopColor={atmosphere.arcMid} />
          <stop offset="100%" stopColor={atmosphere.arcEnd} />
        </linearGradient>
        <radialGradient id="qp-orb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5E9D3" stopOpacity="0.95" />
          <stop offset="45%" stopColor={atmosphere.arcMid} stopOpacity="0.55" />
          <stop offset="100%" stopColor={atmosphere.arcEnd} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle atmospheric half-dome fill */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
        fill="#E2B34E"
        fillOpacity="0.06"
      />

      {/* Dashed celestial track */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        stroke="#A3D6CC"
        strokeOpacity="0.28"
        strokeWidth="2.5"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />

      {/* Active solar/lunar trajectory arc */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        stroke="url(#qp-celestial-arc-grad)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={arcLength}
        strokeDashoffset={strokeOffset}
        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
      />

      {/* Mosque & Minaret Horizon Silhouette */}
      <path
        d="M16 84 H46 V73 L49 66 L52 73 V84 H62 C62 72 72 62 92 56 C112 62 122 72 122 84 H132 V73 L135 66 L138 73 V84 H168"
        stroke="#A3D6CC"
        strokeOpacity="0.28"
        strokeWidth="1.4"
        fill="#0A1F1D"
        fillOpacity="0.55"
      />
      <line x1="92" y1="50" x2="92" y2="56" stroke="#E2B34E" strokeWidth="1.5" strokeLinecap="round" />

      {/* Horizon baseline */}
      <line x1="14" y1="84" x2="170" y2="84" stroke="#A3D6CC" strokeOpacity="0.34" strokeWidth="1.2" />

      {/* Celestial Orb */}
      <circle cx={orbX} cy={orbY} r="14" fill="url(#qp-orb-glow)" />
      <circle cx={orbX} cy={orbY} r="6.5" fill={atmosphere.orbFill} stroke="#F7F1E3" strokeWidth="1.5" />
      {atmosphere.isNight && <circle cx={orbX + 2.5} cy={orbY - 1.2} r="4.5" fill="#12312E" />}
    </svg>
  )
}

export const PrayerCountdownCard = React.memo(function PrayerCountdownCard({
  mounted,
}: {
  mounted: boolean
}) {
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const cachedPrayerTimes = useQuranPulseStore((s) => s.cachedPrayerTimes)
  const setCachedPrayerTimes = useQuranPulseStore((s) => s.setCachedPrayerTimes)
  const setIbadahView = useQuranPulseStore((s) => s.setIbadahView)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)

  const [prayerState, setPrayerState] = useState<AsyncContractState<PrayerTimes>>({ status: 'idle' })
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 })

  const livePrayers =
    prayerState.status === 'success'
      ? prayerState.data
      : prayerState.status === 'error'
        ? prayerState.fallbackData ?? null
        : null

  // Fetch JAKIM prayer times with daily client cache
  useEffect(() => {
    if (!mounted) return
    const todayKey = new Date().toISOString().slice(0, 10)

    if (
      cachedPrayerTimes &&
      cachedPrayerTimes.zone === selectedZone &&
      cachedPrayerTimes.date === todayKey
    ) {
      const timer = setTimeout(() => {
        setPrayerState({
          status: 'success',
          data: cachedPrayerTimes.data as PrayerTimes,
          updatedAt: Date.now(),
        })
      }, 0)
      return () => clearTimeout(timer)
    }

    let cancelled = false
    async function fetchPrayers() {
      setPrayerState({ status: 'loading' })
      try {
        const res = await fetch(`/api/jakim/solat?zone=${encodeURIComponent(selectedZone)}`)
        if (res.ok) {
          const payload = await res.json()
          if (!cancelled && (payload.ok || payload.success) && payload.data) {
            setPrayerState({ status: 'success', data: payload.data, updatedAt: Date.now() })
            setCachedPrayerTimes({ zone: selectedZone, date: todayKey, data: payload.data })
            return
          }
        }
        if (!cancelled) {
          setPrayerState({
            status: 'error',
            error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Gunakan jadual sandaran tempatan.' },
          })
        }
      } catch {
        if (!cancelled) {
          setPrayerState({
            status: 'error',
            error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Mod luar talian.' },
          })
        }
      }
    }
    void fetchPrayers()
    return () => {
      cancelled = true
    }
  }, [mounted, selectedZone, cachedPrayerTimes, setCachedPrayerTimes])

  const prayerList = useMemo(
    () =>
      livePrayers
        ? [
            { name: 'Subuh', time: livePrayers.fajr },
            { name: 'Syuruk', time: livePrayers.syuruk },
            { name: 'Zohor', time: livePrayers.dhuhr },
            { name: 'Asar', time: livePrayers.asr },
            { name: 'Maghrib', time: livePrayers.maghrib },
            { name: 'Isyak', time: livePrayers.isha },
          ]
        : PRAYER_TIMES_KL.map((p) => ({ name: p.nameMs, time: p.time })),
    [livePrayers]
  )

  const fiveDailyPrayers = useMemo(
    () => prayerList.filter((p) => p.name !== 'Syuruk'),
    [prayerList]
  )

  // Isolated 1-second countdown interval (only re-renders this card, never HomeTab)
  useEffect(() => {
    if (!mounted) return

    const updateCountdown = () => {
      const now = new Date()
      const currentTotal = now.getHours() * 60 + now.getMinutes()
      let nextIdx = 0
      for (let i = 0; i < prayerList.length; i++) {
        const [h, m] = prayerList[i].time.split(':').map((v) => parseInt(v || '0', 10))
        if (currentTotal < h * 60 + m) {
          nextIdx = i
          break
        }
        if (i === prayerList.length - 1) nextIdx = 0
      }

      const [nextH, nextM] = prayerList[nextIdx].time.split(':').map((v) => parseInt(v || '0', 10))
      let diffMinutes = nextH * 60 + nextM - currentTotal
      if (diffMinutes < 0) diffMinutes += 24 * 60

      const hours = Math.floor(diffMinutes / 60)
      const minutes = diffMinutes % 60
      const seconds = 60 - now.getSeconds()
      setCountdown({ hours, minutes, seconds: seconds >= 60 ? 0 : seconds })
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 1000)
    return () => clearInterval(interval)
  }, [mounted, prayerList])

  const nextPrayerInfo = useMemo(() => {
    if (!mounted) return { name: 'Subuh', time: '05:55' }
    const now = new Date()
    const currentTotal = now.getHours() * 60 + now.getMinutes()
    for (const p of prayerList) {
      const [h, m] = p.time.split(':').map((v) => parseInt(v || '0', 10))
      if (currentTotal < h * 60 + m) return p
    }
    return prayerList[0]
  }, [mounted, prayerList])

  const prayerProgress =
    countdown.hours * 60 + countdown.minutes > 0
      ? Math.max(4, Math.min(96, 100 - ((countdown.hours * 60 + countdown.minutes) / 180) * 100))
      : 50

  const atmosphere = useMemo(
    () => getPrayerAtmosphere(nextPrayerInfo.name),
    [nextPrayerInfo.name]
  )

  return (
    <section
      aria-label="Waktu solat seterusnya"
      data-prayer-phase={atmosphere.phaseId}
      className="qp-card-hero relative overflow-hidden rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 h-full"
      style={{ background: atmosphere.gradient }}
    >
      {/* Carved 10-point geometric star filigree */}
      <IslamicGeometricPattern variant="star" color="#E2B34E" opacity={0.07} />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Clean unboxed metadata row — pairs color atmosphere with explicit phase text */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium" style={{ color: '#A6C2BC' }}>
            <span style={{ color: '#6CD6C8' }}>{atmosphere.phaseLabelMs}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold" style={{ color: '#F7F1E3' }}>
              {selectedZone}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold" style={{ color: '#ECC46C' }}>
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              JAKIM
            </span>
          </div>

          <div className="flex items-baseline gap-2.5 mt-2">
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-none"
              style={{ color: '#F7F1E3' }}
            >
              {nextPrayerInfo.name}
            </h2>
            <span className="text-base font-semibold tabular-nums" style={{ color: '#D5E4DF' }}>
              {nextPrayerInfo.time}
            </span>
          </div>

          <div
            className="text-3xl sm:text-4xl font-bold mt-1.5 font-mono tabular-nums tracking-tight"
            style={{ color: '#ECC46C' }}
            aria-live="off"
          >
            {mounted
              ? `${String(countdown.hours).padStart(2, '0')}:${String(countdown.minutes).padStart(2, '0')}:${String(countdown.seconds).padStart(2, '0')}`
              : '--:--:--'}
          </div>
        </div>

        <div className="flex flex-col items-end shrink-0">
          <CelestialPrayerArc progress={prayerProgress} atmosphere={atmosphere} />
        </div>
      </div>

      {/* 5-Waktu Bauhaus Timeline Strip */}
      <div
        className="relative z-10 grid grid-cols-5 gap-1 sm:gap-1.5 rounded-2xl p-1.5 sm:p-2"
        style={{
          background: 'rgba(10, 31, 29, 0.55)',
          border: '1px solid rgba(163, 214, 204, 0.14)',
        }}
        aria-label="Jadual 5 waktu solat hari ini"
      >
        {fiveDailyPrayers.map((p) => {
          const isNext = p.name === nextPrayerInfo.name
          return (
            <div
              key={p.name}
              className="rounded-xl px-0.5 sm:px-1.5 py-2 text-center transition-colors"
              style={{
                background: isNext ? 'rgba(226, 179, 78, 0.18)' : 'transparent',
                borderBottom: isNext ? '2px solid #F26430' : '2px solid transparent',
              }}
            >
              <div
                className="text-[10.5px] sm:text-[11px] font-semibold leading-tight"
                style={{ color: isNext ? '#ECC46C' : '#99B5AE' }}
              >
                {p.name}
              </div>
              <div
                className="text-xs sm:text-[13px] font-bold tabular-nums mt-0.5"
                style={{ color: isNext ? '#F7F1E3' : '#D5E4DF' }}
              >
                {p.time}
              </div>
            </div>
          )
        })}
      </div>

      {/* 44px minimum touch target shortcut buttons */}
      <div className="relative z-10 flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold px-4 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: '#E2B34E',
            color: '#091A18',
          }}
          onClick={() => {
            setIbadahView('prayer')
            setActiveTab('ibadah')
          }}
        >
          <span>Waktu Solat</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'rgba(247, 241, 227, 0.08)',
            color: '#F7F1E3',
            border: '1px solid rgba(163, 214, 204, 0.24)',
          }}
          onClick={() => {
            setIbadahView('tracker')
            setActiveTab('ibadah')
          }}
        >
          <BookCheck className="h-4 w-4" style={{ color: '#ECC46C' }} aria-hidden="true" />
          <span>Rekod Solat</span>
        </button>

        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'rgba(46, 168, 154, 0.2)',
            color: '#A7F3D0',
            border: '1px solid rgba(108, 214, 200, 0.28)',
          }}
          onClick={() => {
            setIbadahView('amalan')
            setActiveTab('ibadah')
          }}
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Doa &amp; Amalan</span>
        </button>
      </div>
    </section>
  )
})
