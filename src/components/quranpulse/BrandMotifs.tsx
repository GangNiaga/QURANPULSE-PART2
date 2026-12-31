'use client'

import React from 'react'

/**
 * Signature QuranPulse "Nadi Wahyu" (Sacred Pulse-Wave) Emblem.
 * Fuses an 8-point Nusantara Rub el Hizb octagram, an open Mushaf cradle,
 * and a 5-bar harmonic acoustic tilawah pulse-wave with a brushed gold center peak
 * and terracotta heartbeat jewel. Adapts seamlessly to all 4 themes.
 */
export function QuranPulseEmblem({
  size = 34,
  className = '',
  animated = false,
}: {
  size?: number
  className?: string
  animated?: boolean
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* 8-point Rub el Hizb Nusantara octagram frame */}
      <rect
        x="8.5"
        y="8.5"
        width="31"
        height="31"
        rx="7.5"
        fill="currentColor"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <rect
        x="8.5"
        y="8.5"
        width="31"
        height="31"
        rx="7.5"
        transform="rotate(45 24 24)"
        fill="currentColor"
        fillOpacity="0.04"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Open Mushaf wings cradling the acoustic wave */}
      <path
        d="M12.5 32C16.2 30 20.5 30.6 24 33.8C27.5 30.6 31.8 30 35.5 32"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 5-bar harmonic tilawah pulse-wave (outer bars theme ink, center peak brushed gold) */}
      <line
        x1="13.5"
        y1="21.5"
        x2="13.5"
        y2="26.5"
        stroke="currentColor"
        strokeOpacity="0.72"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={animated ? 'animate-pulse' : undefined}
      />
      <line
        x1="18.75"
        y1="17.5"
        x2="18.75"
        y2="28"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        className={animated ? 'animate-pulse' : undefined}
      />
      <line
        x1="24"
        y1="13.5"
        x2="24"
        y2="29.5"
        stroke="var(--qp-gold-solid, #E2B34E)"
        strokeWidth="2.9"
        strokeLinecap="round"
      />
      <line
        x1="29.25"
        y1="17.5"
        x2="29.25"
        y2="28"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        className={animated ? 'animate-pulse' : undefined}
      />
      <line
        x1="34.5"
        y1="21.5"
        x2="34.5"
        y2="26.5"
        stroke="currentColor"
        strokeOpacity="0.72"
        strokeWidth="2.5"
        strokeLinecap="round"
        className={animated ? 'animate-pulse' : undefined}
      />

      {/* Terracotta heartbeat crown dot above the peak wave */}
      <circle cx="24" cy="9" r="2.2" fill="var(--qp-terracotta, #F26430)" />
    </svg>
  )
}

/**
 * Lightweight inline SVG geometric tessellation overlay inspired by
 * traditional Malay-Islamic woodcarving & zellige geometry (< 1.5KB, zero external assets).
 */
export function IslamicGeometricPattern({
  id,
  variant = 'star',
  opacity = 0.06,
  color,
  className = '',
}: {
  id?: string
  variant?: 'star' | 'zellige' | 'arch' | 'lattice'
  opacity?: number
  color?: string
  className?: string
}) {
  const reactId = React.useId()
  const patternId = id || `qp-geo-${variant}-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={{ opacity, ...(color ? { color } : {}) }}
    >
      <defs>
        {variant === 'star' && (
          <pattern id={patternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M32 4 L39 25 L60 32 L39 39 L32 60 L25 39 L4 32 L25 25 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <rect
              x="16"
              y="16"
              width="32"
              height="32"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              transform="rotate(45 32 32)"
            />
            <circle cx="32" cy="32" r="3" fill="currentColor" fillOpacity="0.45" />
          </pattern>
        )}
        {(variant === 'zellige' || variant === 'lattice') && (
          <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M24 2 C30 2 30 10 36 12 C42 14 46 18 46 24 C46 30 42 34 36 36 C30 38 30 46 24 46 C18 46 18 38 12 36 C6 34 2 30 2 24 C2 18 6 14 12 12 C18 10 18 2 24 2 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
          </pattern>
        )}
        {variant === 'arch' && (
          <pattern id={patternId} width="56" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M8 56 V28 C8 14 20 6 28 4 C36 6 48 14 48 28 V56"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <circle cx="28" cy="24" r="4" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}

/**
 * Hairline geometric section divider for Quran verses and editorial sections.
 */
export function GeometricDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ color: 'var(--qp-gold)' }}>
        <path
          d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.18"
        />
      </svg>
      <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
    </div>
  )
}
