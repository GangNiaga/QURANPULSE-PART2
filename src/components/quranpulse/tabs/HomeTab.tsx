'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  Share2, Bookmark, Flame, Star, Volume2, Headphones,
  Zap, Shield, ExternalLink, Sparkles,
  Check, MessageCircle, AudioLines, Languages, FileAudio, Search, ChevronRight, QrCode, Image as ImageIcon,
} from 'lucide-react'
import {
  QpQuranIcon,
  QpUstazAiIcon,
  QpIqraIcon,
  QpTasbihIcon,
  QpQiblaIcon,
  QpFahamiIcon,
  QpWakafIcon,
  QpCalendarIcon,
  QpEdgeAiIcon,
} from '@/components/quranpulse/icons/QuranPulseIcons'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { getDailyVerse, getIslamicGreeting } from '@/lib/quran-data'
import { calculateKhatamPlan, KHATAM_PRESETS } from '@/lib/khatam-planner'
import { lookupQuranWord } from '@/lib/quran-vocab'
import { WAKAF_PACKAGES, summarizeWakafImpact } from '@/lib/wakaf-data'
import { jakimService } from '@/lib/jakim-service'
import { getMalaysiaSeasonalContext } from '@/lib/malaysia-seasonal'
import { PrayerCountdownCard } from '@/components/quranpulse/PrayerCountdownCard'
import { EditorialHikmahCard } from '@/components/quranpulse/EditorialHikmahCard'
import { HomeMobileCockpit } from '@/components/quranpulse/HomeMobileCockpit'
import { GeometricDivider } from '@/components/quranpulse/BrandMotifs'
import { TngQrPaymentModal } from '@/components/quranpulse/TngQrPaymentModal'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import { buildWakafIdempotencyKey } from '@/lib/api-contract'
import {
  BESPOKE_3D_ASSETS,
  IBADAH_CHECKLIST_ITEMS,
  summarizeIbadahChecklist,
} from '@/lib/mobile-cockpit'
import type { TngReceiptData } from '@/lib/tng-qr'

