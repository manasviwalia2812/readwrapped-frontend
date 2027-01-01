import { useEffect, useRef, useState } from 'react'
import { AlertCircle, ChevronDown, FileSpreadsheet, Lock, Mail, Upload } from 'lucide-react'
import booksImg from '../design/assets/books.png'
import educationSvg from '../design/assets/Education.svg'
import { Diamond, Swoosh } from './Doodles.jsx'
import { BrandLogo } from './BrandLogo.jsx'
import { ContactModal } from './ContactModal.jsx'
import { HowItWorksSection } from './HowItWorksSection.jsx'

const LOADING_QUOTES = [
  'Traversing words…',
  'Untangling your TBR pile…',
  'Dusting off the classics…',
  'Counting late-night plot twists…',
  'Checking your 5-star generosity…',
  'Polishing your persona mascot…',
]

function LoadingOverlay({ progress, onCancel }) {
  const [quoteIdx, setQuoteIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setQuoteIdx((i) => (i + 1) % LOADING_QUOTES.length)
    }, 2200)
    return () => clearInterval(id)
  }, [])

  const pct =
    progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center"
      style={{ backgroundColor: 'var(--rw-bg)' }}
      role="status"
      aria-live="polite"
    >
      <Diamond color="var(--rw-accent)" size={16} className="absolute top-12 right-10" />
      <Diamond color="var(--rw-sun)" size={14} className="absolute bottom-16 left-10" />
      <Swoosh color="var(--rw-primary)" className="absolute top-16 left-8 w-20 opacity-80" />

      <img
        src={educationSvg}
        alt="Loading your reading wrapped"
        className="w-56 sm:w-64 h-auto object-contain mb-5"
      />

      <p
        className="font-display font-bold text-2xl sm:text-3xl animate-pop-in"
        style={{ color: 'var(--rw-primary)' }}
      >
        {LOADING_QUOTES[quoteIdx]}
      </p>

      <p className="text-xs sm:text-sm font-semibold text-[var(--rw-ink-muted)] mt-2">
        {progress.phase === 'covers'
          ? `Loading book covers… ${progress.done}/${progress.total}`
          : progress.phase === 'audio'
            ? `Loading music & sound effects… ${progress.done}/${progress.total}`
            : `Analyzing your shelf… ${progress.done}/${progress.total} (${progress.matched} genres matched)`}
      </p>

      <div
        className="mt-5 w-full max-w-xs h-3.5 rounded-full overflow-hidden p-0.5 shadow-inner"
        style={{ backgroundColor: 'var(--rw-track)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.max(6, pct)}%`,
            backgroundColor: 'var(--rw-accent)',
          }}
        />
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="mt-6 px-5 py-2 rounded-full bg-[var(--rw-ink)] text-white text-xs font-bold cursor-pointer hover:opacity-90"
      >
        Cancel
      </button>
    </div>
  )
}

