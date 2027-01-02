'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { ChevronRight, BookCheck, HeartHandshake, Shield, Sunrise, Sun, Sunset, MoonStar, Bell, BellOff } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_KL } from '@/lib/quran-data'
import type { PrayerTimes } from '@/lib/jakim-service'
import type { AsyncContractState } from '@/lib/api-contract'
import { IslamicGeometricPattern } from '@/components/quranpulse/BrandMotifs'
import { computeDhuhaTime } from '@/lib/mobile-cockpit'
import {
  cyclePrayerPreviewPhase,
  getPrayerAtmosphere,
  getPrayerSlotVisual,
  PRAYER_PHASE_ORDER,
  resolveActivePrayerSchedule,
  type PrayerAtmosphere,
  type PrayerPhaseId,
} from '@/lib/theme-a11y'

/** Deterministic star coordinates so SSR & hydration never mismatch */
const SKY_STARS: readonly { x: number; y: number; r: number; o: number }[] = [
  { x: 18, y: 14, r: 1.15, o: 0.9 },
  { x: 42, y: 26, r: 0.85, o: 0.65 },
  { x: 68, y: 12, r: 1.35, o: 0.95 },
  { x: 96, y: 22, r: 0.9, o: 0.6 },
  { x: 128, y: 10, r: 1.1, o: 0.82 },
  { x: 162, y: 19, r: 0.8, o: 0.55 },
  { x: 198, y: 14, r: 1.25, o: 0.88 },
  { x: 234, y: 28, r: 0.95, o: 0.7 },
  { x: 266, y: 12, r: 1.2, o: 0.86 },
  { x: 302, y: 22, r: 0.85, o: 0.62 },
  { x: 334, y: 15, r: 1.3, o: 0.92 },
  { x: 368, y: 28, r: 0.9, o: 0.68 },
  { x: 394, y: 14, r: 1.1, o: 0.8 },
  { x: 286, y: 38, r: 0.75, o: 0.5 },
  { x: 146, y: 36, r: 0.8, o: 0.52 },
]

const PREVIEW_ARC_PROGRESS: Record<PrayerPhaseId, number> = {
  fajr: 14,
  syuruk: 28,
  dhuhr: 52,
  asr: 72,
  maghrib: 88,
  isha: 46,
}

/**
 * Dynamic time-of-day atmospheric sky layer rendered inside the PrayerCountdownCard section.
 * Adapts sunbeams, stars, horizon mist, and cloud layers automatically to the active prayer phase.
 */
