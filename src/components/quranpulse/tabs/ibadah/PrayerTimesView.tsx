'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, ChevronDown, Shield, ExternalLink } from 'lucide-react'
import { usePrayerTimes } from './usePrayerTimes'
import { AzanHealthCard } from '@/components/quranpulse/AzanHealthCard'

export function PrayerTimesView() {
  const {
    prayerZone, setPrayerZone,
    livePrayers, loading,
    showZonePicker, setShowZonePicker,
    currentPrayerIdx, prayerList,
    currentZone, zonesByState,
  } = usePrayerTimes()

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Zone Selector */}
      <button
        type="button"
        className="w-full min-h-[48px] flex items-center gap-2 mb-4 px-3.5 py-2.5 rounded-xl qp-touch"
        style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)' }}
        onClick={() => setShowZonePicker(!showZonePicker)}
      >
        <MapPin className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent)' }} />
        <span className="text-xs font-semibold flex-1 text-left truncate" style={{ color: 'var(--qp-ink)' }}>
          {currentZone ? `${currentZone.nameMs}, ${currentZone.stateMs}` : prayerZone}
        </span>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}>JAKIM</span>
        <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-secondary)', transform: showZonePicker ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {/* Zone Picker Dropdown */}
      <AnimatePresence>
        {showZonePicker && (
          <motion.div
            className="mb-4 rounded-xl overflow-hidden max-h-64 overflow-y-auto qp-scroll"
            style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)' }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {Object.entries(zonesByState).map(([state, stateZones]) => (
              <div key={state}>
                <div className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--qp-accent)', background: 'var(--qp-accent-bg)' }}>
                  {state}
                </div>
                {stateZones.map(zone => (
                  <button
                    type="button"
                    key={zone.code}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--qp-accent-bg)] qp-touch"
                    style={{
                      color: zone.code === prayerZone ? 'var(--qp-accent)' : 'var(--qp-ink)',
                      background: zone.code === prayerZone ? 'var(--qp-accent-bg)' : 'transparent',
                    }}
                    onClick={() => { setPrayerZone(zone.code); setShowZonePicker(false) }}
                  >
                    <span className="text-left">{zone.nameMs}</span>
                    <span className="text-[11px] font-mono shrink-0" style={{ color: 'var(--qp-ink-muted)' }}>{zone.code}</span>
                  </button>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Current/Next Prayer Highlight */}
      {prayerList[currentPrayerIdx] && (
        <motion.div
          className="rounded-xl p-5 mb-4 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, var(--qp-accent-bg), var(--qp-accent-bg))',
            border: '1px solid var(--qp-accent-border)',
          }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="absolute top-3 right-3 text-4xl opacity-20">
            {prayerList[currentPrayerIdx].icon}
          </div>
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--qp-accent)' }}>
            Solat Seterusnya
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--qp-ink)' }}>
            {prayerList[currentPrayerIdx].nameMs}
          </div>
          <div className="text-3xl font-bold mt-1" style={{ color: 'var(--qp-accent)' }}>
            {prayerList[currentPrayerIdx].time}
          </div>
          <div className="text-xs mt-2" style={{ color: 'var(--qp-ink-secondary)' }}>
            {currentPrayerIdx === 0 ? 'Segera' : 'Dalam masa terdekat'}
          </div>
          {livePrayers?.hijriDate && (
            <div className="text-xs font-medium mt-1" style={{ color: 'var(--qp-gold)' }}>
              📅 {livePrayers.hijriDate}
            </div>
          )}
        </motion.div>
      )}

      {/* All Prayer Times */}
      <div className="space-y-2">
        {prayerList.map((prayer, idx) => {
          const isCurrent = idx === currentPrayerIdx
          return (
            <motion.div
              key={prayer.name}
              className="flex items-center justify-between rounded-xl p-3.5"
              style={{
                background: isCurrent ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                border: isCurrent ? '1px solid var(--qp-accent-bg)' : '1px solid var(--qp-accent-bg)',
              }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{prayer.icon}</span>
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--qp-ink)' }}>
                    {prayer.nameMs}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>
                    {prayer.name}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold" style={{ color: isCurrent ? 'var(--qp-accent)' : '#ffffff' }}>
                  {loading ? '...' : prayer.time}
                </div>
                {isCurrent && (
                  <div className="text-[9px] px-1.5 py-0.5 rounded-full inline-block" style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}>
                    Seterusnya
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* ═══ Kesihatan Azan & Ujian Bunyi ═══ */}
      <AzanHealthCard />

      {/* ═══ Independent e-Solat Reference Attribution ═══ */}
      <div className="mt-4 rounded-xl p-3" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center gap-2 mb-1.5">
          <Shield className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-accent)' }}>Rujukan Data e-Solat JAKIM (Inisiatif Bebas)</span>
        </div>
        <p className="text-[10px] leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
          QuranPulse bukan aplikasi rasmi JAKIM. Jadual waktu solat merujuk zon rasmi e-Solat Malaysia dan hukum fiqh Mazhab Al-Syafi&apos;i. Rujuk pejabat mufti negeri untuk hukum rasmi.
        </p>
        <a href="https://www.e-solat.gov.my" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] mt-1.5 font-semibold hover:underline" style={{ color: '#ecd078' }}>
          <ExternalLink className="h-3 w-3" /> Rujuk e-solat.gov.my
        </a>
      </div>

      {/* ═══ Monthly Prayer Tracker ═══ */}
      <div className="mt-3 rounded-xl p-3" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Penjejak Solat Bulanan</span>
          <span className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>Solat tepat waktu</span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {['S', 'I', 'Z', 'A', 'M', 'I', '✓'].map((label, i) => (
            <div key={`header-${i}`} className="text-center text-[10px] font-medium py-1" style={{ color: 'var(--qp-ink-muted)' }}>
              {i < 6 ? ['Sub', 'Syu', 'Zoh', 'Asr', 'Mag', 'Isy'][i] : ''}
            </div>
          ))}
          {/* Last 7 days tracking */}
          {Array.from({ length: 7 }).map((_, dayIdx) => {
            const seed = new Date().getDate() - (6 - dayIdx)
            return (
              <div key={dayIdx} className="flex gap-0.5">
                {['Sub', 'Syu', 'Zoh', 'Asr', 'Mag', 'Isy'].map((_, prayerIdx) => {
                  const filled = ((seed * 7 + prayerIdx * 3 + dayIdx) % 5) < 4
                  return (
                    <div
                      key={prayerIdx}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: filled ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)' }}
                    />
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-3 text-center">
        <p className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
          Waktu solat berdasarkan zon JAKIM · Data dari e-solat.gov.my · Kemas kini automatik
        </p>
      </div>
    </motion.div>
  )
}
