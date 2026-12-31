'use client'

import { useState } from 'react'
import { Check, Sparkles, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { IslamicGeometricPattern } from '@/components/quranpulse/BrandMotifs'

export interface HikmahStory {
  id: string
  figure: string
  epithet: string
  theme: string
  arabic: string
  translationMs: string
  actionPrompt: string
  reference: string
}

export const DAILY_HIKMAH_STORIES: HikmahStory[] = [
  {
    id: 'abu-bakar-siddiq',
    figure: 'Abu Bakar',
    epithet: 'As-Siddiq r.a.',
    theme: 'Kejujuran',
    arabic: 'أَعْظَمُ الصِّدْقِ هُوَ الصِّدْقُ، وَأَكْبَرُ الْكَذِبِ هُوَ الْكَذِبُ',
    translationMs:
      'Kebenaran terbesar adalah kejujuran, dan kebohongan terbesar adalah pengkhianatan terhadap amanah.',
    actionPrompt: 'Mulakan hari ini dengan bercakap benar dan menunaikan satu janji tertangguh.',
    reference: 'Khutbah Pertama Khalifah Abu Bakar As-Siddiq',
  },
  {
    id: 'umar-khattab',
    figure: 'Umar Al-Khattab',
    epithet: 'Al-Faruq r.a.',
    theme: 'Muhasabah',
    arabic: 'حَاسِبُوا أَنْفُسَكُمْ قَبْلَ أَنْ تُحَاسَبُوا',
    translationMs:
      'Hisablah diri kamu sendiri sebelum kamu dihisab, dan timbanglah amalanmu sebelum ia ditimbang.',
    actionPrompt: 'Luangkan 3 minit sebelum tidur untuk menilai satu nikmat dan satu khilaf hari ini.',
    reference: 'Riwayat At-Tirmidzi & Ibnu Abi Syaibah',
  },
  {
    id: 'uthman-affan',
    figure: 'Uthman bin Affan',
    epithet: 'Dzun Nurain r.a.',
    theme: 'Cinta Al-Quran',
    arabic: 'لَوْ طَهُرَتْ قُلُوبُكُمْ مَا شَبِعْتُمْ مِنْ كَلَامِ رَبِّكُمْ',
    translationMs:
      'Sekiranya hati kita benar-benar bersih, nescaya kita tidak akan pernah berasa puas membaca kalam Tuhan kita.',
    actionPrompt: 'Baca sekurang-kurangnya satu halaman Al-Quran berserta terjemahan hari ini.',
    reference: 'Athar Saidina Uthman bin Affan r.a.',
  },
  {
    id: 'ali-abi-talib',
    figure: 'Ali bin Abi Talib',
    epithet: 'Karramallahu Wajhah',
    theme: 'Keikhlasan & Ilmu',
    arabic: 'الْعِلْمُ خَيْرٌ مِنَ الْمَالِ، الْعِلْمُ يَحْرُسُكَ وَأَنْتَ تَحْرُسُ الْمَالَ',
    translationMs:
      'Ilmu itu lebih baik daripada harta; ilmu menjagamu sedangkan engkau pula yang menjaga harta.',
    actionPrompt: 'Kongsikan satu ilmu bermanfaat atau ayat Al-Quran dengan ahli keluarga hari ini.',
    reference: 'Nasihat Saidina Ali kepada Kumail bin Ziyad',
  },
  {
    id: 'imam-syafie',
    figure: 'Imam Asy-Syafie',
    epithet: 'Rahimahullah',
    theme: 'Masa & Istiqamah',
    arabic: 'الْوَقْتُ كَالسَّيْفِ، فَإِنْ لَمْ تَقْطَعْهُ قَطَعَكَ',
    translationMs:
      'Masa itu ibarat pedang; jika engkau tidak memotongnya dengan kebaikan, ia akan memotongmu.',
    actionPrompt: 'Gunakan 5 minit waktu terluang hari ini untuk berzikir atau belajar 3 kalimah solat.',
    reference: 'Diwan Al-Imam Asy-Syafie',
  },
]

interface EditorialHikmahCardProps {
  dayIndex: number
  onApplyPractice: (story: HikmahStory) => void
  onAskUstaz: (prompt: string) => void
}

export function EditorialHikmahCard({
  dayIndex,
  onApplyPractice,
  onAskUstaz,
}: EditorialHikmahCardProps) {
  const [offset, setOffset] = useState(0)
  const [appliedIds, setAppliedIds] = useState<string[]>([])

  const storyIndex =
    ((dayIndex + offset) % DAILY_HIKMAH_STORIES.length + DAILY_HIKMAH_STORIES.length) %
    DAILY_HIKMAH_STORIES.length
  const story = DAILY_HIKMAH_STORIES[storyIndex]
  const isApplied = appliedIds.includes(story.id)

  const handleApply = () => {
    if (isApplied) return
    setAppliedIds((prev) => [...prev, story.id])
    onApplyPractice(story)
  }

  return (
    <section
      aria-label="Hikmah & Teladan Sahabat Hari Ini"
      className="relative overflow-hidden rounded-3xl shadow-sm transition-colors duration-200"
      style={{
        background: 'var(--qp-hikmah-bg)',
        color: 'var(--qp-hikmah-ink)',
        border: '1px solid var(--qp-hikmah-border)',
      }}
    >
      {/* Subtle carved geometric motif */}
      <IslamicGeometricPattern
        variant="lattice"
        color="var(--qp-hikmah-ink)"
        opacity={0.07}
        className="pointer-events-none"
      />

      {/* Top Editorial Body */}
      <div className="relative z-10 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide" style={{ color: 'var(--qp-hikmah-muted)' }}>
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Teladan &amp; Hikmah · {story.theme}</span>
            </div>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 leading-tight"
              style={{ color: 'var(--qp-hikmah-ink)' }}
            >
              {story.figure}
            </h2>
            <p className="text-xs font-semibold italic" style={{ color: 'var(--qp-hikmah-secondary)' }}>
              {story.epithet}
            </p>
          </div>

          {/* Minimalist Lantern Arch Illustration + Story Switcher (>= 44px touch targets) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setOffset((n) => n - 1)}
              aria-label="Hikmah sebelumnya"
              className="h-11 w-11 rounded-full flex items-center justify-center transition-colors qp-touch"
              style={{ background: 'rgba(10, 31, 29, 0.12)', color: 'var(--qp-hikmah-ink)' }}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setOffset((n) => n + 1)}
              aria-label="Hikmah seterusnya"
              className="h-11 w-11 rounded-full flex items-center justify-center transition-colors qp-touch"
              style={{ background: 'rgba(10, 31, 29, 0.12)', color: 'var(--qp-hikmah-ink)' }}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quote Block with Editorial Rule & Custom Arch Motif */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-9 space-y-2.5">
            <p
              className="font-arabic text-right text-xl sm:text-2xl leading-[2.05]"
              style={{ color: 'var(--qp-hikmah-ink)', direction: 'rtl' }}
              lang="ar"
            >
              {story.arabic}
            </p>
            <div className="h-[2px] w-16 rounded-full" style={{ background: 'var(--qp-hikmah-muted)', opacity: 0.45 }} />
            <p className="text-sm sm:text-[15px] font-medium leading-relaxed" style={{ color: 'var(--qp-hikmah-secondary)' }}>
              &ldquo;{story.translationMs}&rdquo;
            </p>
            <p className="text-xs font-semibold" style={{ color: 'var(--qp-hikmah-muted)' }}>
              — {story.reference}
            </p>
          </div>

          {/* Bespoke Nusantara Arch + Lantern Illustration */}
          <div className="hidden md:flex md:col-span-3 justify-end pr-2" aria-hidden="true" style={{ color: 'var(--qp-hikmah-ink)' }}>
            <svg width="96" height="108" viewBox="0 0 96 108" fill="none">
              <path
                d="M14 102V48C14 26 32 10 48 6C64 10 82 26 82 48V102H14Z"
                fill="currentColor"
                fillOpacity="0.12"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.5"
              />
              <line x1="48" y1="6" x2="48" y2="28" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.7" />
              <path
                d="M36 34H60L64 46L48 66L32 46L36 34Z"
                fill="currentColor"
                fillOpacity="0.85"
              />
              <circle cx="48" cy="48" r="5" fill="var(--qp-sand)" />
              <path d="M36 86H60" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Action Dock */}
      <div
        className="relative z-10 px-5 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ background: 'var(--qp-hikmah-dock-bg)', color: 'var(--qp-hikmah-dock-ink)' }}
      >
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm font-medium leading-snug" style={{ color: 'var(--qp-hikmah-dock-ink)' }}>
            {story.actionPrompt}
          </p>
          <div className="mt-1.5 h-[2px] w-20 rounded-full" style={{ background: 'var(--qp-gold-solid)' }} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onAskUstaz(
                `Ceritakan pengajaran ringkas dan cara mengamalkan hikmah ${story.figure} ${story.epithet}: "${story.translationMs}" dalam kehidupan harian.`
              )
            }
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 qp-touch"
            style={{
              background: 'var(--qp-hikmah-dock-btn-bg)',
              color: 'var(--qp-hikmah-dock-ink)',
              border: '1px solid var(--qp-hikmah-dock-btn-border)',
            }}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tadabbur</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            aria-pressed={isApplied}
            className="min-h-[44px] px-4 rounded-xl text-xs font-bold tracking-wide inline-flex items-center gap-1.5 transition-colors qp-touch"
            style={{
              background: isApplied ? 'var(--qp-emerald)' : 'var(--qp-gold-solid)',
              color: isApplied ? 'var(--qp-emerald-ink)' : 'var(--qp-gold-ink)',
            }}
          >
            {isApplied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Diamalkan · +20 XP</span>
              </>
            ) : (
              <span>Amalkan Hari Ini</span>
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
