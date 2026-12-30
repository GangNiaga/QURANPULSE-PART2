'use client'

import { useState, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion } from 'framer-motion'
import { Brain, CheckCircle2, Sparkles, Volume2, RotateCcw, Award } from 'lucide-react'
import {
  QURAN_VOCAB_LIST,
  buildVocabQuizOptions,
  type QuranVocabWord,
} from '@/lib/quran-vocab'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

type VocabCategory = 'all' | QuranVocabWord['category']

const CATEGORY_TABS: { key: VocabCategory; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'al-fatihah', label: 'Al-Fatihah' },
  { key: 'surah-lazim', label: 'Surah Lazim' },
  { key: 'kekerapan-tinggi', label: 'Kekerapan Tinggi' },
]

export function FahamiSolatView() {
  const { masteredVocabIds, markVocabMastered, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      masteredVocabIds: s.masteredVocabIds,
      markVocabMastered: s.markVocabMastered,
      addXp: s.addXp,
    }))
  )
  const [category, setCategory] = useState<VocabCategory>('al-fatihah')
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn')
  const [quizIndex, setQuizIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [sessionScore, setSessionScore] = useState(0)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const filteredWords = useMemo(() => {
    if (category === 'all') return QURAN_VOCAB_LIST
    return QURAN_VOCAB_LIST.filter((w) => w.category === category)
  }, [category])

  const currentWord = filteredWords[quizIndex % filteredWords.length] || QURAN_VOCAB_LIST[0]
  const quizOptions = useMemo(() => buildVocabQuizOptions(currentWord), [currentWord])

  const masteredCount = masteredVocabIds.length
  const totalWords = QURAN_VOCAB_LIST.length
  const masteryPct = Math.round((masteredCount / totalWords) * 100)

  const speakArabic = async (word: QuranVocabWord) => {
    setPlayingId(word.id)
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: word.arabic, voice: 'Kore' }),
      })
      const contentType = res.headers.get('content-type') || ''
      let audioSrc = ''
      if (contentType.includes('application/json')) {
        const data = await res.json()
        const b64 = data?.audioBase64 || data?.data?.audioBase64
        const mime = data?.mimeType || data?.data?.mimeType || 'audio/wav'
        if (b64) audioSrc = `data:${mime};base64,${b64}`
      } else if (res.ok) {
        const blob = await res.blob()
        audioSrc = URL.createObjectURL(blob)
      }
      if (audioSrc) {
        const audio = new Audio(audioSrc)
        audio.onended = () => setPlayingId(null)
        audio.onerror = () => setPlayingId(null)
        await audio.play()
        return
      }
    } catch {
      // Fallback
    }
    setPlayingId(null)
  }

  const handleSelectQuiz = (option: string) => {
    if (selectedAnswer) return
    setSelectedAnswer(option)
    if (option === currentWord.meaningMs) {
      setSessionScore((s) => s + 1)
      markVocabMastered(currentWord.id)
      addXp(10)
    }
  }

  const handleNextQuiz = () => {
    setSelectedAnswer(null)
    setQuizIndex((idx) => (idx + 1) % filteredWords.length)
  }

  return (
    <div className="space-y-4 pb-6" data-testid="fahami-solat-view">
      {/* Qaasid × Nusantara Semantic Mastery Banner */}
      <section
        aria-label="Ringkasan Fahami Solat"
        className="qp-card rounded-2xl p-4 sm:p-5"
        style={{ borderColor: 'var(--qp-gold-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <h2 className="font-display text-base sm:text-lg font-bold" style={{ color: 'var(--qp-ink)' }}>
              Fahami Solat &amp; Al-Quran
            </h2>
          </div>
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-emerald)' }}>
            100% Percuma · 5 minit sehari
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
          Kuasai kalimah paling kerap berulang dalam solat dan Al-Quran supaya bacaan lebih khusyuk dan difahami.
        </p>

        <div className="mt-3.5">
          <div className="flex justify-between text-xs mb-1.5">
            <span style={{ color: 'var(--qp-ink-secondary)' }} className="tabular-nums">
              Penguasaan: <strong style={{ color: 'var(--qp-ink)' }}>{masteredCount}/{totalWords}</strong> kalimah
            </span>
            <span style={{ color: 'var(--qp-gold)' }} className="font-bold tabular-nums">
              {masteryPct}%
            </span>
          </div>
          <div
            className="h-2.5 rounded-full overflow-hidden"
            style={{ background: 'var(--qp-surface-elevated)' }}
            role="progressbar"
            aria-valuenow={masteryPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Kemajuan penguasaan kalimah solat"
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(3, masteryPct)}%`, background: 'var(--qp-gold-solid)' }}
            />
          </div>
        </div>
      </section>

      {/* Mode Switch (44px accessible touch targets) */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Mod pembelajaran Fahami Solat">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'learn'}
          onClick={() => setMode('learn')}
          className="min-h-[44px] px-3 rounded-xl text-xs font-bold transition-colors qp-touch"
          style={{
            background: mode === 'learn' ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
            color: mode === 'learn' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
            border: `1px solid ${mode === 'learn' ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
          }}
        >
          Kad Imbasan ({filteredWords.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'quiz'}
          onClick={() => {
            setMode('quiz')
            setSelectedAnswer(null)
          }}
          className="min-h-[44px] px-3 rounded-xl text-xs font-bold transition-colors qp-touch"
          style={{
            background: mode === 'quiz' ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
            color: mode === 'quiz' ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
            border: `1px solid ${mode === 'quiz' ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
          }}
        >
          Kuiz Pantas (+10 XP)
        </button>
      </div>

      {/* Category Filter */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        style={{ scrollbarWidth: 'none' }}
        role="group"
        aria-label="Tapis kategori kalimah"
      >
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategory(tab.key)
                setQuizIndex(0)
                setSelectedAnswer(null)
              }}
              className="shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition-colors qp-touch"
              style={{
                background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                color: active ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Mode 1: Flashcards Grid */}
      {mode === 'learn' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredWords.map((word) => {
            const mastered = masteredVocabIds.includes(word.id)
            return (
              <div
                key={word.id}
                className="qp-card rounded-2xl p-4 flex flex-col justify-between transition-colors"
                style={{
                  borderColor: mastered ? 'var(--qp-emerald-border)' : 'var(--qp-border)',
                  background: mastered ? 'var(--qp-emerald-bg)' : 'var(--qp-surface)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                      {word.frequency}x dalam Al-Quran · {word.exampleRef}
                    </div>
                    <div className="text-base font-bold mt-1" style={{ color: 'var(--qp-ink)' }}>
                      {word.meaningMs}
                    </div>
                    <div className="text-xs font-semibold mt-0.5" style={{ color: 'var(--qp-accent)' }}>
                      {word.transliteration}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className="font-arabic text-2xl sm:text-3xl leading-snug"
                      style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
                      lang="ar"
                      dir="rtl"
                    >
                      {word.arabic}
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between gap-2 mt-3.5 pt-2.5"
                  style={{ borderTop: '1px solid var(--qp-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => void speakArabic(word)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3 rounded-xl qp-touch"
                    style={{
                      background: 'var(--qp-surface-elevated)',
                      color: 'var(--qp-ink)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                    <span>{playingId === word.id ? 'Bermain...' : 'Sebut'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={mastered}
                    onClick={() => {
                      if (!mastered) {
                        markVocabMastered(word.id)
                        addXp(5)
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold px-3.5 rounded-xl qp-touch"
                    style={{
                      background: mastered ? 'var(--qp-emerald-bg)' : 'var(--qp-gold-bg)',
                      color: mastered ? 'var(--qp-emerald)' : 'var(--qp-gold)',
                      border: `1px solid ${mastered ? 'var(--qp-emerald-border)' : 'var(--qp-gold-border)'}`,
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{mastered ? 'Dikuasai' : 'Tanda Faham'}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Mode 2: Active Recall Quiz */}
      {mode === 'quiz' && (
        <motion.div
          key={currentWord.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="qp-card rounded-2xl p-5"
          style={{ borderColor: 'var(--qp-gold-border)' }}
        >
          <div className="flex items-center justify-between text-xs mb-3" style={{ color: 'var(--qp-ink-muted)' }}>
            <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
              Soalan {(quizIndex % filteredWords.length) + 1}/{filteredWords.length}
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
              <Award className="h-4 w-4" aria-hidden="true" /> Skor Sesi: {sessionScore}
            </span>
          </div>

          <div className="text-center py-4">
            <div
              className="font-arabic text-5xl mb-2"
              style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
              lang="ar"
              dir="rtl"
            >
              {currentWord.arabic}
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--qp-accent)' }}>
              {currentWord.transliteration} · {currentWord.exampleRef} ({currentWord.frequency}x)
            </div>
            <button
              type="button"
              onClick={() => void speakArabic(currentWord)}
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-xl text-xs font-semibold qp-touch"
              style={{
                background: 'var(--qp-accent-bg)',
                color: 'var(--qp-accent)',
                border: '1px solid var(--qp-accent-border)',
              }}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Dengar Sebutan</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 mt-3">
            {quizOptions.map((option) => {
              const isCorrect = option === currentWord.meaningMs
              const isChosen = selectedAnswer === option
              let bg = 'var(--qp-surface-elevated)'
              let border = 'var(--qp-border)'
              let color = 'var(--qp-ink)'
              if (selectedAnswer) {
                if (isCorrect) {
                  bg = 'var(--qp-emerald-bg)'
                  border = 'var(--qp-emerald-border)'
                  color = 'var(--qp-emerald)'
                } else if (isChosen) {
                  bg = 'var(--qp-rose-bg)'
                  border = 'var(--qp-rose-border)'
                  color = 'var(--qp-rose)'
                }
              }
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSelectQuiz(option)}
                  disabled={!!selectedAnswer}
                  className="w-full min-h-[46px] py-3 px-4 rounded-xl text-left text-xs sm:text-sm font-semibold transition-all qp-touch"
                  style={{ background: bg, border: `1px solid ${border}`, color }}
                >
                  {option}
                </button>
              )
            })}
          </div>

          {selectedAnswer && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3"
              style={{ borderTop: '1px solid var(--qp-border)' }}
            >
              <span
                className="text-xs sm:text-sm font-semibold"
                style={{ color: selectedAnswer === currentWord.meaningMs ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
              >
                {selectedAnswer === currentWord.meaningMs
                  ? 'Betul! +10 XP · Ditanda dikuasai'
                  : `Jawapan tepat: ${currentWord.meaningMs}`}
              </span>
              <button
                type="button"
                onClick={handleNextQuiz}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-xl text-xs font-bold qp-touch"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Seterusnya</span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
