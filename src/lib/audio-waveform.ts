// ─── Pure Audio Waveform & Pulse Animation Math ─────────────────────────
// Deterministic bar envelope & compositor-friendly timing helpers shared by
// the Quran verse recitation player and Iqra' lesson audio visualizers.

export interface WaveformBarSpec {
  index: number
  /** Rest/minimum vertical scale (0.18..0.55) */
  minScale: number
  /** Peak vertical scale during active recitation (0.45..1.0) */
  maxScale: number
  /** Staggered animation start offset in ms (negative for instant organic phase) */
  delayMs: number
  /** Full breathing cycle duration in ms */
  durationMs: number
}

export interface PulseRingTiming {
  /** Base cycle duration in ms */
  durationMs: number
  /** Stagger delay for the second concentric ring in ms */
  secondRingDelayMs: number
}

/**
 * Simple deterministic string hash (FNV-1a 32-bit) so each verse/lesson
 * has a natural, stable organic waveform silhouette across re-renders.
 */
export function hashSeed(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Clamps playback speed into the supported recitation range (0.5x - 2.0x).
 */
export function clampPlaybackSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 0) return 1.0
  return Math.max(0.5, Math.min(2.0, speed))
}

/**
 * Generates deterministic, center-weighted harmonic waveform bar specs
 * suitable for calm, legible Quranic and Iqra' recitation feedback.
 */
export function generateWaveformBars(
  barCount: number,
  seed: string = 'quranpulse',
  options?: { speed?: number; loading?: boolean }
): WaveformBarSpec[] {
  const count = Math.max(3, Math.min(40, Math.round(barCount || 5)))
  const speed = clampPlaybackSpeed(options?.speed ?? 1.0)
  const isLoading = Boolean(options?.loading)
  const baseHash = hashSeed(seed || 'quranpulse')

  const bars: WaveformBarSpec[] = []
  for (let i = 0; i < count; i++) {
    // Smooth arch envelope: taller toward center, softer on edges
    const normalizedPos = count === 1 ? 0.5 : i / (count - 1)
    const arch = 0.58 + 0.42 * Math.sin(normalizedPos * Math.PI)

    // Deterministic organic variation per bar
    const pseudo = ((baseHash ^ Math.imul(i + 1, 2654435761)) >>> 0) / 0xffffffff
    const harmonic = 0.5 + 0.5 * Math.sin((i + 1) * 1.45 + (baseHash % 7))

    const rawMax = isLoading
      ? 0.36 + 0.24 * arch
      : Math.min(1, Math.max(0.42, arch * (0.68 + 0.32 * (0.6 * harmonic + 0.4 * pseudo))))
    const rawMin = isLoading
      ? 0.2
      : Math.min(rawMax - 0.16, Math.max(0.18, rawMax * 0.32))

    // Calm cadence scaled gently by playback speed
    const baseDuration = isLoading
      ? 1150
      : Math.round((820 + Math.round(pseudo * 420)) / Math.sqrt(speed))
    const durationMs = Math.max(520, Math.min(1650, baseDuration))
    const delayMs = -Math.round((i * 115 + (baseHash % 90)) % durationMs)

    bars.push({
      index: i,
      minScale: Math.round(rawMin * 100) / 100,
      maxScale: Math.round(rawMax * 100) / 100,
      delayMs,
      durationMs,
    })
  }

  return bars
}

/**
 * Computes concentric acoustic pulse ring durations scaled smoothly by speed.
 */
export function computePulseRingTimings(speed: number = 1.0): PulseRingTiming {
  const safeSpeed = clampPlaybackSpeed(speed)
  const durationMs = Math.round(
    Math.max(1100, Math.min(2500, 1850 / Math.sqrt(safeSpeed)))
  )
  return {
    durationMs,
    secondRingDelayMs: Math.round(durationMs * 0.48),
  }
}

/**
 * Formats audio playback seconds into crisp tabular `m:ss`.
 */
export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Safely computes normalized 0..1 audio progress ratio.
 */
export function computeProgressRatio(currentTime: number, duration: number): number {
  if (
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    currentTime <= 0
  ) {
    return 0
  }
  return Math.max(0, Math.min(1, currentTime / duration))
}
