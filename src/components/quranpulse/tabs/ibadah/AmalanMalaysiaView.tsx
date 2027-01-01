'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Sunrise, Sunset, BookOpen, Calculator, ExternalLink, Check, RotateCcw,
  ShieldCheck, Search, ChevronLeft, Copy, Sparkles,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  filterDoaCategories,
  getDoaCategoryById,
  getTotalDoaCount,
  type DoaTab,
  type DoaIllustrationKey,
} from '@/lib/doa-catalog'

type AmalanSection = 'doa' | 'mathurat' | 'zakat' | 'yasin' | 'halal'

interface MathuratItem {
  id: string
  title: string
  arabic: string
  rumi: string
  meaningMs: string
  repeat: number
  time: 'both' | 'pagi' | 'petang'
}

const MATHURAT_ITEMS: MathuratItem[] = [
  {
    id: 'm-taawuz',
    title: 'Ta’awuz & Al-Fatihah',
    arabic: 'أَعُوذُ بِاللَّهِ السَّمِيعِ الْعَلِيمِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    rumi: "A'uzubillahis-sami'il-'alimi minasy-syaitanir-rajim. Bismillahirrahmanirrahim.",
    meaningMs: 'Aku berlindung dengan Allah Yang Maha Mendengar lagi Maha Mengetahui daripada syaitan yang direjam.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-kursi',
    title: 'Ayat Al-Kursi (Al-Baqarah: 255)',
    arabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    rumi: 'Allahu la ilaha illa huwal-hayyul-qayyum, la ta’khuzuhu sinatun wa la naum...',
    meaningMs: 'Allah, tiada Tuhan melainkan Dia, Yang Tetap Hidup, Yang Kekal selama-lamanya mentadbir sekalian makhluk-Nya.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-pagi',
    title: 'Zikir Masuk Waktu Pagi',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ، لَا إِلَٰهَ إِلَّا هُوَ وَإِلَيْهِ النُّشُورُ',
    rumi: 'Asbahna wa asbahal-mulku lillahi wal-hamdulillahi la syarika lah, la ilaha illa huwa wa ilaihin-nusyur.',
    meaningMs: 'Kami berpagi dan kerajaan seluruhnya milik Allah serta segala puji bagi Allah. Tiada sekutu bagi-Nya dan kepada-Nya kami kembali.',
    repeat: 3,
    time: 'pagi',
  },
  {
    id: 'm-petang',
    title: 'Zikir Masuk Waktu Petang',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ، لَا إِلَٰهَ إِلَّا هُوَ وَإِلَيْهِ الْمَصِيرُ',
    rumi: 'Amsaina wa amsal-mulku lillahi wal-hamdulillahi la syarika lah, la ilaha illa huwa wa ilaihil-masir.',
    meaningMs: 'Kami berada di waktu petang dan segala kerajaan milik Allah serta segala puji bagi-Nya. Kepada-Nya tempat kembali.',
    repeat: 3,
    time: 'petang',
  },
  {
    id: 'm-redha',
    title: 'Doa Redha Dengan Islam',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ نَبِيًّا وَرَسُولًا',
    rumi: 'Raditu billahi rabba, wa bil-islami dina, wa bi Muhammadin nabiyyan wa rasula.',
    meaningMs: 'Aku redha Allah sebagai Tuhanku, Islam sebagai agamaku, dan Nabi Muhammad SAW sebagai Nabi dan Rasulku.',
    repeat: 3,
    time: 'both',
  },
  {
    id: 'm-pelindung',
    title: 'Doa Perlindungan Daripada Mudarat',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    rumi: 'Bismillahil-lazi la yadurru ma’asmihi syai’un fil-ardi wa la fis-sama’i wa huwas-sami’ul-‘alim.',
    meaningMs: 'Dengan nama Allah yang tidak memudaratkan sesuatu pun di bumi dan di langit dengan nama-Nya, dan Dia Maha Mendengar lagi Maha Mengetahui.',
    repeat: 3,
    time: 'both',
  },
  {
    id: 'm-sayyidul',
    title: 'Sayyidul Istighfar',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي',
    rumi: 'Allahumma anta rabbi la ilaha illa anta khalaqtani wa ana ‘abduka... faghfir li.',
    meaningMs: 'Ya Allah, Engkaulah Tuhanku, tiada Tuhan melainkan Engkau yang menciptakanku dan aku hamba-Mu... ampunilah dosaku.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-qul',
    title: '3 Qul (Al-Ikhlas, Al-Falaq, An-Nas)',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    rumi: 'Qul huwallahu ahad... Qul a’uzu birabbil-falaq... Qul a’uzu birabbin-nas...',
    meaningMs: 'Dibaca 3 kali pagi dan petang sebagai benteng diri sebagaimana sunnah Rasulullah SAW.',
    repeat: 3,
    time: 'both',
  },
]

