import { useEffect, useRef, useState } from 'react'
import { enrichBooksWithOpenLibrary } from './engine/openLibrary.js'
import { parseBooksFromCsv } from './engine/parser.js'
import { buildReportFromBooks, decodeSharePayload } from './engine/report.js'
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

export default function App() {
  const [initialState] = useState(() => {
    const shared = readSharedReportFromHash()
    return { report: shared, view: shared ? 'report' : 'upload' }
  })
  const [report, setReport] = useState(initialState.report)
  const [view, setView] = useState(initialState.view)
  const [error, setError] = useState('')
  const [shareOpen, setShareOpen] = useState(false)
  const [useOpenLibrary, setUseOpenLibrary] = useState(false)
  const [enrichmentProgress, setEnrichmentProgress] = useState(null)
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

  const finishReport = (books, warnings, sourceName, enrichmentStats = null) => {
    const nextReport = buildReportFromBooks(books, {
      warnings,
      sourceName,
      enrichmentStats,
    })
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
    let parsed
    try {
      parsed = parseBooksFromCsv(csvText)
    } catch (err) {
      setError(err?.message || 'Unable to parse that CSV file. Please try another Goodreads export.')
      return
    }

    if (!useOpenLibrary) {
      finishReport(parsed.books, parsed.warnings, sourceName)
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setError('')
    setEnrichmentProgress({
      phase: 'starting',
      done: 0,
      total: parsed.books.filter((b) => b.exclusiveShelf === 'read').length,
      matched: 0,
    })

    const { books: enrichedBooks, stats } = await enrichBooksWithOpenLibrary(
      parsed.books,
      {
        signal: controller.signal,
        onProgress: (p) => setEnrichmentProgress(p),
      },
    )

    if (abortRef.current !== controller) return
    abortRef.current = null

    const nextWarnings = [...parsed.warnings]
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

    finishReport(enrichedBooks, nextWarnings, sourceName, stats)
  }

  const cancelEnrichment = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setEnrichmentProgress(null)
  }

  const handleReset = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setEnrichmentProgress(null)
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    setShareOpen(false)
    setError('')
    setReport(null)
    setView('upload')
  }

  return (
    <div className="relative min-h-svh bg-[#0e0d0b] text-[#f6f1e7]">
      <div className="grain-overlay" aria-hidden="true" />

      {view === 'upload' && (
        <UploadScreen
          onCsvLoaded={analyzeCsv}
          error={error}
          onClearError={() => setError('')}
          useOpenLibrary={useOpenLibrary}
          onToggleOpenLibrary={setUseOpenLibrary}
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
