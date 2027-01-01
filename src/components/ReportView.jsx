import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import {
  AlertTriangle,
  ChevronDown,
  Download,
  Play,
  RotateCcw,
  Share2,
} from 'lucide-react'
import { ALL_PERSONAS } from '../engine/personas.js'
import { getPersonaMascot } from '../theme/mascots.js'
import { getGenreMeta } from '../theme/genres.js'
import { formatYear } from '../engine/scoring.js'
import { BrandLogo } from './BrandLogo.jsx'
import { Diamond, StarburstBadge, Swoosh } from './Doodles.jsx'
import { RadarChart } from './RadarChart.jsx'
import { InsightsSections } from './InsightsSections.jsx'

function ShareableSection({ fileName, lightLogo = false, className = '', style, children }) {
  const ref = useRef(null)
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    if (!ref.current || exporting) return
    setExporting(true)
    try {
      await document.fonts?.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const dataUrl = await toPng(ref.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: style?.backgroundColor || '#fffaf2',
      })
      if (navigator.canShare) {
        try {
          const blob = await (await fetch(dataUrl)).blob()
          const file = new File([blob], fileName, { type: 'image/png' })
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: 'Reading Wrapped', files: [file] })
            return
          }
        } catch (err) {
          if (err?.name === 'AbortError') return
        }
      }
      const link = document.createElement('a')
      link.download = fileName
      link.href = dataUrl
      link.click()
    } catch {
      // silent fail
    } finally {
      setExporting(false)
    }
  }

  return (
    <section ref={ref} className={`relative ${className}`} style={style}>
      {exporting ? (
        <div className="absolute top-4 right-4 z-40">
          <BrandLogo compact transparent light={lightLogo} />
        </div>
      ) : (
        <button
          type="button"
          onClick={handleExport}
          aria-label="Save card as PNG"
          title="Share / save this card as PNG"
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full flex items-center justify-center shadow-sm cursor-pointer hover:scale-105 transition-transform"
          style={{
            backgroundColor: lightLogo ? 'rgba(255,255,255,0.2)' : 'rgba(26,17,48,0.08)',
            color: lightLogo ? '#ffffff' : 'var(--rw-ink)',
          }}
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      )}
      {children}
    </section>
  )
}

function computeGrade(scoreMeta) {
  const vals = scoreMeta.filter((a) => a.available).map((a) => a.value)
  if (vals.length === 0) return 'B'
  const avg = vals.reduce((s, v) => s + v, 0) / vals.length
  if (avg >= 80) return 'A+'
  if (avg >= 70) return 'A'
  if (avg >= 60) return 'A−'
  if (avg >= 50) return 'B+'
  if (avg >= 40) return 'B'
  return 'B−'
}

