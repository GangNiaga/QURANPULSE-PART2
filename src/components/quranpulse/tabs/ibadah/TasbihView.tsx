'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Check, RotateCcw, Volume2, VolumeX, Vibrate, VibrateOff, History, SlidersHorizontal, Bell, BellOff } from 'lucide-react'
import { DHIKR_CATEGORIES } from './types'
import { useTasbih } from './useTasbih'
import { IslamicGeometricPattern } from '@/components/quranpulse/BrandMotifs'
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

  const currentDhikr = dhikrList[selectedDhikr]
  const milestoneAnnouncement = getTasbihMilestoneAnnouncement(tasbihCount, tasbihTarget)

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto flex flex-col items-center px-4 pb-8 space-y-4 max-w-2xl mx-auto w-full"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Screen-reader milestone announcements (33/66/99/target) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {milestoneAnnouncement ?? ''}
      </div>

      {/* Category Selector */}
      <div className="w-full overflow-x-auto flex gap-2 pb-1" style={{ scrollbarWidth: 'none' }}>
        {DHIKR_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              className="flex-shrink-0 min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition-all qp-touch"
              style={{
                background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
              }}
              onClick={() => handleCategoryChange(cat.id)}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          )
        })}
      </div>

      {/* Dhikr Quick Selector Strip */}
      <div className="w-full overflow-x-auto flex gap-2 pb-1" style={{ scrollbarWidth: 'none' }}>
        {dhikrList.map((dhikr, i) => {
          const active = selectedDhikr === i
          return (
            <button
              key={`${activeCategory}-${i}`}
              type="button"
              className="flex-shrink-0 px-3.5 py-2 rounded-2xl text-center transition-all qp-touch"
              style={{
                background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                border: `1px solid ${active ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                minWidth: '116px',
              }}
              onClick={() => handleDhikrChange(i)}
            >
              <div
                className="text-lg font-arabic leading-relaxed"
                style={{ color: active ? 'var(--qp-gold)' : 'var(--qp-ink)', direction: 'rtl' }}
                lang="ar"
              >
                {dhikr.arabic}
              </div>
              <div
                className="text-[11px] font-semibold mt-0.5 truncate"
                style={{ color: active ? 'var(--qp-ink)' : 'var(--qp-ink-muted)' }}
              >
                {dhikr.malay}
              </div>
            </button>
          )
        })}
      </div>

      {/* Qaasid-Inspired Deep Pine-Teal Tasbih Stage + Giant Warm-Sand Bottom Tap Dome */}
      <section
        aria-label="Kaunter Tasbih Digital"
        className="relative w-full overflow-hidden rounded-3xl flex flex-col justify-between shadow-lg"
        style={{
          background: 'linear-gradient(165deg, #123632 0%, #0A1F1D 62%, #081816 100%)',
          border: '1px solid rgba(226, 179, 78, 0.34)',
          minHeight: '440px',
        }}
      >
        <IslamicGeometricPattern variant="star" color="#E2B34E" opacity={0.07} />

        {/* Stage Top: Target Selector + Reset + Unboxed Stats */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-5 pt-4">
          <div className="flex items-center gap-2 text-xs font-medium tabular-nums" style={{ color: '#A3C4BC' }}>
            <span>Hari Ini <strong style={{ color: '#ECC46C' }}>{todayTotal}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Jumlah <strong style={{ color: '#F7F1E3' }}>{tasbihTotal}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Sesi <strong style={{ color: '#6CD6C8' }}>{todaySessions.length}</strong></span>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Sasaran kiraan tasbih"
              className="min-h-[44px] px-2.5 rounded-xl text-xs font-bold"
              style={{
                background: 'rgba(247, 241, 227, 0.08)',
                border: '1px solid rgba(163, 214, 204, 0.24)',
                color: '#F7F1E3',
              }}
              value={tasbihTarget}
              onChange={(e) => setTasbihTarget(Number(e.target.value))}
            >
              <option value={1} className="text-black">1x</option>
              <option value={3} className="text-black">3x</option>
              <option value={33} className="text-black">33x</option>
              <option value={99} className="text-black">99x</option>
              <option value={100} className="text-black">100x</option>
              <option value={500} className="text-black">500x</option>
              <option value={1000} className="text-black">1000x</option>
            </select>
            <button
              type="button"
              onClick={resetTasbih}
              aria-label="Set semula kiraan tasbih"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center qp-touch"
              style={{
                background: 'rgba(226, 179, 78, 0.14)',
                color: '#ECC46C',
                border: '1px solid rgba(226, 179, 78, 0.3)',
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Center: Active Dhikr + Monumental Editorial Numeral */}
        <div className="relative z-10 px-6 pt-5 pb-4 text-center space-y-3">
          <div>
            <p
              className="text-2xl sm:text-3xl font-arabic leading-relaxed"
              style={{ color: '#ECC46C', direction: 'rtl' }}
              lang="ar"
            >
              {currentDhikr?.arabic}
            </p>
            <p className="text-xs sm:text-sm mt-1" style={{ color: '#C9DFD9' }}>
              {currentDhikr?.meaning}
            </p>
          </div>

          {/* Monumental Editorial Count (Qaasid 17 / 33 signature) */}
          <div className="flex items-baseline justify-center gap-2 pt-1">
            {isComplete ? (
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-2.5"
              >
                <span
                  className="h-12 w-12 rounded-full flex items-center justify-center"
                  style={{ background: '#E2B34E', color: '#0A1F1D' }}
                >
                  <Check className="h-7 w-7" aria-hidden="true" />
                </span>
                <span className="font-display text-5xl sm:text-6xl font-bold tabular-nums" style={{ color: '#ECC46C' }}>
                  {tasbihCount}
                </span>
              </motion.div>
            ) : (
              <motion.span
                key={tasbihCount}
                data-testid="tasbih-count-value"
                initial={{ scale: 1.12, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.14 }}
                className="font-display text-7xl sm:text-8xl font-bold tabular-nums leading-none tracking-tight"
                style={{ color: '#F7F1E3' }}
              >
                {tasbihCount}
              </motion.span>
            )}
            <span className="font-display text-2xl sm:text-3xl font-semibold tabular-nums" style={{ color: '#87ABA2' }}>
              / {tasbihTarget}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="max-w-xs mx-auto pt-1">
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ background: 'rgba(247, 241, 227, 0.12)' }}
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
                  background: isComplete ? '#38B88A' : 'linear-gradient(90deg, #E2B34E 0%, #F26430 100%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom: Giant Tactile Warm-Sand Semi-Circular Tap Dome (Thumb-First Eyes-Free Zikir) */}
        <div className="relative z-10 px-4 sm:px-8 pt-2">
          <motion.button
            type="button"
            data-testid="tasbih-tap-dome"
            onClick={handleTap}
            whileTap={{ scale: 0.985 }}
            aria-label={`Ketik untuk zikir (${tasbihCount} daripada ${tasbihTarget})`}
            className="relative w-full min-h-[164px] sm:min-h-[184px] rounded-t-[170px] flex flex-col items-center justify-center gap-2 pt-5 pb-4 transition-colors select-none cursor-pointer"
            style={{
              background: isComplete
                ? 'linear-gradient(180deg, #F4D582 0%, #E2B34E 100%)'
                : 'linear-gradient(180deg, #FAF3E6 0%, #EFE0C4 100%)',
              color: '#0A1F1D',
              borderTop: '4px solid #F26430',
              boxShadow: '0 -12px 32px rgba(0, 0, 0, 0.28)',
            }}
          >
            {/* Subtle concentric decorative dome rings */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-4 h-24 w-48 rounded-t-full border"
              style={{ borderColor: 'rgba(10, 31, 29, 0.12)' }}
            />
            <span
              className="h-12 w-12 rounded-full flex items-center justify-center font-display text-lg font-bold"
              style={{ background: '#0A1F1D', color: '#F5E9D3' }}
              aria-hidden="true"
            >
              {isComplete ? '✓' : '+1'}
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight" style={{ color: '#0A1F1D' }}>
              {isComplete ? 'Alhamdulillah · Selesai' : 'Ketik Untuk Berzikir'}
            </span>
            <span className="text-xs font-medium" style={{ color: '#31524C' }}>
              {isComplete ? 'Ketik lagi untuk teruskan pusingan baharu' : 'Zon sentuhan luas · Mesra mata tertutup'}
            </span>
          </motion.button>
        </div>
      </section>

      {/* Tactile Utility Controls Bar */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: tasbihVibration ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
            color: tasbihVibration ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
            border: `1px solid ${tasbihVibration ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setTasbihVibration(!tasbihVibration)}
        >
          {tasbihVibration ? <Vibrate className="h-4 w-4" aria-hidden="true" /> : <VibrateOff className="h-4 w-4" aria-hidden="true" />}
          <span>{tasbihVibration ? 'Getar Aktif' : 'Senyap'}</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: tasbihSound ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
            color: tasbihSound ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
            border: `1px solid ${tasbihSound ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setTasbihSound(!tasbihSound)}
        >
          {tasbihSound ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          <span>{tasbihSound ? 'Bunyi Aktif' : 'Bisu'}</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: adhanEnabled ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
            color: adhanEnabled ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
            border: `1px solid ${adhanEnabled ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
          }}
          onClick={() => setAdhanEnabled(!adhanEnabled)}
        >
          {adhanEnabled ? <Bell className="h-4 w-4" aria-hidden="true" /> : <BellOff className="h-4 w-4" aria-hidden="true" />}
          <span>{adhanEnabled ? 'Azan Hidup' : 'Azan Mati'}</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: showSettings ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
            color: showSettings ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
            border: '1px solid var(--qp-border)',
          }}
          onClick={() => setShowSettings(!showSettings)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Corak Getar</span>
        </button>

        <button
          type="button"
          className="min-h-[44px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
          style={{
            background: showHistory ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
            color: showHistory ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
            border: '1px solid var(--qp-border)',
          }}
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="h-4 w-4" aria-hidden="true" />
          <span>Sejarah</span>
        </button>
      </div>

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            className="w-full qp-card rounded-2xl p-4"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="text-xs font-bold mb-2.5" style={{ color: 'var(--qp-gold)' }}>
              Corak Getaran Haptik
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['short', 'medium', 'long'] as const).map((pattern) => {
                const active = tasbihVibrationPattern === pattern
                return (
                  <button
                    key={pattern}
                    type="button"
                    className="min-h-[40px] rounded-xl text-xs font-semibold qp-touch"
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Panel */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            className="w-full qp-card rounded-2xl p-4 max-h-56 overflow-y-auto qp-scroll"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="text-xs font-bold mb-2.5" style={{ color: 'var(--qp-gold)' }}>
              Sejarah Tasbih Hari Ini
            </div>
            {todaySessions.length === 0 ? (
              <div className="text-xs text-center py-4" style={{ color: 'var(--qp-ink-muted)' }}>
                Tiada sesi tasbih direkodkan hari ini.
              </div>
            ) : (
              <div className="space-y-1.5">
                {todaySessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between py-2 px-3 rounded-xl"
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
          </motion.div>
        )}
      </AnimatePresence>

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
                background: '#0A1F1D',
                border: '1px solid rgba(226, 179, 78, 0.5)',
                color: '#F7F1E3',
              }}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
            >
              <div className="font-display text-2xl font-bold" style={{ color: '#ECC46C' }}>
                Alhamdulillah!
              </div>
              <div className="text-xs mt-1" style={{ color: '#D5E4DF' }}>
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
