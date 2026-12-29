'use client'

import Link from 'next/link'
import { HeartHandshake, ShieldCheck, ExternalLink } from 'lucide-react'

export type SupportMoment = 'poster' | 'tahlil' | 'tetapan' | 'wakaf'

export interface SokongBeradabProps {
  moment: SupportMoment
  compact?: boolean
  onOpenWakaf?: () => void
  className?: string
}

const MOMENT_COPY: Record<
  SupportMoment,
  { eyebrow: string; heading: string; body: string }
> = {
  poster: {
    eyebrow: 'Pematuhan JAWHAR 2026 · 0 Iklan',
    heading: 'Manfaat Dikongsi — Teras Ibadah Kekal 100% Percuma',
    body: 'Semua ciri Al-Quran, Waktu Solat, Tahlil & Studio Poster 1080p disediakan tanpa iklan dan tanpa penjejakan. Salurkan wakaf rasmi terus ke agensi bertauliah Malaysia.',
  },
  tahlil: {
    eyebrow: 'Semoga Pahala Sampai Kepada Arwah',
    heading: 'Rumah Arwah & Tahlil Percuma Tanpa Iklan',
    body: 'Jika berhajat mewakafkan Al-Quran atau bersedekah jariah atas nama arwah, salurkan terus melalui portal rasmi MAIN / Yayasan Waqaf Malaysia (YWM).',
  },
  tetapan: {
    eyebrow: 'Ketelusan & Pemisahan JAWHAR 2026',
    heading: 'Wakaf Rasmi Agensi vs Pembangunan Bebas',
    body: 'QuranPulse ialah inisiatif bebas (bukan pemegang amanah wakaf rasmi). Pautan Wakaf & Fidyah membawa terus ke portal agensi rasmi Malaysia yang diiktiraf.',
  },
  wakaf: {
    eyebrow: 'Pemisahan Telus JAWHAR 2026 · Bukan Agensi Kutipan',
    heading: 'Saluran Wakaf Rasmi Malaysia Sahaja (MAIN / YWM / Nasyrul Quran)',
    body: 'QuranPulse membantu merekod niat, mengira fidyah & menjana sijil peribadi. Semua dana wakaf, zakat dan resit pelepasan cukai LHDN 10% diuruskan sepenuhnya oleh agensi bertauliah Malaysia — berasingan daripada kos pembangunan aplikasi.',
  },
}

export function SokongBeradab({
  moment,
  compact = false,
  onOpenWakaf,
  className = '',
}: SokongBeradabProps) {
  const copy = MOMENT_COPY[moment]

  return (
    <section
      aria-label="Pemisahan ketelusan JAWHAR 2026"
      className={`qp-card rounded-2xl ${compact ? 'p-3.5' : 'p-4 sm:p-5'} space-y-2.5 ${className}`}
      style={{
        borderColor: 'var(--qp-emerald-border)',
        background: 'var(--qp-emerald-bg)',
      }}
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck
          className="h-4 w-4 shrink-0 mt-0.5"
          style={{ color: 'var(--qp-emerald)' }}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <div className="text-[11px] font-bold" style={{ color: 'var(--qp-emerald)' }}>
            {copy.eyebrow}
          </div>
          <h4 className="text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
            {copy.heading}
          </h4>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            {copy.body}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {onOpenWakaf && moment !== 'wakaf' && (
          <button
            type="button"
            onClick={onOpenWakaf}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
            style={{
              background: 'var(--qp-gold-solid)',
              color: 'var(--qp-gold-ink)',
            }}
          >
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Wakaf Al-Quran Rasmi</span>
          </button>
        )}
        <a
          href="https://www.ywm.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
          style={{
            background: 'var(--qp-surface)',
            color: 'var(--qp-ink)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <span>Portal YWM Rasmi</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <Link
          href="/privacy"
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
          style={{
            background: 'var(--qp-surface)',
            color: 'var(--qp-ink-secondary)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <span>Polisi Privasi &amp; Ketelusan</span>
        </Link>
      </div>
    </section>
  )
}
