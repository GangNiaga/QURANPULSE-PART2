'use client'

import { motion } from 'framer-motion'
import { Navigation, Shield } from 'lucide-react'
import { BESPOKE_3D_ASSETS } from '@/lib/mobile-cockpit'
import { useQibla } from './useQibla'

export function QiblaView() {
  const {
    qiblaAngle, deviceHeading, orientationSupported,
    compassRotation, effectiveAngle,
  } = useQibla()

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 pb-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex flex-col items-center text-center mb-4">
        <img
          src={BESPOKE_3D_ASSETS.qibla}
          alt="Lambang Kompas Kiblat QuranPulse"
          data-testid="qibla-3d-emblem"
          width={56}
          height={56}
          referrerPolicy="no-referrer"
          className="h-14 w-14 object-contain drop-shadow-lg mb-1.5"
        />
        <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>Arah Kiblat</h3>
        <p className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>Kaabah, Makkah Al-Mukarramah</p>
        {orientationSupported && (
          <div className="flex items-center justify-center gap-1 mt-1">
            <Navigation className="h-3 w-3" style={{ color: 'var(--qp-accent)' }} />
            <span className="text-[10px]" style={{ color: 'var(--qp-accent)' }}>Kompas Aktif</span>
          </div>
        )}
      </div>

      {/* Compass */}
      <motion.div
        className="relative h-64 w-64 rounded-full flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle, var(--qp-accent-bg) 0%, var(--qp-surface-elevated) 70%)',
          border: '2px solid var(--qp-accent-border)',
          transform: `rotate(${compassRotation}deg)`,
          transition: deviceHeading !== null ? 'transform 0.1s ease-out' : 'none',
        }}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Direction markers */}
        {[
          { label: 'U', style: { top: '8px', left: '50%', transform: 'translateX(-50%)' } },
          { label: 'T', style: { bottom: '8px', left: '50%', transform: 'translateX(-50%)' } },
          { label: 'S', style: { right: '8px', top: '50%', transform: 'translateY(-50%)' } },
          { label: 'B', style: { left: '8px', top: '50%', transform: 'translateY(-50%)' } },
        ].map(dir => (
          <div
            key={dir.label}
            className="absolute text-xs font-bold"
            style={{
              color: dir.label === 'U' ? 'var(--qp-accent)' : 'var(--qp-ink-muted)',
              ...dir.style,
            }}
          >
            {dir.label}
          </div>
        ))}

        {/* Tick marks */}
        {Array.from({ length: 36 }).map((_, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-0"
            style={{
              transform: `rotate(${i * 10}deg)`,
              transformOrigin: '0 128px',
              width: i % 9 === 0 ? '2px' : '1px',
              height: i % 9 === 0 ? '10px' : '5px',
              background: i % 9 === 0 ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)',
              marginLeft: '-0.5px',
            }}
          />
        ))}

        {/* Qibla Arrow */}
        <motion.div
          className="absolute"
          style={{ transform: `rotate(${effectiveAngle}deg)` }}
          animate={!orientationSupported ? { rotate: [effectiveAngle - 2, effectiveAngle + 2, effectiveAngle - 2] } : {}}
          transition={{ type: 'tween', duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="h-24 w-0.5 mx-auto" style={{ background: 'linear-gradient(to top, transparent, var(--qp-accent))' }} />
          <div
            className="h-3 w-3 mx-auto -mt-0.5"
            style={{
              background: 'var(--qp-gold)',
              clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
            }}
          />
        </motion.div>

        {/* Center dot */}
        <div
          className="absolute h-4 w-4 rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--qp-accent), var(--qp-accent-bg))',
            boxShadow: '0 0 10px var(--qp-accent-bg)',
          }}
        />
      </motion.div>

      {/* Degree info */}
      <div className="mt-4 text-center">
        <div className="text-2xl font-bold" style={{ color: 'var(--qp-accent)' }}>
          {qiblaAngle}°
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
          Dari utara mengikut arah jam
        </p>
        {deviceHeading !== null && (
          <p className="text-[10px] mt-1" style={{ color: 'var(--qp-accent-bg)' }}>
            Arah peranti: {Math.round(deviceHeading)}°
          </p>
        )}
      </div>

      {/* Info */}
      <div className="mt-4 rounded-xl p-3 w-full" style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
          <div>
            <div className="text-xs font-medium" style={{ color: 'var(--qp-ink)' }}>Lokasi: Kuala Lumpur</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>3.1390° N, 101.6869° E</div>
          </div>
        </div>
      </div>

      {/* Improved info card */}
      <div className="mt-3 rounded-xl p-3 w-full" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-3 w-3" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-[9px] font-semibold" style={{ color: 'var(--qp-accent)' }}>Ketepatan JAKIM</span>
        </div>
        <p className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>
          * Arah kiblat adalah anggaran berdasarkan koordinat. Untuk ketepatan, rujuk kompas kiblat di masjid. Kaedah Syafie digunakan.
        </p>
      </div>
    </motion.div>
  )
}
