import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ShieldCheck,
  Scale,
  Lock,
  Database,
  ExternalLink,
  HeartHandshake,
  BookOpen,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Polisi Privasi & Ketelusan — QuranPulse Malaysia',
  description:
    'Polisi privasi local-first, pematuhan PDPA 2024 (Akta A1727), pemisahan JAWHAR 2026 dan rujukan rasmi JAKIM Malaysia.',
}

const OFFICIAL_MALAYSIA_PORTALS = [
  {
    name: 'e-Solat JAKIM',
    description: 'Sumber rujukan waktu solat rasmi seluruh zon Malaysia.',
    href: 'https://www.e-solat.gov.my',
  },
  {
    name: 'Pejabat Mufti Wilayah Persekutuan',
    description: 'Rujukan Irsyad Al-Fatwa, Bayan Linnas, dan Al-Kafi li al-Fatawi.',
    href: 'https://muftiwp.gov.my',
  },
  {
    name: 'e-SMAF JAKIM',
    description: 'Sistem Pengurusan Fatwa Malaysia dan himpunan keputusan Muzakarah MKI.',
    href: 'https://e-smaf.islam.gov.my',
  },
  {
    name: 'e-Khutbah JAKIM',
    description: 'Himpunan teks khutbah Jumaat rasmi peringkat kebangsaan.',
    href: 'https://www.islam.gov.my/ms/e-khutbah',
  },
  {
    name: 'Yayasan Waqaf Malaysia (YWM)',
    description: 'Saluran rasmi wakaf tunai nasional yang layak semakan pelepasan cukai LHDN.',
    href: 'https://www.ywm.gov.my',
  },
] as const

