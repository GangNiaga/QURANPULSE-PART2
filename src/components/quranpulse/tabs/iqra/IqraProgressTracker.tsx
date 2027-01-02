'use client'
import React from 'react'
import { motion } from 'framer-motion'
import {
  Award, Lock, TrendingUp, Target, Calendar, BarChart3,
  Clock, Shield, CheckCircle, Zap, Volume2,
} from 'lucide-react'
import {
  BADGES, LEARNING_PATH, IQRA_BOOKS,
} from './types'

interface IqraProgressTrackerProps {
  earnedBadges: string[]
  pathProgress: number[]
  dailyChallenge: { type: string; instruction: string; items: string[] }
  dailyItem: string
  challengeXp: number
  handleHarakatChallenge: (choice: string) => void
  playAudio: (text: string, id: string) => void
  addXp: (amount: number) => void
  weeklyActivity: number[]
  dayNames: string[]
  strongest: { name: string; score: number }
  weakest: { name: string; score: number }
  xp: number
  hafazanVersesDone: number
  jakimLevel: { level: string; color: string }
  overallMastery: number
  overallProgress: number
  totalPagesCompleted: number
  tajwidMastered: Set<string>
  totalTajwidRules: number
  totalHafazanVerses: number
  bookProgress: (bookId: number) => number
  completedPages: Set<string>
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  setView: (view: 'books' | 'reader' | 'letters') => void
  setSubTab: (tab: 'belajar' | 'latihan' | 'tajwid' | 'hafazan') => void
  setShowAITutor: (show: boolean) => void
  assessmentActive: boolean
  assessmentDone: boolean
  assessmentLetters: { id: number; letter: string; name: string }[]
  assessmentScore: number
  assessmentIdx: number
  assessmentOptions: string[][]
  startAssessment: () => void
  setAssessmentScore: React.Dispatch<React.SetStateAction<number>>
  setAssessmentDone: React.Dispatch<React.SetStateAction<boolean>>
  setAssessmentActive: React.Dispatch<React.SetStateAction<boolean>>
  setAssessmentIdx: React.Dispatch<React.SetStateAction<number>>
  addXpFn: (amount: number) => void
  learningMode: 'kids' | 'adult'
}

