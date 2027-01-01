'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { SURAH_LIST } from '@/lib/quran-data'
import type { WakafPledgeRecord } from '@/lib/wakaf-data'
import {
  createSanitizedProgressRecord,
  toggleStuckCellId,
  type IqraPaperTheme,
  type IqraProgressRecord,
  type IqraProgressStatus,
} from '@/lib/iqra-book-data'
import type { ArwahEntry, ArwahPronoun } from '@/lib/tahlil-data'
import {
  calculateNextReview,
  createInitialSRSRecord,
  type HafazanSRSItem,
} from '@/lib/srs-engine'
import {
  DEFAULT_ISLAMIC_VOCABULARY,
  USTAZ_AGENT_SKILLS,
  UMRAH_OFFLINE_PACKS,
  type IslamicVocabTerm,
  type KuliahNoteSynthesis,
} from '@/lib/edge-ai'
import type { QuranReciterId, QuranRepeatMode } from '@/lib/quran-reader-controls'
import {
  claimHalaqahJuz,
  createHalaqahCircle,
  toggleHalaqahJuzComplete,
  type HalaqahCircle,
} from '@/lib/smart-khatam'

export type {
  WakafPledgeRecord,
  IqraPaperTheme,
  IqraProgressRecord,
  IqraProgressStatus,
  ArwahEntry,
  ArwahPronoun,
  HafazanSRSItem,
  IslamicVocabTerm,
  KuliahNoteSynthesis,
  HalaqahCircle,
}
export type TabId = 'home' | 'quran' | 'ustaz-ai' | 'ibadah' | 'iqra'

// Alias for compatibility
export type ActiveTab = TabId

interface BookmarkedVerse {
  surahId: number
  verseNumber: number
}

interface BookmarkedSurah {
  surahId: number
}

export type HafazanLevel = 'new' | 'learning' | 'review' | 'mastered'

export interface HafazanVerseProgress {
  surahId: number
  verseNumber: number
  level: HafazanLevel
  lastReviewed: number // timestamp
  correctCount: number
  incorrectCount: number
  nextReview: number // timestamp
}

export interface TasbihSession {
  id: string
  dhikr: string
  count: number
  target: number
  timestamp: number
  category: string
}

type TasbihVibrationPattern = 'short' | 'medium' | 'long'

export type AppTheme = 'dark' | 'sepia' | 'light' | 'contrast'
export type IbadahSubTab =
  | 'hub'
  | 'prayer'
  | 'tracker'
  | 'amalan'
  | 'tahlil'
  | 'musafir'
  | 'qadha'
  | 'wakaf'
  | 'qibla'
  | 'tasbih'
  | 'kalendar'
  | 'hadith'
  | 'khutbah'
export type UstazSubMode = 'chat' | 'voice' | 'translate' | 'transcribe' | 'smart-search' | 'edge-studio' | 'journal'
export type PrayerKey = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'

export interface PersistedUstazMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  persona?: string
  timestamp: string
  modelUsed?: string
  searched?: boolean
  myhadithGrounded?: boolean
  sources?: Array<{ url: string; title?: string }>
}

export interface TadabburEntry {
  id: string
  date: string
  verseRef?: string
  prompt?: string
  note: string
}

export interface ChildProfile {
  id: string
  name: string
  age: number
  iqraBook: number
  completedPages: string[]
}

export interface CachedPrayerData {
  zone: string
  date: string
  data: {
    fajr: string
    syuruk: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    imsak?: string
    zone?: string
    date?: string
    hijri?: string
  }
}

interface QuranPulseState {
  // Navigation
  activeTab: TabId
  setActiveTab: (tab: TabId) => void

  // User profile
  userName: string
  setUserName: (name: string) => void
  xp: number
  level: number
  streak: number
  addXp: (amount: number) => void
  incrementStreak: () => void

  // Bookmarks
  bookmarkedVerses: BookmarkedVerse[]
  bookmarkedSurahs: BookmarkedSurah[]

  // Reading state
  lastReadSurah: number | null
  lastReadVerse: number | null
  lastReadAyah: number
  lastReadSurahName: string
  fontSize: 'small' | 'medium' | 'large'

  // Tasbih
  tasbihCount: number
  tasbihTarget: number
  tasbihTotal: number
  incrementTasbih: () => void
  resetTasbih: () => void
  setTasbihTarget: (target: number) => void

  // Tasbih settings (was missing — caused runtime errors)
  tasbihVibration: boolean
  setTasbihVibration: (v: boolean) => void
  tasbihSound: boolean
  setTasbihSound: (v: boolean) => void
  tasbihVibrationPattern: TasbihVibrationPattern
  setTasbihVibrationPattern: (p: TasbihVibrationPattern) => void
  tasbihSessions: TasbihSession[]
  addTasbihSession: (session: TasbihSession) => void

  // Iqra
  iqraBook: number
  iqraPage: number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void

  // IQRA Progress (persisted)
  iqraCompletedPages: string[]
  markIqraPageComplete: (pageKey: string) => void
  isIqraPageComplete: (pageKey: string) => boolean

  // IQRA Tajwid Mastery (persisted)
  iqraTajwidMastered: string[]
  markTajwidRuleMastered: (ruleId: string) => void
  toggleTajwidRuleMastered: (ruleId: string) => void
  isTajwidRuleMastered: (ruleId: string) => boolean

  // IQRA Hafazan Progress (persisted)
  iqraHafazanProgress: Record<number, number>
  updateIqraHafazanProgress: (surahId: number, verses: number) => void

