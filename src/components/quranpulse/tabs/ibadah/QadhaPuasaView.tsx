'use client'

import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  CalendarCheck,
  Plus,
  Minus,
  CheckCircle2,
  Heart,
  Calculator,
  Sparkles,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { getLocalDateKey } from './qibla-utils'

export function QadhaPuasaView() {
  const {
    qadaFastingOwed,
    qadaFastingDone,
    setQadaFasting,
    qadhaLogDates,
    toggleQadhaLogDate,
    menstruationPause,
    setMenstruationPause,
    setIbadahView,
    addXp,
  } = useQuranPulseStore(
    useShallow((s) => ({
      qadaFastingOwed: s.qadaFastingOwed,
      qadaFastingDone: s.qadaFastingDone,
      setQadaFasting: s.setQadaFasting,
      qadhaLogDates: s.qadhaLogDates,
      toggleQadhaLogDate: s.toggleQadhaLogDate,
      menstruationPause: s.menstruationPause,
      setMenstruationPause: s.setMenstruationPause,
      setIbadahView: s.setIbadahView,
      addXp: s.addXp,
    }))
  )

  const todayKey = useMemo(() => getLocalDateKey(new Date()), [])
  const loggedToday = qadhaLogDates.includes(todayKey)
  const remaining = Math.max(0, qadaFastingOwed - qadaFastingDone)
  const pct =
    qadaFastingOwed > 0
      ? Math.min(100, Math.round((qadaFastingDone / qadaFastingOwed) * 100))
      : 100

  const handleToggleToday = () => {
    toggleQadhaLogDate(todayKey)
    if (!loggedToday) {
      addXp(25)
    }
  }

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 md:px-6 pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        {/* Hero Summary */}
        <section
          aria-label="Penjejak Qadha Puasa Ramadan"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-4"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Penjejak Qadha Puasa Ramadan &amp; Mod Rehat Muslimah</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                Rekod Hari Ganti Puasa Dengan Tenang
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Semua rekod Qadha Puasa &amp; Mod Rehat (uzur syarie) disimpan peribadi dalam peranti anda sahaja (PDPA 2024).
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleToday}
              aria-pressed={loggedToday}
              className="min-h-[46px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
              style={{
                background: loggedToday ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-solid)',
                color: loggedToday ? 'var(--qp-emerald)' : 'var(--qp-gold-ink)',
                border: `1px solid ${loggedToday ? 'var(--qp-emerald-border)' : 'var(--qp-gold-solid)'}`,
              }}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{loggedToday ? 'Selesai Qadha Hari Ini' : 'Rekod Qadha Hari Ini (+1)'}</span>
            </button>
          </div>

          {/* 3 Tabular Metrics */}
          <div
            className="grid grid-cols-3 gap-3 pt-3"
            style={{ borderTop: '1px solid var(--qp-border)' }}
          >
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                {qadaFastingOwed}
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Jumlah Perlu Ganti
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                {qadaFastingDone}
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Telah Diganti
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {remaining}
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Baki Hari
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-1.5">
            <div
              className="h-2.5 rounded-full overflow-hidden"
              style={{ background: 'var(--qp-surface-elevated)' }}
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kemajuan qadha puasa"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, pct)}%`,
                  background: remaining === 0 ? 'var(--qp-emerald)' : 'var(--qp-gold-solid)',
                }}
              />
            </div>
            <div className="flex justify-between text-xs tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
              <span>{remaining === 0 && qadaFastingOwed > 0 ? 'Alhamdulillah, semua qadha selesai!' : `Kemajuan: ${pct}%`}</span>
              <span>Tarikh MYT: {todayKey}</span>
            </div>
          </div>
        </section>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Manual Stepper */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-4">
            <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
              Laras Bilangan Hari Qadha
            </h4>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Jumlah Hari Perlu Qadha
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Hari ditinggalkan pada Ramadan lalu
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Kurangkan jumlah hari qadha"
                    onClick={() => setQadaFasting(Math.max(0, qadaFastingOwed - 1), qadaFastingDone)}
                    className="h-11 w-11 rounded-xl flex items-center justify-center qp-touch"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="w-8 text-center text-base font-bold tabular-nums">{qadaFastingOwed}</span>
                  <button
                    type="button"
                    aria-label="Tambahkan jumlah hari qadha"
                    onClick={() => setQadaFasting(qadaFastingOwed + 1, qadaFastingDone)}
                    className="h-11 w-11 rounded-xl flex items-center justify-center qp-touch"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-3"
                style={{ borderTop: '1px solid var(--qp-border)' }}
              >
                <div>
                  <div className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    Hari Selesai Diganti
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Kemas kini secara manual atau rekod harian
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Kurangkan hari selesai diganti"
                    onClick={() => setQadaFasting(qadaFastingOwed, Math.max(0, qadaFastingDone - 1))}
                    className="h-11 w-11 rounded-xl flex items-center justify-center qp-touch"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="w-8 text-center text-base font-bold tabular-nums">{qadaFastingDone}</span>
                  <button
                    type="button"
                    aria-label="Tambahkan hari selesai diganti"
                    onClick={() => {
                      setQadaFasting(qadaFastingOwed, qadaFastingDone + 1)
                      addXp(15)
                    }}
                    className="h-11 w-11 rounded-xl flex items-center justify-center qp-touch"
                    style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Mod Rehat Muslimah Toggle */}
            <div
              className="rounded-xl p-3.5 flex items-center justify-between gap-3"
              style={{ background: 'var(--qp-rose-bg)', border: '1px solid var(--qp-rose-border)' }}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--qp-rose)' }}>
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mod Rehat (Uzur Syarie)</span>
                </div>
                <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--qp-ink-secondary)' }}>
                  Lindungi streak harian anda semasa tempoh keuzuran.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={menstruationPause}
                onClick={() => setMenstruationPause(!menstruationPause)}
                className="min-h-[42px] px-3 rounded-xl text-xs font-bold shrink-0 qp-touch"
                style={{
                  background: menstruationPause ? 'var(--qp-rose)' : 'var(--qp-surface)',
                  color: menstruationPause ? '#1a0b10' : 'var(--qp-ink)',
                  border: '1px solid var(--qp-rose-border)',
                }}
              >
                {menstruationPause ? 'Aktif' : 'Tutup'}
              </button>
            </div>
          </section>

          {/* Lafaz Niat Qadha + Fidyah Deep-link */}
          <section className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Lafaz Niat Puasa Qadha Ramadan (Mazhab Al-Syafi&apos;i)</span>
              </div>
              <p
                className="text-right font-arabic text-xl sm:text-2xl leading-[2.1]"
                style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                lang="ar"
              >
                نَوَيْتُ صَوْمَ غَدٍ عَنْ قَضَاءِ فَرْضِ شَهْرِ رَمَضَانَ لِلَّهِ تَعَالَى
              </p>
              <p className="text-xs italic" style={{ color: 'var(--qp-accent)' }}>
                Nawaitu sauma ghadin &apos;an qadha&apos;i fardhi syahri Ramadhana lillahi ta&apos;ala.
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                &ldquo;Sahaja aku berpuasa esok hari bagi menggantikan fardu bulan Ramadan kerana Allah Taala.&rdquo;
                (Wajib berniat pada waktu malam sebelum terbit fajar Subuh).
              </p>
            </div>

            <div className="pt-3 space-y-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
              <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Terlewat qadha sehingga melangkau Ramadan seterusnya? Kira kadar fidyah rasmi MAIWP/Selangor:
              </p>
              <button
                type="button"
                onClick={() => setIbadahView('wakaf')}
                className="w-full min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                <span>Buka Kalkulator Fidyah Malaysia</span>
              </button>
            </div>
          </section>
        </div>

        {/* Recorded Dates */}
        {qadhaLogDates.length > 0 && (
          <section className="qp-card rounded-2xl p-4 space-y-2.5">
            <h4 className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
              Tarikh Puasa Qadha Direkodkan ({qadhaLogDates.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {qadhaLogDates.slice(0, 14).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleQadhaLogDate(d)}
                  title="Ketik untuk padam tarikh ini"
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold tabular-nums qp-touch"
                  style={{
                    background: 'var(--qp-emerald-bg)',
                    color: 'var(--qp-emerald)',
                    border: '1px solid var(--qp-emerald-border)',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