export function IqraProgressTracker({
  earnedBadges,
  pathProgress,
  dailyChallenge,
  dailyItem,
  challengeXp,
  handleHarakatChallenge,
  playAudio,
  addXp,
  weeklyActivity,
  dayNames,
  strongest,
  weakest,
  xp,
  hafazanVersesDone,
  jakimLevel,
  overallMastery,
  overallProgress,
  totalPagesCompleted,
  tajwidMastered,
  totalTajwidRules,
  totalHafazanVerses,
  bookProgress,
  setIqraBook,
  setIqraPage,
  setView,
  setSubTab,
  setShowAITutor,
  assessmentActive,
  assessmentDone,
  assessmentLetters,
  assessmentScore,
  assessmentIdx,
  assessmentOptions,
  startAssessment,
  setAssessmentScore,
  setAssessmentDone,
  setAssessmentActive,
  setAssessmentIdx,
  addXpFn,
  learningMode,
}: IqraProgressTrackerProps) {
  return (
    <div>
      {/* Adult: Quick Assessment */}
      {learningMode === 'adult' && !assessmentActive && (
        <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <Target className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Penilaian Pantas</span>
          </div>
          <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>Uji tahap anda untuk melangkau kandungan yang sudah dikuasai</div>
          {assessmentDone && assessmentLetters.length > 0 && (
            <div className="rounded-lg p-2.5 mb-2" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
              <div className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>
                Anda mengenali {assessmentScore}/5 huruf. Tahap: {assessmentScore >= 4 ? 'Lanjutan' : assessmentScore >= 2 ? 'Pertengahan' : 'Pemula'}
              </div>
              <div className="text-[9px] mt-1" style={{ color: 'var(--qp-ink-muted)' }}>
                Cadangan: Mula dari {assessmentScore >= 4 ? 'Iqra 3 (Tanwin & Mad)' : assessmentScore >= 2 ? 'Iqra 2 (Harakat)' : 'Iqra 1 (Hijaiyah)'}
              </div>
            </div>
          )}
          <button
            type="button"
            className="min-h-[42px] flex items-center gap-1.5 px-4 rounded-xl text-xs font-semibold qp-touch"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
            onClick={startAssessment}
          >
            <Zap className="h-3.5 w-3.5" /> Mula Penilaian
          </button>
        </div>
      )}

      {/* Adult: Assessment In-Progress */}
      {learningMode === 'adult' && assessmentActive && assessmentLetters.length > 0 && (
        <div className="rounded-xl p-4 mb-3" style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Penilaian Pantas</span>
            <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>{assessmentIdx + 1}/5</span>
          </div>
          {assessmentIdx < 5 ? (
            <>
              <div className="text-center mb-3">
                <div className="text-[10px] mb-1" style={{ color: 'var(--qp-ink-muted)' }}>Huruf apakah ini?</div>
                <div className="text-6xl font-arabic" style={{ color: 'var(--qp-accent)' }}>{assessmentLetters[assessmentIdx].letter}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(assessmentOptions[assessmentIdx] || []).map((opt, i) => (
                  <motion.button
                    key={i}
                    className="py-2.5 rounded-xl text-[11px] font-medium"
                    style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      if (opt === assessmentLetters[assessmentIdx].name) {
                        setAssessmentScore(s => s + 1)
                      }
                      if (assessmentIdx + 1 >= 5) {
                        setAssessmentDone(true)
                        setAssessmentActive(false)
                        addXpFn(25)
                      } else {
                        setAssessmentIdx(assessmentIdx + 1)
                      }
                    }}
                  >{opt}</motion.button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Achievement Badges */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <Award className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Pencapaian</span>
          <span className="text-[9px] ml-auto" style={{ color: 'var(--qp-ink-muted)' }}>{earnedBadges.length}/{BADGES.length}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {BADGES.map(badge => {
            const earned = earnedBadges.includes(badge.id)
            return (
              <motion.div
                key={badge.id}
                className="flex flex-col items-center gap-1 flex-shrink-0"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                <div
                  className="h-10 w-10 rounded-full flex items-center justify-center text-sm"
                  style={{
                    background: earned ? 'var(--qp-gold-bg)' : 'var(--qp-surface)',
                    border: `2px solid ${earned ? 'var(--qp-gold)' : 'var(--qp-accent-bg)'}`,
                    boxShadow: earned ? '0 0 8px var(--qp-gold-bg)' : 'none',
                  }}
                >
                  {earned ? badge.icon : <Lock className="h-3.5 w-3.5" style={{ color: 'var(--qp-ink-muted)' }} />}
                </div>
                <span className="text-[9px] text-center max-w-[64px]" style={{ color: earned ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}>{badge.name}</span>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Learning Path */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2.5">
          <TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Laluan Pembelajaran</span>
        </div>
        <div className="flex items-start gap-1">
          {LEARNING_PATH.map((step, i) => {
            const prog = pathProgress[i]
            const unlocked = i === 0 || pathProgress[i - 1] >= 50
            const isComplete = prog >= 100
            return (
              <div key={step.step} className="flex-1 flex flex-col items-center relative">
                {i < LEARNING_PATH.length - 1 && (
                  <div className="absolute top-3 left-1/2 w-full h-0.5" style={{ background: isComplete ? 'var(--qp-gold)' : 'var(--qp-accent-bg)' }} />
                )}
                <div
                  className="h-6 w-6 rounded-full flex items-center justify-center text-[10px] z-10 mb-1"
                  style={{
                    background: isComplete ? 'var(--qp-gold-bg)' : unlocked ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                    border: `2px solid ${isComplete ? 'var(--qp-gold)' : unlocked ? 'var(--qp-accent)' : 'var(--qp-accent-bg)'}`,
                    color: isComplete ? 'var(--qp-gold)' : unlocked ? 'var(--qp-ink)' : 'var(--qp-ink-muted)',
                  }}
                >
                  {isComplete ? '\u2713' : step.step}
                </div>
                <span className="text-[9px] text-center leading-tight" style={{ color: unlocked ? 'var(--qp-ink)' : 'var(--qp-ink-muted)' }}>{step.name}</span>
                <span className="text-[9px]" style={{ color: isComplete ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}>{prog}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Daily Challenge */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-gold)' }}>Cabaran Harian</span>
          <span className="text-[10px] ml-auto px-1.5 py-0.5 rounded-full" style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}>+20 XP</span>
        </div>
        <div className="rounded-lg p-3 text-center" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
          <div className="text-[10px] mb-2" style={{ color: 'var(--qp-ink-secondary)' }}>{dailyChallenge.instruction}</div>
          {dailyChallenge.type === 'sebut' ? (
            <>
              <div className="text-5xl font-arabic mb-2" style={{ color: 'var(--qp-gold)' }}>{dailyItem}</div>
              <button
                type="button"
                className="min-h-[42px] flex items-center gap-1.5 mx-auto px-4 rounded-xl text-xs font-semibold qp-touch"
                style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
                onClick={() => { playAudio(dailyItem, 'daily-challenge'); addXp(20) }}
              >
                <Volume2 className="h-4 w-4" /> Sebut &amp; Dengar
              </button>
            </>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {(dailyChallenge.instruction.toLowerCase().includes('tanwin')
                ? ['تَنْوِين فَتْحَة (an)', 'تَنْوِين كَسْرَة (in)', 'تَنْوِين ضَمَّة (un)']
                : ['\u0641\u064E\u062A\u0652\u062D\u064E\u0629 (a)', '\u0643\u064E\u0633\u0652\u0631\u064E\u0629 (i)', '\u0636\u064E\u0645\u0651\u064E\u0629 (u)']
              ).map((opt, i) => (
                <button
                  type="button"
                  key={i}
                  className="min-h-[44px] py-2 px-1 rounded-xl text-[10px] font-semibold qp-touch"
                  style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }}
                  onClick={() => handleHarakatChallenge(opt)}
                >{opt}</button>
              ))}
            </div>
          )}
        </div>
        {challengeXp > 0 && <div className="text-[9px] mt-1.5 text-right" style={{ color: 'var(--qp-gold)' }}>+{challengeXp} XP hari ini</div>}
      </div>

      {/* Progress Analytics */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2.5">
          <BarChart3 className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Analisis Progres</span>
        </div>
        {/* Weekly activity bars */}
        <div className="flex items-end gap-1.5 mb-3 h-16">
          {weeklyActivity.map((val, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
              <motion.div
                className="w-full rounded-t"
                style={{ background: i === 6 ? 'var(--qp-gold)' : 'var(--qp-accent-bg)', minHeight: 2 }}
                animate={{ height: `${Math.max(4, (val / 100) * 48)}px` }}
              />
              <span className="text-[9px]" style={{ color: i === 6 ? 'var(--qp-gold)' : 'var(--qp-ink-muted)' }}>{dayNames[i]}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg p-2" style={{ background: 'var(--qp-accent-bg)', border: '1px solid var(--qp-border)' }}>
            <div className="flex items-center gap-1 mb-0.5">
              <TrendingUp className="h-2.5 w-2.5" style={{ color: 'var(--qp-accent)' }} />
              <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Terkuat</span>
            </div>
            <div className="text-[10px] font-medium" style={{ color: 'var(--qp-accent)' }}>{strongest.name}</div>
            <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{strongest.score}%</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: 'var(--qp-gold-bg)', border: '1px solid var(--qp-gold-border)' }}>
            <div className="flex items-center gap-1 mb-0.5">
              <Target className="h-2.5 w-2.5" style={{ color: 'var(--qp-gold)' }} />
              <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Perlu Latihan</span>
            </div>
            <div className="text-[10px] font-medium" style={{ color: 'var(--qp-gold)' }}>{weakest.name}</div>
            <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{weakest.score}%</div>
          </div>
        </div>
        <div className="flex justify-between mt-2">
          <div className="flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" style={{ color: 'var(--qp-ink-muted)' }} />
            <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Masa belajar: ~{Math.max(1, Math.round(xp / 50))} jam</span>
          </div>
          <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Kadar: ~{Math.max(1, Math.round(hafazanVersesDone / Math.max(1, Math.round(xp / 50))))} ayat/jam</span>
        </div>
      </div>

      {/* JAKIM Skill Level */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-1.5">
          <Shield className="h-3.5 w-3.5" style={{ color: jakimLevel.color }} />
          <span className="text-[10px] font-semibold" style={{ color: 'var(--qp-ink)' }}>Tahap Kemahiran JAKIM</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
            <div className="h-full rounded-full" style={{ width: `${overallMastery}%`, background: jakimLevel.color }} />
          </div>
          <span className="text-[9px] font-semibold" style={{ color: jakimLevel.color }}>{jakimLevel.level}</span>
        </div>
      </div>

      {/* Progress Overview */}
      <div
        className="rounded-xl p-3 mb-3"
        style={{ background: 'linear-gradient(135deg, var(--qp-accent-bg), var(--qp-gold-bg))', border: '1px solid var(--qp-border)' }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-medium" style={{ color: 'var(--qp-ink)' }}>Progres Keseluruhan</span>
          <span className="text-[10px]" style={{ color: 'var(--qp-accent)' }}>{overallProgress}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, var(--qp-accent), #d4af37)' }} animate={{ width: `${overallProgress}%` }} />
        </div>
        <div className="flex justify-between mt-2">
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: 'var(--qp-accent)' }}>{totalPagesCompleted}</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Halaman</div>
          </div>
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>{tajwidMastered.size}/{totalTajwidRules}</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Tajwid</div>
          </div>
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: 'var(--qp-accent)' }}>{hafazanVersesDone}/{totalHafazanVerses}</div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Hafazan</div>
          </div>
        </div>
      </div>

      {/* Iqra Book Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {IQRA_BOOKS.map((book, i) => {
          const prog = bookProgress(book.id)
          return (
            <motion.button
              key={book.id}
              className="rounded-xl p-3 text-left transition-transform active:scale-[0.97]"
              style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${book.color} 10%, transparent), color-mix(in srgb, ${book.color} 4%, transparent))`, border: `1px solid color-mix(in srgb, ${book.color} 16%, transparent)` }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => { setIqraBook(book.id); setIqraPage(1); setView('reader') }}
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-lg flex items-center justify-center text-sm" style={{ background: `color-mix(in srgb, ${book.color} 14%, transparent)`, color: book.color }}>
                  {book.icon}
                </div>
                {prog > 0 && (prog === 100 ? <CheckCircle className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} /> : <span className="text-[9px] font-bold" style={{ color: book.color }}>{prog}%</span>)}
              </div>
              <div className="mt-1.5">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--qp-ink)' }}>{book.title}</div>
                <div className="text-[9px]" style={{ color: 'var(--qp-ink-muted)' }}>{book.desc}</div>
              </div>
              {prog > 0 && prog < 100 && (
                <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: `color-mix(in srgb, ${book.color} 9%, transparent)` }}>
                  <div className="h-full rounded-full" style={{ width: `${prog}%`, background: book.color }} />
                </div>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <button
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          onClick={() => setView('letters')}
        >
          <div className="text-lg">{'\uD83D\uDD24'}</div>
          <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Huruf</div>
        </button>
        <button
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          onClick={() => setSubTab('latihan')}
        >
          <div className="text-lg">{'\uD83E\uDDE0'}</div>
          <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Latihan</div>
        </button>
        <button
          className="rounded-xl p-2.5 text-center"
          style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          onClick={() => setShowAITutor(true)}
        >
          <div className="text-lg">{'\uD83D\uDE4B'}</div>
          <div className="text-[9px] font-medium" style={{ color: 'var(--qp-ink)' }}>Tanya Cikgu</div>
        </button>
      </div>

      {/* JAKIM Footer */}
      <div className="mt-3 text-center py-2" style={{ borderTop: '1px solid var(--qp-border)' }}>
        <span className="text-[10px]" style={{ color: 'var(--qp-ink-muted)' }}>Sumber: Kementerian Pendidikan Malaysia & JAKIM</span>
      </div>
    </div>
  )
}