  // IQRA Book-Format Reader, CBSA Stuck Cells, EBTA & Kad Kemajuan
  iqraPaperTheme: IqraPaperTheme
  setIqraPaperTheme: (theme: IqraPaperTheme) => void
  iqraStuckCells: string[]
  toggleIqraStuckCell: (cellId: string) => void
  clearIqraStuckForPage: (book: number, page: number) => void
  iqraEbtaPassed: number[]
  markIqraEbtaPassed: (book: number) => void
  iqraProgressRecords: IqraProgressRecord[]
  addIqraProgressRecord: (input: {
    profileId?: string
    profileName?: string
    book: number
    page: number
    status: IqraProgressStatus
    stuckCount?: number
    note?: string
    date?: string
  }) => IqraProgressRecord
  deleteIqraProgressRecord: (id: string) => void

  // UI
  showTasbihModal: boolean
  setShowTasbihModal: (show: boolean) => void

  // Prayer zone (JAKIM) — aliased for IbadahTab compatibility
  selectedZone: string
  setSelectedZone: (zone: string) => void
  // Aliases used by IbadahTab
  prayerZone: string
  setPrayerZone: (zone: string) => void

  // Hafazan progress (spaced repetition)
  hafazanProgress: HafazanVerseProgress[]
  updateHafazanVerse: (surahId: number, verseNumber: number, correct: boolean) => void
  getHafazanVerse: (surahId: number, verseNumber: number) => HafazanVerseProgress | undefined
  getWeakVerses: () => HafazanVerseProgress[]
  getDailyReviewVerses: () => HafazanVerseProgress[]

  // Actions — Bookmarks
  toggleVerseBookmark: (surahId: number, verseNumber: number) => void
  isVerseBookmarked: (surahId: number, verseNumber: number) => boolean
  toggleSurahBookmark: (surahId: number) => void
  isSurahBookmarked: (surahId: number) => boolean
  toggleBookmark: (id: string) => void
  isBookmarked: (id: string) => boolean
  bookmarkedIds: string[]
  setLastRead: (surahId: number, verseNumber: number) => void
  setFontSize: (size: 'small' | 'medium' | 'large') => void

  // QuranTab 2026 features
  khatamPages: number[] // pages read (1-604)
  markPageRead: (page: number) => void
  isPageRead: (page: number) => boolean
  nightReadingMode: boolean
  setNightReadingMode: (v: boolean) => void
  arabicFontSize: 'small' | 'medium' | 'large' | 'x-large'
  setArabicFontSize: (size: 'small' | 'medium' | 'large' | 'x-large') => void
  recentSearches: string[]
  addRecentSearch: (query: string) => void
  clearRecentSearches: () => void
  audioSleepTimer: number // minutes, 0 = off
  setAudioSleepTimer: (minutes: number) => void
  quranReciter: QuranReciterId
  setQuranReciter: (reciter: QuranReciterId) => void
  quranPlaybackSpeed: number
  setQuranPlaybackSpeed: (speed: number) => void
  quranRepeatMode: QuranRepeatMode
  setQuranRepeatMode: (mode: QuranRepeatMode) => void
  quranJumpTarget: { surahId: number; ayahNumber: number } | null
  jumpToQuranAyah: (surahId: number, ayahNumber?: number) => void
  clearQuranJumpTarget: () => void
  isQuranReaderOpen: boolean
  setQuranReaderOpen: (open: boolean) => void

  // App Theme & Direct Navigation
  appTheme: AppTheme
  setAppTheme: (theme: AppTheme) => void
  ibadahView: IbadahSubTab
  setIbadahView: (view: IbadahSubTab) => void
  quranInitialMode: 'surah' | 'juz' | 'bookmarks' | 'hafazan' | 'recite' | 'vocab' | null
  setQuranInitialMode: (mode: 'surah' | 'juz' | 'bookmarks' | 'hafazan' | 'recite' | 'vocab' | null) => void
  ustazDraftPrompt: string | null
  setUstazDraftPrompt: (prompt: string | null) => void
  askUstazAboutVerse: (prompt: string) => void
  ustazInitialMode: UstazSubMode | null
  setUstazInitialMode: (mode: UstazSubMode | null) => void
  openUstazMode: (mode: UstazSubMode) => void
  ustazChatHistory: PersistedUstazMessage[]
  addUstazChatMessage: (msg: PersistedUstazMessage) => void
  clearUstazChatHistory: () => void

  // Khatam Planner
  khatamTargetDays: number
  setKhatamTargetDays: (days: number) => void

  // Prayer Tracker + Daily Ibaadah Checklist + Mod Haid + Puasa Qada
  prayerLogs: Record<string, Partial<Record<PrayerKey, boolean>>>
  togglePrayerLog: (dateKey: string, prayer: PrayerKey) => void
  ibadahChecklistLogs: Record<string, string[]>
  toggleIbadahChecklist: (dateKey: string, itemId: string) => void
  menstruationPause: boolean
  setMenstruationPause: (paused: boolean) => void
  qadaFastingOwed: number
  qadaFastingDone: number
  setQadaFasting: (owed: number, done: number) => void

  // Fahami Solat Vocabulary Mastery (Think Quran-inspired)
  masteredVocabIds: string[]
  markVocabMastered: (id: string) => void

  // Jurnal Tadabbur & Refleksi (QalbyApp-inspired)
  tadabburJournal: TadabburEntry[]
  addJournalEntry: (entry: Omit<TadabburEntry, 'id'>) => void
  deleteJournalEntry: (id: string) => void

  // Mod Keluarga / Profil Anak (Syumul Studio-inspired)
  childProfiles: ChildProfile[]
  activeChildId: string | null
  addChildProfile: (name: string, age: number) => void
  setActiveChildId: (id: string | null) => void
  markChildIqraPage: (childId: string, pageKey: string, book: number) => void

