'use client'

import React from 'react'

/**
 * Custom radial 4-arch & 8-point geometric emblem inspired by Qaasid ("One Ummah")
 * fused with Nusantara 10-point masjid star geometry.
 */
export function QuranPulseEmblem({
  size = 34,
  className = '',
}: {
  size?: number
  className?: string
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
      {/* Subtle 8-point geometric outer frame */}
      <rect
        x="8"
        y="8"
        width="32"
        height="32"
        rx="8"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.4"
      />
      <rect
        x="8"
        y="8"
        width="32"
        height="32"
        rx="8"
        transform="rotate(45 24 24)"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.4"
      />
      {/* 4 radial unity arches (inspired by Qaasid's radial unity mark) */}
      <path
        d="M17.5 13.5C19.5 17 22 18.5 24 18.5C26 18.5 28.5 17 30.5 13.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M34.5 17.5C31 19.5 29.5 22 29.5 24C29.5 26 31 28.5 34.5 30.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M30.5 34.5C28.5 31 26 29.5 24 29.5C22 29.5 19.5 31 17.5 34.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M13.5 30.5C17 28.5 18.5 26 18.5 24C18.5 22 17 19.5 13.5 17.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Four cardinal dots representing community & prayer */}
      <circle cx="24" cy="11.5" r="2.1" fill="var(--qp-terracotta, #F26430)" />
      <circle cx="36.5" cy="24" r="2.1" fill="currentColor" />
      <circle cx="24" cy="36.5" r="2.1" fill="currentColor" />
      <circle cx="11.5" cy="24" r="2.1" fill="currentColor" />
      {/* Center brushed gold star core */}
      <circle cx="24" cy="24" r="2.8" fill="var(--qp-gold-solid, #E2B34E)" />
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
