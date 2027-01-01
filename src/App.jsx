import { useEffect, useRef, useState } from 'react'
import { enrichBooksWithOpenLibrary } from './engine/openLibrary.js'
import { parseBooksFromCsv } from './engine/parser.js'
import { buildReportFromBooks, decodeSharePayload } from './engine/report.js'
import { preloadAllAudio, unlockAudio } from './theme/sound.js'
import { ReportView } from './components/ReportView.jsx'
import { ShareCardModal } from './components/ShareCardModal.jsx'
import { StoryDeck } from './components/StoryDeck.jsx'
import { UploadScreen } from './components/UploadScreen.jsx'

function readSharedReportFromHash() {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash || ''
  if (!hash.startsWith('#share=')) return null
  const encoded = hash.slice('#share='.length)
  return decodeSharePayload(encoded)
}

function probeImage(url, timeoutMs = 4000) {
  if (!url) return Promise.resolve(false)
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => {
      img.src = ''
      resolve(false)
    }, timeoutMs)
    img.onload = () => {
      clearTimeout(timer)
      resolve(true)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(false)
    }
    img.src = url
  })
}

async function resolveAndPreloadCover(book, signal) {
  if (!book || !book.title) return null
  if (book.cover && (await probeImage(book.cover))) {
    return book.cover
  }
  if (signal?.aborted) return null
  try {
    const params = new URLSearchParams({ title: book.title, limit: '1', fields: 'cover_i' })
    if (book.author && book.author !== 'Unknown Author') params.set('author', book.author)
    const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`, { signal })
    if (!res.ok) return null
    const data = await res.json()
    const cid = data?.docs?.[0]?.cover_i
    if (!cid) return null
    const fallbackUrl = `https://covers.openlibrary.org/b/id/${cid}-M.jpg`
    const ok = await probeImage(fallbackUrl)
    return ok ? fallbackUrl : null
  } catch {
    return null
  }
}

async function preloadInsightCovers(report, { signal, onProgress } = {}) {
  const slots = [
    ['hallOfFame', 'favorite'],
    ['hallOfFame', 'mostReread'],
    ['hallOfFame', 'longest'],
    ['hallOfFame', 'shortest'],
    ['hallOfFame', 'oldest'],
    ['hallOfFame', 'newest'],
    ['hotTakes', 'lovedMore'],
    ['hotTakes', 'pannedCrowd'],
  ]

  const targets = []
  const seen = new Set()
  for (const [group, key] of slots) {
    const book = report.insights?.[group]?.[key]
    if (!book?.title) continue
    const id = `${book.title}::${book.author}`
    if (seen.has(id)) continue
    seen.add(id)
    targets.push(book)
  }

  if (targets.length === 0) return report

  const resolvedMap = new Map()
  let done = 0
  onProgress?.({ phase: 'covers', done: 0, total: targets.length, matched: 0 })

  await Promise.all(
    targets.map(async (book) => {
      const id = `${book.title}::${book.author}`
      const url = await resolveAndPreloadCover(book, signal)
      resolvedMap.set(id, url)
      done += 1
      onProgress?.({ phase: 'covers', done, total: targets.length, matched: done })
    }),
  )

  for (const [group, key] of slots) {
    const book = report.insights?.[group]?.[key]
    if (!book?.title) continue
    const id = `${book.title}::${book.author}`
    if (resolvedMap.has(id)) {
      book.cover = resolvedMap.get(id)
    }
  }

  return report
}

