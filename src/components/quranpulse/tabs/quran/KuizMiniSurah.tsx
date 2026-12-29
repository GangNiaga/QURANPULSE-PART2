'use client'

import { useState, useMemo } from 'react'
import { Brain, CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react'
import { getSurahMiniQuiz } from '@/lib/quran/surah-quiz'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

interface KuizMiniSurahProps {
  surahId: number
  surahNameMs?: string
}

export function KuizMiniSurah({ surahId, surahNameMs }: KuizMiniSurahProps) {
  const addXp = useQuranPulseStore((s) => s.addXp)
  const questions = useMemo(() => getSurahMiniQuiz(surahId), [surahId])

  const [lastSurahId, setLastSurahId] = useState(surahId)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [xpAwarded, setXpAwarded] = useState(false)

  if (surahId !== lastSurahId) {
    setLastSurahId(surahId)
    setAnswers({})
    setXpAwarded(false)
  }

  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount >= questions.length
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length

  const handleChoose = (qId: string, optionIdx: number) => {
    if (answers[qId] !== undefined) return
    const next = { ...answers, [qId]: optionIdx }
    setAnswers(next)
    if (Object.keys(next).length === questions.length && !xpAwarded) {
      const score = questions.filter((q) => next[q.id] === q.correctIndex).length
      addXp(15 + score * 10)
      setXpAwarded(true)
    }
  }

  return (
    <section
      aria-label={`Kuiz Mini Surah ${surahNameMs || surahId}`}
      className="qp-card rounded-2xl p-4 sm:p-5 space-y-3.5 mt-4"
      style={{ borderColor: 'var(--qp-gold-border)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <div>
            <h4 className="text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
              Kuiz Mini Kefahaman · {surahNameMs || `Surah ${surahId}`}
            </h4>
            <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
              3 soalan ringkas ASWJ selepas bacaan untuk mengukuhkan tadabbur.
            </p>
          </div>
        </div>
        {answeredCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setAnswers({})
              setXpAwarded(false)
            }}
            className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 qp-touch"
            style={{
              background: 'var(--qp-surface-elevated)',
              color: 'var(--qp-ink-muted)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ulang</span>
          </button>
        )}
      </div>

      <div className="space-y-3">
        {questions.map((q, qIdx) => {
          const picked = answers[q.id]
          const isAnswered = picked !== undefined
          return (
            <div
              key={q.id}
              className="rounded-xl p-3.5 space-y-2.5"
              style={{
                background: 'var(--qp-surface-elevated)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <div className="text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                {qIdx + 1}. {q.questionMs}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {q.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === q.correctIndex
                  const isPickedOpt = picked === optIdx

                  let bg = 'var(--qp-surface)'
                  let border = 'var(--qp-border)'
                  let color = 'var(--qp-ink-secondary)'

                  if (isAnswered) {
                    if (isCorrectOpt) {
                      bg = 'var(--qp-emerald-bg)'
                      border = 'var(--qp-emerald-border)'
                      color = 'var(--qp-emerald)'
                    } else if (isPickedOpt) {
                      bg = 'var(--qp-rose-bg)'
                      border = 'var(--qp-rose-border)'
                      color = 'var(--qp-rose)'
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleChoose(q.id, optIdx)}
                      className="min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors qp-touch"
                      style={{ background: bg, border: `1px solid ${border}`, color }}
                    >
                      <span>{opt}</span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      {isAnswered && isPickedOpt && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>

              {isAnswered && (
                <p className="text-xs leading-relaxed pt-1" style={{ color: 'var(--qp-ink-secondary)' }}>
                  {q.explanationMs}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {allAnswered && (
        <div
          role="status"
          className="rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold"
          style={{
            background: 'var(--qp-emerald-bg)',
            color: 'var(--qp-emerald)',
            border: '1px solid var(--qp-emerald-border)',
          }}
        >
          <span className="flex items-center gap-2">
            <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Skor Kuiz: {correctCount}/{questions.length} betul! (+{15 + correctCount * 10} XP)
            </span>
          </span>
        </div>
      )}
    </section>
  )
}
