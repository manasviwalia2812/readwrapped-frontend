import { useRef, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  Upload,
} from 'lucide-react'
import { ALL_PERSONAS } from '../engine/personas.js'
import { getTheme } from '../theme/personaThemes.js'

export function UploadScreen({
  onCsvLoaded,
  error,
  onClearError,
  useOpenLibrary = false,
  onToggleOpenLibrary,
  enrichmentProgress = null,
  onCancelEnrichment,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [showGuide, setShowGuide] = useState(false)

  const handleFile = (file) => {
    if (!file) return
    onClearError()
    const reader = new FileReader()
    reader.onload = () => {
      onCsvLoaded(String(reader.result ?? ''), file.name)
    }
    reader.onerror = () => {
      onCsvLoaded('', file.name)
    }
    reader.readAsText(file, 'utf-8')
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  return (
    <div className="relative min-h-svh flex flex-col justify-between px-5 sm:px-8 py-8 max-w-5xl mx-auto">
      {/* Ambient background glow */}
      <div
        className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[520px] rounded-full blur-3xl opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,86,0.4) 0%, rgba(251,113,133,0.14) 45%, transparent 72%)',
        }}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#f5b856]/15 border border-[#f5b856]/35 flex items-center justify-center text-[#f5b856]">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-display text-xl tracking-tight text-[#f6f1e7]">
            ReadWrapped
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#f6f1e7]/12 bg-[#f6f1e7]/5 text-[11px] font-medium text-[#b7aea0] whitespace-nowrap">
          <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
          <span>
            100% private<span className="hidden sm:inline"> · stays in browser</span>
          </span>
        </div>
      </header>

      {/* Hero + Upload Zone */}
      <main className="relative z-10 my-12 sm:my-16 flex flex-col items-center text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#f5b856] mb-5 animate-fade-up">
          No ML · Zero Black Boxes · All-Time Edition
        </p>

        <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-medium leading-[1.04] tracking-tight text-[#f6f1e7] max-w-3xl animate-fade-up delay-100">
          Your reading life, <br className="hidden sm:block" />
          <span className="italic text-[#f5b856]">distilled into math.</span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-[#b7aea0] max-w-xl leading-relaxed animate-fade-up delay-200">
          Drop your Goodreads library export CSV to reveal 8 transparent reading
          axes, your primary persona, and a shareable Wrapped card — computed
          entirely on your device.
        </p>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
          className={`group mt-10 w-full max-w-xl rounded-2xl border-2 border-dashed p-8 sm:p-10 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b856] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0d0b] animate-fade-up delay-300 ${
            dragging
              ? 'border-[#f5b856] bg-[#f5b856]/10 scale-[1.01]'
              : 'border-[#f6f1e7]/20 bg-[#f6f1e7]/[0.03] hover:border-[#f5b856]/60 hover:bg-[#f6f1e7]/[0.05]'
          }`}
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

          <div className="mx-auto w-12 h-12 rounded-xl bg-[#f5b856]/15 border border-[#f5b856]/30 flex items-center justify-center text-[#f5b856] mb-4 transition-transform duration-200 group-hover:-translate-y-0.5">
            {dragging ? (
              <FileSpreadsheet className="w-6 h-6" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>

          <p className="text-base font-semibold text-[#f6f1e7]">
            {dragging
              ? 'Drop your Goodreads CSV here'
              : 'Upload your Goodreads CSV export'}
          </p>
          <p className="mt-1.5 text-sm text-[#847b6e]">
            Drag & drop{' '}
            <span className="font-mono text-xs text-[#b7aea0] bg-[#f6f1e7]/8 px-1.5 py-0.5 rounded">
              goodreads_library_export.csv
            </span>{' '}
            or click to browse
          </p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#6e6559]">
            CSV only · processed locally
          </p>
        </div>

        {/* Optional Open Library genre enrichment toggle */}
        <label className="mt-5 w-full max-w-xl surface-card rounded-xl px-4 py-3 flex items-start gap-3 text-left cursor-pointer">
          <input
            type="checkbox"
            checked={useOpenLibrary}
            onChange={(e) => onToggleOpenLibrary?.(e.target.checked)}
            disabled={Boolean(enrichmentProgress)}
            className="mt-0.5 accent-[#f5b856] w-4 h-4 shrink-0 cursor-pointer"
          />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-[#f6f1e7]">
              Enrich genres via Open Library (optional)
            </span>
            <p className="text-[#847b6e] mt-0.5">
              Maps your books to 14 clean genres using Open Library’s free API (cached in your browser). Sends anonymous ISBNs/titles online — leave off to stay 100% offline.
            </p>
          </div>
        </label>

        {/* Live enrichment progress */}
        {enrichmentProgress && (
          <div className="mt-4 w-full max-w-xl rounded-xl border border-[#f5b856]/35 bg-[#f5b856]/10 px-4 py-3 flex items-center justify-between gap-3 text-left text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-[#f6f1e7]">
                Fetching genres from Open Library… {enrichmentProgress.done}/{enrichmentProgress.total}
              </p>
              <p className="text-[#b7aea0] mt-0.5">
                {enrichmentProgress.matched} matched so far (cached locally for instant re-runs)
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelEnrichment}
              className="px-3 py-1 rounded-full border border-[#f6f1e7]/20 text-[#f6f1e7] hover:bg-[#f6f1e7]/10 shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="mt-5 w-full max-w-xl flex items-start gap-3 text-left rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* How to export */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 animate-fade-up delay-400">
          <button
            type="button"
            onClick={() => setShowGuide((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#f6f1e7]/15 text-sm font-medium text-[#b7aea0] hover:text-[#f6f1e7] hover:border-[#f6f1e7]/35 transition-colors cursor-pointer"
          >
            How do I export from Goodreads?
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showGuide ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {showGuide && (
          <div className="mt-5 w-full max-w-xl surface-card rounded-2xl p-5 text-left text-sm text-[#b7aea0] space-y-2.5">
            <p className="text-[#f6f1e7] font-semibold">
              Exporting your Goodreads library takes ~20 seconds:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>Sign in to Goodreads on a desktop browser and open <strong className="text-[#f6f1e7]">My Books</strong>.</li>
              <li>In the left sidebar under <em>Tools</em>, click <strong className="text-[#f6f1e7]">Import and Export</strong>.</li>
              <li>Press <strong className="text-[#f6f1e7]">Export Library</strong> at the top of the page.</li>
              <li>Download the generated <span className="font-mono text-xs text-[#f5b856]">.csv</span> file and drop it above.</li>
            </ol>
            <p className="text-xs text-[#847b6e] pt-1">
              Your file is parsed locally using JavaScript and never uploaded to any server.
            </p>
          </div>
        )}

        {/* Collectible persona preview pills */}
        <div className="mt-14 w-full max-w-3xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#847b6e] mb-3.5">
            13 Collectible Reading Personas
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {ALL_PERSONAS.map((persona) => {
              const theme = getTheme(persona.palette)
              return (
                <span
                  key={persona.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border"
                  style={{
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.border,
                    color: '#f6f1e7',
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                  {persona.name}
                </span>
              )
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-[#847b6e] border-t border-[#f6f1e7]/10 pt-5">
        <span>Deterministic closed-form scoring · 8 axes · 13 personas</span>
        <span className="font-mono text-[11px]">Zero servers · Zero tracking</span>
      </footer>
    </div>
  )
}
