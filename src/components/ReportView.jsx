import { useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Clock,
  Info,
  Layers,
  Play,
  Repeat,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react'
import { ALL_PERSONAS } from '../engine/personas.js'
import { formatYear } from '../engine/scoring.js'
import { getTheme } from '../theme/personaThemes.js'
import { RadarChart } from './RadarChart.jsx'

const SHELF_ACRONYMS = {
  ya: 'YA',
  na: 'NA',
  lgbtq: 'LGBTQ',
  'lgbtqia': 'LGBTQIA',
  'sci-fi': 'Sci-Fi',
  scifi: 'Sci-Fi',
  nonfiction: 'Non-Fiction',
  'poetry-drama': 'Poetry & Drama',
  'non-fiction': 'Non-Fiction',
  'biography-memoir': 'Biography & Memoir',
  'mystery-thriller': 'Mystery & Thriller',
  'historical-fiction': 'Historical Fiction',
  'literary-fiction': 'Literary Fiction',
  'philosophy-psychology': 'Philosophy & Psychology',
  'young-adult': 'Young Adult',
  'russian-lit': 'Russian Lit',
  'rom-com': 'Rom-Com',
  dnd: 'D&D',
}

function formatShelfLabel(raw) {
  const key = String(raw || '').trim().toLowerCase()
  if (SHELF_ACRONYMS[key]) return SHELF_ACRONYMS[key]
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function ReportView({ report, onReplayStory, onOpenShare, onReset }) {
  const [expandedAxis, setExpandedAxis] = useState(null)
  const [showAllPersonas, setShowAllPersonas] = useState(false)

  const theme = getTheme(report.primary_persona.palette)
  const { summary, highlights, score_meta, primary_persona, top_personas, warnings } = report
  const secondaryPersonas = top_personas.slice(1)

  const maxRatingCount = Math.max(
    1,
    ...Object.values(summary.rating_distribution ?? {}),
  )
  const maxShelfCount = Math.max(
    1,
    ...(summary.top_genres?.map(([, c]) => c) ?? [1]),
  )

  return (
    <div className="relative min-h-svh pb-20">
      {/* Dynamic persona ambient glow */}
      <div
        className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[540px] rounded-full blur-3xl opacity-35"
        style={{
          background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)`,
        }}
      />

      {/* Sticky top nav */}
      <header className="sticky top-0 z-30 border-b border-[#f6f1e7]/10 bg-[#0e0d0b]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-2 text-[#f6f1e7] hover:opacity-85 transition-opacity cursor-pointer"
          >
            <BookOpen className="w-4 h-4" style={{ color: theme.accent }} />
            <span className="font-display text-lg">ReadWrapped</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReplayStory}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#f6f1e7]/15 text-xs font-medium text-[#b7aea0] hover:text-[#f6f1e7] hover:border-[#f6f1e7]/35 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Replay Story
            </button>
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-transform hover:scale-[1.02] whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Card
            </button>
            <button
              type="button"
              onClick={onReset}
              title="Analyze another CSV"
              aria-label="Analyze another CSV"
              className="w-8 h-8 rounded-full border border-[#f6f1e7]/15 flex items-center justify-center text-[#b7aea0] hover:text-[#f6f1e7] hover:border-[#f6f1e7]/35 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 space-y-8">
        {/* Shared view banner */}
        {report.shared_view && (
          <div className="rounded-2xl border border-[#f6f1e7]/15 bg-[#f6f1e7]/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#d6cec0]">
            <span>
              Viewing a shared ReadWrapped snapshot. Want your own reading profile?
            </span>
            <button
              type="button"
              onClick={onReset}
              className="font-semibold underline underline-offset-4 cursor-pointer"
              style={{ color: theme.accent }}
            >
              Upload your Goodreads CSV →
            </button>
          </div>
        )}

        {/* Warnings */}
        {warnings?.length > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 space-y-1">
            {warnings.map((w, i) => (
              <p key={i} className="flex items-start gap-2 text-xs sm:text-sm text-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        {/* Hero Persona Card */}
        <section
          className="relative rounded-3xl border overflow-hidden p-7 sm:p-10 lg:p-12 animate-fade-up"
          style={{
            background: theme.cardGradient,
            borderColor: theme.border,
          }}
        >
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-55"
            style={{ backgroundColor: theme.glow }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-8 items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-5">
                <span
                  className="inline-flex items-center px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.22em] border"
                  style={{
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.border,
                    color: theme.accent,
                  }}
                >
                  {primary_persona.badge}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#847b6e]">
                  {report.source_name}
                </span>
              </div>

              <p className="text-sm text-[#b7aea0]">Your Primary Reading Persona</p>
              <h1 className="font-display text-5xl sm:text-6xl font-semibold text-[#f6f1e7] leading-[1.03] mt-1.5">
                {primary_persona.name}
              </h1>
              <p
                className="font-display italic text-xl sm:text-2xl mt-3 leading-snug max-w-xl"
                style={{ color: theme.accent }}
              >
                “{primary_persona.tagline}”
              </p>
              <p className="mt-5 text-sm sm:text-base text-[#d6cec0] leading-relaxed max-w-xl">
                {primary_persona.reason}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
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
                  onClick={onReplayStory}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#f6f1e7]/20 text-sm font-medium text-[#f6f1e7] hover:bg-[#f6f1e7]/10 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Replay Wrapped Story
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center w-full">
              <RadarChart scoreMeta={score_meta} accent={theme.accent} />
            </div>
          </div>
        </section>

        {/* Headline Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <MetricCard
            label="Books Read"
            value={summary.books_read.toLocaleString()}
            sub={`${summary.total_shelved} total shelved`}
            accent={theme.accent}
          />
          <MetricCard
            label="Pages Turned"
            value={summary.total_pages_read.toLocaleString()}
            sub={
              summary.avg_pages_per_book
                ? `${Math.round(summary.avg_pages_per_book)} avg / book`
                : 'No page data'
            }
            accent={theme.accent}
          />
          <MetricCard
            label="Avg Rating"
            value={summary.avg_rating_given > 0 ? `${summary.avg_rating_given.toFixed(2)}★` : '—'}
            sub={
              summary.n_rated > 0
                ? `${Math.round(summary.pct_five_star)}% five-star`
                : 'Not rated yet'
            }
            accent={theme.accent}
          />
          <MetricCard
            label="Completion"
            value={report.scores.completion !== null ? `${Math.round(report.scores.completion)}%` : '—'}
            sub={
              summary.currently_reading > 0
                ? `${summary.to_read} TBR · ${summary.currently_reading} reading`
                : `${summary.to_read} still on TBR`
            }
            accent={theme.accent}
          />
        </section>

        {/* Reading Blend */}
        {secondaryPersonas.length > 0 && (
          <section className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-5">
              <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
              <h2 className="font-display text-2xl text-[#f6f1e7]">
                You’re also a mix of…
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {secondaryPersonas.map((p) => {
                const pTheme = getTheme(p.palette)
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl p-5 border"
                    style={{
                      backgroundColor: pTheme.accentSoft,
                      borderColor: pTheme.border,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl text-[#f6f1e7]">{p.name}</h3>
                      <span
                        className="font-mono text-[10px] uppercase tracking-widest"
                        style={{ color: pTheme.accent }}
                      >
                        {p.badge}
                      </span>
                    </div>
                    <p className="font-display italic text-sm mt-1" style={{ color: pTheme.accent }}>
                      “{p.tagline}”
                    </p>
                    <p className="text-xs sm:text-sm text-[#d6cec0] mt-2.5 leading-relaxed">
                      {p.reason}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* 8-Axis Score Breakdown */}
        <section className="surface-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#847b6e] mb-1">
                100% Explainable Math
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[#f6f1e7]">
                Your 8 Reading Axes
              </h2>
            </div>
            <p className="text-xs text-[#847b6e] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              Click any axis to inspect its exact formula
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
            {score_meta.map((axis, idx) => {
              const isOpen = expandedAxis === axis.key
              return (
                <button
                  key={axis.key}
                  type="button"
                  onClick={() => setExpandedAxis(isOpen ? null : axis.key)}
                  aria-expanded={isOpen}
                  className="text-left rounded-2xl border border-[#f6f1e7]/10 bg-[#0e0d0b]/50 hover:border-[#f6f1e7]/25 p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b856]/70 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#f6f1e7]">
                      {axis.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono text-sm font-semibold tabular-nums"
                        style={{ color: axis.available ? theme.accent : '#847b6e' }}
                      >
                        {axis.available ? `${axis.value}` : 'N/A'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#847b6e] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Bar */}
                  <div className="mt-3 h-2 w-full rounded-full bg-[#f6f1e7]/10 overflow-hidden">
                    {axis.available ? (
                      <div
                        className="h-full rounded-full animate-bar-grow"
                        style={{
                          width: `${Math.max(2, axis.value)}%`,
                          backgroundColor: theme.accent,
                          animationDelay: `${idx * 60}ms`,
                        }}
                      />
                    ) : (
                      <div className="h-full w-full opacity-30 bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,#f6f1e7_6px,#f6f1e7_7px)]" />
                    )}
                  </div>

                  <div className="flex justify-between text-[10px] font-mono text-[#847b6e] mt-1.5">
                    <span>{axis.lowLabel}</span>
                    <span>{axis.highLabel}</span>
                  </div>

                  <p className="text-xs text-[#b7aea0] mt-2.5">
                    {axis.detail}
                  </p>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-[#f6f1e7]/10">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#847b6e] mb-1">
                        Formula
                      </p>
                      <p
                        className="font-mono text-[11px] leading-relaxed break-words"
                        style={{ color: theme.accent }}
                      >
                        {axis.formula}
                      </p>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* Highlights + Rating Distribution */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Literary Highlights */}
          <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-4">
            <h2 className="font-display text-2xl text-[#f6f1e7]">
              Library Highlights
            </h2>

            <div className="space-y-3">
              {highlights.oldest_book && (
                <HighlightRow
                  icon={Clock}
                  accent={theme.accent}
                  label="Oldest Original Read"
                  title={`${highlights.oldest_book.title} (${formatYear(highlights.oldest_book.year)})`}
                  meta={highlights.oldest_book.author}
                />
              )}
              {highlights.longest_book && (
                <HighlightRow
                  icon={Layers}
                  accent={theme.accent}
                  label="Longest Book Finished"
                  title={`${highlights.longest_book.title} (${highlights.longest_book.pages.toLocaleString()} pp)`}
                  meta={highlights.longest_book.author}
                />
              )}
              <HighlightRow
                icon={Repeat}
                accent={theme.accent}
                label="Series & Rereads"
                title={`${Math.round(summary.series_rate)}% series reads · ${summary.n_rereads} ${summary.n_rereads === 1 ? 'reread' : 'rereads'}`}
                meta={
                  highlights.reread_examples?.length
                    ? `Most reread: ${highlights.reread_examples.map((r) => `${r.title} (${r.readCount}×)`).join(', ')}`
                    : 'No rereads logged in Read Count column'
                }
              />
              {summary.zeitgeist_hits > 0 && (
                <HighlightRow
                  icon={Sparkles}
                  accent={theme.accent}
                  label="Curated Viral Hits Matched"
                  title={`${summary.zeitgeist_hits} viral-era ${summary.zeitgeist_hits === 1 ? 'read' : 'reads'}`}
                  meta={
                    summary.zeitgeist_examples?.length
                      ? summary.zeitgeist_examples.join(' · ')
                      : 'Matched against curated 2018–2026 BookTok list'
                  }
                />
              )}
              {highlights.quickest_read && (
                <HighlightRow
                  icon={BookOpen}
                  accent={theme.accent}
                  label="TBR Timing"
                  title={`Avg wait: ${summary.avg_tbr_days} days`}
                  meta={`Fastest pickup: ${highlights.quickest_read.title} (${highlights.quickest_read.days}d)`}
                />
              )}
            </div>
          </div>

          {/* Rating Distribution */}
          <div className="surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2 className="font-display text-2xl text-[#f6f1e7]">
                  Rating Distribution
                </h2>
                <Star className="w-4 h-4" style={{ color: theme.accent }} />
              </div>

              {summary.n_rated > 0 ? (
                <div className="space-y-3">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = summary.rating_distribution?.[star] ?? 0
                    const pct = (count / maxRatingCount) * 100
                    return (
                      <div key={star} className="flex items-center gap-3">
                        <span className="font-mono text-xs text-[#b7aea0] w-8 shrink-0">
                          {star}★
                        </span>
                        <div className="flex-1 h-3 rounded-full bg-[#f6f1e7]/10 overflow-hidden">
                          <div
                            className="h-full rounded-full animate-bar-grow"
                            style={{
                              width: count > 0 ? `${Math.max(4, pct)}%` : '0%',
                              backgroundColor: star === 5 ? theme.accent : 'rgba(246,241,231,0.55)',
                            }}
                          />
                        </div>
                        <span className="font-mono text-xs text-[#847b6e] w-9 text-right shrink-0 tabular-nums">
                          {count}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#847b6e] py-8">
                  No star ratings found in this export yet.
                </p>
              )}
            </div>

            {highlights.reading_span && (
              <div className="mt-6 pt-4 border-t border-[#f6f1e7]/10 flex items-center justify-between text-xs text-[#847b6e]">
                <span>Dated reading span</span>
                <span className="font-mono text-[#d6cec0]">
                  {highlights.reading_span.firstYear === highlights.reading_span.lastYear
                    ? highlights.reading_span.firstYear
                    : `${highlights.reading_span.firstYear} – ${highlights.reading_span.lastYear}`}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Top Shelves & Top Authors */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-3xl p-6 sm:p-7">
            <h2 className="font-display text-2xl text-[#f6f1e7] mb-1">
              {summary.genre_source === 'openlibrary'
                ? 'Top Genres'
                : summary.genre_source === 'mixed'
                  ? 'Top Genres & Shelves'
                  : 'Top Custom Shelves'}
            </h2>
            <p className="text-xs text-[#847b6e] mb-5">
              {summary.genre_source === 'openlibrary'
                ? `Categorized into clean genres using Open Library (${summary.n_openlibrary_genres} of ${summary.books_read} reads matched).`
                : summary.genre_source === 'mixed'
                  ? `${summary.n_openlibrary_genres} reads via Open Library · ${summary.n_shelf_fallback_books} fell back to cleaned Goodreads shelves.`
                  : 'Goodreads CSVs export user shelves (not built-in genres). Format/status tags like “owned” or “favorites” are filtered out.'}
            </p>
            {summary.top_genres?.length > 0 ? (
              <div className="space-y-3">
                {summary.top_genres.map(([name, count]) => (
                  <div key={name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-[#f6f1e7]">{formatShelfLabel(name)}</span>
                      <span className="font-mono text-xs text-[#847b6e] tabular-nums">{count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#f6f1e7]/10 overflow-hidden">
                      <div
                        className="h-full rounded-full animate-bar-grow"
                        style={{
                          width: `${(count / maxShelfCount) * 100}%`,
                          backgroundColor: theme.accent,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#847b6e] py-4">
                No custom genre shelves detected. Add genre shelves in Goodreads to unlock Shelf Entropy!
              </p>
            )}
          </div>

          <div className="surface-card rounded-3xl p-6 sm:p-7">
            <h2 className="font-display text-2xl text-[#f6f1e7] mb-1">
              Most-Read Authors
            </h2>
            <p className="text-xs text-[#847b6e] mb-5">
              Authors appearing most often on your finished shelf.
            </p>
            {summary.top_authors?.length > 0 ? (
              <div className="space-y-3">
                {summary.top_authors.map(([author, count], idx) => (
                  <div
                    key={author}
                    className="flex items-center justify-between gap-3 py-2 border-b border-[#f6f1e7]/8 last:border-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="font-mono text-xs w-5 text-center shrink-0"
                        style={{ color: idx === 0 ? theme.accent : '#847b6e' }}
                      >
                        0{idx + 1}
                      </span>
                      <span className="text-sm text-[#f6f1e7] truncate">{author}</span>
                    </div>
                    <span className="font-mono text-xs text-[#b7aea0] shrink-0">
                      {count} {count === 1 ? 'book' : 'books'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#847b6e] py-4">
                No author counts available.
              </p>
            )}
          </div>
        </section>

        {/* All 13 Personas Directory */}
        <section className="surface-card rounded-3xl p-6 sm:p-7 hover:border-[#f6f1e7]/20 transition-colors">
          <button
            type="button"
            onClick={() => setShowAllPersonas((s) => !s)}
            aria-expanded={showAllPersonas}
            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div>
              <h2 className="font-display text-2xl text-[#f6f1e7]">
                All 13 Reading Personas
              </h2>
              <p className="text-xs text-[#847b6e] mt-0.5">
                See every possible archetype in the rule engine.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#f6f1e7]/8 text-[#b7aea0]">
                {ALL_PERSONAS.length}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#b7aea0] transition-transform ${
                  showAllPersonas ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {showAllPersonas && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALL_PERSONAS.map((persona) => {
                const pTheme = getTheme(persona.palette)
                const isPrimary = persona.id === primary_persona.id
                const isMatch = top_personas.some((p) => p.id === persona.id)
                return (
                  <div
                    key={persona.id}
                    className="rounded-2xl p-4 border"
                    style={{
                      backgroundColor: isMatch ? pTheme.accentSoft : 'rgba(14,13,11,0.45)',
                      borderColor: isPrimary
                        ? pTheme.accent
                        : isMatch
                          ? pTheme.border
                          : 'rgba(246,241,231,0.08)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg text-[#f6f1e7]">
                        {persona.name}
                      </span>
                      {isPrimary && (
                        <span
                          className="font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: pTheme.accent, color: pTheme.textOnAccent }}
                        >
                          YOU
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#b7aea0] mt-1 leading-relaxed">
                      {persona.tagline}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

function MetricCard({ label, value, sub, accent }) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#847b6e]">
        {label}
      </p>
      <p className="font-display text-3xl sm:text-4xl font-semibold text-[#f6f1e7] mt-2 leading-none tabular-nums">
        {value}
      </p>
      <p className="text-xs mt-2" style={{ color: accent }}>
        {sub}
      </p>
    </div>
  )
}

function HighlightRow({ icon: Icon, accent, label, title, meta }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-[#0e0d0b]/50 border border-[#f6f1e7]/8 p-3.5">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
        style={{ backgroundColor: 'rgba(246,241,231,0.06)', color: accent }}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#847b6e]">
          {label}
        </p>
        <p className="text-sm font-semibold text-[#f6f1e7] truncate mt-0.5">
          {title}
        </p>
        {meta && <p className="text-xs text-[#b7aea0] mt-0.5">{meta}</p>}
      </div>
    </div>
  )
}
