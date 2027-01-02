'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, ArrowLeftRight } from 'lucide-react'
import type { IslamicCalendarEntry, HijriDate } from './types'
import { jakimService } from '@/lib/jakim-service'

export function KalendarView() {
  const [hijriDate] = useState<HijriDate | null>(() => jakimService.gregorianToHijri(new Date()))
  const [calendarData, setCalendarData] = useState<IslamicCalendarEntry[]>([])
  const [selectedMonth, setSelectedMonth] = useState(() => jakimService.gregorianToHijri(new Date()).month - 1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCalendar() {
      try {
        const data = await jakimService.getIslamicCalendar()
        setCalendarData(data)
      } catch {
        // Use fallback
      } finally {
        setLoading(false)
      }
    }
    fetchCalendar()
  }, [])

  const currentMonth = calendarData[selectedMonth]
  const notableDays = currentMonth?.notableDays || []
  const dayNames = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Current Hijri Date */}
      {hijriDate && (
        <motion.div
          className="rounded-xl p-5 mb-4 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, var(--qp-accent-bg), var(--qp-accent-bg))',
            border: '1px solid var(--qp-accent-border)',
          }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-xs font-medium mb-1" style={{ color: 'var(--qp-accent)' }}>
            Tarikh Hijri Hari Ini
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--qp-ink)' }}>
            {hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
            {new Date().toLocaleDateString('ms-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </motion.div>
      )}

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          aria-label="Bulan Hijri sebelumnya"
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center disabled:opacity-40 qp-touch"
          style={{ background: 'var(--qp-surface)', color: 'var(--qp-accent)', border: '1px solid var(--qp-border)' }}
          onClick={() => setSelectedMonth(Math.max(0, selectedMonth - 1))}
          disabled={selectedMonth === 0}
        >
          <ChevronRight className="h-5 w-5 rotate-180" />
        </button>
        <div className="text-center">
          <div className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
            {currentMonth?.hijriMonthNameMs || '...'}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
            {currentMonth?.hijriYear || ''}H
          </div>
        </div>
        <button
          type="button"
          aria-label="Bulan Hijri seterusnya"
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center disabled:opacity-40 qp-touch"
          style={{ background: 'var(--qp-surface)', color: 'var(--qp-accent)', border: '1px solid var(--qp-border)' }}
          onClick={() => setSelectedMonth(Math.min(11, selectedMonth + 1))}
          disabled={selectedMonth === 11}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-xl p-3" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(day => (
            <div key={day} className="text-center text-[10px] font-medium py-1" style={{ color: 'var(--qp-ink-secondary)' }}>
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-1">
          {loading ? (
            <div className="col-span-7 text-center py-8 text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
              Memuatkan kalendar...
            </div>
          ) : (
            Array.from({ length: 30 }).map((_, i) => {
              const day = i + 1
              const isToday = hijriDate && day === hijriDate.day && selectedMonth === hijriDate.month - 1
              const isNotable = notableDays.some(d => d.day === day)

              return (
                <div
                  key={day}
                  className="flex flex-col items-center justify-center py-1.5 rounded-lg relative"
                  style={{
                    background: isToday
                      ? 'var(--qp-accent-bg)'
                      : isNotable
                      ? 'var(--qp-gold-bg)'
                      : 'transparent',
                    border: isToday ? '1px solid var(--qp-accent-bg)' : isNotable ? '1px solid var(--qp-gold-bg)' : 'none',
                  }}
                >
                  <span
                    className="text-xs"
                    style={{
                      color: isToday ? 'var(--qp-accent)' : isNotable ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      fontWeight: isToday || isNotable ? 700 : 400,
                    }}
                  >
                    {day}
                  </span>
                  {isNotable && (
                    <div className="absolute -bottom-0.5 w-1 h-1 rounded-full" style={{ background: 'var(--qp-gold)' }} />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Notable Days */}
      {notableDays.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-gold)' }}>
            Hari-hari Penting
          </div>
          <div className="space-y-2">
            {notableDays.map(day => (
              <motion.div
                key={day.day}
                className="flex items-center gap-3 rounded-xl p-3"
                style={{
                  background: 'var(--qp-gold-bg)',
                  border: '1px solid var(--qp-gold-border)',
                }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-gold-bg)' }}>
                  <span className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>{day.day}</span>
                </div>
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--qp-ink)' }}>{day.nameMs}</div>
                  <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>{day.name}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ Islamic Date Converter ═══ */}
      <div className="mt-4 rounded-xl p-4" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <ArrowLeftRight className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Penukar Tarikh Islam</span>
        </div>
        {hijriDate && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg p-2.5 text-center" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-accent-border)' }}>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>Masihi</div>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-ink)' }}>{new Date().toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
            </div>
            <div className="rounded-lg p-2.5 text-center" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
              <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>Hijri</div>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>{hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H</div>
            </div>
          </div>
        )}
        <p className="text-[10px] mt-1.5 text-center" style={{ color: 'var(--qp-ink-muted)' }}>Penukaran anggaran. Rujuk takwim rasmi untuk ketepatan.</p>
      </div>

      {/* Month Quick Select */}
      <div className="mt-4">
        <div className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>
          Pilih Bulan
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {calendarData.length > 0 ? calendarData.map((month, i) => (
            <button
              key={i}
              className="py-2 rounded-lg text-xs"
              style={{
                background: selectedMonth === i ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                color: selectedMonth === i ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${selectedMonth === i ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)'}`,
                fontWeight: selectedMonth === i ? 600 : 400,
              }}
              onClick={() => setSelectedMonth(i)}
            >
              {month.hijriMonthNameMs}
            </button>
          )) : Array.from({ length: 12 }).map((_, i) => {
            const names = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rejab', "Sya'ban", 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijjah']
            return (
              <button
                key={i}
                className="py-2 rounded-lg text-xs"
                style={{
                  background: selectedMonth === i ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                  color: selectedMonth === i ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${selectedMonth === i ? 'var(--qp-accent-bg)' : 'var(--qp-accent-bg)'}`,
                  fontWeight: selectedMonth === i ? 600 : 400,
                }}
                onClick={() => setSelectedMonth(i)}
              >
                {names[i]}
              </button>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