export default function PrivacyPage() {
  return (
    <main
      className="min-h-screen px-4 py-6 sm:px-6 sm:py-10"
      style={{ background: 'var(--qp-canvas)', color: 'var(--qp-ink)' }}
    >
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <nav aria-label="Navigasi kembali">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors qp-card"
            style={{ color: 'var(--qp-ink)' }}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <span>Kembali ke QuranPulse</span>
          </Link>
        </nav>

        <header
          className="qp-card rounded-2xl p-5 sm:p-6 space-y-2.5"
          style={{ borderColor: 'var(--qp-border-strong)' }}
        >
          <div
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--qp-gold)' }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Privasi, Ketelusan &amp; Perisai PDPA 2024 (Akta A1727)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Polisi Privasi QuranPulse Malaysia
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            QuranPulse dibina dengan seni bina <strong style={{ color: 'var(--qp-ink)' }}>Local-First</strong> yang
            menghormati privasi umat Islam dan keluarga Malaysia: <strong style={{ color: 'var(--qp-ink)' }}>0 Iklan</strong>,{' '}
            <strong style={{ color: 'var(--qp-ink)' }}>0 Penjejakan Pihak Ketiga</strong>,{' '}
            <strong style={{ color: 'var(--qp-ink)' }}>0 Penjualan Data Lokasi</strong>, dan{' '}
            <strong style={{ color: 'var(--qp-ink)' }}>0 Log Masuk Wajib</strong>.
          </p>
        </header>

        {/* Independent Disclaimer */}
        <section
          aria-labelledby="penafian-bebas"
          className="qp-card rounded-2xl p-5 space-y-2"
          style={{ borderColor: 'var(--qp-gold-border)', background: 'var(--qp-gold-bg)' }}
        >
          <div className="flex items-start gap-3">
            <Scale className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 id="penafian-bebas" className="text-sm font-bold" style={{ color: 'var(--qp-gold)' }}>
                Penafian Rasmi Bebas
              </h2>
              <p className="text-sm font-semibold leading-relaxed" style={{ color: 'var(--qp-ink)' }}>
                QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                Semua panduan ibadah disediakan berpandukan manhaj Ahli Sunnah Wal Jamaah Malaysia
                (Al-Asya&apos;irah &amp; Al-Maturidiyah) dan Fiqh Mazhab Al-Syafi&apos;i untuk tujuan pendidikan serta
                kemudahan harian. Bagi isu hukum sensitif (talak, faraid, akidah), sila rujuk terus portal rasmi pihak
                berkuasa agama di bawah.
              </p>
            </div>
          </div>
        </section>

        {/* PDPA 2024 Shield */}
        <section
          aria-labelledby="perisai-pdpa"
          className="qp-card rounded-2xl p-5 space-y-2.5"
          style={{ borderColor: 'var(--qp-emerald-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
            <h2 id="perisai-pdpa" className="text-base font-bold">
              Perisai PDPA 2024 (Akta A1727) — Data Peribadi &amp; Kanak-Kanak
            </h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            <li>
              • <strong style={{ color: 'var(--qp-ink)' }}>Storan Setempat Utama:</strong> Kemajuan Iqra&apos; anak,
              nama Rumah Arwah, rekod Qadha Puasa, dan Jurnal Tadabbur disimpan dalam storan peranti anda secara lalai.
            </li>
            <li>
              • <strong style={{ color: 'var(--qp-ink)' }}>Segerak Awan Pilihan (Opt-In):</strong> Jika anda memilih
              untuk log masuk Google (Firebase), data anda dilindungi oleh peraturan keselamatan khusus pemilik akaun
              sahaja dan boleh dieksport atau dipadam pada bila-bila masa.
            </li>
            <li>
              • <strong style={{ color: 'var(--qp-ink)' }}>Lokasi &amp; Mikrofon:</strong> GPS hanya digunakan atas izin
              pengguna untuk menentukan zon waktu solat, arah kiblat, dan jarak garis lurus Panduan Musafir. Rakaman
              mikrofon tidak disimpan secara kekal untuk pengiklanan.
            </li>
          </ul>
        </section>

        {/* KDN Act 326 & JAKIM 2024 */}
        <section aria-labelledby="pematuhan-kdn" className="qp-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
            <h2 id="pematuhan-kdn" className="text-base font-bold">
              Pematuhan Akta Pencetakan Teks Al-Quran 1986 (Akta 326) &amp; Garis Panduan JAKIM 2024
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            Mushaf Al-Quran dipaparkan dalam teks Arab Rasm Uthmani bersama terjemahan Bahasa Melayu tanpa bacaan
            transliterasi Rumi pada ayat Al-Quran (Perkara 6(d)). Ustaz AI dilengkapi penapis deterministik yang menolak
            penjanaan visual para Nabi, Malaikat, dan perkara ghaibiyyat (Perkara 7).
          </p>
        </section>

        {/* JAWHAR 2026 Separation */}
        <section aria-labelledby="pemisahan-jawhar" className="qp-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-5 w-5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <h2 id="pemisahan-jawhar" className="text-base font-bold">
              Pemisahan Telus Wakaf Rasmi (JAWHAR 2026) vs Sokongan Pembangun
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            QuranPulse bukan pemegang amanah wakaf rasmi. Semua pautan Wakaf Al-Quran, Wakaf Tunai, dan Fidyah
            disalurkan terus ke portal agensi bertauliah Malaysia (MAIN / YWM / Nasyrul Quran). Sebarang sokongan
            sukarela kepada pembangun adalah untuk kos pelayan &amp; kejuruteraan perisian semata-mata — berasingan
            sepenuhnya daripada dana wakaf atau zakat.
          </p>
        </section>

        {/* Data Backup & Deletion */}
        <section aria-labelledby="kawalan-data" className="qp-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
            <h2 id="kawalan-data" className="text-base font-bold">
              Hak Eksport &amp; Pemadaman Data Anda
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
            Anda boleh memuat turun fail sandaran lengkap (JSON) atau memulihkan data anda pada bila-bila masa melalui
            butang <strong style={{ color: 'var(--qp-ink)' }}>Privasi &amp; Tetapan</strong> di bar atas aplikasi.
          </p>
        </section>

        {/* Official Portals */}
        <section aria-labelledby="portal-rasmi" className="qp-card rounded-2xl p-5 space-y-3">
          <h2 id="portal-rasmi" className="text-base font-bold">
            Portal Rujukan Rasmi Malaysia
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OFFICIAL_MALAYSIA_PORTALS.map((portal) => (
              <a
                key={portal.name}
                href={portal.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl p-3.5 transition-colors flex flex-col justify-between gap-1.5 qp-touch"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                    {portal.name}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                </div>
                <p className="text-[11px] leading-snug" style={{ color: 'var(--qp-ink-muted)' }}>
                  {portal.description}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