function PrayerSkyBackdrop({ atmosphere }: { atmosphere: PrayerAtmosphere }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700"
    >
      {/* Radial sun / dusk / moonlight atmospheric glow */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: atmosphere.skyGlow }}
      />

      {/* Ambient SVG sky elements: blurred cloud mist, twinkling stars, diagonal daylight rays, rolling horizon hills */}
      <svg
        viewBox="0 0 420 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id={`qp-horizon-${atmosphere.phaseId}`} x1="0" y1="180" x2="0" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={atmosphere.horizonGlow} stopOpacity="0.28" />
            <stop offset="100%" stopColor={atmosphere.horizonGlow} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`qp-sunray-${atmosphere.phaseId}`} x1="340" y1="0" x2="210" y2="155" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={atmosphere.horizonGlow} stopOpacity="0.46" />
            <stop offset="100%" stopColor={atmosphere.horizonGlow} stopOpacity="0" />
          </linearGradient>
          <filter id={`qp-cloud-blur-${atmosphere.phaseId}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
        </defs>

        {/* Soft horizon atmospheric mist band */}
        <rect x="0" y="86" width="420" height="94" fill={`url(#qp-horizon-${atmosphere.phaseId})`} />

        {/* Daylight & golden-hour soft sunbeams (Syuruk, Zohor, Asar, Maghrib) */}
        {atmosphere.sunRayOpacity > 0 && (
          <g style={{ opacity: atmosphere.sunRayOpacity, transition: 'opacity 700ms ease' }}>
            <polygon points="300,0 356,0 248,165 198,165" fill={`url(#qp-sunray-${atmosphere.phaseId})`} />
            <polygon points="366,0 412,0 326,165 288,165" fill={`url(#qp-sunray-${atmosphere.phaseId})`} />
          </g>
        )}

        {/* Soft blurred cloud mist & crisp cloud banks during morning/day/dusk */}
        {atmosphere.cloudOpacity > 0 && (
          <g style={{ opacity: atmosphere.cloudOpacity, transition: 'opacity 700ms ease' }} fill={atmosphere.cloudColor}>
            <ellipse
              cx="92"
              cy="64"
              rx="66"
              ry="16"
              fillOpacity="0.24"
              filter={`url(#qp-cloud-blur-${atmosphere.phaseId})`}
            />
            <ellipse
              cx="312"
              cy="52"
              rx="58"
              ry="14"
              fillOpacity="0.22"
              filter={`url(#qp-cloud-blur-${atmosphere.phaseId})`}
            />
            <path d="M26 58C26 51.5 32 47 39.5 47C43.2 42 50 39 58 39C68.5 39 77 45 79 53C85.5 53.5 91 57.5 91 63C91 68.5 85.5 72 78.5 72H37.5C30.8 72 26 67 26 58Z" fillOpacity="0.34" />
            <path d="M270 46C270 41.2 275 37.5 281.5 37.5C285 33.5 291 31 298 31C307 31 314.5 36 316.5 42.5C322 43 326.5 46.5 326.5 51C326.5 55.5 322 58.5 316 58.5H280C274 58.5 270 54 270 46Z" fillOpacity="0.28" />
          </g>
        )}

        {/* Crisp starfield during night & dawn (Isyak, Fajar Subuh, early Maghrib) */}
        {atmosphere.starOpacity > 0 && (
          <g style={{ opacity: atmosphere.starOpacity, transition: 'opacity 700ms ease' }} fill={atmosphere.orbRing}>
            {SKY_STARS.map((star, idx) => (
              <circle key={idx} cx={star.x} cy={star.y} r={star.r} fillOpacity={star.o} />
            ))}
            {/* Prominent 4-point guiding dawn/night star */}
            <path
              d="M214 14L215.3 17.7L219 19L215.3 20.3L214 24L212.7 20.3L209 19L212.7 17.7L214 14Z"
              fill={atmosphere.goldText}
              fillOpacity="0.86"
            />
          </g>
        )}

        {/* Layered Nusantara rolling horizon hill silhouettes anchoring the lower glass dock */}
        <path
          d="M0 144 C56 126, 114 128, 174 142 C238 156, 304 122, 368 134 C392 138, 408 142, 420 145 L420 180 L0 180 Z"
          fill={atmosphere.hillBackColor}
          fillOpacity="0.56"
          style={{ transition: 'fill 700ms ease' }}
        />
        <path
          d="M0 156 C78 140, 148 158, 224 148 C294 139, 356 150, 420 142 L420 180 L0 180 Z"
          fill={atmosphere.hillFrontColor}
          fillOpacity="0.72"
          style={{ transition: 'fill 700ms ease' }}
        />
      </svg>
    </div>
  )
}

function PhaseIcon({ phaseId, className = 'h-3.5 w-3.5' }: { phaseId: PrayerPhaseId; className?: string }) {
  if (phaseId === 'fajr' || phaseId === 'syuruk') return <Sunrise className={className} aria-hidden="true" />
  if (phaseId === 'maghrib') return <Sunset className={className} aria-hidden="true" />
  if (phaseId === 'isha') return <MoonStar className={className} aria-hidden="true" />
  return <Sun className={className} aria-hidden="true" />
}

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
        fill={atmosphere.domeFill}
        fillOpacity="0.08"
      />

      {/* Dashed celestial track */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        stroke={atmosphere.trackStroke}
        strokeOpacity="0.3"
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
        stroke={atmosphere.skylineStroke}
        strokeOpacity="0.36"
        strokeWidth="1.4"
        fill={atmosphere.skylineFill}
        fillOpacity="0.62"
      />
      <line x1="92" y1="50" x2="92" y2="56" stroke={atmosphere.domeFill} strokeWidth="1.5" strokeLinecap="round" />

      {/* Horizon baseline */}
      <line x1="14" y1="84" x2="170" y2="84" stroke={atmosphere.trackStroke} strokeOpacity="0.36" strokeWidth="1.2" />

      {/* Celestial Orb */}
      <circle cx={orbX} cy={orbY} r="14" fill="url(#qp-orb-glow)" />
      <circle cx={orbX} cy={orbY} r="6.5" fill={atmosphere.orbFill} stroke={atmosphere.orbRing} strokeWidth="1.5" />
      {atmosphere.isNight && <circle cx={orbX + 2.5} cy={orbY - 1.2} r="4.5" fill={atmosphere.skylineFill} />}
    </svg>
  )
}

