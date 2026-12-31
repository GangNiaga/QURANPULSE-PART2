'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Check, RotateCcw, Volume2, VolumeX, Vibrate, VibrateOff, History, SlidersHorizontal, Bell, BellOff, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { DHIKR_CATEGORIES } from './types'
import { useTasbih } from './useTasbih'
import { IslamicGeometricPattern } from '@/components/quranpulse/BrandMotifs'
import { MobileBottomSheet } from '@/components/quranpulse/MobileBottomSheet'
import { BESPOKE_3D_ASSETS } from '@/lib/mobile-cockpit'
import { getTasbihMilestoneAnnouncement } from '@/lib/theme-a11y'

export function TasbihView() {
  const {
    tasbihCount, tasbihTarget, tasbihTotal,
    resetTasbih, setTasbihTarget,
    tasbihVibration, setTasbihVibration,
    tasbihSound, setTasbihSound,
    tasbihVibrationPattern, setTasbihVibrationPattern,
    selectedDhikr, activeCategory,
    showSettings, setShowSettings,
    showHistory, setShowHistory,
    showCelebration,
    adhanEnabled, setAdhanEnabled,
    audioRef,
    progress, isComplete,
    dhikrList,
    handleTap,
    handleCategoryChange,
    handleDhikrChange,
    todaySessions, todayTotal,
  } = useTasbih()

  const [showDhikrPicker, setShowDhikrPicker] = useState(false)
  const currentDhikr = dhikrList[selectedDhikr]
  const currentCategory = DHIKR_CATEGORIES.find((c) => c.id === activeCategory) || DHIKR_CATEGORIES[0]
  const milestoneAnnouncement = getTasbihMilestoneAnnouncement(tasbihCount, tasbihTarget)

  return (
    <motion.div
      className="flex flex-1 min-h-0 flex-col justify-between gap-2 px-3 py-2 lg:px-4 lg:py-4 max-w-2xl mx-auto w-full overflow-hidden lg:overflow-y-auto"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
    >
      {/* Screen-reader milestone announcements (33/66/99/target) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {milestoneAnnouncement ?? ''}
      </div>

      {/* Compact Top Picker Row (Replaces 2 stacked scrolling bars on mobile so Tasbih fits 100dvh!) */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setShowDhikrPicker(true)}
          aria-label="Pilih kategori dan bacaan zikir"
          className="qp-card flex-1 min-w-0 min-h-[46px] rounded-xl px-2.5 flex items-center justify-between gap-2 text-left qp-touch"
        >
          <span className="flex items-center gap-2 min-w-0">
            <img
              src={BESPOKE_3D_ASSETS.tasbih}
              alt=""
              data-testid="tasbih-3d-emblem"
              width={40}
              height={40}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 object-contain drop-shadow-sm"
            />
            <span className="min-w-0">
              <span className="block text-[10.5px] font-semibold truncate" style={{ color: 'var(--qp-gold)' }}>
                {currentCategory.name}
              </span>
              <span className="block text-xs font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
                {currentDhikr?.malay}
              </span>
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowSettings(true)}
          aria-label="Tetapan getaran dan bunyi tasbih"
          className="qp-card min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
          style={{ color: 'var(--qp-ink)' }}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowHistory(true)}
          aria-label="Sejarah tasbih hari ini"
          className="qp-card min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 qp-touch"
          style={{ color: 'var(--qp-gold)' }}
        >
          <History className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Theme-Harmonized Tasbih Stage + Giant Tactile Bottom Tap Dome */}
      <section
        aria-label="Kaunter Tasbih Digital"
        className="relative flex-1 min-h-0 w-full overflow-hidden rounded-3xl flex flex-col justify-between shadow-lg transition-colors duration-200"
        style={{
          background: 'var(--qp-tasbih-stage)',
          border: '1px solid var(--qp-border-strong)',
        }}
      >
        <IslamicGeometricPattern variant="star" color="var(--qp-gold)" opacity={0.07} />

        {/* Stage Top: Target Selector + Reset + Unboxed Stats */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-3 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums" style={{ color: 'var(--qp-tasbih-muted)' }}>
            <span>Hari Ini <strong style={{ color: 'var(--qp-tasbih-gold)' }}>{todayTotal}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Jumlah <strong style={{ color: 'var(--qp-tasbih-ink)' }}>{tasbihTotal}</strong></span>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Sasaran kiraan tasbih"
              className="min-h-[40px] px-2 rounded-xl text-xs font-bold"
              style={{
                background: 'var(--qp-tasbih-control-bg)',
                border: '1px solid var(--qp-tasbih-control-border)',
                color: 'var(--qp-tasbih-ink)',
              }}
              value={tasbihTarget}
              onChange={(e) => setTasbihTarget(Number(e.target.value))}
            >
              <option value={1} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>1x</option>
              <option value={3} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>3x</option>
              <option value={33} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>33x</option>
              <option value={99} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>99x</option>
              <option value={100} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>100x</option>
              <option value={500} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>500x</option>
              <option value={1000} style={{ background: 'var(--qp-surface-solid)', color: 'var(--qp-ink)' }}>1000x</option>
            </select>
            <button
              type="button"
              onClick={resetTasbih}
              aria-label="Set semula kiraan tasbih"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center qp-touch"
              style={{
                background: 'var(--qp-gold-bg)',
                color: 'var(--qp-tasbih-gold)',
                border: '1px solid var(--qp-gold-border)',
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Center: Active Dhikr + Monumental Editorial Numeral */}
        <div className="relative z-10 px-5 py-2 text-center space-y-2 flex flex-col justify-center">
          <div>
            <p
              className="text-2xl sm:text-3xl font-arabic leading-snug"
              style={{ color: 'var(--qp-tasbih-gold)', direction: 'rtl' }}
              lang="ar"
            >
              {currentDhikr?.arabic}
            </p>
            <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--qp-tasbih-secondary)' }}>
              {currentDhikr?.meaning}
            </p>
          </div>

          <div className="flex items-baseline justify-center gap-2">
            {isComplete ? (
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-2"
              >
                <span
                  className="h-10 w-10 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                >
                  <Check className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="font-display text-5xl sm:text-6xl font-bold tabular-nums" style={{ color: 'var(--qp-tasbih-gold)' }}>
                  {tasbihCount}
                </span>
              </motion.div>
            ) : (
              <motion.span
                key={tasbihCount}
                data-testid="tasbih-count-value"
                initial={{ scale: 1.1, opacity: 0.75 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.14 }}
                className="font-display text-6xl sm:text-7xl font-bold tabular-nums leading-none tracking-tight"
                style={{ color: 'var(--qp-tasbih-ink)' }}
              >
                {tasbihCount}
              </motion.span>
            )}
            <span className="font-display text-xl sm:text-2xl font-semibold tabular-nums" style={{ color: 'var(--qp-tasbih-muted)' }}>
              / {tasbihTarget}
            </span>
          </div>

          <div className="max-w-xs mx-auto w-full pt-0.5">
            <div
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ background: 'var(--qp-tasbih-track-bg)' }}
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kemajuan kiraan tasbih"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, progress))}%`,
                  background: isComplete ? 'var(--qp-emerald)' : 'linear-gradient(90deg, var(--qp-gold-solid) 0%, var(--qp-terracotta) 100%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom: Giant Tactile Semi-Circular Tap Dome (Thumb-First Eyes-Free Zikir) */}
        <div className="relative z-10 px-4 sm:px-8 pt-1 shrink-0">
          <motion.button
            type="button"
            data-testid="tasbih-tap-dome"
            onClick={handleTap}
            whileTap={{ scale: 0.985 }}
            aria-label={`Ketik untuk zikir (${tasbihCount} daripada ${tasbihTarget})`}
            className="relative w-full min-h-[160px] sm:min-h-[184px] rounded-t-[170px] flex flex-col items-center justify-center gap-1.5 pt-4 pb-3 transition-colors select-none cursor-pointer"
            style={{
              background: isComplete
                ? 'var(--qp-tasbih-dome-done-bg)'
                : 'var(--qp-tasbih-dome-bg)',
              color: isComplete ? 'var(--qp-gold-ink)' : 'var(--qp-tasbih-dome-ink)',
              borderTop: '4px solid var(--qp-terracotta)',
              boxShadow: '0 -10px 28px rgba(0, 0, 0, 0.14)',
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3.5 h-20 w-44 rounded-t-full border"
              style={{ borderColor: 'var(--qp-border)' }}
            />
            <span
              className="h-11 w-11 rounded-full flex items-center justify-center font-display text-base font-bold"
              style={{ background: 'var(--qp-tasbih-badge-bg)', color: 'var(--qp-tasbih-badge-ink)' }}
              aria-hidden="true"
            >
              {isComplete ? '✓' : '+1'}
            </span>
            <span
              className="font-display text-lg font-bold tracking-tight"
              style={{ color: isComplete ? 'var(--qp-gold-ink)' : 'var(--qp-tasbih-dome-ink)' }}
            >
              {isComplete ? 'Alhamdulillah · Selesai' : 'Ketik Untuk Berzikir'}
            </span>
            <span
              className="text-[11px] font-medium"
              style={{ color: isComplete ? 'var(--qp-gold-ink)' : 'var(--qp-tasbih-dome-muted)' }}
            >
              {isComplete ? 'Ketik lagi untuk pusingan baharu' : 'Zon sentuhan luas · Mesra mata tertutup'}
            </span>
          </motion.button>
        </div>
      </section>

      {/* Bottom Compact Quick Toggles (1 Row, 3 buttons) */}
      <div className="grid grid-cols-3 gap-1.5 shrink-0">
        <button
          type="button"
          className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: tasbihVibration ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
            color: tasbihVibration ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
            border: `1px solid ${tasbihVibration ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setTasbihVibration(!tasbihVibration)}
        >
          {tasbihVibration ? <Vibrate className="h-3.5 w-3.5" aria-hidden="true" /> : <VibrateOff className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{tasbihVibration ? 'Getar' : 'Senyap'}</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: tasbihSound ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
            color: tasbihSound ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
            border: `1px solid ${tasbihSound ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setTasbihSound(!tasbihSound)}
        >
          {tasbihSound ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{tasbihSound ? 'Bunyi' : 'Bisu'}</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: adhanEnabled ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
            color: adhanEnabled ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
            border: `1px solid ${adhanEnabled ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setAdhanEnabled(!adhanEnabled)}
        >
          {adhanEnabled ? <Bell className="h-3.5 w-3.5" aria-hidden="true" /> : <BellOff className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{adhanEnabled ? 'Azan' : 'Azan Off'}</span>
        </button>
      </div>

      {/* Bottom Sheet: Dhikr & Category Picker */}
      <MobileBottomSheet
        open={showDhikrPicker}
        onClose={() => setShowDhikrPicker(false)}
        title="Pilih Bacaan Zikir"
        subtitle={currentCategory.name}
        icon={
          <img
            src={BESPOKE_3D_ASSETS.tasbih}
            alt=""
            width={40}
            height={40}
            referrerPolicy="no-referrer"
            className="h-10 w-10 object-contain drop-shadow-sm"
          />
        }
      >
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {DHIKR_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className="flex-shrink-0 min-h-[42px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                }}
              >
                {cat.icon}
                <span>{cat.name}</span>
              </button>
            )
          })}
        </div>

        <div className="space-y-2">
          {dhikrList.map((dhikr, i) => {
            const active = selectedDhikr === i
            return (
              <button
                key={`${activeCategory}-${i}`}
                type="button"
                onClick={() => {
                  handleDhikrChange(i)
                  setShowDhikrPicker(false)
                }}
                className="w-full rounded-2xl p-3.5 text-left flex items-center justify-between gap-3 qp-touch"
                style={{
                  background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface-elevated)',
                  border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    {dhikr.malay} ({dhikr.target}x)
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                    {dhikr.meaning}
                  </div>
                </div>
                <div className="font-arabic text-xl shrink-0" style={{ color: 'var(--qp-gold)', direction: 'rtl' }} lang="ar">
                  {dhikr.arabic}
                </div>
              </button>
            )
          })}
        </div>
      </MobileBottomSheet>

      {/* Bottom Sheet: Haptic Settings */}
      <MobileBottomSheet
        open={showSettings}
        onClose={() => setShowSettings(false)}
        title="Corak Getaran Haptik"
        subtitle="Laraskan maklum balas sentuhan tasbih"
      >
        <div className="grid grid-cols-3 gap-2">
          {(['short', 'medium', 'long'] as const).map((pattern) => {
            const active = tasbihVibrationPattern === pattern
            return (
              <button
                key={pattern}
                type="button"
                className="min-h-[46px] rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                }}
                onClick={() => setTasbihVibrationPattern(pattern)}
              >
                {pattern === 'short' ? 'Singkat' : pattern === 'medium' ? 'Sederhana' : 'Panjang'}
              </button>
            )
          })}
        </div>
      </MobileBottomSheet>

      {/* Bottom Sheet: Today's Tasbih History */}
      <MobileBottomSheet
        open={showHistory}
        onClose={() => setShowHistory(false)}
        title="Sejarah Tasbih Hari Ini"
        subtitle={`${todaySessions.length} sesi · ${todayTotal} jumlah kiraan`}
      >
        {todaySessions.length === 0 ? (
          <div className="text-xs text-center py-6" style={{ color: 'var(--qp-ink-muted)' }}>
            Tiada sesi tasbih direkodkan hari ini.
          </div>
        ) : (
          <div className="space-y-1.5">
            {todaySessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between py-2.5 px-3 rounded-xl"
                style={{ background: 'var(--qp-surface-elevated)' }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>
                    {session.dhikr || 'Tasbih'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    {new Date(session.timestamp).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                  {session.count}/{session.target}
                </div>
              </div>
            ))}
          </div>
        )}
      </MobileBottomSheet>

      {/* Completion Celebration */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="rounded-3xl px-8 py-6 text-center shadow-2xl"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
              }}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
            >
              <img
                src={BESPOKE_3D_ASSETS.tasbih}
                alt=""
                width={56}
                height={56}
                referrerPolicy="no-referrer"
                className="h-14 w-14 mx-auto mb-2 object-contain drop-shadow-md"
              />
              <div className="font-display text-2xl font-bold" style={{ color: 'var(--qp-gold)' }}>
                Alhamdulillah!
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                Sasaran tasbih selesai · +25 XP
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <audio ref={audioRef} />
    </motion.div>
  )
}
