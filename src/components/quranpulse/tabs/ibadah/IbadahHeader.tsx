'use client'

import { useState } from 'react'
import { ChevronLeft, LayoutGrid } from 'lucide-react'
import { SUB_TABS, type IbadahView } from './types'
import { IBADAH_HUB_GROUPS, getIbadahToolMeta } from '@/lib/mobile-cockpit'
import { MobileBottomSheet } from '@/components/quranpulse/MobileBottomSheet'
import { renderQpIbadahIcon } from '@/components/quranpulse/icons/QuranPulseIcons'

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
}

export function IbadahHeader({ activeView, onViewChange }: IbadahHeaderProps) {
  const [showSwitcher, setShowSwitcher] = useState(false)

  if (activeView === 'hub') return null

  const toolMeta = getIbadahToolMeta(activeView)

  return (
    <div className="mx-auto w-full max-w-5xl shrink-0">
      {/* Compact 1-Row Mobile Tool Bar (< lg): Saves ~110px of vertical height */}
      <div
        className="flex lg:hidden items-center justify-between gap-2 px-3 py-1.5"
        style={{ borderBottom: '1px solid var(--qp-border)', background: 'var(--qp-canvas)' }}
      >
        <button
          type="button"
          onClick={() => onViewChange('hub')}
          aria-label="Kembali ke Pusat Ibadah"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-surface)',
            color: 'var(--qp-ink)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Ibadah</span>
        </button>

        <h1 className="text-sm font-bold truncate text-center flex-1 min-w-0" style={{ color: 'var(--qp-ink)' }}>
          {toolMeta?.label || 'Ibadah'}
        </h1>

        <button
          type="button"
          onClick={() => setShowSwitcher(true)}
          aria-label="Tukar alat Ibadah lain"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
          style={{
            background: 'var(--qp-gold-bg)',
            color: 'var(--qp-gold)',
            border: '1px solid var(--qp-gold-border)',
          }}
        >
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Alat</span>
        </button>
      </div>

      {/* Desktop Sub-Tab Bar (>= lg) with Hub Back Button */}
      <div className="hidden lg:block px-6 pt-3 pb-2 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onViewChange('hub')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold qp-touch"
              style={{
                background: 'var(--qp-surface)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Pusat Ibadah</span>
            </button>
            <h2 className="text-lg font-bold" style={{ color: 'var(--qp-ink)' }}>
              {toolMeta?.label || 'Ibadah'}
            </h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            {toolMeta ? `Kategori: ${IBADAH_HUB_GROUPS.find((g) => g.id === toolMeta.groupId)?.title || ''}` : ''}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Bahagian Ibadah"
          className="flex gap-1.5 overflow-x-auto pb-1"
          style={{ scrollbarWidth: 'none' }}
        >
          {SUB_TABS.map((tab) => {
            const isActive = activeView === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className="flex min-h-[40px] flex-shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all whitespace-nowrap qp-touch"
                style={{
                  background: isActive ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                  color: isActive ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${isActive ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
                onClick={() => onViewChange(tab.key)}
              >
                {tab.icon} {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Mobile Quick Tool Switcher Sheet */}
      <MobileBottomSheet
        open={showSwitcher}
        onClose={() => setShowSwitcher(false)}
        title="Tukar Alat Ibadah"
        subtitle="Pilih daripada 12 alat ibadah Malaysia"
        icon={<LayoutGrid className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />}
      >
        <div className="space-y-4">
          {IBADAH_HUB_GROUPS.map((group) => (
            <div key={group.id} className="space-y-2">
              <div className="text-xs font-bold" style={{ color: 'var(--qp-ink-secondary)' }}>
                {group.title}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const active = activeView === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        onViewChange(item.key)
                        setShowSwitcher(false)
                      }}
                      className="min-h-[46px] rounded-xl px-3 text-left text-xs font-semibold flex items-center justify-between gap-2 qp-touch"
                      style={{
                        background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                        color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                        border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                      }}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        {renderQpIbadahIcon(item.key, { size: 16, className: 'h-4 w-4 shrink-0' })}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {active && <span className="text-[10px] font-bold shrink-0">Aktif</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </MobileBottomSheet>
    </div>
  )
}