const TAHLIL_STEPS = [
  { step: '1. Al-Fatihah (Hadiah Pahala)', arabic: 'إِلَى حَضْرَةِ النَّبِيِّ الْمُصْطَفَى ﷺ ... الْفَاتِحَةُ', note: 'Baca Surah Al-Fatihah sekali.' },
  { step: '2. Surah Al-Ikhlas (3x)', arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ', note: 'Disusuli takbir & tahlil ringkas.' },
  { step: '3. Al-Falaq & An-Nas (1x)', arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ... قُلْ أَعُوذُ بِرَبِّ النَّاسِ', note: 'Baca lengkap kedua-dua surah.' },
  { step: '4. Istighfar & Tahlil', arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ (٣×) ۝ لَا إِلَٰهَ إِلَّا اللَّهُ (٣٣×)', note: 'Disambung selawat ke atas Nabi SAW.' },
  { step: '5. Doa Arwah Ringkas', arabic: 'اللَّهُمَّ اغْفِرْ لَهُمْ وَارْحَمْهُمْ وَعَافِهِمْ وَاعْفُ عَنْهُمْ', note: 'Ya Allah, ampunilah mereka, rahmatilah mereka, sejahterakanlah mereka dan maafkanlah kesalahan mereka.' },
]

/** Crisp Bauhaus / Flat Editorial SVG Illustrations for the Illustrated Doa Bento Grid */
function DoaIllustration({ kind }: { kind: DoaIllustrationKey }) {
  switch (kind) {
    case 'ruqyah':
      return (
        <svg width="68" height="58" viewBox="0 0 68 58" fill="none" aria-hidden="true">
          <rect x="28" y="20" width="28" height="30" rx="8" fill="#F2AE30" />
          <rect x="26" y="15" width="32" height="7" rx="3.5" fill="#B56614" />
          <rect x="10" y="26" width="20" height="24" rx="5" fill="#136F63" />
          <rect x="13" y="22" width="14" height="5" rx="2" fill="#0B3B35" />
          <rect x="15" y="34" width="10" height="8" rx="2" fill="#FAF3E6" />
          <path d="M52 6L42 18" stroke="#7A4410" strokeWidth="3" strokeLinecap="round" />
          <circle cx="14" cy="14" r="5" fill="#E05247" />
        </svg>
      )
    case 'selawat':
    case 'masjid':
      return (
        <svg width="60" height="56" viewBox="0 0 60 56" fill="none" aria-hidden="true">
          <rect x="10" y="20" width="8" height="32" rx="2" fill="#FAF3E6" />
          <path d="M10 20L14 11L18 20H10Z" fill="#0E6B5E" />
          <path d="M22 36C22 24 30 16 38 14C46 16 54 24 54 36V52H22V36Z" fill="#0E6B5E" />
          <path d="M33 52V40C33 37 35 35 38 35C41 35 43 37 43 40V52H33Z" fill="#FAF3E6" />
          <circle cx="38" cy="10" r="2.5" fill="#E2B34E" />
        </svg>
      )
    case 'quran':
      return (
        <svg width="60" height="56" viewBox="0 0 60 56" fill="none" aria-hidden="true">
          <path d="M8 18L30 24L52 18V42L30 48L8 42V18Z" fill="#FAF3E6" stroke="#0E6B5E" strokeWidth="2.5" />
          <path d="M30 24V48" stroke="#0E6B5E" strokeWidth="2" />
          <path d="M14 48L30 38L46 48" stroke="#C77B28" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="15" cy="11" r="3" fill="#E05247" />
        </svg>
      )
    case 'asma':
    case 'haji':
      return (
        <svg width="60" height="56" viewBox="0 0 60 56" fill="none" aria-hidden="true">
          <rect x="14" y="18" width="32" height="34" rx="3" fill="#0E2422" />
          <rect x="14" y="25" width="32" height="5" fill="#E2B34E" />
          <rect x="34" y="34" width="6" height="12" rx="1" fill="#E2B34E" />
          <polygon points="30,4 33,11 40,11 34,15 36,21 30,17 24,21 26,15 20,11 27,11" fill="#E87A3E" />
        </svg>
      )
    case 'sunnah':
    case 'syukur':
      return (
        <svg width="60" height="56" viewBox="0 0 60 56" fill="none" aria-hidden="true">
          <path d="M36 10C28 10 22 16 22 24C22 32 28 38 36 38C31 36 28 31 28 24C28 17 31 12 36 10Z" fill="#E2A425" />
          <path d="M12 52L22 32L28 35L22 52H12Z" fill="#136F63" />
          <path d="M48 52L38 32L32 35L38 52H48Z" fill="#136F63" />
          <circle cx="44" cy="14" r="3" fill="#F26430" />
        </svg>
      )
    case 'musafir':
      return (
        <svg width="60" height="56" viewBox="0 0 60 56" fill="none" aria-hidden="true">
          <rect x="10" y="30" width="40" height="20" rx="5" fill="#FAF3E6" stroke="#C86D4B" strokeWidth="2" />
          <path d="M18 40H42" stroke="#136F63" strokeWidth="2.5" strokeDasharray="4 4" />
          <path d="M22 18L46 10L34 26L28 21L22 18Z" fill="#136F63" />
        </svg>
      )
    default:
      return (
        <svg width="58" height="54" viewBox="0 0 58 54" fill="none" aria-hidden="true">
          <circle cx="32" cy="28" r="18" fill="#0E6B5E" fillOpacity="0.16" />
          <polygon
            points="32,10 37,20 48,22 40,30 42,41 32,36 22,41 24,30 16,22 27,20"
            fill="#E2B34E"
            stroke="#0A1F1D"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="27" r="4.5" fill="#0A1F1D" />
        </svg>
      )
  }
}

export function AmalanMalaysiaView() {
  const { setLastRead, setActiveTab, setQuranInitialMode, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      setLastRead: s.setLastRead,
      setActiveTab: s.setActiveTab,
      setQuranInitialMode: s.setQuranInitialMode,
      addXp: s.addXp,
    }))
  )

  const [section, setSection] = useState<AmalanSection>('doa')
  const [doaTab, setDoaTab] = useState<DoaTab>('utama')
  const [doaSearch, setDoaSearch] = useState('')
  const [selectedDoaCatId, setSelectedDoaCatId] = useState<string | null>(null)
  const [copiedDoaId, setCopiedDoaId] = useState<string | null>(null)
  const [readDoaIds, setReadDoaIds] = useState<string[]>([])

  const [mathuratPeriod, setMathuratPeriod] = useState<'pagi' | 'petang'>('pagi')
  const [counts, setCounts] = useState<Record<string, number>>({})

  // Qaasid 2-Column Zakat Calculator State (Emas vs Pendapatan & Simpanan)
  const [zakatCategory, setZakatCategory] = useState<'emas' | 'wang'>('emas')
  const [wangSubType, setWangSubType] = useState<'pendapatan' | 'simpanan'>('pendapatan')
  const [goldGrams, setGoldGrams] = useState('100')
  const [goldPricePerGram, setGoldPricePerGram] = useState('395')
  const [monthlyIncome, setMonthlyIncome] = useState('4500')
  const [annualDeductions, setAnnualDeductions] = useState('18000')
  const [savingsAmount, setSavingsAmount] = useState('30000')
  const [nisabAmount, setNisabAmount] = useState('29500')

  const doaCategories = useMemo(
    () => filterDoaCategories(doaTab, doaSearch),
    [doaTab, doaSearch]
  )
  const selectedDoaCat = selectedDoaCatId ? getDoaCategoryById(selectedDoaCatId) : null
  const totalDoaCount = useMemo(() => getTotalDoaCount(), [])

  const filteredMathurat = MATHURAT_ITEMS.filter(
    (item) => item.time === 'both' || item.time === mathuratPeriod
  )

  const handleTapWirid = (item: MathuratItem) => {
    const current = counts[item.id] || 0
    if (current >= item.repeat) return
    const next = current + 1
    setCounts((prev) => ({ ...prev, [item.id]: next }))
    if (next === item.repeat) addXp(5)
  }

  const handleCopyDoa = async (id: string, text: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
      }
      setCopiedDoaId(id)
      setTimeout(() => setCopiedDoaId((prev) => (prev === id ? null : prev)), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  const completedWirid = filteredMathurat.filter((item) => (counts[item.id] || 0) >= item.repeat).length

  // Zakat calculation (Emas 85g Nisab OR Pendapatan/Simpanan)
  const nisabVal = Math.max(0, Number(nisabAmount) || 0)
  const gramsVal = Math.max(0, Number(goldGrams) || 0)
  const priceVal = Math.max(0, Number(goldPricePerGram) || 0)
  const goldValueRm = gramsVal * priceVal

  const zakatBase =
    zakatCategory === 'emas'
      ? goldValueRm
      : wangSubType === 'pendapatan'
        ? Math.max(0, (Number(monthlyIncome) || 0) * 12 - (Number(annualDeductions) || 0))
        : Math.max(0, Number(savingsAmount) || 0)

  const isWajibZakat =
    zakatCategory === 'emas'
      ? gramsVal >= 85 && goldValueRm > 0
      : zakatBase >= nisabVal && zakatBase > 0

  const zakatAnnual = isWajibZakat ? zakatBase * 0.025 : 0
  const zakatMonthly = zakatAnnual / 12

  const openSurahYasin = () => {
    setLastRead(36, 1)
    setQuranInitialMode('surah')
    setActiveTab('quran')
  }

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-8 space-y-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      {/* Semantic Section Switcher */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {([
          { id: 'doa', label: 'Doa & Zikir' },
          { id: 'zakat', label: 'Zakat MY' },
          { id: 'mathurat', label: 'Al-Mathurat' },
          { id: 'yasin', label: 'Yasin & Tahlil' },
          { id: 'halal', label: 'Halal JAKIM' },
        ] as const).map((tab) => {
          const active = section === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id)
                setSelectedDoaCatId(null)
              }}
              className="flex-shrink-0 min-h-[42px] px-3.5 rounded-xl text-xs font-semibold transition-all qp-touch whitespace-nowrap"
              style={{
                background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 0. DOA & ZIKIR ILLUSTRATED BENTO GRID (Dhikr & Dua Style) */}
      {section === 'doa' && (
        <div className="space-y-4">
          {selectedDoaCat ? (
            /* Category Detail View */
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSelectedDoaCatId(null)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold px-3 rounded-xl qp-touch"
                style={{
                  background: 'var(--qp-surface)',
                  color: 'var(--qp-accent)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Koleksi Doa</span>
              </button>

              <div
                className="rounded-3xl p-5 flex items-center justify-between gap-4"
                style={{ background: selectedDoaCat.bgGradient, color: '#0A1F1D' }}
              >
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider" style={{ color: selectedDoaCat.accentColor }}>
                    Koleksi Doa &amp; Zikir Sahih
                  </div>
                  <h3 className="font-display text-2xl font-bold mt-0.5">{selectedDoaCat.title}</h3>
                  <p className="text-xs font-medium mt-1" style={{ color: '#243F3B' }}>
                    {selectedDoaCat.subtitle} · {selectedDoaCat.duas.length} doa pilihan
                  </p>
                </div>
                <DoaIllustration kind={selectedDoaCat.illustration} />
              </div>

              {selectedDoaCat.duas.map((dua) => {
                const isRead = readDoaIds.includes(dua.id)
                const isCopied = copiedDoaId === dua.id
                return (
                  <article key={dua.id} className="qp-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold" style={{ color: 'var(--qp-gold)' }}>
                          {dua.title}
                        </h4>
                        <div className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                          {dua.source}
                          {dua.repeat ? ` · Disunatkan ${dua.repeat}x` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyDoa(
                            dua.id,
                            `${dua.title}\n\n${dua.arabic}\n\n${dua.rumi}\n\n"${dua.meaningMs}"\n(${dua.source})`
                          )
                        }
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 qp-touch shrink-0"
                        style={{
                          background: isCopied ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                          color: isCopied ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                        }}
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{isCopied ? 'Disalin' : 'Salin'}</span>
                      </button>
                    </div>

                    <p
                      className="text-right font-arabic text-2xl leading-[2.2]"
                      style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                      lang="ar"
                    >
                      {dua.arabic}
                    </p>
                    <p className="text-xs italic leading-relaxed" style={{ color: 'var(--qp-accent)' }}>
                      {dua.rumi}
                    </p>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                      {dua.meaningMs}
                    </p>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isRead) {
                            setReadDoaIds((prev) => [...prev, dua.id])
                            addXp(5)
                          }
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
                        style={{
                          background: isRead ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                          color: isRead ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                          border: `1px solid ${isRead ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
                        }}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isRead ? 'Selesai Dibaca (+5 XP)' : 'Tandakan Dibaca'}</span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            /* Illustrated Bento Grid Home */
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Koleksi Doa &amp; Zikir Sahih · {totalDoaCount} Amalan Terpilih</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold mt-0.5" style={{ color: 'var(--qp-ink)' }}>
                    Doa Mengikut Keperluan &amp; Emosi
                  </h2>
                </div>

                {/* Segmented Toggle: Utama | Harian | Emosi */}
                <div
                  className="grid grid-cols-3 gap-1 rounded-2xl p-1 shrink-0"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                  role="tablist"
                  aria-label="Kategori Doa dan Zikir"
                >
                  {([
                    { id: 'utama', label: 'Utama' },
                    { id: 'harian', label: 'Harian' },
                    { id: 'emosi', label: 'Emosi' },
                  ] as const).map((t) => {
                    const active = doaTab === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setDoaTab(t.id)}
                        className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-colors qp-touch"
                        style={{
                          background: active ? 'var(--qp-accent-strong)' : 'transparent',
                          color: active ? '#ffffff' : 'var(--qp-ink-muted)',
                        }}
                      >
                        {t.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search
                  className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--qp-ink-muted)' }}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={doaSearch}
                  onChange={(e) => setDoaSearch(e.target.value)}
                  placeholder="Cari doa (cth: ruqyah, selawat, gelisah, musafir, ibu bapa)..."
                  aria-label="Cari doa dan zikir"
                  className="w-full min-h-[44px] rounded-2xl pl-10 pr-4 text-sm outline-none"
                  style={{
                    background: 'var(--qp-surface)',
                    border: '1px solid var(--qp-border)',
                    color: 'var(--qp-ink)',
                  }}
                />
              </div>

              {/* Illustrated Bento Cards */}
              {doaCategories.length === 0 ? (
                <div className="qp-card rounded-2xl p-6 text-center text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                  Tiada doa ditemui untuk &ldquo;{doaSearch}&rdquo;. Cuba kata kunci lain.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3" data-testid="doa-bento-grid">
                  {doaCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedDoaCatId(cat.id)}
                      className={`relative overflow-hidden rounded-3xl p-4 text-left flex items-end justify-between gap-2 min-h-[118px] transition-transform qp-touch ${
                        cat.wide && !doaSearch ? 'col-span-2 md:col-span-2' : ''
                      }`}
                      style={{
                        background: cat.bgGradient,
                        color: '#0A1F1D',
                        border: '1px solid rgba(10, 31, 29, 0.08)',
                      }}
                    >
                      <div className="relative z-10 min-w-0 flex-1 pr-1">
                        <div className="font-display text-base sm:text-lg font-bold leading-snug" style={{ color: '#0A1F1D' }}>
                          {cat.title}
                        </div>
                        <div className="text-[11px] font-semibold mt-0.5 leading-snug" style={{ color: cat.accentColor }}>
                          {cat.subtitle}
                        </div>
                        <div className="text-[10px] font-bold mt-2 opacity-75" style={{ color: '#0A1F1D' }}>
                          {cat.duas.length} doa →
                        </div>
                      </div>
                      <div className="relative z-10 shrink-0 self-center">
                        <DoaIllustration kind={cat.illustration} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 1. AL-MATHURAT */}
      {section === 'mathurat' && (
        <div className="space-y-3">
          <div className="qp-card rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setMathuratPeriod('pagi')}
                className="flex min-h-[40px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: mathuratPeriod === 'pagi' ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: mathuratPeriod === 'pagi' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                }}
              >
                <Sunrise className="h-3.5 w-3.5" aria-hidden="true" /> Pagi
              </button>
              <button
                type="button"
                onClick={() => setMathuratPeriod('petang')}
                className="flex min-h-[40px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold qp-touch"
                style={{
                  background: mathuratPeriod === 'petang' ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                  color: mathuratPeriod === 'petang' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                }}
              >
                <Sunset className="h-3.5 w-3.5" aria-hidden="true" /> Petang
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                {completedWirid}/{filteredMathurat.length}
              </span>
              <button
                type="button"
                onClick={() => setCounts({})}
                className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center qp-touch"
                style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink-muted)' }}
                title="Set semula bacaan"
                aria-label="Set semula bacaan Al-Mathurat"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {filteredMathurat.map((item) => {
            const count = counts[item.id] || 0
            const done = count >= item.repeat
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTapWirid(item)}
                className="w-full text-left rounded-2xl p-4 transition-all qp-touch"
                style={{
                  background: done ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                  border: `1px solid ${done ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold" style={{ color: done ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}>
                    {item.title}
                  </span>
                  <span
                    className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                    style={{
                      background: done ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                      color: done ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                    }}
                  >
                    {done ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                    {count}/{item.repeat}x
                  </span>
                </div>
                <p className="text-right font-arabic text-xl leading-[2.2]" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                  {item.arabic}
                </p>
                <p className="text-xs italic mt-1.5" style={{ color: 'var(--qp-accent)' }}>
                  {item.rumi}
                </p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                  {item.meaningMs}
                </p>
              </button>
            )
          })}
        </div>
      )}

      {/* 2. YASIN & TAHLIL */}
      {section === 'yasin' && (
        <div className="space-y-3">
          <div className="qp-card-hero rounded-3xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                  Surah Yasin · Surah 36 · 83 Ayat
                </div>
                <p className="text-right font-arabic text-2xl mt-1" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                  يس ۝ وَالْقُرْآنِ الْحَكِيمِ
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                  Buka teks penuh Surah Yasin dengan audio qari &amp; terjemahan Bahasa Melayu.
                </p>
              </div>
              <button
                type="button"
                onClick={openSurahYasin}
                className="flex-shrink-0 min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Baca Yasin
              </button>
            </div>
          </div>

          <div className="text-xs font-bold px-1" style={{ color: 'var(--qp-ink)' }}>
            Susunan Tahlil Ringkas Malaysia
          </div>
          {TAHLIL_STEPS.map((item) => (
            <div key={item.step} className="qp-card rounded-2xl p-4">
              <div className="text-xs font-bold mb-1.5" style={{ color: 'var(--qp-gold)' }}>
                {item.step}
              </div>
              <p className="text-right font-arabic text-lg leading-[2.1]" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                {item.arabic}
              </p>
              <p className="text-xs mt-1.5" style={{ color: 'var(--qp-ink-secondary)' }}>
                {item.note}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 3. KALKULATOR ZAKAT MALAYSIA — Qaasid 2-Column Bauhaus Cards */}
      {section === 'zakat' && (
        <div className="space-y-4">
          {/* Qaasid 2-Column Visual Bauhaus Category Cards: Emas vs Wang */}
          <div className="grid grid-cols-2 gap-3" data-testid="zakat-bauhaus-cards">
            <button
              type="button"
              onClick={() => setZakatCategory('emas')}
              aria-pressed={zakatCategory === 'emas'}
              className="relative overflow-hidden rounded-3xl p-4 sm:p-5 text-left min-h-[142px] flex flex-col justify-between transition-all qp-touch"
              style={{
                background: 'linear-gradient(145deg, #F0C65B 0%, #DFA431 100%)',
                color: '#0A1F1D',
                boxShadow: zakatCategory === 'emas' ? '0 0 0 3px var(--qp-terracotta)' : 'none',
              }}
            >
              <svg className="absolute right-2 bottom-2 opacity-25" width="74" height="62" viewBox="0 0 74 62" fill="none" aria-hidden="true">
                <polygon points="10,48 22,26 52,26 64,48" fill="#0A1F1D" />
                <polygon points="20,24 28,10 46,10 54,24" fill="#0A1F1D" />
                <circle cx="58" cy="14" r="6" fill="#FAF3E6" />
              </svg>
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: '#2E2B14' }}>
                Nisab 85g
              </span>
              <div className="relative z-10">
                <div className="font-display text-xl sm:text-2xl font-bold leading-tight">Emas &amp; Perak</div>
                <div className="text-xs font-semibold mt-0.5 opacity-80">Simpanan &amp; Uruf</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setZakatCategory('wang')}
              aria-pressed={zakatCategory === 'wang'}
              className="relative overflow-hidden rounded-3xl p-4 sm:p-5 text-left min-h-[142px] flex flex-col justify-between transition-all qp-touch"
              style={{
                background: 'linear-gradient(145deg, #74D5C7 0%, #3EA89C 100%)',
                color: '#0A1F1D',
                boxShadow: zakatCategory === 'wang' ? '0 0 0 3px var(--qp-terracotta)' : 'none',
              }}
            >
              <svg className="absolute right-2 bottom-2 opacity-25" width="74" height="62" viewBox="0 0 74 62" fill="none" aria-hidden="true">
                <rect x="8" y="18" width="56" height="32" rx="6" fill="#0A1F1D" />
                <circle cx="36" cy="34" r="9" fill="#FAF3E6" />
                <rect x="18" y="10" width="38" height="6" rx="3" fill="#0A1F1D" />
              </svg>
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: '#0B3530' }}>
                Kadar 2.5%
              </span>
              <div className="relative z-10">
                <div className="font-display text-xl sm:text-2xl font-bold leading-tight">Pendapatan &amp; Wang</div>
                <div className="text-xs font-semibold mt-0.5 opacity-80">Gaji &amp; Simpanan</div>
              </div>
            </button>
          </div>

          <div className="qp-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                {zakatCategory === 'emas'
                  ? 'Kiraan Zakat Emas Simpanan Malaysia (2.5%)'
                  : 'Kiraan Zakat Pendapatan & Simpanan (2.5%)'}
              </h3>
            </div>

            {zakatCategory === 'emas' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Berat Emas Simpanan (gram)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={goldGrams}
                    onChange={(e) => setGoldGrams(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                      color: 'var(--qp-ink)',
                    }}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Harga Emas Semasa (RM / gram)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={goldPricePerGram}
                    onChange={(e) => setGoldPricePerGram(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                      color: 'var(--qp-ink)',
                    }}
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: 'pendapatan', label: 'Zakat Pendapatan' },
                    { id: 'simpanan', label: 'Zakat Simpanan' },
                  ] as const).map((t) => {
                    const active = wangSubType === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setWangSubType(t.id)}
                        className="min-h-[42px] rounded-xl text-xs font-bold qp-touch"
                        style={{
                          background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                          color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                          border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                        }}
                      >
                        {t.label}
                      </button>
                    )
                  })}
                </div>

                {wangSubType === 'pendapatan' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                        Pendapatan Kasar Bulanan (RM)
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={monthlyIncome}
                        onChange={(e) => setMonthlyIncome(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                        style={{
                          background: 'var(--qp-surface-elevated)',
                          border: '1px solid var(--qp-border)',
                          color: 'var(--qp-ink)',
                        }}
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                        Tolakan Had Kifayah &amp; KWSP Tahunan (RM)
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={annualDeductions}
                        onChange={(e) => setAnnualDeductions(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                        style={{
                          background: 'var(--qp-surface-elevated)',
                          border: '1px solid var(--qp-border)',
                          color: 'var(--qp-ink)',
                        }}
                      />
                    </label>
                  </div>
                ) : (
                  <label className="block">
                    <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                      Baki Simpanan Cukup Haul Setahun (RM)
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={savingsAmount}
                      onChange={(e) => setSavingsAmount(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                      style={{
                        background: 'var(--qp-surface-elevated)',
                        border: '1px solid var(--qp-border)',
                        color: 'var(--qp-ink)',
                      }}
                    />
                  </label>
                )}

                <label className="block">
                  <span className="text-xs font-medium block mb-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                    Kadar Nisab Semasa Negeri Anda (RM · anggaran 85g emas)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={nisabAmount}
                    onChange={(e) => setNisabAmount(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold tabular-nums outline-none"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      border: '1px solid var(--qp-border)',
                      color: 'var(--qp-ink)',
                    }}
                  />
                </label>
              </div>
            )}

            {/* Result Summary Card */}
            <div
              className="rounded-2xl p-4"
              style={{
                background: isWajibZakat ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                border: `1px solid ${isWajibZakat ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold" style={{ color: isWajibZakat ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}>
                  {isWajibZakat ? 'Wajib Zakat (Melepasi Nisab)' : 'Belum Mencapai Nisab'}
                </span>
                <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--qp-ink-secondary)' }}>
                  Nilai Layak: RM {zakatBase.toLocaleString('ms-MY', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-3">
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                    Anggaran Zakat Tahunan (2.5%)
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                    RM {zakatAnnual.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                {zakatCategory === 'wang' && wangSubType === 'pendapatan' && isWajibZakat && (
                  <div className="text-right">
                    <div className="text-[11px]" style={{ color: 'var(--qp-ink-muted)' }}>
                      Potongan Bulanan
                    </div>
                    <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                      RM {zakatMonthly.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/bln
                    </div>
                  </div>
                )}
              </div>
              <p className="text-[11px] mt-2.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Anggaran rujukan sahaja. Sila sahkan kadar nisab rasmi negeri melalui PPZ-MAIWP atau Lembaga Zakat negeri anda.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. SEMAKAN HALAL JAKIM */}
      {section === 'halal' && (
        <div className="qp-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                Direktori Semakan Halal Rasmi JAKIM
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                Semak status pensijilan halal produk, premis makanan &amp; badan pensijilan luar negara yang diiktiraf JAKIM.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="https://myehalal.halal.gov.my/portal-halal/v1/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl p-3.5 min-h-[60px] flex items-center justify-between gap-2 transition-opacity hover:opacity-90"
              style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}
            >
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--qp-emerald)' }}>
                  Portal Rasmi MYeHALAL
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-secondary)' }}>
                  Semak produk &amp; premis halal Malaysia
                </div>
              </div>
              <ExternalLink className="h-4 w-4 flex-shrink-0" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
            </a>

            <a
              href="https://www.islam.gov.my"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl p-3.5 min-h-[60px] flex items-center justify-between gap-2 transition-opacity hover:opacity-90"
              style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}
            >
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                  Portal Rasmi JAKIM
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-ink-secondary)' }}>
                  Rujukan fatwa, e-Solat &amp; khutbah
                </div>
              </div>
              <ExternalLink className="h-4 w-4 flex-shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </motion.div>
  )
}
