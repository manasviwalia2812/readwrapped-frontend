import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { BookOpen, Check, Copy, Download, Share2, X } from 'lucide-react'
import { encodeSharePayload } from '../engine/report.js'
import { formatYear } from '../engine/scoring.js'
import { getTheme } from '../theme/personaThemes.js'
import { RadarChart } from './RadarChart.jsx'

export function ShareCardModal({ report, onClose }) {
  const cardRef = useRef(null)
  const [format, setFormat] = useState('story') // 'story' (9:16) | 'feed' (4:5)
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')

  const theme = getTheme(report.primary_persona.palette)
  const { summary, score_meta, primary_persona, top_personas } = report

  const generatePngDataUrl = async () => {
    if (!cardRef.current) return null
    await document.fonts?.ready
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 3,
      backgroundColor: '#0e0d0b',
    })
  }

  const handleDownload = async () => {
    setExporting(true)
    setShareError('')
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return
      const link = document.createElement('a')
      link.download = `readwrapped-${primary_persona.id}-${format}.png`
      link.href = dataUrl
      link.click()
    } catch {
      setShareError('Could not render image in this browser. Try taking a screenshot or copying the share link.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    setExporting(true)
    setShareError('')
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], `readwrapped-${primary_persona.id}.png`, {
        type: 'image/png',
      })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `My ReadWrapped: ${primary_persona.name}`,
          text: `${primary_persona.name} — "${primary_persona.tagline}"`,
          files: [file],
        })
      } else {
        await handleDownload()
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setShareError('Sharing cancelled or unavailable. You can download the PNG instead.')
      }
    } finally {
      setExporting(false)
    }
  }

  const handleCopyLink = async () => {
    setShareError('')
    try {
      const encoded = encodeSharePayload(report)
      const url = `${window.location.origin}${window.location.pathname}#share=${encoded}`
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    } catch {
      setShareError('Clipboard permission denied. Copy the link manually from your browser bar after downloading.')
    }
  }

  const secondary = top_personas.slice(1, 3)
  const topAxes = [...score_meta]
    .filter((a) => a.available)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share your ReadWrapped card"
    >
      <div
        className="w-full max-w-3xl bg-[#14120e] border border-[#f6f1e7]/15 rounded-3xl p-5 sm:p-7 my-4 sm:my-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl text-[#f6f1e7]">Share your card</h2>
            <p className="text-xs text-[#847b6e] mt-0.5">
              Generated right in your browser — no book list is included in share links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-9 h-9 rounded-full border border-[#f6f1e7]/15 flex items-center justify-center text-[#b7aea0] hover:text-[#f6f1e7] hover:bg-[#f6f1e7]/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
          {/* Card Preview */}
          <div className="flex justify-center">
            <div
              ref={cardRef}
              className="relative rounded-2xl overflow-hidden flex flex-col justify-between p-6 border w-full"
              style={{
                maxWidth: format === 'story' ? 300 : 320,
                height: format === 'story' ? 533 : 400,
                background: theme.cardGradient,
                borderColor: theme.border,
              }}
            >
              {/* Soft radial glow (pure gradient so html-to-image renders cleanly on every browser) */}
              <div
                className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full"
                style={{
                  background: `radial-gradient(circle, ${theme.glow} 0%, transparent 68%)`,
                }}
              />

              {/* Card Header */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  <span className="font-display text-sm text-[#f6f1e7]">ReadWrapped</span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#b7aea0]">
                  {primary_persona.badge}
                </span>
              </div>

              {/* Persona Center */}
              <div className="relative z-10 flex flex-col items-center text-center my-auto py-2">
                <div className={format === 'story' ? 'w-[156px] mb-2.5' : 'w-[116px] mb-2'}>
                  <RadarChart
                    scoreMeta={score_meta}
                    accent={theme.accent}
                    size={220}
                    showLabels={false}
                  />
                </div>
                <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#b7aea0]">
                  Reading Persona
                </p>
                <h3
                  className={`font-display font-semibold text-[#f6f1e7] leading-[1.05] mt-1 ${
                    format === 'story' ? 'text-3xl' : 'text-2xl'
                  }`}
                >
                  {primary_persona.name}
                </h3>
                <p
                  className={`font-display italic leading-snug mt-2 ${
                    format === 'story' ? 'text-sm' : 'text-xs'
                  }`}
                  style={{ color: theme.accent }}
                >
                  “{primary_persona.tagline}”
                </p>

                {topAxes.length > 0 && (
                  <div className={`${format === 'story' ? 'mt-3.5' : 'mt-2.5'} flex flex-wrap justify-center gap-1.5`}>
                    {topAxes.map((axis) => (
                      <span
                        key={axis.key}
                        className="px-2 py-0.5 rounded-full font-mono text-[9px] border"
                        style={{
                          backgroundColor: theme.accentSoft,
                          borderColor: theme.border,
                          color: '#f6f1e7',
                        }}
                      >
                        {axis.shortLabel} {Math.round(axis.value)}
                      </span>
                    ))}
                  </div>
                )}

                {secondary.length > 0 && format === 'story' && (
                  <p className="mt-2.5 text-[10px] text-[#b7aea0]">
                    Also: {secondary.map((p) => p.name).join(' · ')}
                  </p>
                )}
              </div>

              {/* Card Stats Footer */}
              <div className="relative z-10">
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#f6f1e7]/15 text-center">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#f6f1e7]">
                      {summary.books_read}
                    </p>
                    <p className="text-[9px] uppercase tracking-wider text-[#847b6e]">Books</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#f6f1e7]">
                      {summary.total_pages_read >= 1000
                        ? `${(summary.total_pages_read / 1000).toFixed(1)}k`
                        : summary.total_pages_read}
                    </p>
                    <p className="text-[9px] uppercase tracking-wider text-[#847b6e]">Pages</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#f6f1e7]">
                      {summary.avg_original_year
                        ? formatYear(summary.avg_original_year)
                        : summary.avg_rating_given > 0
                          ? `${summary.avg_rating_given.toFixed(1)}★`
                          : '—'}
                    </p>
                    <p className="text-[9px] uppercase tracking-wider text-[#847b6e]">
                      {summary.avg_original_year ? 'Avg Era' : 'Avg Rating'}
                    </p>
                  </div>
                </div>
                <p className="text-center font-mono text-[8px] uppercase tracking-[0.22em] text-[#847b6e] mt-3">
                  Deterministic · Math-Based · Private
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#847b6e] mb-2">
                Card Format
              </p>
              <div className="inline-flex rounded-full border border-[#f6f1e7]/15 p-1 bg-[#0e0d0b]">
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    format === 'story'
                      ? 'bg-[#f6f1e7] text-[#0e0d0b]'
                      : 'text-[#b7aea0] hover:text-[#f6f1e7]'
                  }`}
                >
                  Story (9:16)
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('feed')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    format === 'feed'
                      ? 'bg-[#f6f1e7] text-[#0e0d0b]'
                      : 'text-[#b7aea0] hover:text-[#f6f1e7]'
                  }`}
                >
                  Feed (4:5)
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={exporting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Rendering high-res PNG…' : 'Download PNG Card'}
              </button>

              {typeof navigator !== 'undefined' && navigator.share && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={exporting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#f6f1e7]/20 text-sm font-medium text-[#f6f1e7] hover:bg-[#f6f1e7]/10 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  Share via device
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#f6f1e7]/15 text-sm font-medium text-[#b7aea0] hover:text-[#f6f1e7] hover:border-[#f6f1e7]/35 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">Share link copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy stateless share link
                  </>
                )}
              </button>
            </div>

            {shareError && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {shareError}
              </p>
            )}

            <p className="text-xs text-[#847b6e] leading-relaxed">
              Tip: Share links pack only your persona, 8 scores, and headline stats into the URL — zero server storage and zero book titles leaked.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
