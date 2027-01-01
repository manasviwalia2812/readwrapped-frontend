import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Award, Calendar, Download, Flame, Library, Scale, Sparkles } from 'lucide-react'
import { formatYear } from '../engine/scoring.js'
import { BrandLogo } from './BrandLogo.jsx'

function CoverThumb({ src, title, author, accent }) {
  const [fallbackUrl, setFallbackUrl] = useState(null)
  const [isbnFailed, setIsbnFailed] = useState(!src)
  const [fallbackFailed, setFallbackFailed] = useState(false)

  useEffect(() => {
    if (!isbnFailed || fallbackUrl || fallbackFailed || !title) return
    let cancelled = false

    const params = new URLSearchParams({ title, limit: '1', fields: 'cover_i' })
    if (author && author !== 'Unknown Author') params.set('author', author)

    fetch(`https://openlibrary.org/search.json?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return
        const coverId = data?.docs?.[0]?.cover_i
        if (coverId) {
          setFallbackUrl(`https://covers.openlibrary.org/b/id/${coverId}-M.jpg`)
        } else {
          setFallbackFailed(true)
        }
      })
      .catch(() => {
        if (!cancelled) setFallbackFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [isbnFailed, fallbackUrl, fallbackFailed, title, author])

  const activeSrc = !isbnFailed ? src : fallbackUrl

  if (!activeSrc || fallbackFailed) {
    return (
      <div
        className="w-12 h-[72px] rounded-xl shrink-0 flex items-center justify-center p-1.5 text-center border-2 border-white shadow-sm text-[9px] font-display font-bold leading-tight text-white"
        style={{ backgroundColor: accent }}
      >
        <span className="line-clamp-3">{title}</span>
      </div>
    )
  }
  return (
    <img
      src={activeSrc}
      alt={title}
      crossOrigin="anonymous"
      loading="lazy"
      onError={() => {
        if (!isbnFailed) setIsbnFailed(true)
        else setFallbackFailed(true)
      }}
      className="w-12 h-[72px] object-cover rounded-xl shrink-0 border-2 border-white shadow-sm bg-[var(--rw-bg)]"
    />
  )
}

function HofCard({ label, book, stat, accent }) {
  if (!book) return null
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-white border border-[var(--rw-ink)]/8 p-3.5 shadow-sm hover:-translate-y-0.5 transition-transform">
      <CoverThumb
        key={`${book.title}-${book.cover || 'none'}`}
        src={book.cover}
        title={book.title}
        author={book.author}
        accent={accent}
      />
      <div className="min-w-0">
        <p className="font-display font-bold text-[10px] uppercase tracking-wider" style={{ color: accent }}>
          {label}
        </p>
        <p className="font-display font-semibold text-sm text-[var(--rw-ink)] truncate mt-0.5">{book.title}</p>
        <p className="text-xs text-[var(--rw-ink-muted)] truncate">{book.author}</p>
        {stat && <p className="text-[11px] font-semibold text-[var(--rw-ink)]/70 mt-1">{stat}</p>}
      </div>
    </div>
  )
}