  // Wakaf Al-Quran, Infak & Fidyah Pledges
  wakafPledges: WakafPledgeRecord[]
  addWakafPledge: (pledge: Omit<WakafPledgeRecord, 'id'>) => WakafPledgeRecord
  markWakafPledgeCompleted: (id: string, noteSuffix?: string) => void
  deleteWakafPledge: (id: string) => void

  // Daily Client Cache for JAKIM Solat
  cachedPrayerTimes: CachedPrayerData | null
  setCachedPrayerTimes: (cache: CachedPrayerData | null) => void

  // Mod Warga Emas (Senior Mode) — larger typography, higher contrast, simplified UI
  seniorMode: boolean
  setSeniorMode: (enabled: boolean) => void

  // Rumah Arwah & Tahlil 13 Langkah
  arwahNames: ArwahEntry[]
  arwahPronoun: ArwahPronoun
  addArwahName: (name: string, relation?: string, passedAwayDate?: string) => void
  removeArwahName: (id: string) => void
  updateArwahPassedAwayDate: (id: string, passedAwayDate?: string) => void
  setArwahPronoun: (pronoun: ArwahPronoun) => void

  // Qadha Puasa Daily Log History (MYT YYYY-MM-DD keys)
  qadhaLogDates: string[]
  toggleQadhaLogDate: (dateKey: string) => void

  // Panduan Musafir Home Zone
  musafirHomeZone: string
  setMusafirHomeZone: (zone: string) => void

  // SM-2 SRS Hafazan Engine (Sabaq-Sabqi-Manzil)
  srsRecords: Record<string, HafazanSRSItem>
  recordSrsReview: (key: string, surahId: number, quality: number, ayahNumber?: number) => void

  // Azan Health & Preference
  azanEnabled: boolean
  setAzanEnabled: (enabled: boolean) => void
  azanStyle: 'ringkas' | 'penuh'
  setAzanStyle: (style: 'ringkas' | 'penuh') => void

  // Edge AI Studio (Fasa 1–3: Eloquent, Foresight, Gallery Skills, Privacy Edge & Umrah Offline Packs)
  customIslamicVocab: IslamicVocabTerm[]
  addCustomIslamicVocab: (canonical: string, variants: string[], category: IslamicVocabTerm['category'], meaningMs?: string) => void
  removeCustomIslamicVocab: (id: string) => void
  resetIslamicVocab: () => void
  kuliahNotes: KuliahNoteSynthesis[]
  addKuliahNote: (note: KuliahNoteSynthesis) => void
  deleteKuliahNote: (id: string) => void
  enabledAgentSkills: string[]
  toggleAgentSkill: (skillId: string) => void
  edgePrivacyOnly: boolean
  setEdgePrivacyOnly: (enabled: boolean) => void
  cachedUmrahPackIds: string[]
  toggleCachedUmrahPack: (packId: string) => void
  cacheAllUmrahPacks: () => void

  // Smart Khatam Studio, Halaqah 30-Juz Circle, Al-Kahfi Jumaat & 20s Setup
  halaqahCircle: HalaqahCircle | null
  createOrResetHalaqah: (name: string, customCode?: string) => HalaqahCircle
  claimHalaqahJuzForMember: (juz: number, memberName: string) => void
  toggleHalaqahJuzDone: (juz: number, fallbackMember?: string) => void
  hasCompletedSetup: boolean
  setHasCompletedSetup: (done: boolean) => void
  alKahfiMilestones: number[]
  toggleAlKahfiMilestone: (step: number) => void
  // Transient UI modal triggers (non-persisted)
  khatamStudioPanel: 'solat' | 'offline' | 'halaqah' | null
  openKhatamStudio: (panel: 'solat' | 'offline' | 'halaqah') => void
  closeKhatamStudio: () => void
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void
  quickSetupOpen: boolean
  setQuickSetupOpen: (open: boolean) => void

  // Runtime Chrome WebMCP Status (non-persisted)
  webMcpStatus: {
    surface: 'document' | 'navigator' | 'unavailable'
    registeredCount: number
    lastEvent: string | null
  }
  setWebMcpStatus: (status: {
    surface: 'document' | 'navigator' | 'unavailable'
    registeredCount: number
    lastEvent: string | null
  }) => void
}

// Spaced repetition intervals in milliseconds
const SR_INTERVALS: Record<HafazanLevel, number> = {
  new: 0,
  learning: 4 * 60 * 60 * 1000,      // 4 hours
  review: 24 * 60 * 60 * 1000,        // 1 day
  mastered: 7 * 24 * 60 * 60 * 1000,  // 7 days
}

function getNextLevel(current: HafazanLevel, correct: boolean): HafazanLevel {
  if (correct) {
    if (current === 'new') return 'learning'
    if (current === 'learning') return 'review'
    if (current === 'review') return 'mastered'
    return 'mastered'
  } else {
    if (current === 'mastered') return 'review'
    if (current === 'review') return 'learning'
    return 'learning'
  }
}