function TypewriterLines({ lines, startDelayMs = 820, stepMs = 38 }) {
  let charIndex = 0
  return lines.map((line, lineIdx) => (
    <span key={lineIdx} className="block">
      {[...line].map((ch, i) => {
        const delay = startDelayMs + charIndex * stepMs
        charIndex += 1
        return (
          <span
            key={i}
            className="animate-letter-in"
            style={{ animationDelay: `${delay}ms` }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        )
      })}
    </span>
  ))
}

export function UploadScreen({
  onCsvLoaded,
  error,
  onClearError,
  useOpenLibrary = false,
  onToggleOpenLibrary,
  selectedYear = 'all',
  onSelectYear,
  enrichmentProgress = null,
  onCancelEnrichment,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const year = new Date().getFullYear()

  const handleFile = (file) => {
    if (!file) return
    onClearError()
    const reader = new FileReader()
    reader.onload = () => onCsvLoaded(String(reader.result ?? ''), file.name)
    reader.onerror = () => onCsvLoaded('', file.name)
    reader.readAsText(file, 'utf-8')
  }

  return (
    <div className="relative min-h-svh flex flex-col justify-between px-5 sm:px-8 py-8 max-w-5xl mx-auto overflow-x-clip">
      {/* Decorative doodles matching 1. Intro.png */}
      <Swoosh color="var(--rw-accent)" className="hidden sm:block absolute top-14 right-12 w-24" />
      <Diamond color="var(--rw-primary)" size={20} className="hidden sm:block absolute top-32 right-24" />
      <Diamond color="var(--rw-sun)" size={16} className="hidden sm:block absolute bottom-32 left-10" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandLogo horizontal compact />
          <span
            className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-white font-display font-semibold text-[10px] tracking-wider uppercase shadow-sm"
            style={{ backgroundColor: 'var(--rw-primary)' }}
          >
            {year}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContact(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/10 text-[11px] font-display font-bold text-[var(--rw-primary)] hover:border-[var(--rw-primary)]/40 transition-colors cursor-pointer shadow-sm whitespace-nowrap"
          >
            <Mail className="w-3 h-3 shrink-0" />
            <span>Contact</span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/10 text-[11px] font-semibold text-[var(--rw-ink-muted)] whitespace-nowrap shadow-sm">
            <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>
              100% private<span className="hidden sm:inline"> · stays in browser</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main split hero */}
      <main className="relative z-10 my-10 sm:my-14 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-10 items-center">
        <div className="text-left animate-pop-in">
          <h1
            className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl leading-[0.98] tracking-tight"
            style={{ color: 'var(--rw-primary)' }}
          >
            <TypewriterLines lines={['Your', 'reading, all', 'time']} startDelayMs={820} stepMs={36} />
          </h1>
          <p className="mt-4 text-base sm:text-lg font-medium text-[var(--rw-ink)] max-w-md leading-relaxed">
            Every book you finished, reread, and abandoned — turned into playful, shareable cards in one place.
          </p>

          {/* Time period selector (All Time or specific year) */}
          <div className="mt-6 max-w-lg">
            <p className="font-display font-bold text-xs uppercase tracking-wider text-[var(--rw-ink-muted)] mb-2">
              Choose timeframe
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {['all', '2026', '2025', '2024', '2023'].map((yr) => {
                const active = selectedYear === yr
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onSelectYear?.(yr)}
                    className={`px-3.5 py-1.5 rounded-full font-display font-bold text-xs cursor-pointer transition-all ${
                      active ? 'text-white shadow-sm scale-[1.03]' : 'bg-white text-[var(--rw-ink)] border border-[var(--rw-ink)]/10 hover:border-[var(--rw-primary)]/40'
                    }`}
                    style={active ? { backgroundColor: 'var(--rw-primary)' } : undefined}
                  >
                    {yr === 'all' ? 'All time' : yr}
                  </button>
                )
              })}
              <select
                aria-label="Select earlier year"
                value={['all', '2026', '2025', '2024', '2023'].includes(selectedYear) ? '' : selectedYear}
                onChange={(e) => onSelectYear?.(e.target.value || 'all')}
                className="px-3 py-1.5 rounded-full font-display font-bold text-xs bg-white text-[var(--rw-ink)] border border-[var(--rw-ink)]/10 cursor-pointer"
              >
                <option value="">Earlier…</option>
                {Array.from({ length: 13 }, (_, i) => String(2022 - i)).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Upload Sticker Card */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              handleFile(e.dataTransfer.files?.[0])
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                inputRef.current?.click()
              }
            }}
            className={`mt-7 sticker-card p-6 sm:p-7 cursor-pointer max-w-lg ${
              dragging ? 'scale-[1.02] -rotate-1' : 'hover:-translate-y-1 hover:-rotate-1'
            }`}
            style={{
              backgroundColor: dragging ? 'var(--rw-sun)' : '#ffffff',
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />

            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: 'var(--rw-accent)' }}
              >
                {dragging ? <FileSpreadsheet className="w-7 h-7" /> : <Upload className="w-6 h-6" />}
              </div>
              <div>
                <p className="font-display font-bold text-xl text-[var(--rw-ink)]">
                  {dragging ? 'Drop it right here!' : 'Upload your Goodreads CSV'}
                </p>
                <p className="text-xs font-medium text-[var(--rw-ink-muted)] mt-0.5">
                  Drag & drop <span className="font-bold text-[var(--rw-ink)]">goodreads_library_export.csv</span> or click to browse
                </p>
              </div>
            </div>
          </div>

          {/* Open Library toggle */}
          <label className="mt-4 max-w-lg flex items-start gap-3 rounded-2xl bg-white/80 border-2 border-white px-4 py-3 text-left cursor-pointer shadow-sm">
            <input
              type="checkbox"
              checked={useOpenLibrary}
              onChange={(e) => onToggleOpenLibrary?.(e.target.checked)}
              disabled={Boolean(enrichmentProgress)}
              className="mt-0.5 w-4 h-4 accent-[#6e26ff] shrink-0 cursor-pointer"
            />
            <span className="text-xs leading-relaxed text-[var(--rw-ink-muted)]">
              <strong className="text-[var(--rw-ink)]">Enrich genres via Open Library (optional)</strong> — maps your books into 14 clean genres using Open Library’s free API (cached locally).
            </span>
          </label>

          {/* Full-screen centered loader overlay */}
          {enrichmentProgress && (
            <LoadingOverlay progress={enrichmentProgress} onCancel={onCancelEnrichment} />
          )}

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mt-3 max-w-lg flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--rw-accent)' }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Guide toggle */}
          <button
            type="button"
            onClick={() => setShowGuide((s) => !s)}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--rw-primary)] hover:underline cursor-pointer"
          >
            How do I export from Goodreads?
            <ChevronDown className={`w-4 h-4 transition-transform ${showGuide ? 'rotate-180' : ''}`} />
          </button>

          {showGuide && (
            <div className="mt-3 max-w-lg sticker-card bg-white p-5 text-xs text-[var(--rw-ink-muted)] space-y-1.5 leading-relaxed">
              <p className="font-bold text-[var(--rw-ink)]">Takes ~20 seconds on desktop:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Open Goodreads → <strong className="text-[var(--rw-ink)]">My Books</strong>.</li>
                <li>Click <strong className="text-[var(--rw-ink)]">Import and Export</strong> in the left sidebar.</li>
                <li>Press <strong className="text-[var(--rw-ink)]">Export Library</strong> and drop the downloaded CSV above.</li>
              </ol>
            </div>
          )}
        </div>

        {/* Books PNG asset dropping from above + 4 tape strips matching reference */}
        <div className="relative flex items-center justify-center py-6 px-6">
          {/* Top-left yellow tape */}
          <span
            aria-hidden="true"
            className="animate-tape-pop absolute top-4 left-2 sm:left-4 w-16 sm:w-20 h-4 sm:h-5 rounded-[2px] z-20"
            style={{
              backgroundColor: 'rgba(255, 225, 69, 0.85)',
              '--tape-rot': '-18deg',
              animationDelay: '740ms',
            }}
          />
          {/* Top-right pink tape */}
          <span
            aria-hidden="true"
            className="animate-tape-pop absolute top-2 right-0 sm:right-2 w-20 sm:w-24 h-5 sm:h-6 rounded-[2px] z-20"
            style={{
              backgroundColor: 'rgba(255, 59, 136, 0.82)',
              '--tape-rot': '14deg',
              animationDelay: '800ms',
            }}
          />
          {/* Bottom-left vertical yellow tape */}
          <span
            aria-hidden="true"
            className="animate-tape-pop absolute bottom-4 left-2 sm:left-4 w-5 sm:w-6 h-16 sm:h-20 rounded-[2px] z-20"
            style={{
              backgroundColor: 'rgba(255, 225, 69, 0.85)',
              '--tape-rot': '-10deg',
              animationDelay: '860ms',
            }}
          />
          {/* Bottom-right vertical pink tape */}
          <span
            aria-hidden="true"
            className="animate-tape-pop absolute bottom-6 right-1 sm:right-3 w-5 sm:w-6 h-14 sm:h-18 rounded-[2px] z-20"
            style={{
              backgroundColor: 'rgba(255, 59, 136, 0.82)',
              '--tape-rot': '12deg',
              animationDelay: '920ms',
            }}
          />

          <img
            src={booksImg}
            alt="Stack of colorful books"
            className="animate-book-drop w-full max-w-[330px] sm:max-w-[390px] h-auto object-contain drop-shadow-xl select-none"
          />
        </div>
      </main>

      {/* Scrollable "How it works" section */}
      <HowItWorksSection />

      <footer className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-semibold text-[var(--rw-ink-muted)] pt-5 mt-8 border-t border-[var(--rw-ink)]/10">
        <span>Deterministic math · 8 axes · 13 personas</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowContact(true)}
            className="underline hover:text-[var(--rw-primary)] cursor-pointer"
          >
            Credits &amp; Contact
          </button>
          <a
            href="https://manasviwalia.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--rw-primary)]"
          >
            manasviwalia.com
          </a>
        </div>
      </footer>

      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
    </div>
  )
}