export const PrayerCountdownCard = React.memo(function PrayerCountdownCard({
  mounted,
}: {
  mounted: boolean
}) {
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const appTheme = useQuranPulseStore((s) => s.appTheme)
  const cachedPrayerTimes = useQuranPulseStore((s) => s.cachedPrayerTimes)
  const setCachedPrayerTimes = useQuranPulseStore((s) => s.setCachedPrayerTimes)
  const setIbadahView = useQuranPulseStore((s) => s.setIbadahView)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const azanEnabled = useQuranPulseStore((s) => s.azanEnabled)
  const setAzanEnabled = useQuranPulseStore((s) => s.setAzanEnabled)

  const [prayerState, setPrayerState] = useState<AsyncContractState<PrayerTimes>>({ status: 'idle' })
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 })
  const [currentMinutes, setCurrentMinutes] = useState<number>(6 * 60)
  // null = Auto (follows real-time active prayer period); non-null = live user preview of any of the 6 skies
  const [previewPhase, setPreviewPhase] = useState<PrayerPhaseId | null>(null)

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

  const syurukTime = useMemo(
    () => prayerList.find((p) => p.name === 'Syuruk')?.time || '07:08',
    [prayerList]
  )

  const dhuhaTime = useMemo(() => computeDhuhaTime(syurukTime), [syurukTime])

  // Live 1-second timer keeps countdown & current active prayer phase synced automatically
  useEffect(() => {
    if (!mounted) return

    const updateClock = () => {
      const now = new Date()
      const nowMin = now.getHours() * 60 + now.getMinutes()
      setCurrentMinutes((prev) => (prev === nowMin ? prev : nowMin))

      const resolved = resolveActivePrayerSchedule(nowMin, prayerList)
      const totalMinsLeft = Math.max(0, resolved.minutesUntilNext - (now.getSeconds() > 0 ? 1 : 0))
      const hours = Math.floor(totalMinsLeft / 60)
      const minutes = totalMinsLeft % 60
      const seconds = now.getSeconds() === 0 ? 0 : 60 - now.getSeconds()
      setCountdown({ hours, minutes, seconds })
    }

    updateClock()
    const interval = setInterval(updateClock, 1000)
    return () => clearInterval(interval)
  }, [mounted, prayerList])

  const schedule = useMemo(
    () => resolveActivePrayerSchedule(currentMinutes, prayerList),
    [currentMinutes, prayerList]
  )

  const nextPrayerInfo = mounted ? schedule.nextPrayer : { name: 'Subuh', time: '05:55' }

  // Background automatically follows the CURRENT active prayer period (Subuh / Syuruk / Zohor / Asar / Maghrib / Isyak),
  // unless the user taps the phase button to preview any of the 6 sky moods.
  const effectiveSkyPrayerName = useMemo(() => {
    if (previewPhase) {
      return PRAYER_PHASE_ORDER.find((p) => p.id === previewPhase)?.name || 'Subuh'
    }
    return mounted ? schedule.currentPrayer.name : 'Subuh'
  }, [previewPhase, mounted, schedule.currentPrayer.name])

  const atmosphere = useMemo(
    () => getPrayerAtmosphere(effectiveSkyPrayerName, appTheme),
    [effectiveSkyPrayerName, appTheme]
  )

  const prayerProgress = previewPhase ? PREVIEW_ARC_PROGRESS[previewPhase] : schedule.phaseProgress

  return (
    <section
      aria-label="Waktu solat seterusnya"
      data-prayer-phase={atmosphere.phaseId}
      data-sky-mode={previewPhase ? 'preview' : 'auto'}
      className="qp-card-hero relative overflow-hidden rounded-2xl lg:rounded-3xl p-3.5 sm:p-4 lg:p-6 flex flex-col justify-between gap-2.5 lg:gap-4 h-full transition-[background,border-color,color] duration-700"
      style={{
        background: atmosphere.gradient,
        color: atmosphere.primaryText,
        border: `1px solid ${atmosphere.borderAccent}`,
      }}
    >
      {/* Dynamic Time-of-Day Atmospheric Sky Backdrop (glow, sunbeams, clouds, stars) */}
      <PrayerSkyBackdrop atmosphere={atmosphere} />

      {/* Subtle carved 10-point geometric star filigree */}
      <IslamicGeometricPattern variant="star" color={atmosphere.domeFill} opacity={0.055} />

      <div className="relative z-10 flex flex-col gap-1.5 lg:gap-2">
        {/* Compact single-line metadata row: interactive live/preview sky phase switcher + zone + JAKIM */}
        <div
          className="flex items-center justify-between gap-2 text-[11px] lg:text-xs font-medium whitespace-nowrap"
          style={{ color: atmosphere.mutedText }}
        >
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <button
              type="button"
              onClick={() => setPreviewPhase((prev) => cyclePrayerPreviewPhase(prev))}
              aria-label={`Latar langit ${atmosphere.phaseLabelMs} (${previewPhase ? 'Mod pratonton' : 'Automatik ikut waktu'}). Ketik untuk tukar pratonton waktu solat`}
              title={previewPhase ? 'Ketik untuk tukar langit waktu seterusnya (atau kembali ke Auto)' : 'Automatik ikut waktu solat semasa — ketik untuk pratonton semua 6 langit waktu'}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 -ml-2 -my-1.5 font-semibold transition-colors qp-touch"
              style={{
                color: atmosphere.phaseText,
                background: previewPhase ? atmosphere.activeSlotBg : 'transparent',
              }}
            >
              <PhaseIcon phaseId={atmosphere.phaseId} className="h-3.5 w-3.5 shrink-0" />
              <span>{atmosphere.phaseLabelMs}</span>
              <span className="text-[10px] opacity-80">
                {previewPhase ? '· Pratonton' : '· Auto'}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-semibold truncate" style={{ color: atmosphere.primaryText }}>
              {selectedZone}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="prayer-azan-toggle"
              aria-pressed={azanEnabled}
              aria-label={azanEnabled ? 'Senyapkan peringatan Azan' : 'Aktifkan peringatan Azan'}
              title={azanEnabled ? 'Azan aktif — ketik untuk senyapkan' : 'Azan senyap — ketik untuk aktifkan'}
              onClick={() => setAzanEnabled(!azanEnabled)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 -my-1.5 text-[10.5px] font-semibold transition-colors qp-touch"
              style={{
                background: azanEnabled ? atmosphere.activeSlotBg : atmosphere.stripBg,
                color: azanEnabled ? atmosphere.goldText : atmosphere.mutedText,
                border: `1px solid ${azanEnabled ? atmosphere.activeSlotBorder : atmosphere.stripBorder}`,
              }}
            >
              {azanEnabled ? (
                <Bell className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <BellOff className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{azanEnabled ? 'Azan' : 'Senyap'}</span>
            </button>
            <span className="inline-flex items-center gap-1 font-semibold shrink-0" style={{ color: atmosphere.goldText }}>
              <Shield className="h-3 w-3 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
              JAKIM
            </span>
          </div>
        </div>

        <div className="flex items-center lg:items-end justify-between gap-2.5 lg:gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <h2
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-none"
                style={{ color: atmosphere.primaryText }}
              >
                {nextPrayerInfo.name}
              </h2>
              <span className="text-sm lg:text-base font-semibold tabular-nums" style={{ color: atmosphere.secondaryText }}>
                {nextPrayerInfo.time}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 mt-1 lg:mt-1.5">
              <div
                className="text-2xl sm:text-3xl lg:text-4xl font-bold font-mono tabular-nums tracking-tight leading-tight"
                style={{ color: atmosphere.goldText }}
                aria-live="off"
              >
                {mounted
                  ? `${String(countdown.hours).padStart(2, '0')}:${String(countdown.minutes).padStart(2, '0')}:${String(countdown.seconds).padStart(2, '0')}`
                  : '--:--:--'}
              </div>
              <span
                data-testid="prayer-dhuha-indicator"
                className="inline-flex items-center gap-1 text-[10.5px] lg:text-xs font-semibold tabular-nums whitespace-nowrap"
                style={{ color: atmosphere.phaseText }}
              >
                <Sun className="h-3 w-3 shrink-0 opacity-90" aria-hidden="true" />
                <span>Dhuha {dhuhaTime}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0 -mt-1 lg:-mt-2">
            <div className="w-[122px] sm:w-[152px] lg:w-[184px] [&>svg]:w-full">
              <CelestialPrayerArc progress={prayerProgress} atmosphere={atmosphere} />
            </div>
          </div>
        </div>
      </div>

      {/* 5-Waktu Atmospheric Micro-Sky Frosted Glass Dock (each prayer button carries its own time-of-day sky tile) */}
      <div
        className="relative z-10 grid grid-cols-5 gap-1 sm:gap-1.5 rounded-xl lg:rounded-2xl p-1 lg:p-1.5 transition-colors duration-700"
        style={{
          background: atmosphere.stripBg,
          border: `1px solid ${atmosphere.stripBorder}`,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
        }}
        aria-label="Jadual 5 waktu solat hari ini"
      >
        {fiveDailyPrayers.map((p) => {
          const isNext = p.name === nextPrayerInfo.name
          const isCurrentActive = mounted && p.name === schedule.currentPrayer.name
          const slotState = isNext ? 'next' : isCurrentActive ? 'current' : 'default'
          const slotVisual = getPrayerSlotVisual(p.name, appTheme, slotState)

          return (
            <button
              key={p.name}
              type="button"
              data-prayer-slot={slotVisual.phaseId}
              data-slot-state={slotState}
              onClick={() => {
                setIbadahView(isNext ? 'prayer' : 'tracker')
                setActiveTab('ibadah')
              }}
              aria-label={`Waktu ${p.name} ${p.time}${isCurrentActive ? ' (waktu semasa)' : isNext ? ' (waktu seterusnya)' : ''} — buka jadual solat`}
              className="relative overflow-hidden rounded-lg lg:rounded-xl px-0.5 sm:px-1.5 py-1.5 lg:py-2 min-h-[48px] lg:min-h-[58px] flex flex-col items-center justify-center text-center transition-all duration-500 qp-touch hover:brightness-110 active:scale-[0.98]"
              style={{
                background: slotVisual.background,
                border: `1px solid ${slotVisual.borderColor}`,
                boxShadow: slotVisual.glowShadow,
              }}
            >
              {/* Soft top atmospheric sheen for glass depth */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-30"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)',
                }}
              />

              <div className="relative z-10 inline-flex items-center justify-center gap-0.5 sm:gap-1 leading-tight">
                <span style={{ color: slotVisual.iconColor }}>
                  <PhaseIcon phaseId={slotVisual.phaseId} className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                </span>
                <span
                  className="text-[9.5px] sm:text-[11px] font-semibold leading-tight tracking-tight"
                  style={{ color: slotVisual.labelColor }}
                >
                  {p.name}
                </span>
              </div>

              <div
                className="relative z-10 text-[11px] sm:text-[13px] font-bold tabular-nums mt-0.5 leading-tight"
                style={{ color: slotVisual.timeColor }}
              >
                {p.time}
              </div>

              {/* Active / Upcoming horizon underline glow bar */}
              {(isNext || isCurrentActive) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 bottom-0.5 h-[2px] rounded-full"
                  style={{
                    background: isNext ? atmosphere.activeSlotBorder : slotVisual.iconColor,
                    opacity: isNext ? 0.95 : 0.78,
                  }}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Desktop 44px shortcut buttons (on mobile, 5-waktu bar + 2x2 grid handle direct jumps to keep Home zero-scroll) */}
      <div className="relative z-10 hidden lg:flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold px-4 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'var(--qp-gold-solid)',
            color: 'var(--qp-gold-ink)',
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
            background: atmosphere.stripBg,
            color: atmosphere.primaryText,
            border: `1px solid ${atmosphere.stripBorder}`,
          }}
          onClick={() => {
            setIbadahView('tracker')
            setActiveTab('ibadah')
          }}
        >
          <BookCheck className="h-4 w-4" style={{ color: atmosphere.goldText }} aria-hidden="true" />
          <span>Rekod Solat</span>
        </button>

        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: atmosphere.stripBg,
            color: atmosphere.phaseText,
            border: `1px solid ${atmosphere.stripBorder}`,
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