const HOME_HADITHS = [
  { text: 'Sesungguhnya amalan itu bergantung kepada niatnya.', source: 'Riwayat Bukhari & Muslim' },
  { text: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lain.', source: 'Riwayat Ahmad' },
  { text: 'Senyummu kepada saudaramu adalah sedekah.', source: 'Riwayat At-Tirmidzi' },
  { text: 'Harta tidak akan berkurang kerana sedekah.', source: 'Riwayat Muslim' },
  { text: 'Orang mukmin yang paling sempurna imannya ialah yang paling baik akhlaknya.', source: 'Riwayat Abu Daud' },
  { text: 'Sesungguhnya Allah itu indah dan mencintai keindahan.', source: 'Riwayat Muslim' },
  { text: 'Janganlah kamu marah. Janganlah kamu marah.', source: 'Riwayat Bukhari' },
  { text: 'Barangsiapa yang menempuh jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan ke syurga.', source: 'Riwayat Muslim' },
  { text: 'Dua nikmat yang kebanyakan manusia tertipu padanya: nikmat sihat dan nikmat waktu lapang.', source: 'Riwayat Bukhari' },
  { text: 'Sesungguhnya Allah tidak melihat kepada rupa dan harta kamu, tetapi Dia melihat kepada hati dan amalan kamu.', source: 'Riwayat Muslim' },
]

const DAILY_CHALLENGES = [
  { title: 'Baca 10 ayat Al-Quran', xp: 30 },
  { title: 'Pelajari 5 perkataan Fahami Solat', xp: 25 },
  { title: 'Solat Dhuha 2 rakaat', xp: 25 },
  { title: 'Bertasbih 33 kali selepas solat', xp: 15 },
  { title: 'Baca Al-Mathurat pagi/petang', xp: 30 },
  { title: 'Bersedekah hari ini', xp: 35 },
  { title: 'Catat 1 refleksi Jurnal Tadabbur', xp: 30 },
]

export function HomeTab() {
  // Scoped Zustand selector via useShallow — only re-renders when HomeTab slices change
  const {
    streak, xp, level, lastReadSurah, lastReadAyah, lastReadSurahName,
    khatamPagesCount, khatamTargetDays, menstruationPause, masteredVocabCount,
    tasbihCount, tasbihTarget, tasbihTotal, incrementTasbih,
    ibadahChecklistLogs, toggleIbadahChecklist,
    bookmarkedIds, wakafPledges, addWakafPledge, setActiveTab, setIbadahView, setQuranInitialMode, jumpToQuranAyah,
    askUstazAboutVerse, openUstazMode, addXp, markPageRead, setKhatamTargetDays, toggleBookmark,
    openKhatamStudio, setQuickSetupOpen, hasCompletedSetup, alKahfiMilestones, toggleAlKahfiMilestone,
  } = useQuranPulseStore(
    useShallow((s) => ({
      streak: s.streak,
      xp: s.xp,
      level: s.level,
      lastReadSurah: s.lastReadSurah,
      lastReadAyah: s.lastReadAyah,
      lastReadSurahName: s.lastReadSurahName,
      khatamPagesCount: s.khatamPages.length,
      khatamTargetDays: s.khatamTargetDays,
      menstruationPause: s.menstruationPause,
      masteredVocabCount: s.masteredVocabIds.length,
      tasbihCount: s.tasbihCount,
      tasbihTarget: s.tasbihTarget,
      tasbihTotal: s.tasbihTotal,
      incrementTasbih: s.incrementTasbih,
      ibadahChecklistLogs: s.ibadahChecklistLogs,
      toggleIbadahChecklist: s.toggleIbadahChecklist,
      bookmarkedIds: s.bookmarkedIds,
      wakafPledges: s.wakafPledges,
      addWakafPledge: s.addWakafPledge,
      setActiveTab: s.setActiveTab,
      setIbadahView: s.setIbadahView,
      setQuranInitialMode: s.setQuranInitialMode,
      jumpToQuranAyah: s.jumpToQuranAyah,
      askUstazAboutVerse: s.askUstazAboutVerse,
      openUstazMode: s.openUstazMode,
      addXp: s.addXp,
      markPageRead: s.markPageRead,
      setKhatamTargetDays: s.setKhatamTargetDays,
      toggleBookmark: s.toggleBookmark,
      openKhatamStudio: s.openKhatamStudio,
      setQuickSetupOpen: s.setQuickSetupOpen,
      hasCompletedSetup: s.hasCompletedSetup,
      alKahfiMilestones: s.alKahfiMilestones,
      toggleAlKahfiMilestone: s.toggleAlKahfiMilestone,
    }))
  )

  const [mounted, setMounted] = useState(false)
  const [showWordBreakdown, setShowWordBreakdown] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)
  const [challengeClaimed, setChallengeClaimed] = useState(false)
  const [showQuickTngModal, setShowQuickTngModal] = useState(false)
  const [showDailyPosterModal, setShowDailyPosterModal] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const featuredWakafPkg = WAKAF_PACKAGES[2]
  const quickTngRequest = useMemo(
    () => ({
      title: featuredWakafPkg.title,
      merchantName: featuredWakafPkg.organization,
      amountRm: featuredWakafPkg.unitPriceRm,
      officialUrl: featuredWakafPkg.officialUrl,
      initialMode: 'qr' as const,
      xpReward: 35,
    }),
    [featuredWakafPkg]
  )

  const handleQuickTngConfirmed = (receipt: TngReceiptData) => {
    const today = new Date().toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    addWakafPledge({
      idempotencyKey: buildWakafIdempotencyKey(receipt.transactionId, featuredWakafPkg.id),
      category: featuredWakafPkg.category,
      packageId: featuredWakafPkg.id,
      title: featuredWakafPkg.title,
      quantity: 1,
      amountRm: receipt.amountRm,
      dedicationType: 'diri',
      dedicatedTo: 'Diri Sendiri',
      organization: featuredWakafPkg.organization,
      status: 'disalurkan',
      date: today,
      note: `QR TnG (${receipt.transactionId})`,
    })
    addXp(35)
  }

  const greeting = useMemo(() => (mounted ? getIslamicGreeting() : 'Assalamualaikum'), [mounted])
  const dailyVerse = useMemo(() => (mounted ? getDailyVerse(new Date().getDate()) : null), [mounted])
  const dayOfYear = useMemo(() => {
    if (!mounted) return 0
    return Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24))
  }, [mounted])
  const hadith = HOME_HADITHS[dayOfYear % HOME_HADITHS.length]
  const challenge = DAILY_CHALLENGES[dayOfYear % DAILY_CHALLENGES.length]
  const hijriObj = useMemo(() => (mounted ? jakimService.gregorianToHijri(new Date()) : null), [mounted])
  const hijriDate = useMemo(() => {
    if (!hijriObj) return ''
    return `${hijriObj.day} ${hijriObj.monthNameMs} ${hijriObj.year}H`
  }, [hijriObj])
  const seasonalCard = useMemo(() => {
    if (!mounted || !hijriObj) return null
    return getMalaysiaSeasonalContext(new Date(), hijriObj)
  }, [mounted, hijriObj])
  const gregorianDate = useMemo(() => {
    if (!mounted) return ''
    return new Date().toLocaleDateString('ms-MY', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }, [mounted])

  const khatamPlan = useMemo(
    () => calculateKhatamPlan(khatamPagesCount, khatamTargetDays),
    [khatamPagesCount, khatamTargetDays]
  )
  const wakafSummary = useMemo(() => summarizeWakafImpact(wakafPledges), [wakafPledges])
  const todayKey = useMemo(() => (mounted ? new Date().toISOString().slice(0, 10) : ''), [mounted])
  const todayChecklistIds = useMemo(
    () => (todayKey ? ibadahChecklistLogs[todayKey] || [] : []),
    [todayKey, ibadahChecklistLogs]
  )
  const checklistSummary = useMemo(
    () => summarizeIbadahChecklist(todayChecklistIds),
    [todayChecklistIds]
  )
  const handleToggleChecklistItem = (itemId: string) => {
    if (!todayKey) return
    const wasChecked = todayChecklistIds.includes(itemId)
    toggleIbadahChecklist(todayKey, itemId)
    if (!wasChecked) {
      const meta = IBADAH_CHECKLIST_ITEMS.find((i) => i.id === itemId)
      if (meta) addXp(meta.xp)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0)
    return () => {
      clearTimeout(timer)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current)
        audioUrlRef.current = null
      }
    }
  }, [])

  // Fixed: /api/tts returns raw binary audio/wav, not JSON
  const handlePlayDailyVerse = async () => {
    if (!dailyVerse) return
    setAudioError(null)
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
      setIsPlayingAudio(false)
      return
    }
    setAudioLoading(true)
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: dailyVerse.arabic, voice: 'Kore' }),
      })
      if (!res.ok) {
        throw new Error('Audio tidak tersedia')
      }
      const contentType = res.headers.get('content-type') || ''
      let audioSrc = ''
      if (contentType.includes('application/json')) {
        const data = await res.json()
        if (data.audioBase64) {
          audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
        }
      } else {
        const blob = await res.blob()
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
        audioSrc = URL.createObjectURL(blob)
        audioUrlRef.current = audioSrc
      }
      if (!audioSrc) throw new Error('Audio kosong')

      const audio = new Audio(audioSrc)
      audioRef.current = audio
      audio.onended = () => setIsPlayingAudio(false)
      audio.onerror = () => {
        setIsPlayingAudio(false)
        setAudioError('Gagal memainkan audio bacaan.')
      }
      setIsPlayingAudio(true)
      await audio.play()
    } catch {
      setIsPlayingAudio(false)
      setAudioError('Audio bacaan tidak dapat dimuat buat masa ini.')
    } finally {
      setAudioLoading(false)
    }
  }

  const handleShareDailyVerse = async () => {
    if (!dailyVerse) return
    const shareText = `Ayat Hari Ini (${dailyVerse.reference})\n\n${dailyVerse.arabic}\n\n"${dailyVerse.translationMs}"\n\n— QuranPulse Malaysia`
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `Ayat Hari Ini — ${dailyVerse.reference}`, text: shareText })
        setShareFeedback('Dikongsi!')
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
        setShareFeedback('Disalin!')
      }
      setTimeout(() => setShareFeedback(null), 2500)
    } catch {
      // User cancelled share sheet
    }
  }

  const quickActions = [
    {
      icon: <QpQuranIcon size={21} className="h-5 w-5" active />,
      label: 'Baca Quran',
      accentBg: 'var(--qp-accent-bg)',
      accentColor: 'var(--qp-accent)',
      onClick: () => {
        setQuranInitialMode('surah')
        setActiveTab('quran')
      },
    },
    {
      icon: <QpFahamiIcon size={21} className="h-5 w-5" />,
      label: 'Fahami Solat',
      accentBg: 'var(--qp-gold-bg)',
      accentColor: 'var(--qp-gold)',
      onClick: () => {
        setQuranInitialMode('vocab')
        setActiveTab('quran')
      },
    },
    {
      icon: <QpIqraIcon size={21} className="h-5 w-5" active />,
      label: 'Iqra Digital',
      accentBg: 'var(--qp-emerald-bg)',
      accentColor: 'var(--qp-emerald)',
      onClick: () => setActiveTab('iqra'),
    },
    {
      icon: <QpUstazAiIcon size={21} className="h-5 w-5" active />,
      label: 'Ustaz AI',
      accentBg: 'var(--qp-purple-bg)',
      accentColor: 'var(--qp-purple)',
      onClick: () => setActiveTab('ustaz-ai'),
    },
    {
      icon: <QpTasbihIcon size={21} className="h-5 w-5" />,
      label: 'Tasbih',
      accentBg: 'var(--qp-accent-bg)',
      accentColor: 'var(--qp-accent)',
      onClick: () => {
        setIbadahView('tasbih')
        setActiveTab('ibadah')
      },
    },
    {
      icon: <QpQiblaIcon size={21} className="h-5 w-5" />,
      label: 'Kiblat',
      accentBg: 'var(--qp-gold-bg)',
      accentColor: 'var(--qp-gold)',
      onClick: () => {
        setIbadahView('qibla')
        setActiveTab('ibadah')
      },
    },
  ]

  const activityData = useMemo(() => {
    const weekDays = ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd']
    if (!mounted) {
      return weekDays.map((day) => ({ day, level: 0, active: false }))
    }
    const dayOfWeek = new Date().getDay()
    const seed = new Date().getDate()
    const seededRand = (i: number) => ((seed * (i + 1) * 7 + 13) % 4) + 1
    return Array.from({ length: 7 }).map((_, i) => {
      const adjustedIdx = (i + 1) % 7
      const isActive = adjustedIdx <= dayOfWeek || adjustedIdx === 0
      return {
        day: weekDays[i],
        level: isActive ? seededRand(i) : 0,
        active: isActive,
      }
    })
  }, [mounted])

  const dailyVerseBookmarkId = dailyVerse ? `daily-${dailyVerse.reference}` : ''
  const isDailyVerseSaved = dailyVerse ? bookmarkedIds.includes(dailyVerseBookmarkId) : false

  return (
    <div className="flex flex-1 min-h-0 flex-col">
      {/* MOBILE-FIRST ZERO-SCROLL 100dvh COCKPIT (< lg) */}
      <HomeMobileCockpit
        mounted={mounted}
        lastReadSurah={lastReadSurah}
        lastReadSurahName={lastReadSurahName}
        lastReadAyah={lastReadAyah}
        khatamPagesCount={khatamPagesCount}
        khatamTargetDays={khatamTargetDays}
        khatamPlan={khatamPlan}
        tasbihCount={tasbihCount}
        tasbihTarget={tasbihTarget}
        tasbihTotal={tasbihTotal}
        streak={streak}
        xp={xp}
        level={level}
        menstruationPause={menstruationPause}
        dayOfYear={dayOfYear}
        dailyVerse={dailyVerse}
        hadith={hadith}
        challenge={challenge}
        challengeClaimed={challengeClaimed}
        seasonalCard={seasonalCard}
        activityData={activityData}
        isPlayingAudio={isPlayingAudio}
        audioLoading={audioLoading}
        audioError={audioError}
        shareFeedback={shareFeedback}
        onPlayDailyVerse={() => void handlePlayDailyVerse()}
        onShareDailyVerse={() => void handleShareDailyVerse()}
        onOpenDailyPoster={() => setShowDailyPosterModal(true)}
        onOpenQuickTng={() => setShowQuickTngModal(true)}
        onOpenQuran={(mode) => {
          if (mode === 'surah') {
            jumpToQuranAyah(lastReadSurah || 1, lastReadAyah || 1)
          } else {
            setQuranInitialMode(mode)
            setActiveTab('quran')
          }
          addXp(5)
        }}
        onOpenIbadah={(view) => {
          setIbadahView(view)
          setActiveTab('ibadah')
        }}
        onOpenUstaz={(mode) => openUstazMode(mode)}
        onAskUstaz={(prompt) => askUstazAboutVerse(prompt)}
        onMarkNextKhatamPage={() => {
          const nextPage = Math.min(604, khatamPagesCount + 1)
          markPageRead(nextPage)
          addXp(10)
        }}
        onSetKhatamTargetDays={(days) => setKhatamTargetDays(days)}
        onClaimChallenge={() => {
          if (!challengeClaimed) {
            setChallengeClaimed(true)
            addXp(challenge.xp)
          }
        }}
        onApplyHikmahXp={() => addXp(20)}
        onIncrementTasbih={() => {
          incrementTasbih()
          addXp(1)
        }}
        todayChecklistIds={todayChecklistIds}
        onToggleChecklistItem={handleToggleChecklistItem}
      />

      {/* DESKTOP EXPANDED MULTI-COLUMN COCKPIT (>= lg) */}
      <div className="hidden lg:block qp-scroll flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pb-8 pt-4 lg:pt-6 space-y-5">
      {/* 1. Editorial Page Header (Primary H1 + Unboxed Metadata) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p
            className="font-arabic text-lg leading-relaxed"
            style={{ color: 'var(--qp-gold)', direction: 'rtl', textAlign: 'left' }}
            lang="ar"
          >
            بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 text-balance"
            style={{ color: 'var(--qp-ink)' }}
          >
            {greeting}
          </h1>
          {mounted && (
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs font-medium"
              style={{ color: 'var(--qp-ink-muted)' }}
            >
              <span className="font-semibold" style={{ color: 'var(--qp-gold)' }}>
                {hijriDate}
              </span>
              <span aria-hidden="true">·</span>
              <span>{gregorianDate}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Tahap {level}</span>
              {menstruationPause && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold" style={{ color: 'var(--qp-rose)' }}>
                    Mod Rehat Aktif
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="desktop-quick-setup-btn"
            onClick={() => setQuickSetupOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-touch"
            style={{
              background: hasCompletedSetup ? 'var(--qp-surface)' : 'var(--qp-gold-bg)',
              color: hasCompletedSetup ? 'var(--qp-ink-secondary)' : 'var(--qp-gold)',
              border: `1px solid ${hasCompletedSetup ? 'var(--qp-border)' : 'var(--qp-gold-border)'}`,
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{hasCompletedSetup ? 'Ubah Zon & Qari' : 'Tetapan Pantas 20s'}</span>
          </button>
        </div>
      </div>

      {/* 2. Primary Above-the-Fold Focal Anchor: Celestial Prayer Arc Hero + Khatam Planner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex-1">
            <PrayerCountdownCard mounted={mounted} />
          </div>
        </div>

        {/* Perancang Khatam Pintar */}
        <section
          aria-label="Perancang Khatam Al-Quran"
          className="lg:col-span-5 qp-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={BESPOKE_3D_ASSETS.khatamEmblem}
                  alt=""
                  width={40}
                  height={40}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 object-contain drop-shadow-md"
                />
                <h2 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Perancang Khatam
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextPage = Math.min(604, khatamPagesCount + 1)
                  markPageRead(nextPage)
                  addXp(10)
                }}
                className="min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
              >
                +1 Muka Dibaca
              </button>
            </div>

            {/* Segmented preset buttons — wrap cleanly, >= 44px height */}
            <div className="flex flex-wrap gap-1.5 mb-3.5" role="group" aria-label="Tempoh sasaran khatam">
              {KHATAM_PRESETS.map((preset) => {
                const active = khatamTargetDays === preset.days
                return (
                  <button
                    key={preset.days}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKhatamTargetDays(preset.days)}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors qp-touch"
                    style={{
                      background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                      color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                      border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                    }}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div
              className="h-2.5 rounded-full overflow-hidden"
              style={{ background: 'var(--qp-surface-elevated)' }}
              role="progressbar"
              aria-valuenow={khatamPlan.percentComplete}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kemajuan khatam Al-Quran"
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(2, khatamPlan.percentComplete)}%`,
                  background: 'var(--qp-gold-solid)',
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 mt-2.5 text-xs">
              <span style={{ color: 'var(--qp-ink-secondary)' }} className="tabular-nums">
                <strong style={{ color: 'var(--qp-ink)' }}>{khatamPlan.pagesPerDay} muka/hari</strong> (~{khatamPlan.pagesPerPrayer}/solat)
              </span>
              <span className="font-semibold tabular-nums" style={{ color: 'var(--qp-gold)' }}>
                {khatamPlan.pagesRead}/604 ({khatamPlan.percentComplete}%)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
              <button
                type="button"
                data-testid="home-khatam-solat-btn"
                onClick={() => openKhatamStudio('solat')}
                className="min-h-[38px] px-2 rounded-xl text-[11px] font-bold qp-touch"
                style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)', border: '1px solid var(--qp-gold-border)' }}
              >
                Jadual 5 Solat
              </button>
              <button
                type="button"
                data-testid="home-khatam-offline-btn"
                onClick={() => openKhatamStudio('offline')}
                className="min-h-[38px] px-2 rounded-xl text-[11px] font-bold qp-touch"
                style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)', border: '1px solid var(--qp-emerald-border)' }}
              >
                Pek Offline
              </button>
              <button
                type="button"
                data-testid="home-khatam-halaqah-btn"
                onClick={() => openKhatamStudio('halaqah')}
                className="min-h-[38px] px-2 rounded-xl text-[11px] font-bold qp-touch"
                style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
              >
                Halaqah 30J
              </button>
            </div>
          </div>
        </section>

      </div>

      {/* 3. Peeking Focus Cards on Mobile (Qaasid Pattern) / Clean 3-Col Grid on Desktop */}
      <div className="qp-peeking-deck flex overflow-x-auto snap-x snap-mandatory gap-3 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          className="qp-card min-w-[82%] sm:min-w-0 snap-start rounded-2xl p-4 text-left min-h-[104px] flex flex-col justify-between gap-2 qp-touch"
          onClick={() => {
            jumpToQuranAyah(lastReadSurah || 1, lastReadAyah || 1)
            addXp(5)
          }}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>
              <QpQuranIcon size={16} className="h-4 w-4 shrink-0" active />
              <span>Sambung Baca</span>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold truncate" style={{ color: 'var(--qp-ink)' }}>
              {lastReadSurah ? lastReadSurahName : 'Al-Fatihah'}
            </div>
            <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
              Ayat {lastReadAyah || 1} · Ketik untuk sambung
            </div>
          </div>
        </button>

        <button
          type="button"
          className="qp-card min-w-[82%] sm:min-w-0 snap-start rounded-2xl p-4 text-left min-h-[104px] flex flex-col justify-between gap-2 qp-touch"
          style={{ borderColor: 'var(--qp-gold-border)' }}
          onClick={() => {
            setQuranInitialMode('vocab')
            setActiveTab('quran')
          }}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
              <QpFahamiIcon size={16} className="h-4 w-4 shrink-0" />
              <span>Fahami Solat</span>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
              {masteredVocabCount} Perkataan Dikuasai
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
              Latihan 5 minit sehari · Percuma
            </div>
          </div>
        </button>

        {/* Wakaf Al-Quran & QR TnG Focus Card */}
        <div
          className="qp-card min-w-[86%] sm:min-w-0 sm:col-span-2 lg:col-span-1 snap-start rounded-2xl p-4 min-h-[104px] flex flex-col justify-between gap-2.5"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <button
            type="button"
            onClick={() => {
              setIbadahView('wakaf')
              setActiveTab('ibadah')
              if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(5)
            }}
            className="min-h-[44px] text-left min-w-0 qp-touch"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                <QpWakafIcon size={16} className="h-4 w-4 shrink-0" />
                <span>Wakaf &amp; Fidyah MY</span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-ink-muted)' }} aria-hidden="true" />
            </div>
            <div className="text-sm font-bold leading-snug mt-1 truncate" style={{ color: 'var(--qp-ink)' }}>
              {wakafSummary.totalRm > 0
                ? `${wakafSummary.totalMushaf} Naskhah · RM${wakafSummary.totalRm.toFixed(0)}`
                : 'Wakaf Mushaf Nasyrul Quran'}
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuickTngModal(true)}
              className="flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-white whitespace-nowrap qp-touch"
              style={{ background: '#005ABF' }}
            >
              <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Bayar QR TnG</span>
            </button>
            <button
              type="button"
              aria-label="Buka halaman Wakaf Al-Quran dan Fidyah"
              onClick={() => {
                setIbadahView('wakaf')
                setActiveTab('ibadah')
              }}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
              style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
            >
              Kira Fidyah
            </button>
          </div>
        </div>
      </div>

      {/* 3B. Kad Bermusim Malaysia (Jumaat / Ramadhan / Syawal / Zulhijjah / Tabayyun) */}
      {mounted && seasonalCard && (
        <section
          aria-label="Kad Bermusim Malaysia"
          className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5"
          style={{ borderColor: 'var(--qp-emerald-border)', background: 'var(--qp-surface)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-emerald)' }}>
                <QpCalendarIcon size={15} className="h-4 w-4 shrink-0" />
                <span>{seasonalCard.badge}</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                {seasonalCard.title}
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                {seasonalCard.fridayNote || seasonalCard.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {seasonalCard.actions.map((act, idx) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    if (act.target.type === 'quran') {
                      jumpToQuranAyah(18, 1)
                    } else {
                      setIbadahView(act.target.view)
                      setActiveTab('ibadah')
                    }
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                  style={{
                    background: idx === 0 ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                    color: idx === 0 ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                    border: `1px solid ${idx === 0 ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                  }}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
          {seasonalCard.isFriday && (
            <div className="w-full pt-3 flex flex-wrap items-center justify-between gap-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
              <span className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                Jejak Al-Kahfi Jumaat ({alKahfiMilestones.length}/4 bahagian):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { step: 1, label: 'Ayat 1–10', ayah: 1 },
                  { step: 2, label: 'Ayat 11–50', ayah: 11 },
                  { step: 3, label: 'Ayat 51–100', ayah: 51 },
                  { step: 4, label: 'Ayat 101–110', ayah: 101 },
                ].map((m) => {
                  const done = alKahfiMilestones.includes(m.step)
                  return (
                    <button
                      key={m.step}
                      type="button"
                      onClick={() => {
                        toggleAlKahfiMilestone(m.step)
                        if (!done) addXp(15)
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 qp-touch"
                      style={{
                        background: done ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                        color: done ? 'var(--qp-emerald)' : 'var(--qp-ink-secondary)',
                        border: `1px solid ${done ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                      }}
                    >
                      {done && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{m.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <GeometricDivider />

      {/* 4. Quick Actions Grid (3 cols mobile, 6 cols desktop) */}
      <section aria-labelledby="quick-actions-heading">
        <h2
          id="quick-actions-heading"
          className="text-sm font-bold mb-2.5"
          style={{ color: 'var(--qp-ink)' }}
        >
          Aksi Pantas
        </h2>
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5">
          {quickActions.map((action) => (
            <button
              key={action.label}
              type="button"
              className="qp-card flex flex-col items-center justify-center gap-2 rounded-2xl p-3.5 min-h-[88px] qp-touch"
              onClick={() => {
                action.onClick()
                addXp(2)
                if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(5)
              }}
            >
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center"
                style={{ background: action.accentBg, color: action.accentColor }}
              >
                {action.icon}
              </div>
              <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--qp-ink)' }}>
                {action.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 4B. Alat AI Suara & Pintar (2x2 mobile thumb grid, 4-col desktop) */}
      <section aria-labelledby="ai-suite-heading">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2
            id="ai-suite-heading"
            className="text-sm font-bold"
            style={{ color: 'var(--qp-ink)' }}
          >
            Alat AI Suara &amp; Pintar
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openUstazMode('edge-studio')}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap qp-touch"
              style={{
                background: 'var(--qp-emerald-bg)',
                color: 'var(--qp-emerald)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <QpEdgeAiIcon size={15} className="h-4 w-4" />
              <span>Edge AI &amp; WebMCP</span>
            </button>
            <button
              type="button"
              onClick={() => openUstazMode('chat')}
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
              style={{ color: 'var(--qp-gold)' }}
            >
              Buka Ustaz AI
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              mode: 'voice' as const,
              title: 'Bicara Suara',
              desc: 'Perbualan suara dua hala',
              icon: <AudioLines className="h-5 w-5" aria-hidden="true" />,
              bg: 'var(--qp-gold-bg)',
              color: 'var(--qp-gold)',
            },
            {
              mode: 'translate' as const,
              title: 'Terjemah Langsung',
              desc: 'Khutbah Arab & Umrah',
              icon: <Languages className="h-5 w-5" aria-hidden="true" />,
              bg: 'var(--qp-emerald-bg)',
              color: 'var(--qp-emerald)',
            },
            {
              mode: 'transcribe' as const,
              title: 'Transkrip Audio',
              desc: 'Mikrofon & fail kuliah',
              icon: <FileAudio className="h-5 w-5" aria-hidden="true" />,
              bg: 'var(--qp-accent-bg)',
              color: 'var(--qp-accent)',
            },
            {
              mode: 'smart-search' as const,
              title: 'Carian Pintar',
              desc: 'Ayat, hadis & gambar',
              icon: <Search className="h-5 w-5" aria-hidden="true" />,
              bg: 'var(--qp-purple-bg)',
              color: 'var(--qp-purple)',
            },
          ].map((tool) => (
            <button
              key={tool.mode}
              type="button"
              onClick={() => {
                openUstazMode(tool.mode)
                if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(4)
              }}
              className="qp-card rounded-2xl p-3.5 min-h-[86px] text-left flex flex-col justify-between gap-2 qp-touch"
            >
              <div
                className="h-9 w-9 rounded-xl flex items-center justify-center"
                style={{ background: tool.bg, color: tool.color }}
              >
                {tool.icon}
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold leading-tight" style={{ color: 'var(--qp-ink)' }}>
                  {tool.title}
                </div>
                <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--qp-ink-muted)' }}>
                  {tool.desc}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. Daily Verse + Stats & Weekly Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Ayat Hari Ini */}
        {mounted && dailyVerse && (
          <section
            aria-label="Ayat Hari Ini"
            className="lg:col-span-7 qp-card rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--qp-accent)' }}>
                <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                Ayat Hari Ini
              </span>
              <span className="font-semibold" style={{ color: 'var(--qp-gold)' }}>
                {dailyVerse.reference}
              </span>
            </div>

            <p
              className="text-right text-2xl sm:text-3xl leading-[2.2] font-arabic"
              style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
              lang="ar"
            >
              {dailyVerse.arabic}
            </p>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
              {dailyVerse.translationMs}
            </p>

            {/* 44px Touch Target Action Row */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{
                  background: isPlayingAudio ? 'var(--qp-gold-solid)' : 'var(--qp-accent-bg)',
                  color: isPlayingAudio ? 'var(--qp-gold-ink)' : 'var(--qp-ink)',
                }}
                onClick={() => void handlePlayDailyVerse()}
                disabled={audioLoading}
              >
                {isPlayingAudio ? <Headphones className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                <span>{audioLoading ? 'Memuat...' : isPlayingAudio ? 'Henti' : 'Dengar'}</span>
              </button>

              <button
                type="button"
                aria-expanded={showWordBreakdown}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{ background: 'var(--qp-surface-elevated)', color: 'var(--qp-ink)' }}
                onClick={() => setShowWordBreakdown(!showWordBreakdown)}
              >
                <QpFahamiIcon size={16} className="h-4 w-4" />
                <span>{showWordBreakdown ? 'Tutup Kalimah' : 'Perkataan'}</span>
              </button>

              <button
                type="button"
                aria-pressed={isDailyVerseSaved}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{
                  background: isDailyVerseSaved ? 'var(--qp-gold-bg)' : 'var(--qp-surface-elevated)',
                  color: isDailyVerseSaved ? 'var(--qp-gold)' : 'var(--qp-ink)',
                }}
                onClick={() => {
                  toggleBookmark(dailyVerseBookmarkId)
                  addXp(3)
                }}
              >
                <Bookmark className="h-4 w-4" fill={isDailyVerseSaved ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{isDailyVerseSaved ? 'Disimpan' : 'Simpan'}</span>
              </button>

              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
                onClick={() => void handleShareDailyVerse()}
              >
                {shareFeedback ? <Check className="h-4 w-4" aria-hidden="true" /> : <Share2 className="h-4 w-4" aria-hidden="true" />}
                <span>{shareFeedback || 'Kongsi'}</span>
              </button>

              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)' }}
                onClick={() => setShowDailyPosterModal(true)}
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                <span>Poster 1080p</span>
              </button>

              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{ background: 'var(--qp-purple-bg)', color: 'var(--qp-purple)' }}
                onClick={() =>
                  askUstazAboutVerse(
                    `Tolong jelaskan tafsir ringkas dan pengajaran tadabbur untuk ayat ${dailyVerse.reference}: "${dailyVerse.arabic}" (${dailyVerse.translationMs})`
                  )
                }
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Tanya Ustaz AI</span>
              </button>
            </div>

            {audioError && (
              <p role="alert" className="text-xs font-medium" style={{ color: 'var(--qp-rose)' }}>
                {audioError}
              </p>
            )}

            {showWordBreakdown && (
              <div className="pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
                <div className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-accent)' }}>
                  Maksud Kalimah (Fahami Solat)
                </div>
                <div className="flex flex-wrap gap-2">
                  {dailyVerse.arabic.split(/\s+/).filter(Boolean).map((word, i) => {
                    const match = lookupQuranWord(word)
                    return (
                      <div
                        key={i}
                        className="px-3 py-2 rounded-xl text-center"
                        style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
                      >
                        <div className="font-arabic text-lg" style={{ color: 'var(--qp-ink)', direction: 'rtl' }} lang="ar">
                          {word}
                        </div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                          {match ? match.meaningMs : 'Kalimah Arab'}
                        </div>
                        {match && (
                          <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                            {match.transliteration}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Right Column: Streak + XP + Weekly Activity (hidden in Senior Mode for calm focus) */}
        <div className="lg:col-span-5 space-y-4 qp-hide-in-senior">
          <div className="grid grid-cols-2 gap-3">
            <div className="qp-card rounded-2xl p-4 relative overflow-hidden">
              <Flame className="h-8 w-8 absolute top-3 right-3 opacity-20" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
              <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {streak.toLocaleString('en-US')}
              </div>
              <div className="text-xs font-medium mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                {menstruationPause ? 'Streak Terlindung' : 'Hari Berturut-turut'}
              </div>
            </div>

            <div className="qp-card rounded-2xl p-4 relative overflow-hidden">
              <Star className="h-8 w-8 absolute top-3 right-3 opacity-20" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {xp.toLocaleString('en-US')}
              </div>
              <div className="text-xs font-medium mt-1 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                XP · Tahap {level}
              </div>
            </div>
          </div>

          <section aria-label="Senarai Semak Ibadah Harian" className="qp-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                Senarai Semak Ibadah Harian
              </h2>
              <span
                className="text-xs font-bold tabular-nums"
                style={{ color: checklistSummary.completed === checklistSummary.total ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
              >
                {checklistSummary.completed}/{checklistSummary.total} selesai
              </span>
            </div>
            <div className="space-y-1.5">
              {IBADAH_CHECKLIST_ITEMS.map((item) => {
                const checked = todayChecklistIds.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => handleToggleChecklistItem(item.id)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors qp-touch"
                    style={{
                      background: checked ? 'var(--qp-emerald-bg)' : 'var(--qp-surface-elevated)',
                      border: `1px solid ${checked ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                    }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-4 w-4 rounded flex items-center justify-center shrink-0"
                        style={{
                          background: checked ? 'var(--qp-emerald)' : 'transparent',
                          border: `1.5px solid ${checked ? 'var(--qp-emerald)' : 'var(--qp-border-strong)'}`,
                          color: '#ffffff',
                        }}
                      >
                        {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                      <span
                        className={`text-xs font-medium truncate ${checked ? 'line-through opacity-75' : ''}`}
                        style={{ color: 'var(--qp-ink)' }}
                      >
                        {item.label}
                      </span>
                    </span>
                    <span className="text-[10.5px] font-semibold tabular-nums shrink-0" style={{ color: checked ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}>
                      {checked ? '✓' : `+${item.xp} XP`}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section aria-label="Aktiviti Mingguan" className="qp-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                Aktiviti Mingguan
              </h2>
              <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Ibadah harian
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 items-end">
              {activityData.map((day, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <div
                    className="w-full max-w-[34px] rounded-md transition-all"
                    style={{
                      height: `${Math.max(10, day.level * 11)}px`,
                      background:
                        day.level === 0
                          ? 'var(--qp-surface-elevated)'
                          : day.level === 4
                            ? 'var(--qp-gold-solid)'
                            : 'var(--qp-accent-strong)',
                      opacity: day.level === 0 ? 1 : 0.4 + day.level * 0.15,
                    }}
                  />
                  <span className="text-xs font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                    {day.day}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 6. Editorial Teladan & Hikmah Card (Ash-Shiddiq Style) */}
      {mounted && (
        <EditorialHikmahCard
          dayIndex={dayOfYear}
          onApplyPractice={() => addXp(20)}
          onAskUstaz={(prompt) => askUstazAboutVerse(prompt)}
        />
      )}

      {/* 6B. Daily Challenge & Hadith */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <button
          type="button"
          className="qp-card rounded-2xl p-4 text-left flex flex-col justify-between min-h-[112px] qp-touch"
          style={{ borderColor: 'var(--qp-gold-border)' }}
          onClick={() => {
            if (!challengeClaimed) {
              setChallengeClaimed(true)
              addXp(challenge.xp)
            }
          }}
        >
          <div className="flex items-center justify-between gap-2 w-full mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
              <Zap className="h-4 w-4" aria-hidden="true" />
              Cabaran Hari Ini
            </span>
            <span
              className="text-xs font-semibold tabular-nums"
              style={{ color: challengeClaimed ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
            >
              {challengeClaimed ? 'Selesai' : `+${challenge.xp} XP`}
            </span>
          </div>
          <div className="text-sm font-semibold leading-snug" style={{ color: 'var(--qp-ink)' }}>
            {challenge.title}
          </div>
        </button>

        {mounted && (
          <section aria-label="Hadis Hari Ini" className="qp-card rounded-2xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>
                Hadis Hari Ini
              </h2>
              <button
                type="button"
                className="min-h-[44px] px-3 -mr-2 rounded-xl text-xs font-semibold whitespace-nowrap qp-touch"
                style={{ color: 'var(--qp-accent)' }}
                onClick={() => {
                  setIbadahView('hadith')
                  setActiveTab('ibadah')
                }}
              >
                Lihat Semua
              </button>
            </div>
            <p className="text-xs leading-relaxed italic line-clamp-3" style={{ color: 'var(--qp-ink-secondary)' }}>
              &ldquo;{hadith.text}&rdquo;
            </p>
            <p className="text-xs mt-2 font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
              — {hadith.source}
            </p>
          </section>
        )}
      </div>

      {/* 7. Quiet JAKIM Attribution Footer */}
      <footer
        className="rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
        style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
      >
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--qp-accent)' }}>
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Inisiatif Bebas · Rujukan e-Solat JAKIM &amp; Mazhab Syafie Malaysia</span>
          </div>
          <p style={{ color: 'var(--qp-ink-muted)' }}>
            QuranPulse bukan aplikasi rasmi JAKIM. Waktu solat merujuk e-Solat JAKIM. 100% bebas iklan &amp; patuh PDPA 2024. Rujuk pejabat mufti negeri untuk hukum rasmi.
          </p>
        </div>
        <a
          href="https://www.islam.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl font-semibold whitespace-nowrap"
          style={{ color: 'var(--qp-accent)', background: 'var(--qp-accent-bg)' }}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>islam.gov.my</span>
        </a>
      </footer>
      </div>
      <TngQrPaymentModal
        open={showQuickTngModal}
        request={quickTngRequest}
        onClose={() => setShowQuickTngModal(false)}
        onPaymentConfirmed={handleQuickTngConfirmed}
      />
      <VersePosterModal
        open={showDailyPosterModal}
        payload={
          dailyVerse
            ? {
                arabic: dailyVerse.arabic,
                translationMs: dailyVerse.translationMs,
                reference: dailyVerse.reference,
                eyebrow: 'AYAT HARI INI',
              }
            : null
        }
        onClose={() => setShowDailyPosterModal(false)}
        onOpenWakaf={() => {
          setIbadahView('wakaf')
          setActiveTab('ibadah')
        }}
      />
    </div>
  )
}