export function ReportView({
  report,
  selectedYear = 'all',
  onSwitchYear,
  libraryBooks = [],
  addedYearBooks = [],
  onAddMissingBook,
  onRemoveAddedBook,
  onReplayStory,
  onOpenShare,
  onReset,
}) {
  const [expandedAxis, setExpandedAxis] = useState(null)
  const [selectedDecade, setSelectedDecade] = useState(null)
  const [expandedGenre, setExpandedGenre] = useState(null)
  const [expandedAuthor, setExpandedAuthor] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { summary, score_meta, primary_persona, top_personas, warnings, insights } = report
  const mascotSrc = getPersonaMascot(primary_persona.id)
  const grade = computeGrade(score_meta)
  const year = new Date().getFullYear()
  const matchPct = Math.min(99, Math.max(62, Math.round(60 + (primary_persona.strength ?? 0) * 0.4)))

  const decades = insights?.funMath?.decadeHistogram ?? []
  const maxDecade = Math.max(1, ...decades.map((d) => d.count))
  const peakDecade = decades.reduce(
    (best, d) => (!best || d.count > best.count ? d : best),
    null,
  )

  const summaryTiles = [
    { label: 'Books read', value: summary.books_read.toLocaleString(), bg: 'var(--rw-accent)', color: 'var(--rw-ink)', rot: '-rotate-2' },
    { label: 'Pages read', value: summary.total_pages_read.toLocaleString(), bg: 'var(--rw-primary)', color: '#fff6ea', rot: 'rotate-1' },
    { label: 'Longest streak (mo)', value: `${insights?.habits?.longestStreakMonths ?? 0}`, bg: 'var(--rw-sun)', color: 'var(--rw-ink)', rot: '-rotate-1' },
    { label: '5-star reads', value: `${summary.n_five_star ?? 0}`, bg: '#ffffff', color: 'var(--rw-primary)', rot: 'rotate-1' },
    { label: 'Genres explored', value: `${summary.distinct_genres ?? 0}`, bg: 'var(--rw-ink)', color: '#fff6ea', rot: '-rotate-1' },
    { label: 'TBR waiting', value: `${summary.to_read ?? 0}`, bg: 'var(--rw-accent)', color: 'var(--rw-ink)', rot: 'rotate-2' },
  ]

  return (
    <div className="min-h-svh pb-20 bg-[var(--rw-bg)] text-[var(--rw-ink)]">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 bg-[var(--rw-bg)]/90 backdrop-blur-md border-b border-[var(--rw-ink)]/10">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center cursor-pointer"
          >
            <BrandLogo horizontal compact />
          </button>

          <div className="flex items-center gap-2">
            {!report.shared_view && libraryBooks.length > 0 && onSwitchYear && (
              <select
                aria-label="Switch timeframe"
                value={selectedYear}
                onChange={(e) => onSwitchYear(e.target.value)}
                className="px-2.5 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/12 text-xs font-display font-bold text-[var(--rw-primary)] shadow-sm cursor-pointer"
              >
                <option value="all">All time</option>
                {Array.from({ length: 17 }, (_, i) => String(2026 - i)).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={onReplayStory}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/10 text-xs font-bold text-[var(--rw-ink)] shadow-sm hover:-translate-y-0.5 transition-transform cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Replay Story
            </button>
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white shadow-sm hover:-translate-y-0.5 transition-transform cursor-pointer"
              style={{ backgroundColor: 'var(--rw-accent)' }}
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Card
            </button>
            <button
              type="button"
              onClick={() => (libraryBooks.length > 0 && onSwitchYear ? onSwitchYear(selectedYear) : onReset())}
              aria-label={libraryBooks.length > 0 ? 'Refresh report for selected year' : 'Upload another CSV'}
              title={libraryBooks.length > 0 ? 'Refresh report for selected year' : 'Upload another CSV'}
              className="w-8 h-8 rounded-full bg-white border border-[var(--rw-ink)]/10 flex items-center justify-center text-[var(--rw-ink)] shadow-sm cursor-pointer hover:border-[var(--rw-primary)]/40 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-8 pt-8 space-y-8">
        {report.shared_view && (
          <div className="rounded-2xl bg-white border-2 border-[var(--rw-primary)]/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            <span>Viewing a shared Reading Wrapped snapshot.</span>
            <button type="button" onClick={onReset} className="font-bold underline cursor-pointer" style={{ color: 'var(--rw-primary)' }}>
              Upload your CSV →
            </button>
          </div>
        )}

        {warnings?.length > 0 && (
          <div className="rounded-2xl bg-[var(--rw-sun)]/50 border-2 border-[var(--rw-sun)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              {warnings.map((w, i) => (
                <p key={i} className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-[var(--rw-ink)]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--rw-accent)' }} />
                  <span>{w}</span>
                </p>
              ))}
            </div>
            {selectedYear !== 'all' && libraryBooks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-3.5 py-1.5 rounded-full font-display font-bold text-xs text-white shadow-sm cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--rw-primary)' }}
              >
                + Add missing reread
              </button>
            )}
          </div>
        )}

        {showAddModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowAddModal(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-[#fffaf2] border-4 border-white p-5 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-xl text-[var(--rw-primary)]">
                  Add a missing {selectedYear} read
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-bold text-[var(--rw-ink-muted)] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your library by title or author…"
                className="w-full rounded-xl border border-[var(--rw-ink)]/15 bg-white px-3.5 py-2 text-sm text-[var(--rw-ink)] outline-none focus:border-[var(--rw-primary)]"
              />
              <div className="max-h-72 overflow-y-auto space-y-4 pr-1">
                {/* 1. Books already added to this year */}
                {addedYearBooks.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-display font-bold text-[11px] uppercase tracking-wider text-[var(--rw-primary)]">
                      Added to {selectedYear} ({addedYearBooks.length})
                    </p>
                    {addedYearBooks.map((b) => (
                      <div
                        key={b._key}
                        className="rounded-xl bg-white border-2 border-[var(--rw-primary)]/25 px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[var(--rw-ink)] truncate">
                            {b.title}
                            {b.readCount > 1 && (
                              <span
                                className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                                style={{ backgroundColor: 'var(--rw-primary)' }}
                              >
                                +{b.readCount}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[var(--rw-ink-muted)] truncate">
                            {b.author} · {b.readCount}× this year
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onAddMissingBook?.(b)}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--rw-sun)] text-[var(--rw-ink)] cursor-pointer"
                            title="Read again this year"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveAddedBook?.(b._key)}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--rw-ink)]/10 text-[var(--rw-ink)] hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Missing rereads (Read Count > 1) NOT yet added in this year */}
                <div className="space-y-2">
                  <p className="font-display font-bold text-[11px] uppercase tracking-wider text-[var(--rw-ink-muted)]">
                    Missing rereads (Read Count &gt; 1)
                  </p>
                  {(() => {
                    const targetYear = Number(selectedYear)
                    const csvYearKeys = new Set(
                      libraryBooks
                        .filter(
                          (b) =>
                            b.exclusiveShelf === 'read' &&
                            b.dateRead &&
                            b.dateRead.getUTCFullYear() === targetYear,
                        )
                        .map((b) => b.goodreadsId || `${b.title}::${b.author}`),
                    )
                    const addedKeys = new Set(addedYearBooks.map((b) => b._key))

                    const rereadCandidates = libraryBooks
                      .filter((b) => (b.readCount || 0) > 1)
                      .filter((b) => {
                        const k = b.goodreadsId || `${b.title}::${b.author}`
                        return !csvYearKeys.has(k) && !addedKeys.has(k)
                      })
                      .filter((b) => {
                        const q = searchQuery.trim().toLowerCase()
                        if (!q) return true
                        return (
                          b.title.toLowerCase().includes(q) ||
                          b.author.toLowerCase().includes(q)
                        )
                      })
                      .slice(0, 25)

                    if (rereadCandidates.length === 0) {
                      return (
                        <p className="text-xs font-medium text-[var(--rw-ink-muted)] text-center py-4">
                          No other missing rereads match your search.
                        </p>
                      )
                    }

                    return rereadCandidates.map((b, i) => (
                      <button
                        key={`${b.goodreadsId || b.title}-${i}`}
                        type="button"
                        onClick={() => onAddMissingBook?.(b)}
                        className="w-full text-left rounded-xl bg-white border border-[var(--rw-ink)]/10 px-3.5 py-2.5 hover:border-[var(--rw-primary)] cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[var(--rw-ink)] truncate">
                            {b.title}
                          </p>
                          <p className="text-[11px] text-[var(--rw-ink-muted)] truncate">
                            {b.author} · All-time {b.readCount}×
                          </p>
                        </div>
                        <span
                          className="text-[11px] font-bold shrink-0 px-2.5 py-1 rounded-full text-white"
                          style={{ backgroundColor: 'var(--rw-accent)' }}
                        >
                          + Add
                        </span>
                      </button>
                    ))
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* HERO: Persona Reveal banner matching 5. Persona reveal.png */}
        <section
          className="relative rounded-[32px] p-7 sm:p-10 text-white overflow-hidden shadow-xl animate-pop-in"
          style={{ backgroundColor: 'var(--rw-primary)' }}
        >
          <Diamond color="var(--rw-sun)" size={16} className="absolute top-6 right-8" />
          <Diamond color="var(--rw-accent)" size={14} className="absolute bottom-8 left-6" />

          <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
            <div>
              <p className="font-display font-semibold text-xs uppercase tracking-[0.2em]" style={{ color: 'var(--rw-sun)' }}>
                YOUR PERSONA IS
              </p>
              <h1 className="font-display font-bold text-5xl sm:text-6xl leading-[0.98] -rotate-1 mt-2 text-[#fff6ea]">
                {primary_persona.name}
              </h1>
              <p className="mt-3 text-lg font-semibold text-white/95">
                “{primary_persona.tagline}”
              </p>
              <p className="mt-3 text-sm font-medium text-white/85 max-w-lg leading-relaxed">
                {primary_persona.reason}
              </p>
              {top_personas.length > 1 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {top_personas.slice(1).map((p) => (
                    <span
                      key={p.id}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-white/18 text-white"
                    >
                      + {p.name}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-display font-bold text-sm shadow-md cursor-pointer"
                  style={{ backgroundColor: 'var(--rw-sun)', color: 'var(--rw-ink)' }}
                >
                  <Share2 className="w-4 h-4" />
                  Save Share Card
                </button>
                <button
                  type="button"
                  onClick={onReplayStory}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-display font-bold text-sm bg-white/18 text-white hover:bg-white/25 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Replay Story
                </button>
              </div>
            </div>

            <div className="relative flex justify-center">
              <div
                className="w-48 h-48 sm:w-56 sm:h-56 rounded-full border-[6px] border-white overflow-hidden shadow-2xl"
                style={{ backgroundColor: 'var(--rw-sun)' }}
              >
                <img src={mascotSrc} alt={primary_persona.name} className="w-full h-full object-contain scale-105" />
              </div>
              <StarburstBadge className="absolute -right-2 sm:right-2 bottom-2 w-24 h-24 rotate-6">
                <span className="text-xl leading-none">{matchPct}%</span>
                <span className="text-[10px] font-bold">match</span>
              </StarburstBadge>
            </div>
          </div>
        </section>

        {/* CARD 10: Stats Summary (matching 10. Stats summary.png) */}
        <ShareableSection
          fileName="reading-wrapped-stats-summary.png"
          className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg"
        >
          <Diamond color="var(--rw-accent)" size={16} className="absolute top-8 right-8" />
          <Diamond color="var(--rw-sun)" size={14} className="absolute bottom-6 left-6" />
          <Swoosh color="var(--rw-primary)" className="hidden sm:block absolute top-14 right-20 w-20 opacity-80" />
          <h2 className="font-display font-bold text-4xl sm:text-5xl" style={{ color: 'var(--rw-primary)' }}>
            Stats summary
          </h2>
          <p className="text-sm font-semibold text-[var(--rw-ink)] mt-1 mb-7">
            The numbers, all in one place
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {summaryTiles.map((tile) => (
              <div
                key={tile.label}
                className={`sticker-card p-4 sm:p-6 overflow-hidden ${tile.rot} hover:rotate-0 hover:-translate-y-1`}
                style={{ backgroundColor: tile.bg, color: tile.color }}
              >
                <p className="text-[11px] sm:text-sm font-bold opacity-90">{tile.label}</p>
                <p className="font-display font-bold text-2xl sm:text-4xl lg:text-5xl mt-2.5 leading-none tabular-nums break-words">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>
        </ShareableSection>

        {/* CARD 9: Score Report Card (matching 9. Score report card.png) */}
        <ShareableSection
          fileName="reading-wrapped-score-report.png"
          className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg overflow-hidden"
        >
          <Diamond color="var(--rw-accent)" size={14} className="absolute top-32 right-12" />
          <Diamond color="var(--rw-sun)" size={14} className="absolute bottom-6 right-10" />
          <Swoosh color="var(--rw-accent)" className="absolute bottom-2 left-8 w-24 opacity-90" />
          <div
            className="absolute top-6 right-6 w-20 h-24 rounded-full flex items-center justify-center font-display font-bold text-3xl text-white rotate-12 shadow-md"
            style={{ backgroundColor: 'var(--rw-accent)' }}
          >
            {grade}
          </div>

          <h2 className="font-display font-bold text-4xl sm:text-5xl pr-24" style={{ color: 'var(--rw-primary)' }}>
            Score report card
          </h2>
          <p className="text-sm font-semibold text-[var(--rw-ink)] mt-1 mb-7">
            {year} reading, graded by transparent math · tap any row for details
          </p>

          <div className="space-y-4">
            {score_meta.map((axis, idx) => {
              const isOpen = expandedAxis === axis.key
              const barColor =
                idx % 3 === 0
                  ? 'var(--rw-accent)'
                  : idx % 3 === 1
                    ? 'var(--rw-primary)'
                    : 'var(--rw-sun)'
              return (
                <div key={axis.key}>
                  <button
                    type="button"
                    onClick={() => setExpandedAxis(isOpen ? null : axis.key)}
                    aria-expanded={isOpen}
                    className="w-full grid grid-cols-[120px_1fr_auto] sm:grid-cols-[175px_1fr_64px] items-center gap-3 sm:gap-5 text-left cursor-pointer group"
                  >
                    <span className="font-display font-semibold text-sm sm:text-base text-[var(--rw-ink)] group-hover:text-[var(--rw-primary)] transition-colors flex items-center gap-1.5">
                      {axis.label}
                      <ChevronDown className={`w-3.5 h-3.5 opacity-50 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </span>

                    <div
                      className="h-7 sm:h-8 rounded-full overflow-hidden p-0.5"
                      style={{ backgroundColor: 'var(--rw-track)' }}
                    >
                      {axis.available && (
                        <div
                          className="h-full rounded-full animate-bar-slide"
                          style={{
                            width: `${Math.max(6, axis.value)}%`,
                            backgroundColor: barColor,
                            animationDelay: `${idx * 55}ms`,
                          }}
                        />
                      )}
                    </div>

                    <span className="font-display font-bold text-base sm:text-lg text-right tabular-nums text-[var(--rw-ink)]">
                      {axis.available ? `${Math.round(axis.value)}%` : '—'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-2.5 ml-0 sm:ml-[195px] rounded-2xl bg-white border border-[var(--rw-ink)]/10 p-4 space-y-2 text-xs">
                      <p className="font-semibold text-[var(--rw-ink)]">{axis.detail}</p>
                      {/* Formula intentionally hidden per design — uncomment to inspect math:
                      <p className="font-mono text-[11px]" style={{ color: 'var(--rw-primary)' }}>
                        {axis.formula}
                      </p>
                      */}
                      {insights?.axisReceipts?.[axis.key]?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {insights.axisReceipts[axis.key].map((item, i) => (
                            <span
                              key={`${axis.key}-${i}`}
                              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--rw-bg)] text-[var(--rw-ink)]"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div
            className="mt-8 rounded-full px-6 py-3.5 text-center font-display font-semibold text-sm sm:text-base text-white shadow-md"
            style={{ backgroundColor: 'var(--rw-primary)' }}
          >
            Verdict: {primary_persona.name} — {primary_persona.tagline}
          </div>
        </ShareableSection>

        {/* CARD 11: Books by decade (matching 11. Decades histogram.png) */}
        {decades.length > 0 && (
          <ShareableSection
            fileName="reading-wrapped-books-by-decade.png"
            className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg"
          >
            <Diamond color="var(--rw-accent)" size={16} className="absolute top-12 right-12" />

            <h2 className="font-display font-bold text-4xl sm:text-5xl" style={{ color: 'var(--rw-primary)' }}>
              Books by decade
            </h2>
            <p className="text-sm font-semibold text-[var(--rw-ink)] mt-1">
              Which era keeps pulling you back?
            </p>
            <Swoosh color="var(--rw-accent)" className="w-24 mt-2 mb-6" />

            <div className="relative pt-14">
              {peakDecade && (
                <div
                  className="inline-flex items-center px-4 py-2 rounded-2xl font-display font-bold text-xs sm:text-sm text-[var(--rw-ink)] -rotate-3 shadow-md absolute top-0 right-2 sm:right-12"
                  style={{ backgroundColor: 'var(--rw-sun)' }}
                >
                  Your peak decade: {peakDecade.label}!
                </div>
              )}

              <div className="flex items-end justify-between gap-2 sm:gap-4 h-52 border-b-[3px] border-[var(--rw-ink)] pb-0 px-1">
                {decades.map((d) => {
                  const isPeak = peakDecade && d.label === peakDecade.label
                  const isSelected = selectedDecade === d.label
                  return (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setSelectedDecade(isSelected ? null : d.label)}
                      className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group focus:outline-none"
                      aria-label={`Show books from ${d.label}`}
                    >
                      <span className="font-display font-bold text-xs sm:text-sm text-[var(--rw-ink)] mb-1.5 tabular-nums">
                        {d.count}
                      </span>
                      <div
                        className={`w-full max-w-[68px] rounded-t-xl transition-all ${
                          isSelected ? 'ring-4 ring-[var(--rw-ink)]/30 scale-[1.03]' : 'group-hover:opacity-90'
                        }`}
                        style={{
                          height: `${Math.max(10, (d.count / maxDecade) * 82)}%`,
                          backgroundColor: isPeak ? 'var(--rw-accent)' : 'var(--rw-primary)',
                        }}
                      />
                    </button>
                  )
                })}
              </div>

              <div className="flex justify-between gap-2 sm:gap-4 px-1 mt-2.5">
                {decades.map((d) => (
                  <span key={`lbl-${d.label}`} className="flex-1 text-center font-display font-semibold text-[10px] sm:text-xs text-[var(--rw-ink)] truncate">
                    {d.label}
                  </span>
                ))}
              </div>
            </div>

            {selectedDecade && (() => {
              const entry = decades.find((d) => d.label === selectedDecade)
              if (!entry) return null
              return (
                <div className="mt-5 rounded-2xl bg-white border border-[var(--rw-ink)]/10 p-4 animate-pop-in">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <p className="font-display font-bold text-sm text-[var(--rw-primary)]">
                      Books from the {entry.label} ({entry.count})
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedDecade(null)}
                      className="text-xs font-bold text-[var(--rw-ink-muted)] hover:text-[var(--rw-ink)] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(entry.books ?? []).map((title, i) => (
                      <span
                        key={`${entry.label}-${i}`}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--rw-bg)] text-[var(--rw-ink)]"
                      >
                        {title}
                      </span>
                    ))}
                    {entry.count > (entry.books?.length ?? 0) && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold text-[var(--rw-ink-muted)]">
                        +{entry.count - entry.books.length} more
                      </span>
                    )}
                  </div>
                </div>
              )
            })()}

            <p className="text-center text-sm sm:text-base font-semibold text-[var(--rw-ink)] mt-6">
              {insights?.funMath?.publishingSpan
                ? `Spanning ${insights.funMath.publishingSpan.spanYears} years of publishing (${formatYear(insights.funMath.publishingSpan.min)}–${formatYear(insights.funMath.publishingSpan.max)}). Tap a bar to see books.`
                : 'Mostly modern picks — your shelf stays current.'}
            </p>
          </ShareableSection>
        )}

        {/* Top Genres (matching Top genres list.png) */}
        {summary.top_genres?.length > 0 && (
          <ShareableSection
            fileName="reading-wrapped-top-genres.png"
            className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg"
          >
            <Diamond color="var(--rw-sun)" size={16} className="absolute bottom-6 right-8" />
            <Swoosh color="var(--rw-accent)" className="hidden sm:block absolute top-8 right-10 w-20 opacity-85" />
            <h2 className="font-display font-bold text-4xl sm:text-5xl" style={{ color: 'var(--rw-primary)' }}>
              Top genres
            </h2>
            <p className="text-sm font-semibold text-[var(--rw-ink)] mt-1 mb-7">
              Ranked by books on your shelf
            </p>

            <div className="space-y-3">
              {summary.top_genres.slice(0, 5).map(([key, count], idx) => {
                const meta = getGenreMeta(key)
                const isEven = idx % 2 === 1
                const isOpen = expandedGenre === key
                const genreBooks = insights?.booksByGenre?.[key] ?? []
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setExpandedGenre(isOpen ? null : key)}
                    aria-expanded={isOpen}
                    className="w-full text-left rounded-2xl bg-white px-4 py-3 shadow-sm border border-[var(--rw-ink)]/5 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0 flex items-center justify-center font-display font-bold text-xs sm:text-sm"
                          style={{
                            backgroundColor: isEven ? 'var(--rw-accent)' : 'var(--rw-primary)',
                            color: isEven ? 'var(--rw-ink)' : '#ffffff',
                          }}
                        >
                          #{idx + 1}
                        </span>
                        {!isOpen && meta.icon && (
                          <img
                            src={meta.icon}
                            alt={meta.label}
                            className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
                            loading="lazy"
                          />
                        )}
                        <div className="min-w-0">
                          <p className={`font-display font-bold text-base sm:text-lg text-[var(--rw-ink)] leading-tight ${isOpen ? '' : 'line-clamp-1'}`}>
                            {meta.label}
                          </p>
                          <p className={`text-xs font-medium text-[var(--rw-ink-muted)] mt-0.5 ${isOpen ? '' : 'hidden sm:block truncate'}`}>
                            {meta.description}
                          </p>
                        </div>
                      </div>
                      <span className="font-display font-bold text-xs sm:text-base text-[var(--rw-ink)] shrink-0 tabular-nums whitespace-nowrap">
                        {count} {count === 1 ? 'book' : 'books'}
                      </span>
                    </div>

                    {isOpen && genreBooks.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-[var(--rw-ink)]/8 flex flex-wrap gap-1.5">
                        {genreBooks.map((title, i) => (
                          <span
                            key={`${key}-b-${i}`}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--rw-bg)] text-[var(--rw-ink)]"
                          >
                            {title}
                          </span>
                        ))}
                        {count > genreBooks.length && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold text-[var(--rw-ink-muted)]">
                            +{count - genreBooks.length} more
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            <p className="text-center text-xs font-medium text-[var(--rw-ink-muted)] mt-6">
              {summary.genre_source === 'openlibrary'
                ? `Genres mapped cleanly via Open Library (${summary.n_openlibrary_genres} of ${summary.books_read} reads).`
                : summary.genre_source === 'mixed'
                  ? `Shelf sources: Open Library (${summary.n_openlibrary_genres}) & cleaned Goodreads shelves (${summary.n_shelf_fallback_books}).`
                  : 'Shelf source: your cleaned Goodreads custom shelves.'}
            </p>
          </ShareableSection>
        )}

        {/* Most-Read Authors (matching Top authors.png) */}
        {summary.top_authors?.length > 0 && (
          <ShareableSection
            fileName="reading-wrapped-top-authors.png"
            className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg"
          >
            <Diamond color="var(--rw-accent)" size={16} className="absolute bottom-8 right-10" />
            <Swoosh color="var(--rw-primary)" className="absolute bottom-6 left-8 w-24 opacity-85" />
            <h2 className="font-display font-bold text-4xl sm:text-5xl" style={{ color: 'var(--rw-primary)' }}>
              Most-read authors
            </h2>
            <p className="text-sm font-semibold text-[var(--rw-ink)] mt-1 mb-7">
              Your top five by books read
            </p>

            <div className="space-y-3">
              {summary.top_authors.slice(0, 5).map(([author, count], idx) => {
                const styles = [
                  { bg: 'var(--rw-accent)', text: '#ffffff' },
                  { bg: 'var(--rw-primary)', text: '#ffffff' },
                  { bg: 'var(--rw-accent)', text: 'var(--rw-ink)' },
                  { bg: 'var(--rw-primary)', text: '#ffffff' },
                  { bg: 'var(--rw-sun)', text: 'var(--rw-ink)' },
                ]
                const s = styles[idx % styles.length]
                const isOpen = expandedAuthor === author
                const authorBooks = insights?.booksByAuthor?.[author] ?? []
                return (
                  <button
                    key={author}
                    type="button"
                    onClick={() => setExpandedAuthor(isOpen ? null : author)}
                    aria-expanded={isOpen}
                    className="w-full text-left rounded-2xl px-5 py-3.5 shadow-sm cursor-pointer transition-all"
                    style={{ backgroundColor: s.bg, color: s.text }}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-display font-bold text-2xl sm:text-3xl w-6 text-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className={`font-display font-bold text-base sm:text-xl leading-tight ${isOpen ? '' : 'truncate'}`}>
                            {author}
                          </p>
                          <p className="text-[11px] font-semibold opacity-85">
                            {isOpen ? 'Tap to close' : 'Books read · tap to view'}
                          </p>
                        </div>
                      </div>
                      <span className="font-display font-bold text-2xl sm:text-3xl shrink-0 tabular-nums">
                        {count}
                      </span>
                    </div>

                    {isOpen && authorBooks.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-current/20 flex flex-wrap gap-1.5">
                        {authorBooks.map((title, i) => (
                          <span
                            key={`${author}-b-${i}`}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/85 text-[var(--rw-ink)]"
                          >
                            {title}
                          </span>
                        ))}
                        {count > authorBooks.length && (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold opacity-85">
                            +{count - authorBooks.length} more
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </ShareableSection>
        )}

        {/* Extra Insights (Hall of Fame with covers, Hot Takes, Authors, Series, Fun Math, Habits) */}
        {insights && (
          <InsightsSections
            insights={insights}
            theme={{ accent: 'var(--rw-primary)', accentSoft: 'var(--rw-track)', border: 'rgba(26,17,48,0.12)' }}
          />
        )}

        {/* Compact Radar Fingerprint Preview */}
        <section className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-8 shadow-lg flex flex-col items-center">
          <h2 className="font-display font-bold text-3xl text-[var(--rw-primary)] mb-4">
            Your 8-axis shape
          </h2>
          <RadarChart scoreMeta={score_meta} />
        </section>

        {/* All Reading Personas Gallery with Mascots */}
        <section className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[var(--rw-primary)]">
            All reading personas
          </h2>
          <p className="text-sm font-semibold text-[var(--rw-ink-muted)] mt-1 mb-7">
            The highlighted mascots are the ones you unlocked.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {ALL_PERSONAS.map((persona) => {
              const isPrimary = persona.id === primary_persona.id
              const isMatch = top_personas.some((p) => p.id === persona.id)
              return (
                <div
                  key={persona.id}
                  className={`relative rounded-2xl p-4 flex flex-col items-center text-center transition-all ${
                    isPrimary
                      ? 'border-4 border-[var(--rw-primary)] bg-white shadow-lg scale-[1.02]'
                      : isMatch
                        ? 'border-[3px] border-[var(--rw-accent)] bg-white shadow-md'
                        : 'border-2 border-white bg-white/55 opacity-60 hover:opacity-95'
                  }`}
                >
                  {isMatch && (
                    <span
                      className="absolute -top-2.5 px-2.5 py-0.5 rounded-full font-display font-bold text-[10px] uppercase tracking-wider shadow-sm"
                      style={{
                        backgroundColor: isPrimary ? 'var(--rw-primary)' : 'var(--rw-accent)',
                        color: '#ffffff',
                      }}
                    >
                      {isPrimary ? 'Yours' : 'Match'}
                    </span>
                  )}

                  <div
                    className="w-20 h-20 rounded-full border-4 border-white overflow-hidden flex items-center justify-center shadow-sm mt-1"
                    style={{ backgroundColor: isMatch ? 'var(--rw-sun)' : 'var(--rw-track)' }}
                  >
                    <img
                      src={getPersonaMascot(persona.id)}
                      alt={persona.name}
                      className="w-full h-full object-contain scale-105"
                      loading="lazy"
                    />
                  </div>

                  <p className="font-display font-bold text-sm text-[var(--rw-ink)] mt-2.5 leading-tight">
                    {persona.name}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--rw-ink-muted)] mt-1 leading-snug line-clamp-2">
                    {persona.tagline}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