export default function App() {
  const [initialState] = useState(() => {
    const shared = readSharedReportFromHash()
    return { report: shared, view: shared ? 'report' : 'upload' }
  })
  const [report, setReport] = useState(initialState.report)
  const [view, setView] = useState(initialState.view)
  const [error, setError] = useState('')
  const [shareOpen, setShareOpen] = useState(false)
  const [useOpenLibrary, setUseOpenLibrary] = useState(true)
  const [selectedYear, setSelectedYear] = useState('2026')
  const [enrichmentProgress, setEnrichmentProgress] = useState(null)
  const [libraryBooks, setLibraryBooks] = useState([])
  const [addedYearBooks, setAddedYearBooks] = useState([])
  const abortRef = useRef(null)

  useEffect(() => {
    const onHashChange = () => {
      const shared = readSharedReportFromHash()
      if (shared) {
        setReport(shared)
        setView('report')
        setError('')
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const finishReport = async (books, warnings, sourceName, enrichmentStats = null, controller = null) => {
    const nextReport = buildReportFromBooks(books, {
      warnings,
      sourceName,
      enrichmentStats,
    })

    if (useOpenLibrary && !(controller?.signal?.aborted)) {
      await preloadInsightCovers(nextReport, {
        signal: controller?.signal,
        onProgress: (p) => setEnrichmentProgress(p),
      })
      if (controller && abortRef.current !== controller) return
    }

    if (!(controller?.signal?.aborted)) {
      await preloadAllAudio({
        signal: controller?.signal,
        onProgress: (p) => setEnrichmentProgress(p),
      })
      if (controller && abortRef.current !== controller) return
    }

    abortRef.current = null
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    setReport(nextReport)
    setEnrichmentProgress(null)
    setError('')
    setView('story')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const analyzeCsv = async (csvText, sourceName) => {
    unlockAudio()
    let parsed
    try {
      parsed = parseBooksFromCsv(csvText)
    } catch (err) {
      setError(err?.message || 'Unable to parse that CSV file. Please try another Goodreads export.')
      return
    }

    let booksToAnalyze = parsed.books
    let effectiveSource = sourceName
    let effectiveWarnings = [...parsed.warnings]

    if (selectedYear !== 'all') {
      const targetYear = Number(selectedYear)
      const filteredRead = parsed.books.filter(
        (b) => b.exclusiveShelf === 'read' && b.dateRead && b.dateRead.getUTCFullYear() === targetYear,
      )
      if (filteredRead.length === 0) {
        setError(
          `No finished books with a ${targetYear} read date were found in your CSV. Try selecting "All time" or another year.`,
        )
        return
      }
      const nonRead = parsed.books.filter((b) => b.exclusiveShelf !== 'read')
      booksToAnalyze = [...filteredRead, ...nonRead]
      effectiveSource = `${targetYear} Wrapped · ${sourceName}`
      effectiveWarnings = [
        `Showing ${filteredRead.length} new ${filteredRead.length === 1 ? 'book' : 'books'} read in ${targetYear} (Goodreads exports only one Date Read per book, so rereads may not appear).`,
      ]
    }

    setLibraryBooks(parsed.books)
    setAddedYearBooks([])

    if (!useOpenLibrary) {
      await finishReport(booksToAnalyze, effectiveWarnings, effectiveSource)
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setError('')
    setEnrichmentProgress({
      phase: 'starting',
      done: 0,
      total: booksToAnalyze.filter((b) => b.exclusiveShelf === 'read').length,
      matched: 0,
    })

    const { books: enrichedBooks, stats } = await enrichBooksWithOpenLibrary(
      booksToAnalyze,
      {
        signal: controller.signal,
        onProgress: (p) => setEnrichmentProgress(p),
      },
    )

    if (abortRef.current !== controller) return

    const nextWarnings = [...effectiveWarnings]
    if (stats.failedRequests > 0) {
      nextWarnings.push(
        `Open Library could not be reached for some books (${stats.failedRequests} failed ${stats.failedRequests === 1 ? 'request' : 'requests'}) — fell back to your Goodreads shelves.`,
      )
    }
    if (stats.skippedTitleLookups > 0) {
      nextWarnings.push(
        `Skipped ${stats.skippedTitleLookups} extra title searches to keep lookup fast; those books used your Goodreads shelves.`,
      )
    }

    await finishReport(enrichedBooks, nextWarnings, effectiveSource, stats, controller)
  }

  const cancelEnrichment = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setEnrichmentProgress(null)
  }

  const recomputeYearReport = (nextAdded, baseReport = report) => {
    if (!baseReport || selectedYear === 'all') return
    const targetYear = Number(selectedYear)
    const csvYearRead = libraryBooks.filter(
      (b) => b.exclusiveShelf === 'read' && b.dateRead && b.dateRead.getUTCFullYear() === targetYear,
    )
    const nonRead = libraryBooks.filter((b) => b.exclusiveShelf !== 'read')
    const combinedRead = [...csvYearRead, ...nextAdded]
    const nextReport = buildReportFromBooks([...combinedRead, ...nonRead], {
      warnings: [
        nextAdded.length > 0
          ? `Showing ${combinedRead.length} ${combinedRead.length === 1 ? 'book' : 'books'} in ${targetYear} (${csvYearRead.length} from CSV + ${nextAdded.length} added reread${nextAdded.length === 1 ? '' : 's'}).`
          : `Showing ${csvYearRead.length} new ${csvYearRead.length === 1 ? 'book' : 'books'} read in ${targetYear} (Goodreads exports only one Date Read per book, so rereads may not appear).`,
      ],
      sourceName: baseReport.source_name,
      enrichmentStats: baseReport.enrichment_stats,
    })
    setAddedYearBooks(nextAdded)
    setReport(nextReport)
  }

  const handleAddMissingBook = (book) => {
    if (!report || selectedYear === 'all') return
    const targetYear = Number(selectedYear)
    const key = book.goodreadsId || `${book.title}::${book.author}`
    const existing = addedYearBooks.find((b) => b._key === key)
    let nextAdded
    if (existing) {
      nextAdded = addedYearBooks.map((b) =>
        b._key === key ? { ...b, readCount: b.readCount + 1 } : b,
      )
    } else {
      nextAdded = [
        ...addedYearBooks,
        {
          ...book,
          _key: key,
          exclusiveShelf: 'read',
          dateRead: new Date(Date.UTC(targetYear, 0, 15)),
          readCount: 1,
        },
      ]
    }
    recomputeYearReport(nextAdded)
  }

  const handleRemoveAddedBook = (key) => {
    if (!report || selectedYear === 'all') return
    const nextAdded = addedYearBooks.filter((b) => b._key !== key)
    recomputeYearReport(nextAdded)
  }

  const handleSwitchYear = (nextYear) => {
    if (libraryBooks.length === 0) return
    setSelectedYear(nextYear)
    setAddedYearBooks([])

    if (nextYear === 'all') {
      const nextReport = buildReportFromBooks(libraryBooks, {
        warnings: [],
        sourceName: report?.source_name?.replace(/^\d{4} Wrapped · /, '') || 'Goodreads Export',
        enrichmentStats: report?.enrichment_stats ?? null,
      })
      setReport(nextReport)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const targetYear = Number(nextYear)
    const filteredRead = libraryBooks.filter(
      (b) => b.exclusiveShelf === 'read' && b.dateRead && b.dateRead.getUTCFullYear() === targetYear,
    )
    const nonRead = libraryBooks.filter((b) => b.exclusiveShelf !== 'read')
    const baseName = report?.source_name?.replace(/^\d{4} Wrapped · /, '') || 'Goodreads Export'
    const nextReport = buildReportFromBooks([...filteredRead, ...nonRead], {
      warnings:
        filteredRead.length > 0
          ? [
              `Showing ${filteredRead.length} new ${filteredRead.length === 1 ? 'book' : 'books'} read in ${targetYear} (Goodreads exports only one Date Read per book, so rereads may not appear).`,
            ]
          : [
              `No finished books with a ${targetYear} read date were found in your CSV. Pick another year or "All time" above.`,
            ],
      sourceName: `${targetYear} Wrapped · ${baseName}`,
      enrichmentStats: report?.enrichment_stats ?? null,
    })
    setReport(nextReport)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReset = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setEnrichmentProgress(null)
    setLibraryBooks([])
    setAddedYearBooks([])
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    setShareOpen(false)
    setError('')
    setReport(null)
    setView('upload')
  }

  return (
    <div
      data-persona={report?.primary_persona?.id ?? 'default'}
      className="relative min-h-svh bg-[var(--rw-bg)] text-[var(--rw-ink)]"
    >

      {view === 'upload' && (
        <UploadScreen
          onCsvLoaded={analyzeCsv}
          error={error}
          onClearError={() => setError('')}
          useOpenLibrary={useOpenLibrary}
          onToggleOpenLibrary={setUseOpenLibrary}
          selectedYear={selectedYear}
          onSelectYear={setSelectedYear}
          enrichmentProgress={enrichmentProgress}
          onCancelEnrichment={cancelEnrichment}
        />
      )}

      {view === 'story' && report && (
        <StoryDeck
          report={report}
          onExitToReport={() => setView('report')}
          onOpenShare={() => setShareOpen(true)}
        />
      )}

      {view === 'report' && report && (
        <ReportView
          report={report}
          selectedYear={selectedYear}
          onSwitchYear={handleSwitchYear}
          libraryBooks={libraryBooks}
          addedYearBooks={addedYearBooks}
          onAddMissingBook={handleAddMissingBook}
          onRemoveAddedBook={handleRemoveAddedBook}
          onReplayStory={() => setView('story')}
          onOpenShare={() => setShareOpen(true)}
          onReset={handleReset}
        />
      )}

      {shareOpen && report && (
        <ShareCardModal report={report} onClose={() => setShareOpen(false)} />
      )}
    </div>
  )
}
