import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, FileText, Share2, X } from 'lucide-react'
import { formatYear } from '../engine/scoring.js'
import { getTheme } from '../theme/personaThemes.js'
import { RadarChart } from './RadarChart.jsx'

export function StoryDeck({ report, onExitToReport, onOpenShare }) {
  const [step, setStep] = useState(0)
  const touchStartXRef = useRef(null)
  const theme = getTheme(report.primary_persona.palette)
  const { summary, highlights, score_meta, primary_persona, top_personas } = report

  const slides = [
    {
      id: 'volume',
      eyebrow: 'CHAPTER 01 · THE SHELF',
      render: () => (
        <div className="flex flex-col items-center text-center">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#b7aea0] mb-6">
            Across your library
          </p>
          <p
            className="font-display text-7xl sm:text-8xl font-semibold tracking-tight leading-none"
            style={{ color: theme.accent }}
          >
            {summary.books_read}
          </p>
          <p className="font-display italic text-2xl sm:text-3xl text-[#f6f1e7] mt-2">
            finished {summary.books_read === 1 ? 'book' : 'books'}
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 w-full max-w-sm">
            <div className="surface-card rounded-2xl p-4">
              <p className="font-mono text-xl font-semibold text-[#f6f1e7] tabular-nums">
                {summary.total_pages_read.toLocaleString()}
              </p>
              <p className="text-xs text-[#847b6e] mt-1">pages turned</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="font-mono text-xl font-semibold text-[#f6f1e7] tabular-nums">
                {summary.avg_pages_per_book ? Math.round(summary.avg_pages_per_book) : '—'}
              </p>
              <p className="text-xs text-[#847b6e] mt-1">avg pages / book</p>
            </div>
          </div>
          {summary.to_read > 0 && (
            <p className="mt-6 text-sm text-[#b7aea0]">
              …with <strong className="text-[#f6f1e7]">{summary.to_read}</strong> more waiting quietly on your TBR.
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'extremes',
      eyebrow: 'CHAPTER 02 · TIME & WEIGHT',
      render: () => (
        <div className="flex flex-col items-center text-center w-full max-w-md mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#b7aea0] mb-6">
            Your literary range
          </p>
          <div className="space-y-4 w-full text-left">
            {highlights.oldest_book && (
              <div className="surface-card rounded-2xl p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.accent }}>
                  Oldest Original Read · {formatYear(highlights.oldest_book.year)}
                </p>
                <p className="font-display text-2xl text-[#f6f1e7] mt-1">
                  {highlights.oldest_book.title}
                </p>
                <p className="text-sm text-[#b7aea0]">{highlights.oldest_book.author}</p>
              </div>
            )}
            {highlights.longest_book && (
              <div className="surface-card rounded-2xl p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.accent }}>
                  Biggest Doorstopper · {highlights.longest_book.pages.toLocaleString()} pp
                </p>
                <p className="font-display text-2xl text-[#f6f1e7] mt-1">
                  {highlights.longest_book.title}
                </p>
                <p className="text-sm text-[#b7aea0]">{highlights.longest_book.author}</p>
              </div>
            )}
            {summary.avg_rating_given > 0 && (
              <div className="surface-card rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.accent }}>
                    Rating Generosity
                  </p>
                  <p className="text-sm text-[#b7aea0] mt-1">
                    {Math.round(summary.pct_five_star)}% of your ratings are 5 stars
                  </p>
                </div>
                <p className="font-display text-3xl text-[#f6f1e7] tabular-nums">
                  {summary.avg_rating_given.toFixed(1)}★
                </p>
              </div>
            )}
            {!highlights.oldest_book && !highlights.longest_book && summary.avg_rating_given === 0 && (
              <div className="surface-card rounded-2xl p-5 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.accent }}>
                  Reading Habits
                </p>
                <p className="font-display text-2xl text-[#f6f1e7] mt-2">
                  {Math.round(summary.series_rate)}% series · {summary.n_rereads} rereads
                </p>
                <p className="text-xs text-[#b7aea0] mt-1">
                  Add page counts, years, or star ratings in Goodreads to unlock deeper highlights.
                </p>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'axes',
      eyebrow: 'CHAPTER 03 · THE SHAPE OF YOU',
      render: () => (
        <div className="flex flex-col items-center text-center">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#b7aea0] mb-3">
            Your 8-axis fingerprint
          </p>
          <div className="w-full max-w-[390px] my-1">
            <RadarChart scoreMeta={score_meta} accent={theme.accent} />
          </div>
          <p className="text-xs text-[#847b6e] max-w-xs mt-2">
            Every vertex is computed from a transparent closed-form formula on your own CSV.
          </p>
        </div>
      ),
    },
    {
      id: 'reveal',
      eyebrow: 'CHAPTER 04 · YOUR PERSONA',
      render: () => (
        <div className="flex flex-col items-center text-center max-w-md mx-auto">
          <span
            className="inline-flex items-center px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.22em] border mb-5"
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.border,
              color: theme.accent,
            }}
          >
            {primary_persona.badge}
          </span>
          <p className="text-sm text-[#b7aea0]">You are…</p>
          <h2 className="font-display text-5xl sm:text-6xl font-semibold text-[#f6f1e7] leading-[1.03] mt-2">
            {primary_persona.name}
          </h2>
          <p
            className="font-display italic text-xl sm:text-2xl mt-4 leading-snug"
            style={{ color: theme.accent }}
          >
            “{primary_persona.tagline}”
          </p>
          <p className="mt-6 text-sm text-[#d6cec0] leading-relaxed surface-card rounded-2xl p-4">
            {primary_persona.reason}
          </p>
        </div>
      ),
    },
    {
      id: 'blend',
      eyebrow: 'CHAPTER 05 · YOUR BLEND',
      render: () => (
        <div className="flex flex-col items-center text-center max-w-md mx-auto w-full">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#b7aea0] mb-5">
            {top_personas.length > 1
              ? `Your top ${top_personas.length} reading archetypes`
              : 'Your signature reading archetype'}
          </p>
          <div className="space-y-3 w-full text-left">
            {top_personas.map((p, idx) => {
              const pTheme = getTheme(p.palette)
              return (
                <div
                  key={p.id}
                  className="rounded-2xl p-4 border"
                  style={{
                    backgroundColor: idx === 0 ? pTheme.accentSoft : 'rgba(246,241,231,0.03)',
                    borderColor: idx === 0 ? pTheme.border : 'rgba(246,241,231,0.1)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xl text-[#f6f1e7]">{p.name}</span>
                    <span
                      className="font-mono text-[10px] uppercase tracking-widest"
                      style={{ color: pTheme.accent }}
                    >
                      {idx === 0 ? 'PRIMARY' : `#${idx + 1} MATCH`}
                    </span>
                  </div>
                  <p className="text-xs text-[#b7aea0] mt-1">{p.tagline}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-transform hover:scale-[1.02] cursor-pointer"
              style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
            >
              <Share2 className="w-4 h-4" />
              Save Share Card
            </button>
            <button
              type="button"
              onClick={onExitToReport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#f6f1e7]/20 text-sm font-medium text-[#f6f1e7] hover:bg-[#f6f1e7]/10 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Open Full Report
            </button>
          </div>
        </div>
      ),
    },
  ]

  const isFirst = step === 0
  const isLast = step === slides.length - 1

  const next = () => {
    if (isLast) onExitToReport()
    else setStep((s) => s + 1)
  }
  const prev = () => setStep((s) => Math.max(0, s - 1))

  useEffect(() => {
    const onKey = (e) => {
      const targetTag = e.target?.tagName
      if (e.key === 'ArrowRight' || (e.key === ' ' && targetTag !== 'BUTTON' && targetTag !== 'A')) {
        e.preventDefault()
        if (step < slides.length - 1) setStep((s) => s + 1)
        else onExitToReport()
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => Math.max(0, s - 1))
      } else if (e.key === 'Escape') {
        onExitToReport()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, slides.length, onExitToReport])

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null
  }

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return
    const endX = e.changedTouches?.[0]?.clientX
    if (typeof endX !== 'number') return
    const deltaX = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (Math.abs(deltaX) < 50) return
    if (deltaX < 0) next()
    else prev()
  }

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between p-5 sm:p-8 overflow-y-auto"
      style={{ background: theme.cardGradient }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top progress + skip */}
      <div className="max-w-lg w-full mx-auto">
        <div className="flex gap-1.5 mb-4">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="h-1 flex-1 rounded-full overflow-hidden bg-[#f6f1e7]/15 cursor-pointer"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: i <= step ? '100%' : '0%',
                  backgroundColor: theme.accent,
                }}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#b7aea0]">
            {slides[step].eyebrow}
          </span>
          <button
            type="button"
            onClick={onExitToReport}
            className="inline-flex items-center gap-1 text-xs text-[#b7aea0] hover:text-[#f6f1e7] transition-colors cursor-pointer"
          >
            Skip to report
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Slide Content */}
      <div
        key={slides[step].id}
        className="flex-1 min-h-0 flex items-center justify-center max-w-lg w-full mx-auto py-4 sm:py-6 animate-fade-up"
      >
        {slides[step].render()}
      </div>

      {/* Navigation controls */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between gap-4 pt-2 shrink-0">
        <button
          type="button"
          onClick={prev}
          disabled={isFirst}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#f6f1e7]/15 text-sm text-[#f6f1e7] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#f6f1e7]/10 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <span className="font-mono text-xs text-[#847b6e]">
          {step + 1} / {slides.length}
        </span>

        <button
          type="button"
          onClick={next}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-semibold transition-transform hover:scale-[1.02] cursor-pointer"
          style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
        >
          {isLast ? 'View Report' : 'Next'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