export const useQuranPulseStore = create<QuranPulseState>()(
  persist(
    (set, get) => ({
      // Navigation
      activeTab: 'home',
      setActiveTab: (tab) => set({ activeTab: tab }),

      // User profile
      userName: 'Pengguna',
      setUserName: (name) => set({ userName: name }),
      xp: 1250,
      level: 3,
      streak: 7,
      addXp: (amount) =>
        set((state) => {
          const newXp = state.xp + amount
          const newLevel = Math.floor(newXp / 500) + 1
          return { xp: newXp, level: newLevel }
        }),
      incrementStreak: () => set((state) => ({ streak: state.streak + 1 })),

      // Bookmarks
      bookmarkedVerses: [],
      bookmarkedSurahs: [],

      // Reading state
      lastReadSurah: null,
      lastReadVerse: null,
      lastReadAyah: 1,
      lastReadSurahName: 'Al-Fatihah',
      fontSize: 'medium',

      // Tasbih
      tasbihCount: 0,
      tasbihTarget: 33,
      tasbihTotal: 0,
      incrementTasbih: () =>
        set((state) => {
          const newCount = state.tasbihCount + 1
          const newTotal = state.tasbihTotal + 1
          if (newCount >= state.tasbihTarget) {
            return { tasbihCount: 0, tasbihTotal: newTotal }
          }
          return { tasbihCount: newCount, tasbihTotal: newTotal }
        }),
      resetTasbih: () => set({ tasbihCount: 0 }),
      setTasbihTarget: (target) => set({ tasbihTarget: target }),

      // Tasbih settings
      tasbihVibration: true,
      setTasbihVibration: (v) => set({ tasbihVibration: v }),
      tasbihSound: false,
      setTasbihSound: (v) => set({ tasbihSound: v }),
      tasbihVibrationPattern: 'medium' as TasbihVibrationPattern,
      setTasbihVibrationPattern: (p) => set({ tasbihVibrationPattern: p }),
      tasbihSessions: [] as TasbihSession[],
      addTasbihSession: (session) =>
        set((state) => ({ tasbihSessions: [...state.tasbihSessions, session] })),

      // Iqra
      iqraBook: 1,
      iqraPage: 1,
      setIqraBook: (book) => set({ iqraBook: book }),
      setIqraPage: (page) => set({ iqraPage: page }),

      // IQRA Progress
      iqraCompletedPages: [] as string[],
      markIqraPageComplete: (pageKey) => {
        const { iqraCompletedPages } = get()
        if (!iqraCompletedPages.includes(pageKey)) {
          set({ iqraCompletedPages: [...iqraCompletedPages, pageKey] })
        }
      },
      isIqraPageComplete: (pageKey) => {
        return get().iqraCompletedPages.includes(pageKey)
      },

      // IQRA Tajwid Mastery
      iqraTajwidMastered: [] as string[],
      markTajwidRuleMastered: (ruleId) => {
        const { iqraTajwidMastered } = get()
        if (!iqraTajwidMastered.includes(ruleId)) {
          set({ iqraTajwidMastered: [...iqraTajwidMastered, ruleId] })
        }
      },
      toggleTajwidRuleMastered: (ruleId) => {
        const { iqraTajwidMastered } = get()
        if (iqraTajwidMastered.includes(ruleId)) {
          set({ iqraTajwidMastered: iqraTajwidMastered.filter(id => id !== ruleId) })
        } else {
          set({ iqraTajwidMastered: [...iqraTajwidMastered, ruleId] })
        }
      },
      isTajwidRuleMastered: (ruleId) => {
        return get().iqraTajwidMastered.includes(ruleId)
      },

      // IQRA Hafazan Progress
      iqraHafazanProgress: {} as Record<number, number>,
      updateIqraHafazanProgress: (surahId, verses) => {
        set((state) => ({
          iqraHafazanProgress: { ...state.iqraHafazanProgress, [surahId]: verses },
        }))
      },

      // IQRA Book-Format Reader, CBSA Stuck Cells, EBTA & Kad Kemajuan
      iqraPaperTheme: 'sepia' as IqraPaperTheme,
      setIqraPaperTheme: (theme) => set({ iqraPaperTheme: theme }),
      iqraStuckCells: [] as string[],
      toggleIqraStuckCell: (cellId) =>
        set((state) => ({
          iqraStuckCells: toggleStuckCellId(state.iqraStuckCells, cellId),
        })),
      clearIqraStuckForPage: (book, page) => {
        const prefix = `${book}-${page}-`
        set((state) => ({
          iqraStuckCells: state.iqraStuckCells.filter((id) => !id.startsWith(prefix)),
        }))
      },
      iqraEbtaPassed: [] as number[],
      markIqraEbtaPassed: (book) =>
        set((state) =>
          state.iqraEbtaPassed.includes(book)
            ? state
            : { iqraEbtaPassed: [...state.iqraEbtaPassed, book].sort((a, b) => a - b) }
        ),
      iqraProgressRecords: [] as IqraProgressRecord[],
      addIqraProgressRecord: (input) => {
        const record = createSanitizedProgressRecord(input)
        set((state) => ({
          iqraProgressRecords: [record, ...state.iqraProgressRecords].slice(0, 60),
        }))
        return record
      },
      deleteIqraProgressRecord: (id) =>
        set((state) => ({
          iqraProgressRecords: state.iqraProgressRecords.filter((r) => r.id !== id),
        })),

      // UI
      showTasbihModal: false,
      setShowTasbihModal: (show) => set({ showTasbihModal: show }),

      // Prayer zone (JAKIM) — with aliases
      selectedZone: 'WPKL01',
      setSelectedZone: (zone) => set({ selectedZone: zone, prayerZone: zone }),
      prayerZone: 'WPKL01',
      setPrayerZone: (zone) => set({ selectedZone: zone, prayerZone: zone }),

      // Hafazan progress (spaced repetition)
      hafazanProgress: [],
      updateHafazanVerse: (surahId, verseNumber, correct) => {
        const { hafazanProgress } = get()
        const existing = hafazanProgress.find(
          (p) => p.surahId === surahId && p.verseNumber === verseNumber
        )
        const now = Date.now()
        const currentLevel = existing?.level || 'new'
        const newLevel = getNextLevel(currentLevel, correct)
        const nextReview = now + SR_INTERVALS[newLevel]

        const updated: HafazanVerseProgress = {
          surahId,
          verseNumber,
          level: newLevel,
          lastReviewed: now,
          correctCount: (existing?.correctCount || 0) + (correct ? 1 : 0),
          incorrectCount: (existing?.incorrectCount || 0) + (correct ? 0 : 1),
          nextReview,
        }

        if (existing) {
          set({
            hafazanProgress: hafazanProgress.map((p) =>
              p.surahId === surahId && p.verseNumber === verseNumber ? updated : p
            ),
          })
        } else {
          set({
            hafazanProgress: [...hafazanProgress, updated],
          })
        }
      },
      getHafazanVerse: (surahId, verseNumber) => {
        return get().hafazanProgress.find(
          (p) => p.surahId === surahId && p.verseNumber === verseNumber
        )
      },
      getWeakVerses: () => {
        const { hafazanProgress } = get()
        return hafazanProgress.filter(
          (p) => p.level === 'learning' || p.incorrectCount > p.correctCount
        )
      },
      getDailyReviewVerses: () => {
        const now = Date.now()
        const { hafazanProgress } = get()
        return hafazanProgress.filter(
          (p) => p.level !== 'mastered' && p.nextReview <= now
        )
      },

      // Actions — Bookmarks
      toggleVerseBookmark: (surahId, verseNumber) => {
        const { bookmarkedVerses } = get()
        const existing = bookmarkedVerses.find(
          (b) => b.surahId === surahId && b.verseNumber === verseNumber
        )
        if (existing) {
          set({
            bookmarkedVerses: bookmarkedVerses.filter(
              (b) => !(b.surahId === surahId && b.verseNumber === verseNumber)
            ),
          })
        } else {
          set({
            bookmarkedVerses: [...bookmarkedVerses, { surahId, verseNumber }],
          })
        }
      },

      isVerseBookmarked: (surahId, verseNumber) => {
        return get().bookmarkedVerses.some(
          (b) => b.surahId === surahId && b.verseNumber === verseNumber
        )
      },

      toggleSurahBookmark: (surahId) => {
        const { bookmarkedSurahs } = get()
        const existing = bookmarkedSurahs.find((b) => b.surahId === surahId)
        if (existing) {
          set({
            bookmarkedSurahs: bookmarkedSurahs.filter((b) => b.surahId !== surahId),
          })
        } else {
          set({
            bookmarkedSurahs: [...bookmarkedSurahs, { surahId }],
          })
        }
      },

      isSurahBookmarked: (surahId) => {
        return get().bookmarkedSurahs.some((b) => b.surahId === surahId)
      },

      toggleBookmark: (id) => {
        const { bookmarkedIds } = get()
        if (bookmarkedIds.includes(id)) {
          set({ bookmarkedIds: bookmarkedIds.filter((b) => b !== id) })
        } else {
          set({ bookmarkedIds: [...bookmarkedIds, id] })
        }
      },

      isBookmarked: (id) => {
        return get().bookmarkedIds.includes(id)
      },

      bookmarkedIds: [] as string[],

      setLastRead: (surahId, verseNumber) => {
        const surah = SURAH_LIST.find((s) => s.id === surahId)
        set({
          lastReadSurah: surahId,
          lastReadVerse: verseNumber,
          lastReadAyah: verseNumber,
          lastReadSurahName: surah?.nameMs || '',
        })
      },

      setFontSize: (size) => {
        set({ fontSize: size })
      },

      // QuranTab 2026 features
      khatamPages: [] as number[],
      markPageRead: (page) => {
        const { khatamPages } = get()
        if (!khatamPages.includes(page)) {
          set({ khatamPages: [...khatamPages, page] })
        }
      },
      isPageRead: (page) => {
        return get().khatamPages.includes(page)
      },
      nightReadingMode: false,
      setNightReadingMode: (v) => set({ nightReadingMode: v }),
      arabicFontSize: 'medium' as 'small' | 'medium' | 'large' | 'x-large',
      setArabicFontSize: (size) => set({ arabicFontSize: size }),
      recentSearches: [] as string[],
      addRecentSearch: (query) => {
        const { recentSearches } = get()
        const filtered = recentSearches.filter(s => s !== query).slice(0, 9)
        set({ recentSearches: [query, ...filtered] })
      },
      clearRecentSearches: () => set({ recentSearches: [] }),
      audioSleepTimer: 0,
      setAudioSleepTimer: (minutes) => set({ audioSleepTimer: Math.max(0, minutes) }),
      quranReciter: 'ar.alafasy' as QuranReciterId,
      setQuranReciter: (reciter) => set({ quranReciter: reciter }),
      quranPlaybackSpeed: 1.0,
      setQuranPlaybackSpeed: (speed) => set({ quranPlaybackSpeed: speed }),
      quranRepeatMode: 'none' as QuranRepeatMode,
      setQuranRepeatMode: (mode) => set({ quranRepeatMode: mode }),
      quranJumpTarget: null,
      jumpToQuranAyah: (surahId, ayahNumber = 1) =>
        set({
          quranJumpTarget: { surahId, ayahNumber },
          quranInitialMode: 'surah',
          activeTab: 'quran',
        }),
      clearQuranJumpTarget: () => set({ quranJumpTarget: null }),
      isQuranReaderOpen: false,
      setQuranReaderOpen: (open) => set({ isQuranReaderOpen: open }),

      // App Theme & Direct Navigation
      appTheme: 'dark',
      setAppTheme: (theme) => set({ appTheme: theme }),
      ibadahView: 'hub',
      setIbadahView: (view) => set({ ibadahView: view }),
      quranInitialMode: null,
      setQuranInitialMode: (mode) => set({ quranInitialMode: mode }),
      ustazDraftPrompt: null,
      setUstazDraftPrompt: (prompt) => set({ ustazDraftPrompt: prompt }),
      askUstazAboutVerse: (prompt) =>
        set({ ustazDraftPrompt: prompt, ustazInitialMode: 'chat', activeTab: 'ustaz-ai' }),
      ustazInitialMode: null,
      setUstazInitialMode: (mode) => set({ ustazInitialMode: mode }),
      openUstazMode: (mode) => set({ ustazInitialMode: mode, activeTab: 'ustaz-ai' }),
      ustazChatHistory: [],
      addUstazChatMessage: (msg) =>
        set((state) => ({
          ustazChatHistory: [...state.ustazChatHistory.slice(-29), msg],
        })),
      clearUstazChatHistory: () => set({ ustazChatHistory: [] }),

      // Khatam Planner
      khatamTargetDays: 30,
      setKhatamTargetDays: (days) => set({ khatamTargetDays: Math.max(1, days) }),

      // Prayer Tracker + Daily Ibaadah Checklist + Mod Haid + Puasa Qada
      prayerLogs: {},
      togglePrayerLog: (dateKey, prayer) =>
        set((state) => {
          const dayLog = state.prayerLogs[dateKey] || {}
          const nextVal = !dayLog[prayer]
          return {
            prayerLogs: {
              ...state.prayerLogs,
              [dateKey]: { ...dayLog, [prayer]: nextVal },
            },
          }
        }),
      ibadahChecklistLogs: {},
      toggleIbadahChecklist: (dateKey, itemId) =>
        set((state) => {
          const current = state.ibadahChecklistLogs[dateKey] || []
          const exists = current.includes(itemId)
          const nextItems = exists ? current.filter((id) => id !== itemId) : [...current, itemId]
          return {
            ibadahChecklistLogs: {
              ...state.ibadahChecklistLogs,
              [dateKey]: nextItems,
            },
          }
        }),
      menstruationPause: false,
      setMenstruationPause: (paused) => set({ menstruationPause: paused }),
      qadaFastingOwed: 0,
      qadaFastingDone: 0,
      setQadaFasting: (owed, done) =>
        set({
          qadaFastingOwed: Math.max(0, owed),
          qadaFastingDone: Math.max(0, Math.min(owed, done)),
        }),

      // Fahami Solat Vocab Mastery
      masteredVocabIds: [],
      markVocabMastered: (id) =>
        set((state) =>
          state.masteredVocabIds.includes(id)
            ? state
            : { masteredVocabIds: [...state.masteredVocabIds, id] }
        ),

      // Jurnal Tadabbur & Refleksi
      tadabburJournal: [],
      addJournalEntry: (entry) =>
        set((state) => ({
          tadabburJournal: [
            { ...entry, id: `j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
            ...state.tadabburJournal,
          ],
        })),
      deleteJournalEntry: (id) =>
        set((state) => ({
          tadabburJournal: state.tadabburJournal.filter((e) => e.id !== id),
        })),

      // Mod Keluarga / Profil Anak
      childProfiles: [],
      activeChildId: null,
      addChildProfile: (name, age) =>
        set((state) => {
          const cleanName = name.trim()
          if (!cleanName) return state
          const newChild: ChildProfile = {
            id: `child-${Date.now()}`,
            name: cleanName,
            age: Math.max(3, Math.min(18, age)),
            iqraBook: 1,
            completedPages: [],
          }
          return {
            childProfiles: [...state.childProfiles, newChild],
            activeChildId: newChild.id,
          }
        }),
      setActiveChildId: (id) => set({ activeChildId: id }),
      markChildIqraPage: (childId, pageKey, book) =>
        set((state) => ({
          childProfiles: state.childProfiles.map((c) => {
            if (c.id !== childId) return c
            const nextPages = c.completedPages.includes(pageKey)
              ? c.completedPages
              : [...c.completedPages, pageKey]
            return {
              ...c,
              iqraBook: Math.max(c.iqraBook, book),
              completedPages: nextPages,
            }
          }),
        })),

      // Wakaf Al-Quran, Infak & Fidyah Pledges
      wakafPledges: [],
      addWakafPledge: (pledge) => {
        if (pledge.idempotencyKey) {
          const existing = get().wakafPledges.find(
            (item) => item.idempotencyKey === pledge.idempotencyKey
          )
          if (existing) {
            return existing
          }
        }
        const record: WakafPledgeRecord = {
          ...pledge,
          id: `wkf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        }
        set((state) => ({
          wakafPledges: [record, ...state.wakafPledges].slice(0, 50),
        }))
        return record
      },
      markWakafPledgeCompleted: (id, noteSuffix) =>
        set((state) => ({
          wakafPledges: state.wakafPledges.map((item) => {
            if (item.id !== id) return item
            const cleanSuffix = noteSuffix?.trim()
            const nextNote = cleanSuffix
              ? item.note
                ? `${item.note} · ${cleanSuffix}`.slice(0, 280)
                : cleanSuffix.slice(0, 280)
              : item.note
            return { ...item, status: 'disalurkan', note: nextNote }
          }),
        })),
      deleteWakafPledge: (id) =>
        set((state) => ({
          wakafPledges: state.wakafPledges.filter((item) => item.id !== id),
        })),

      // Daily Client Cache for JAKIM Solat
      cachedPrayerTimes: null,
      setCachedPrayerTimes: (cache) => set({ cachedPrayerTimes: cache }),

      // Mod Warga Emas (Senior Mode)
      seniorMode: false,
      setSeniorMode: (enabled) => set({ seniorMode: enabled }),

      // Rumah Arwah & Tahlil 13 Langkah
      arwahNames: [],
      arwahPronoun: 'plural',
      addArwahName: (name, relation, passedAwayDate) =>
        set((state) => {
          const cleanName = name.trim().slice(0, 80)
          if (!cleanName) return state
          const entry: ArwahEntry = {
            id: `arwah-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: cleanName,
            relation: relation?.trim().slice(0, 40) || undefined,
            passedAwayDate: passedAwayDate?.trim() || undefined,
          }
          return { arwahNames: [entry, ...state.arwahNames].slice(0, 30) }
        }),
      removeArwahName: (id) =>
        set((state) => ({
          arwahNames: state.arwahNames.filter((item) => item.id !== id),
        })),
      updateArwahPassedAwayDate: (id, passedAwayDate) =>
        set((state) => ({
          arwahNames: state.arwahNames.map((item) =>
            item.id === id
              ? { ...item, passedAwayDate: passedAwayDate?.trim() || undefined }
              : item
          ),
        })),
      setArwahPronoun: (pronoun) => set({ arwahPronoun: pronoun }),

      // Qadha Puasa Daily Log History
      qadhaLogDates: [],
      toggleQadhaLogDate: (dateKey) =>
        set((state) => {
          const exists = state.qadhaLogDates.includes(dateKey)
          const nextDates = exists
            ? state.qadhaLogDates.filter((d) => d !== dateKey)
            : [dateKey, ...state.qadhaLogDates].slice(0, 365)
          return {
            qadhaLogDates: nextDates,
            qadaFastingDone: exists
              ? Math.max(0, state.qadaFastingDone - 1)
              : Math.min(Math.max(state.qadaFastingOwed, state.qadaFastingDone + 1), state.qadaFastingDone + 1),
          }
        }),

      // Panduan Musafir Home Zone
      musafirHomeZone: 'WPKL01',
      setMusafirHomeZone: (zone) => set({ musafirHomeZone: zone }),

      // SM-2 SRS Hafazan Engine
      srsRecords: {},
      recordSrsReview: (key, surahId, quality, ayahNumber) =>
        set((state) => {
          const existing = state.srsRecords[key]
          const baseRecord = existing
            ? {
                repetition: existing.repetition,
                interval: existing.interval,
                easinessFactor: existing.easinessFactor,
              }
            : createInitialSRSRecord()
          const result = calculateNextReview(quality, baseRecord)
          const updated: HafazanSRSItem = {
            key,
            surahId,
            ayahNumber,
            repetition: result.repetition,
            interval: result.interval,
            easinessFactor: result.easinessFactor,
            nextReviewDate: result.nextReviewDate.toISOString(),
            lastReviewedAt: new Date().toISOString(),
          }
          return {
            srsRecords: {
              ...state.srsRecords,
              [key]: updated,
            },
          }
        }),

      // Azan Health & Preference
      azanEnabled: true,
      setAzanEnabled: (enabled) => set({ azanEnabled: enabled }),
      azanStyle: 'ringkas',
      setAzanStyle: (style) => set({ azanStyle: style }),

      // Edge AI Studio (Fasa 1–3)
      customIslamicVocab: DEFAULT_ISLAMIC_VOCABULARY,
      addCustomIslamicVocab: (canonical, variants, category, meaningMs) =>
        set((state) => {
          const cleanCanonical = canonical.trim().slice(0, 60)
          if (!cleanCanonical) return state
          const cleanVariants = variants
            .map((v) => v.trim())
            .filter(Boolean)
            .slice(0, 8)
          const entry: IslamicVocabTerm = {
            id: `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            canonical: cleanCanonical,
            variants: cleanVariants,
            category,
            meaningMs: meaningMs?.trim().slice(0, 180) || undefined,
          }
          return {
            customIslamicVocab: [entry, ...state.customIslamicVocab].slice(0, 80),
          }
        }),
      removeCustomIslamicVocab: (id) =>
        set((state) => ({
          customIslamicVocab: state.customIslamicVocab.filter((t) => t.id !== id),
        })),
      resetIslamicVocab: () => set({ customIslamicVocab: DEFAULT_ISLAMIC_VOCABULARY }),

      kuliahNotes: [],
      addKuliahNote: (note) =>
        set((state) => ({
          kuliahNotes: [note, ...state.kuliahNotes].slice(0, 30),
        })),
      deleteKuliahNote: (id) =>
        set((state) => ({
          kuliahNotes: state.kuliahNotes.filter((n) => n.id !== id),
        })),

      enabledAgentSkills: USTAZ_AGENT_SKILLS.filter((s) => s.defaultEnabled).map((s) => s.id),
      toggleAgentSkill: (skillId) =>
        set((state) => ({
          enabledAgentSkills: state.enabledAgentSkills.includes(skillId)
            ? state.enabledAgentSkills.filter((id) => id !== skillId)
            : [...state.enabledAgentSkills, skillId],
        })),

      edgePrivacyOnly: false,
      setEdgePrivacyOnly: (enabled) => set({ edgePrivacyOnly: enabled }),

      cachedUmrahPackIds: ['doa-umrah', 'panduan-musafir'],
      toggleCachedUmrahPack: (packId) =>
        set((state) => ({
          cachedUmrahPackIds: state.cachedUmrahPackIds.includes(packId)
            ? state.cachedUmrahPackIds.filter((id) => id !== packId)
            : [...state.cachedUmrahPackIds, packId],
        })),
      cacheAllUmrahPacks: () =>
        set({ cachedUmrahPackIds: UMRAH_OFFLINE_PACKS.map((p) => p.id) }),

      // Smart Khatam Studio, Halaqah 30-Juz Circle, Al-Kahfi Jumaat & 20s Setup
      halaqahCircle: null,
      createOrResetHalaqah: (name, customCode) => {
        const next = createHalaqahCircle(name, customCode)
        set({ halaqahCircle: next })
        return next
      },
      claimHalaqahJuzForMember: (juz, memberName) =>
        set((state) => {
          const base = state.halaqahCircle ?? createHalaqahCircle('Halaqah Keluarga')
          return { halaqahCircle: claimHalaqahJuz(base, juz, memberName) }
        }),
      toggleHalaqahJuzDone: (juz, fallbackMember) =>
        set((state) => {
          const base = state.halaqahCircle ?? createHalaqahCircle('Halaqah Keluarga')
          return {
            halaqahCircle: toggleHalaqahJuzComplete(
              base,
              juz,
              fallbackMember || state.userName || 'Saya'
            ),
          }
        }),
      hasCompletedSetup: false,
      setHasCompletedSetup: (done) => set({ hasCompletedSetup: done }),
      alKahfiMilestones: [],
      toggleAlKahfiMilestone: (step) =>
        set((state) => ({
          alKahfiMilestones: state.alKahfiMilestones.includes(step)
            ? state.alKahfiMilestones.filter((s) => s !== step)
            : [...state.alKahfiMilestones, step].sort((a, b) => a - b),
        })),
      khatamStudioPanel: null,
      openKhatamStudio: (panel) => set({ khatamStudioPanel: panel }),
      closeKhatamStudio: () => set({ khatamStudioPanel: null }),
      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      quickSetupOpen: false,
      setQuickSetupOpen: (open) => set({ quickSetupOpen: open }),

      // Runtime Chrome WebMCP Status
      webMcpStatus: {
        surface: 'unavailable',
        registeredCount: 0,
        lastEvent: null,
      },
      setWebMcpStatus: (status) => set({ webMcpStatus: status }),
    }),
    {
      name: 'quranpulse-storage',
      skipHydration: true,
      storage: createJSONStorage(() => {
        const memoryFallback = {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
        if (typeof window === 'undefined') {
          return memoryFallback
        }
        try {
          const storage = window.localStorage
          const testKey = '__qp_test__'
          storage.setItem(testKey, '1')
          storage.removeItem(testKey)
          return storage
        } catch {
          return memoryFallback
        }
      }),
      partialize: (state) => ({
        // Persist these fields to localStorage
        userName: state.userName,
        xp: state.xp,
        level: state.level,
        streak: state.streak,
        bookmarkedVerses: state.bookmarkedVerses,
        bookmarkedSurahs: state.bookmarkedSurahs,
        bookmarkedIds: state.bookmarkedIds,
        lastReadSurah: state.lastReadSurah,
        lastReadVerse: state.lastReadVerse,
        lastReadAyah: state.lastReadAyah,
        lastReadSurahName: state.lastReadSurahName,
        fontSize: state.fontSize,
        tasbihTotal: state.tasbihTotal,
        tasbihVibration: state.tasbihVibration,
        tasbihSound: state.tasbihSound,
        tasbihVibrationPattern: state.tasbihVibrationPattern,
        tasbihSessions: state.tasbihSessions,
        iqraBook: state.iqraBook,
        iqraPage: state.iqraPage,
        iqraCompletedPages: state.iqraCompletedPages,
        iqraTajwidMastered: state.iqraTajwidMastered,
        iqraHafazanProgress: state.iqraHafazanProgress,
        selectedZone: state.selectedZone,
        prayerZone: state.prayerZone,
        hafazanProgress: state.hafazanProgress,
        khatamPages: state.khatamPages,
        nightReadingMode: state.nightReadingMode,
        arabicFontSize: state.arabicFontSize,
        recentSearches: state.recentSearches,
        audioSleepTimer: state.audioSleepTimer,
        quranReciter: state.quranReciter,
        quranPlaybackSpeed: state.quranPlaybackSpeed,
        quranRepeatMode: state.quranRepeatMode,
        appTheme: state.appTheme,
        khatamTargetDays: state.khatamTargetDays,
        prayerLogs: state.prayerLogs,
        ibadahChecklistLogs: state.ibadahChecklistLogs,
        menstruationPause: state.menstruationPause,
        qadaFastingOwed: state.qadaFastingOwed,
        qadaFastingDone: state.qadaFastingDone,
        masteredVocabIds: state.masteredVocabIds,
        tadabburJournal: state.tadabburJournal,
        childProfiles: state.childProfiles,
        activeChildId: state.activeChildId,
        cachedPrayerTimes: state.cachedPrayerTimes,
        ustazChatHistory: state.ustazChatHistory,
        wakafPledges: state.wakafPledges,
        iqraPaperTheme: state.iqraPaperTheme,
        iqraStuckCells: state.iqraStuckCells,
        iqraEbtaPassed: state.iqraEbtaPassed,
        iqraProgressRecords: state.iqraProgressRecords,
        seniorMode: state.seniorMode,
        arwahNames: state.arwahNames,
        arwahPronoun: state.arwahPronoun,
        qadhaLogDates: state.qadhaLogDates,
        musafirHomeZone: state.musafirHomeZone,
        srsRecords: state.srsRecords,
        azanEnabled: state.azanEnabled,
        azanStyle: state.azanStyle,
        customIslamicVocab: state.customIslamicVocab,
        kuliahNotes: state.kuliahNotes,
        enabledAgentSkills: state.enabledAgentSkills,
        edgePrivacyOnly: state.edgePrivacyOnly,
        cachedUmrahPackIds: state.cachedUmrahPackIds,
        halaqahCircle: state.halaqahCircle,
        hasCompletedSetup: state.hasCompletedSetup,
        alKahfiMilestones: state.alKahfiMilestones,
      }),
    }
  )
)
