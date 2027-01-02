'use client'

import { IBADAH_HUB_GROUPS } from '@/lib/mobile-cockpit'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { renderQpIbadahIcon } from '@/components/quranpulse/icons/QuranPulseIcons'
import type { IbadahView } from './types'

interface IbadahHubViewProps {
  onSelectTool: (view: IbadahView) => void
}

const ACCENT_STYLES: Record<'gold' | 'accent' | 'emerald' | 'terracotta', { bg: string; color: string; border: string }> = {
  gold: {
    bg: 'var(--qp-gold-bg)',
    color: 'var(--qp-gold)',
    border: 'var(--qp-gold-border)',
  },
  accent: {
    bg: 'var(--qp-accent-bg)',
    color: 'var(--qp-accent)',
    border: 'var(--qp-accent-border)',
  },
  emerald: {
    bg: 'var(--qp-emerald-bg)',
    color: 'var(--qp-emerald)',
    border: 'var(--qp-emerald-border)',
  },
  terracotta: {
    bg: 'var(--qp-terracotta-bg)',
    color: 'var(--qp-terracotta)',
    border: 'var(--qp-terracotta-border)',
  },
}

/**
 * Zero-Scroll 3x4 Mobile Ibadah Hub (12 tools grouped cleanly into 3 rows of 4).
 * Fits comfortably inside 375x812 and 390x844 without vertical scrolling, and expands on desktop.
 */
export function IbadahHubView({ onSelectTool }: IbadahHubViewProps) {
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const tasbihTotal = useQuranPulseStore((s) => s.tasbihTotal)

  return (
    <div
      data-testid="ibadah-hub-grid"
      className="mx-auto flex flex-1 min-h-0 w-full max-w-5xl flex-col justify-between gap-3 lg:gap-6 px-3 py-2.5 sm:px-5 lg:px-8 lg:py-6 overflow-hidden lg:overflow-y-auto"
    >
      {/* Compact Header */}
      <div className="flex items-end justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h1 className="font-display text-xl lg:text-2xl font-bold tracking-tight leading-tight" style={{ color: 'var(--qp-ink)' }}>
            Pusat Ibadah
          </h1>
          <p className="text-[11px] lg:text-xs truncate mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
            12 alat ibadah Malaysia · Zon {selectedZone} · {tasbihTotal.toLocaleString('en-US')} zikir
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectTool('prayer')}
          className="min-h-[44px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-gold-solid)',
            color: 'var(--qp-gold-ink)',
          }}
        >
          Waktu Solat
        </button>
      </div>

      {/* 3 Grouped Rows x 4 Tiles = 12 Tools — fluid height fills mobile viewport harmoniously */}
      <div className="flex flex-1 min-h-0 flex-col justify-between gap-3 lg:gap-5">
        {IBADAH_HUB_GROUPS.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`ibadah-group-${group.id}`}
            className="flex flex-1 min-h-0 flex-col gap-1.5 lg:gap-2.5"
          >
            <div className="flex items-center justify-between px-0.5 shrink-0">
              <h2
                id={`ibadah-group-${group.id}`}
                className="text-[11px] lg:text-xs font-bold tracking-wide"
                style={{ color: 'var(--qp-ink-secondary)' }}
              >
                {group.title}
              </h2>
              <span className="text-[10.5px] tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                {group.items.length} alat
              </span>
            </div>

            <div className="grid flex-1 min-h-0 grid-cols-4 gap-2 lg:gap-3">
              {group.items.map((item) => {
                const palette = ACCENT_STYLES[item.accent]
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelectTool(item.key)}
                    className="qp-card rounded-2xl p-2 lg:p-4 h-full min-h-[82px] max-h-[136px] lg:max-h-none lg:min-h-[112px] flex flex-col items-center justify-center gap-1.5 lg:gap-2.5 text-center transition-colors qp-touch"
                  >
                    <span
                      className="h-10 w-10 lg:h-11 lg:w-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: palette.bg,
                        color: palette.color,
                        border: `1px solid ${palette.border}`,
                      }}
                    >
                      {renderQpIbadahIcon(item.key, { size: 22, className: 'h-5 w-5 lg:h-[22px] lg:w-[22px]' })}
                    </span>
                    <span
                      className="text-[11px] lg:text-xs font-semibold leading-tight line-clamp-2"
                      style={{ color: 'var(--qp-ink)' }}
                    >
                      <span className="sm:hidden">{item.shortLabel}</span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Mobile Thumb-Zone Quick Ibadah Strip (keeps bottom reachable & balanced on tall phones) */}
      <div className="grid grid-cols-2 gap-2 shrink-0 lg:hidden">
        <button
          type="button"
          onClick={() => onSelectTool('qibla')}
          className="qp-card min-h-[48px] rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-left qp-touch"
          style={{ borderColor: 'var(--qp-emerald-border)' }}
        >
          <span className="min-w-0">
            <span className="block text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              Arah Kiblat
            </span>
            <span className="block text-[10.5px] tabular-nums truncate" style={{ color: 'var(--qp-emerald)' }}>
              292° · Kompas
            </span>
          </span>
          <span
            className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
          >
            {renderQpIbadahIcon('qibla', { size: 16, className: 'h-4 w-4' })}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('tasbih')}
          className="qp-card min-h-[48px] rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-left qp-touch"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <span className="min-w-0">
            <span className="block text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              Tasbih Pantas
            </span>
            <span className="block text-[10.5px] tabular-nums truncate" style={{ color: 'var(--qp-gold)' }}>
              {tasbihTotal.toLocaleString('en-US')} jumlah
            </span>
          </span>
          <span
            className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
          >
            {renderQpIbadahIcon('tasbih', { size: 16, className: 'h-4 w-4' })}
          </span>
        </button>
      </div>
    </div>
  )
}
