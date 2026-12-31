'use client'

import { useState, useCallback, useSyncExternalStore } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Bell,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { BESPOKE_3D_ASSETS } from '@/lib/mobile-cockpit'

type NotificationPermState = 'default' | 'granted' | 'denied' | 'unsupported'

const emptySubscribe = () => () => {}

function getBrowserNotificationPermission(): NotificationPermState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  return Notification.permission
}

function getServerNotificationPermission(): NotificationPermState {
  return 'default'
}

export function AzanHealthCard() {
  const { azanEnabled, setAzanEnabled, azanStyle, setAzanStyle } = useQuranPulseStore(
    useShallow((s) => ({
      azanEnabled: s.azanEnabled,
      setAzanEnabled: s.setAzanEnabled,
      azanStyle: s.azanStyle,
      setAzanStyle: s.setAzanStyle,
    }))
  )

  const initialPermission = useSyncExternalStore(
    emptySubscribe,
    getBrowserNotificationPermission,
    getServerNotificationPermission
  )
  const [overridePermission, setOverridePermission] = useState<NotificationPermState | null>(null)
  const permission = overridePermission ?? initialPermission
  const [testingSound, setTestingSound] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatusMessage('Pelayar ini tidak menyokong notifikasi sistem. Gunakan paparan web terbuka.')
      return
    }
    try {
      const result = await Notification.requestPermission()
      setOverridePermission(result)
      if (result === 'granted') {
        setAzanEnabled(true)
        setStatusMessage('Notifikasi waktu solat dibenarkan!')
      } else {
        setStatusMessage('Izin notifikasi belum diaktifkan. Anda boleh ubah di tetapan pelayar.')
      }
    } catch {
      setStatusMessage('Tidak dapat meminta izin notifikasi buat masa ini.')
    }
  }

  // Synthesize a gentle, respectful 3-note Takbir/Chime audio test via Web Audio API (100% offline)
  const handleTestAzanAudio = useCallback(() => {
    if (testingSound || typeof window === 'undefined') return
    setTestingSound(true)
    setStatusMessage('Memainkan ujian nada peringatan Azan Ringkas...')
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) {
        setStatusMessage('Audio pelayar tidak tersedia.')
        setTestingSound(false)
        return
      }
      const ctx = new AudioCtx()
      const notes = azanStyle === 'ringkas' ? [440, 523.25, 659.25] : [392, 440, 523.25, 587.33, 659.25]
      const now = ctx.currentTime

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + idx * 0.24)
        gain.gain.setValueAtTime(0.001, now + idx * 0.24)
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.24 + 0.04)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.24 + 0.35)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + idx * 0.24)
        osc.stop(now + idx * 0.24 + 0.38)
      })

      setTimeout(() => {
        void ctx.close().catch(() => undefined)
        setTestingSound(false)
        setStatusMessage('Ujian bunyi berjaya! Pembesar suara peranti anda sedia menerima peringatan solat.')
      }, notes.length * 240 + 420)
    } catch {
      setTestingSound(false)
      setStatusMessage('Gagal memainkan bunyi ujian. Semak tahap kelantangan peranti.')
    }
  }, [testingSound, azanStyle])

  const isHealthy = permission === 'granted' && azanEnabled

  return (
    <section
      aria-label="Kesihatan Azan dan Notifikasi Solat"
      className="mt-4 qp-card rounded-2xl p-4 space-y-3"
      style={{ borderColor: isHealthy ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <img
            src={BESPOKE_3D_ASSETS.azan}
            alt="Lambang Loceng Azan QuranPulse"
            data-testid="azan-3d-emblem"
            width={48}
            height={48}
            referrerPolicy="no-referrer"
            className="h-12 w-12 shrink-0 object-contain drop-shadow-md"
          />
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: isHealthy ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}>
              {isHealthy ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>Kesihatan Azan &amp; Peringatan Waktu Solat</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
              {permission === 'granted'
                ? 'Notifikasi pelayar aktif. Uji bunyi peringatan untuk memastikan kelantangan peranti jelas.'
                : permission === 'denied'
                  ? 'Notifikasi disekat oleh pelayar. Aktifkan semula di Tetapan Tapak untuk menerima azan tepat waktu.'
                  : 'Aktifkan notifikasi dan uji nada Azan Ringkas supaya peringatan solat tidak terlepas.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={azanEnabled}
          onClick={() => setAzanEnabled(!azanEnabled)}
          className="min-h-[40px] px-3 rounded-xl text-xs font-bold shrink-0 qp-touch"
          style={{
            background: azanEnabled ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
            color: azanEnabled ? 'var(--qp-emerald)' : 'var(--qp-ink-muted)',
            border: `1px solid ${azanEnabled ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
          }}
        >
          {azanEnabled ? 'Azan Aktif' : 'Azan Senyap'}
        </button>
      </div>

      {/* Style + Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Pilih gaya nada azan">
          {(
            [
              { id: 'ringkas', label: 'Azan Ringkas' },
              { id: 'penuh', label: 'Nada Penuh' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              aria-pressed={azanStyle === st.id}
              onClick={() => setAzanStyle(st.id)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold qp-touch"
              style={{
                background: azanStyle === st.id ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                color: azanStyle === st.id ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${azanStyle === st.id ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
              }}
            >
              {st.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleTestAzanAudio}
          disabled={testingSound}
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
          style={{
            background: 'var(--qp-accent-bg)',
            color: 'var(--qp-accent)',
            border: '1px solid var(--qp-accent-border)',
          }}
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>{testingSound ? 'Memainkan...' : 'Uji Bunyi Azan'}</span>
        </button>

        {permission !== 'granted' && permission !== 'unsupported' && (
          <button
            type="button"
            onClick={() => void handleRequestPermission()}
            className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
            style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Benarkan Notifikasi</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--qp-emerald)' }}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
    </section>
  )
}