export function InsightsSections({ insights }) {
  const hofRef = useRef(null)
  const [exportingHof, setExportingHof] = useState(false)

  if (!insights) return null
  const { hallOfFame, authorStats, hotTakes, funMath, habits, seriesStats } = insights

  const handleExportHof = async () => {
    if (!hofRef.current || exportingHof) return
    setExportingHof(true)
    try {
      await document.fonts?.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const dataUrl = await toPng(hofRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#fffaf2',
      })
      const fileName = 'reading-wrapped-hall-of-fame.png'
      if (navigator.canShare) {
        try {
          const blob = await (await fetch(dataUrl)).blob()
          const file = new File([blob], fileName, { type: 'image/png' })
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: 'Reading Wrapped — Hall of Fame', files: [file] })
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
      // ignore if cross-origin cover blocks canvas export
    } finally {
      setExportingHof(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Hall of Fame (shareable PNG with Reading Wrapped logo) */}
      <section
        ref={hofRef}
        className="relative rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg"
      >
        {exportingHof ? (
          <div className="absolute top-4 right-4 z-40">
            <BrandLogo compact transparent />
          </div>
        ) : (
          <button
            type="button"
            onClick={handleExportHof}
            aria-label="Save Hall of Fame as PNG"
            title="Share / save Hall of Fame as PNG"
            className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full flex items-center justify-center shadow-sm cursor-pointer hover:scale-105 transition-transform"
            style={{ backgroundColor: 'rgba(26,17,48,0.08)', color: 'var(--rw-ink)' }}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}
        <div className="flex items-center gap-2 mb-6 pr-10">
          <Award className="w-5 h-5" style={{ color: 'var(--rw-accent)' }} />
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[var(--rw-primary)]">Hall of Fame</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <HofCard
            label="Favorite Book"
            book={hallOfFame.favorite}
            stat={
              hallOfFame.favorite
                ? `${hallOfFame.favorite.myRating}★${hallOfFame.favorite.readCount > 1 ? ` · ${hallOfFame.favorite.readCount}× read` : ''}`
                : null
            }
            accent="var(--rw-accent)"
          />
          <HofCard
            label="Most Reread"
            book={hallOfFame.mostReread}
            stat={hallOfFame.mostReread ? `${hallOfFame.mostReread.readCount}× finished` : null}
            accent="var(--rw-primary)"
          />
          <HofCard
            label="Longest Finished"
            book={hallOfFame.longest}
            stat={hallOfFame.longest ? `${hallOfFame.longest.pages.toLocaleString()} pages` : null}
            accent="var(--rw-accent)"
          />
          <HofCard
            label="Shortest Finished"
            book={hallOfFame.shortest}
            stat={hallOfFame.shortest ? `${hallOfFame.shortest.pages} pages` : null}
            accent="var(--rw-primary)"
          />
          <HofCard
            label="Oldest Original Read"
            book={hallOfFame.oldest}
            stat={hallOfFame.oldest ? `Published ${formatYear(hallOfFame.oldest.year)}` : null}
            accent="var(--rw-accent)"
          />
          <HofCard
            label="Most Recent Release"
            book={hallOfFame.newest}
            stat={hallOfFame.newest ? `Published ${formatYear(hallOfFame.newest.year)}` : null}
            accent="var(--rw-primary)"
          />
        </div>
      </section>

      {/* Hot Takes & Author Loyalty */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[32px] p-6 sm:p-8 text-white shadow-lg space-y-4" style={{ backgroundColor: 'var(--rw-accent)' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5" />
              <h2 className="font-display font-bold text-3xl">Hot takes</h2>
            </div>
            {hotTakes.contrarianScore !== null && (
              <span
                className="font-display font-bold text-xs px-3 py-1 rounded-full"
                style={{ backgroundColor: 'var(--rw-sun)', color: 'var(--rw-ink)' }}
              >
                Contrarian {hotTakes.contrarianScore}/100
              </span>
            )}
          </div>

          {hotTakes.nCompared > 0 ? (
            <div className="space-y-3">
              <HofCard
                label="You Loved It More"
                book={hotTakes.lovedMore}
                stat={
                  hotTakes.lovedMore
                    ? `You ${hotTakes.lovedMore.myRating}★ vs Goodreads ${hotTakes.lovedMore.crowdRating}★ (+${hotTakes.lovedMore.diff})`
                    : null
                }
                accent="var(--rw-primary)"
              />
              <HofCard
                label="Panned a Crowd Favorite"
                book={hotTakes.pannedCrowd}
                stat={
                  hotTakes.pannedCrowd
                    ? `You ${hotTakes.pannedCrowd.myRating}★ vs Goodreads ${hotTakes.pannedCrowd.crowdRating}★ (${hotTakes.pannedCrowd.diff})`
                    : null
                }
                accent="var(--rw-accent)"
              />
              <p className="text-xs font-medium text-white/90">
                Compared across {hotTakes.nCompared} rated books vs Goodreads averages.
              </p>
            </div>
          ) : (
            <p className="text-sm font-medium text-white/90 py-4">
              Rate a few books in Goodreads to unlock your Hot Takes.
            </p>
          )}
        </div>

        <div className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-8 shadow-lg space-y-4">
          <div className="flex items-center gap-2">
            <Library className="w-5 h-5" style={{ color: 'var(--rw-primary)' }} />
            <h2 className="font-display font-bold text-3xl text-[var(--rw-primary)]">Authors & Series</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white border border-[var(--rw-ink)]/8 p-4 shadow-sm">
              <p className="font-display font-bold text-[10px] uppercase tracking-wider text-[var(--rw-ink-muted)]">Distinct Authors</p>
              <p className="font-display font-bold text-3xl text-[var(--rw-ink)] mt-1">{authorStats.distinctAuthors}</p>
              <p className="text-xs font-semibold text-[var(--rw-primary)] mt-1">Top 5 = {authorStats.top5SharePct}%</p>
            </div>
            <div className="rounded-2xl bg-white border border-[var(--rw-ink)]/8 p-4 shadow-sm">
              <p className="font-display font-bold text-[10px] uppercase tracking-wider text-[var(--rw-ink-muted)]">Most Loved (2+ rated)</p>
              <p className="font-display font-bold text-sm text-[var(--rw-ink)] truncate mt-2">
                {authorStats.mostLoved ? authorStats.mostLoved.name : '—'}
              </p>
              <p className="text-xs font-semibold text-[var(--rw-accent)] mt-1">
                {authorStats.mostLoved
                  ? `${authorStats.mostLoved.avgRating}★ (${authorStats.mostLoved.ratedCount})`
                  : 'Need 2+ rated'}
              </p>
            </div>
          </div>

          {seriesStats.longestSeries && (
            <div
              className="rounded-2xl p-4 text-white shadow-sm"
              style={{ backgroundColor: 'var(--rw-primary)' }}
            >
              <p className="font-display font-bold text-[10px] uppercase tracking-wider" style={{ color: 'var(--rw-sun)' }}>
                Longest Series Read
              </p>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <p className="font-display font-bold text-xl truncate">
                  {seriesStats.longestSeries.name}
                </p>
                <span className="font-display font-bold text-xs shrink-0" style={{ color: 'var(--rw-sun)' }}>
                  {seriesStats.longestSeries.count} books
                </span>
              </div>
              {seriesStats.topSeries.length > 1 && (
                <p className="text-xs text-white/80 mt-1">
                  Next: {seriesStats.topSeries.slice(1, 3).map((s) => `${s.name} (${s.count})`).join(' · ')}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Fun Math + Habit Patterns */}
      <section className="rounded-[32px] bg-[#fffaf2] border-4 border-white p-6 sm:p-10 shadow-lg space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" style={{ color: 'var(--rw-accent)' }} />
          <h2 className="font-display font-bold text-3xl text-[var(--rw-primary)]">Fun Math & Habits</h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatTile label="Words Read" value={`~${(funMath.pagesInContext.estWords / 1_000_000).toFixed(1)}M`} sub="~300 words / page" />
          <StatTile label="Reading Time" value={`~${funMath.pagesInContext.estHours.toLocaleString()}h`} sub="at 250 wpm est." />
          <StatTile label="War & Peace Scale" value={`${funMath.pagesInContext.warAndPeaceStacks}×`} sub="copies stacked" />
          <StatTile
            label="TBR Clearance"
            value={funMath.tbrClearanceYears ? `${funMath.tbrClearanceYears} yrs` : '—'}
            sub={funMath.pacePerYear ? `${funMath.toReadCount} TBR @ ${funMath.pacePerYear}/yr` : 'Need dates'}
          />
          <StatTile label="Best Year" value={habits.bestYear ? `${habits.bestYear.year}` : '—'} sub={habits.bestYear ? `${habits.bestYear.count} finished` : 'No Date Read'} />
          <StatTile label="Busiest Month" value={habits.busiestMonth ? habits.busiestMonth.label : '—'} sub={habits.busiestMonth ? `${habits.busiestMonth.count} finished` : 'No Date Read'} />
          <StatTile label="Longest Streak" value={habits.longestStreakMonths ? `${habits.longestStreakMonths} mo` : '—'} sub="consecutive months" />
          <StatTile label="Dry Spell" value={habits.longestDrySpellMonths ? `${habits.longestDrySpellMonths} mo` : '0 mo'} sub="longest gap" />
        </div>

        {(habits.firstBook || habits.milestones.length > 0 || funMath.longestWait) && (
          <div className="flex flex-wrap gap-2">
            {funMath.longestWait && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rw-sun)] px-3.5 py-1.5 text-xs font-bold text-[var(--rw-ink)]">
                Longest wait: {funMath.longestWait.title} ({funMath.longestWait.years >= 1 ? `${funMath.longestWait.years} yrs` : `${funMath.longestWait.days}d`})
              </span>
            )}
            {habits.firstBook && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[var(--rw-ink)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--rw-ink)]">
                <Flame className="w-3.5 h-3.5" style={{ color: 'var(--rw-accent)' }} />
                First shelved: {habits.firstBook.title} ({habits.firstBook.year})
              </span>
            )}
            {habits.milestones.map((m) => (
              <span
                key={m.number}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[var(--rw-ink)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--rw-ink)]"
              >
                <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--rw-primary)' }} />
                #{m.number}: {m.title} ({m.year})
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function StatTile({ label, value, sub }) {
  return (
    <div className="rounded-2xl bg-white border border-[var(--rw-ink)]/8 p-4 shadow-sm">
      <p className="font-display font-bold text-[10px] uppercase tracking-wider text-[var(--rw-ink-muted)]">{label}</p>
      <p className="font-display font-bold text-2xl sm:text-3xl text-[var(--rw-primary)] mt-1 leading-none tabular-nums">
        {value}
      </p>
      <p className="text-[11px] font-semibold text-[var(--rw-ink-muted)] mt-1.5">{sub}</p>
    </div>
  )
}
