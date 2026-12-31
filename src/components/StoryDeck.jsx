import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Download, FileText, Share2, Volume2, VolumeX, X } from 'lucide-react'
import booksImg from '../design/assets/books.png'
import { formatYear } from '../engine/scoring.js'
import { ALL_PERSONAS } from '../engine/personas.js'
import { getPersonaMascot } from '../theme/mascots.js'
import { getGenreMeta } from '../theme/genres.js'
import { isAudioMuted, playMusic, playSfx, setAudioMuted, stopMusic, unlockAudio } from '../theme/sound.js'
import { BrandLogo } from './BrandLogo.jsx'
import {
  Diamond,
  StackedBooksIllustration,
  StarburstBadge,
  Swoosh,
} from './Doodles.jsx'
import { RadarChart } from './RadarChart.jsx'

function IntroTitleLines({ lines, startDelayMs = 820, stepMs = 36 }) {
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

const CONFETTI_PIECES = Array.from({ length: 72 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 72 + (i % 5) * 0.13
  const dist = 190 + (i % 6) * 78
  const colors = ['#6e26ff', '#ff3b88', '#ffe145', '#2dd4bf', '#fb923c', '#ffffff']
  const shapes = ['star', 'heart', 'diamond']
  return {
    id: i,
    shape: shapes[i % shapes.length],
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist - 40)}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (260 + (i % 7) * 65)}deg`,
    color: colors[i % colors.length],
    size: 18 + (i % 4) * 6,
    delay: `${(i % 10) * 35}ms`,
  }
})

function ConfettiShape({ shape, color, size }) {
  if (shape === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    )
  }
  if (shape === 'star') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M12 2L22 12L12 22L2 12Z" />
    </svg>
  )
}

function ConfettiBurst() {
  useEffect(() => {
    playSfx('confetti', { volume: 0.78 })
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50" aria-hidden="true">
      {CONFETTI_PIECES.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute left-1/2 top-1/2"
          style={{
            '--dx': p.dx,
            '--dy': p.dy,
            '--rot': p.rot,
            animationDelay: p.delay,
          }}
        >
          <ConfettiShape shape={p.shape} color={p.color} size={p.size} />
        </span>
      ))}
    </div>
  )
}

function GuessGenreSlide({ topGenres, onCorrect }) {
  const [wrongKeys, setWrongKeys] = useState([])
  const [hint, setHint] = useState('')
  const [won, setWon] = useState(false)

  // Stable shuffle of the top 3 genres (so cards don't jump on wrong clicks)
  const options = (() => {
    const trio = topGenres.slice(0, 3)
    if (trio.length === 3) return [trio[1], trio[2], trio[0]]
    return trio
  })()

  const winnerKey = topGenres[0]?.[0]
  const cardColors = ['var(--rw-primary)', 'var(--rw-accent)', 'var(--rw-sun)']
  const cardText = ['#ffffff', '#ffffff', 'var(--rw-ink)']
  const rotVars = ['-2deg', '2deg', '-1deg']

  const handlePick = (key) => {
    if (won || wrongKeys.includes(key)) return
    if (key === winnerKey) {
      playSfx('correct', { volume: 0.8 })
      setWon(true)
      setHint('Nailed it! 🎉')
      setTimeout(() => onCorrect(), 850)
    } else {
      playSfx('wrong', { volume: 0.8 })
      setWrongKeys((prev) => [...prev, key])
      setHint("That's not correct — pick another!")
    }
  }

  return (
    <div className="relative flex flex-col justify-center h-full w-full text-center">
      {won && <ConfettiBurst />}

      {/* Playful background diamonds, swooshes, and bubbles */}
      <Diamond color="var(--rw-accent)" size={18} className="absolute top-2 right-2" />
      <Diamond color="var(--rw-sun)" size={14} className="absolute top-20 left-0" />
      <Diamond color="var(--rw-primary)" size={14} className="absolute bottom-14 right-3" />
      <Swoosh color="var(--rw-primary)" className="absolute bottom-4 left-0 w-24 opacity-85" />
      <Swoosh color="var(--rw-sun)" className="absolute top-10 left-2 w-20 opacity-90" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -left-4 w-12 h-12 rounded-full opacity-25"
        style={{ backgroundColor: 'var(--rw-accent)' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -right-5 w-16 h-16 rounded-full opacity-20"
        style={{ backgroundColor: 'var(--rw-primary)' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-3 w-8 h-8 rounded-full opacity-35"
        style={{ backgroundColor: 'var(--rw-sun)' }}
      />

      <span
        className="self-center inline-flex px-4 py-1.5 rounded-full font-display font-bold text-xs tracking-wider uppercase text-white animate-pop-in"
        style={{ backgroundColor: 'var(--rw-accent)' }}
      >
        GUESS YOUR #1
      </span>
      <h2
        className="font-display font-bold text-4xl sm:text-5xl leading-[1.02] mt-4"
        style={{ color: 'var(--rw-primary)' }}
      >
        <IntroTitleLines lines={['Can you guess', 'your top genre?']} startDelayMs={180} stepMs={30} />
      </h2>
      <p
        className="text-sm font-semibold text-[var(--rw-ink-muted)] mt-2 mb-6 animate-pop-in"
        style={{ animationDelay: '1050ms' }}
      >
        Tap one of your top three below
      </p>

      <div className="space-y-3.5 max-w-xs w-full mx-auto">
        {options.map(([key], idx) => {
          const meta = getGenreMeta(key)
          const isWrong = wrongKeys.includes(key)
          const isWinner = won && key === winnerKey
          return (
            <button
              key={key}
              type="button"
              onClick={() => handlePick(key)}
              disabled={isWrong || won}
              className={`sticker-card animate-range-drop w-full p-4 flex items-center gap-3.5 text-left cursor-pointer transition-all ${
                isWrong ? 'opacity-45 animate-wrong-shake cursor-not-allowed' : 'hover:scale-[1.03]'
              } ${isWinner ? 'scale-105 ring-4 ring-white' : ''}`}
              style={{
                backgroundColor: cardColors[idx % cardColors.length],
                color: cardText[idx % cardText.length],
                '--card-rot': rotVars[idx % rotVars.length],
                animationDelay: `${1180 + idx * 240}ms`,
              }}
            >
              {meta.icon && (
                <img src={meta.icon} alt="" className="w-10 h-10 object-contain shrink-0" />
              )}
              <span className="font-display font-bold text-xl flex-1 truncate">
                {meta.label}
              </span>
              {isWrong && <span className="text-xs font-bold">✕</span>}
              {isWinner && <span className="text-sm font-bold">✓</span>}
            </button>
          )
        })}
      </div>

      {hint && (
        <p
          className="mt-5 font-display font-bold text-base animate-pop-in"
          style={{ color: won ? 'var(--rw-primary)' : 'var(--rw-accent)' }}
        >
          {hint}
        </p>
      )}
    </div>
  )
}

function PersonaRevealSlide({ persona, mascotSrc, matchPct, booksRead }) {
  const [phase, setPhase] = useState('intro') // intro | slot | celebrate | revealed
  const [slotName, setSlotName] = useState('…')
  const [displayPct, setDisplayPct] = useState(0)

  useEffect(() => {
    const timers = []
    const names = ALL_PERSONAS.map((p) => p.name)

    // 1. Wait for "YOUR PERSONA IS..." typewriter to finish, then start slot machine
    timers.push(
      setTimeout(() => {
        setPhase('slot')
        let step = 0
        const totalTicks = 22
        const tick = () => {
          step += 1
          if (step >= totalTicks) {
            setSlotName(persona.name)
            // 2. Lock on winner + fire confetti bomb, give user 2.6s to read & celebrate!
            setPhase('celebrate')
            timers.push(setTimeout(() => setPhase('revealed'), 2600))
            return
          }
          setSlotName(names[step % names.length])
          const delay = 65 + Math.pow(step / totalTicks, 2.2) * 240
          timers.push(setTimeout(tick, delay))
        }
        tick()
      }, 1500),
    )

    return () => {
      timers.forEach(clearTimeout)
    }
  }, [persona.name])

  // Smooth, deliberate 0 -> matchPct counter after mascot & tagline settle
  useEffect(() => {
    if (phase !== 'revealed') return
    let rafId = null
    const startDelay = setTimeout(() => {
      playSfx('counter', { volume: 0.55, durationMs: 1800 })
      const startTime = performance.now()
      const durationMs = 1800
      const tick = (now) => {
        const progress = Math.min(1, (now - startTime) / durationMs)
        const eased = 1 - Math.pow(1 - progress, 3)
        setDisplayPct(Math.round(matchPct * eased))
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        } else {
          setDisplayPct(matchPct)
        }
      }
      rafId = requestAnimationFrame(tick)
    }, 2200)
    return () => {
      clearTimeout(startDelay)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [phase, matchPct])

  const isRevealed = phase === 'revealed'
  const isCelebrating = phase === 'celebrate'

  return (
    <div className="relative flex flex-col items-center justify-center text-center h-full w-full text-white">
      {isCelebrating && <ConfettiBurst />}

      {/* Rich background doodles: diamonds, curved lines, and soft bubbles */}
      <Diamond color="var(--rw-sun)" size={18} className="absolute top-4 left-2" />
      <Diamond color="var(--rw-accent)" size={16} className="absolute top-12 right-2" />
      <Diamond color="var(--rw-sun)" size={13} className="absolute bottom-20 right-4" />
      <Diamond color="#ffffff" size={12} className="absolute top-1/2 left-1 opacity-70" />
      <Swoosh color="var(--rw-sun)" className="absolute bottom-6 left-0 w-24 opacity-85" />
      <Swoosh color="var(--rw-accent)" className="absolute top-20 right-0 w-20 opacity-85" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -left-5 w-16 h-16 rounded-full bg-white opacity-12"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -right-6 w-20 h-20 rounded-full opacity-25"
        style={{ backgroundColor: 'var(--rw-accent)' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-3 w-10 h-10 rounded-full opacity-25"
        style={{ backgroundColor: 'var(--rw-sun)' }}
      />

      {/* Heading + Persona Name smoothly glide from center up to top */}
      <div
        className={`relative z-10 w-full transition-all duration-[1100ms] ease-out ${
          isRevealed ? 'translate-y-0 scale-100' : 'translate-y-24 scale-110'
        }`}
      >
        <p
          className={`font-display font-semibold uppercase tracking-[0.22em] transition-all duration-700 ${
            isRevealed ? 'text-left text-xs' : 'text-center text-sm'
          }`}
          style={{ color: 'var(--rw-sun)' }}
        >
          <IntroTitleLines lines={['YOUR PERSONA IS…']} startDelayMs={150} stepMs={52} />
        </p>

        {phase !== 'intro' && (
          <h2
            className={`font-display font-bold leading-[0.98] mt-2 text-[#fff6ea] transition-all duration-[1100ms] ${
              isRevealed
                ? 'text-left text-5xl sm:text-6xl -rotate-2'
                : 'text-center text-4xl sm:text-5xl'
            }`}
          >
            {slotName}
          </h2>
        )}
      </div>

      {isRevealed && (
        <>
          <div className="relative z-10 my-6 flex items-center justify-center">
            <div
              className="animate-mascot-drop-slow w-52 h-52 sm:w-60 sm:h-60 rounded-full border-[6px] border-white overflow-hidden flex items-center justify-center shadow-2xl"
              style={{ backgroundColor: 'var(--rw-sun)', animationDelay: '700ms' }}
            >
              <img
                src={mascotSrc}
                alt={persona.name}
                className="w-full h-full object-contain scale-105"
              />
            </div>

            <StarburstBadge
              className="animate-star-pulse absolute -right-5 top-1/2 w-24 h-24 z-20"
            >
              <span className="text-xl leading-none tabular-nums">{displayPct}%</span>
              <span className="text-[10px] font-bold">match</span>
            </StarburstBadge>
          </div>

          <p
            className="relative z-10 mt-1 text-sm sm:text-base font-semibold text-white/95 max-w-xs animate-pop-in"
            style={{ animationDelay: '2150ms' }}
          >
            {persona.tagline}
          </p>

          <p
            className="relative z-10 mt-4 text-xs sm:text-sm font-medium text-white/85 animate-pop-in"
            style={{ animationDelay: '4800ms' }}
          >
            Based on {booksRead} finished books in your library
          </p>
        </>
      )}
    </div>
  )
}

function useCountUp(target, startDelayMs, durationMs = 1600) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!Number.isFinite(target) || target <= 0) return undefined
    let rafId = null
    const timer = setTimeout(() => {
      const startTime = performance.now()
      const tick = (now) => {
        const progress = Math.min(1, (now - startTime) / durationMs)
        // Smooth ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        setValue(Math.round(target * eased))
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        } else {
          setValue(target)
        }
      }
      rafId = requestAnimationFrame(tick)
    }, startDelayMs)

    return () => {
      clearTimeout(timer)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [target, startDelayMs, durationMs])

  return value
}

function LiteraryRangeSlide({ highlights, summary }) {
  const [ratingVal, setRatingVal] = useState(0)
  const targetRating = summary.avg_rating_given || 0

  useEffect(() => {
    if (targetRating <= 0) return undefined
    let rafId = null
    const timer = setTimeout(() => {
      const startTime = performance.now()
      const durationMs = 1500
      const tick = (now) => {
        const progress = Math.min(1, (now - startTime) / durationMs)
        const eased = 1 - Math.pow(1 - progress, 3)
        setRatingVal(targetRating * eased)
        if (progress < 1) rafId = requestAnimationFrame(tick)
        else setRatingVal(targetRating)
      }
      rafId = requestAnimationFrame(tick)
    }, 6100)
    return () => {
      clearTimeout(timer)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [targetRating])

  return (
    <div className="relative flex flex-col justify-center h-full w-full space-y-4">
      <img
        src={booksImg}
        alt=""
        aria-hidden="true"
        className="animate-books-zoom-bg pointer-events-none absolute top-1/2 left-1/2 w-64 h-auto object-contain z-0 select-none"
      />

      <Diamond color="var(--rw-sun)" size={16} className="absolute top-2 right-2 z-10" />
      <Swoosh color="var(--rw-primary)" className="absolute bottom-2 left-2 w-20 z-10 opacity-80" />

      <h2
        className="relative z-10 font-display font-bold text-4xl sm:text-5xl leading-[1.02] mb-1"
        style={{ color: 'var(--rw-primary)' }}
      >
        <IntroTitleLines lines={['Your literary', 'range']} startDelayMs={1650} stepMs={32} />
        <svg viewBox="0 0 130 16" className="w-28 h-3 mt-1 animate-pop-in" style={{ animationDelay: '2350ms' }} fill="none">
          <path d="M2 12 Q65 1 128 8" stroke="var(--rw-accent)" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </h2>

      {highlights.oldest_book && (
        <div
          className="relative z-10 sticker-card animate-range-drop p-5 text-white"
          style={{
            backgroundColor: 'var(--rw-primary)',
            '--card-rot': '-1deg',
            animationDelay: '1220ms',
          }}
        >
          <span
            className="inline-flex px-3 py-0.5 rounded-full text-[11px] font-bold text-[var(--rw-ink)] animate-pop-in"
            style={{ backgroundColor: 'var(--rw-sun)', animationDelay: '2450ms' }}
          >
            Oldest original read · {formatYear(highlights.oldest_book.year)}
          </span>
          <p className="font-display font-bold text-2xl sm:text-3xl mt-2.5 leading-tight">
            <IntroTitleLines lines={[highlights.oldest_book.title]} startDelayMs={2550} stepMs={30} />
          </p>
          <p className="text-xs font-semibold opacity-90 mt-1 animate-pop-in" style={{ animationDelay: '3300ms' }}>
            {highlights.oldest_book.author}
          </p>
        </div>
      )}

      {highlights.longest_book && (
        <div
          className="relative z-10 sticker-card animate-range-drop p-5 text-[var(--rw-ink)]"
          style={{
            backgroundColor: 'var(--rw-accent)',
            '--card-rot': '1deg',
            animationDelay: '880ms',
          }}
        >
          <span
            className="inline-flex px-3 py-0.5 rounded-full text-[11px] font-bold text-[var(--rw-ink)] animate-pop-in"
            style={{ backgroundColor: 'var(--rw-sun)', animationDelay: '4200ms' }}
          >
            Biggest doorstopper · {highlights.longest_book.pages.toLocaleString()} pp
          </span>
          <p className="font-display font-bold text-2xl sm:text-3xl mt-2.5 leading-tight">
            <IntroTitleLines lines={[highlights.longest_book.title]} startDelayMs={4300} stepMs={30} />
          </p>
          <p className="text-xs font-semibold opacity-85 mt-1 animate-pop-in" style={{ animationDelay: '5100ms' }}>
            {highlights.longest_book.author}
          </p>
        </div>
      )}

      {summary.avg_rating_given > 0 && (
        <div
          className="relative z-10 sticker-card animate-range-drop p-5 text-[var(--rw-ink)]"
          style={{
            backgroundColor: 'var(--rw-sun)',
            '--card-rot': '-1deg',
            animationDelay: '520ms',
          }}
        >
          <p className="text-xs font-bold animate-pop-in" style={{ animationDelay: '6000ms' }}>
            Rating generosity
          </p>
          <p
            className="font-display font-bold text-5xl sm:text-6xl leading-none mt-1 tabular-nums animate-pop-in"
            style={{ color: 'var(--rw-primary)', animationDelay: '6100ms' }}
          >
            {ratingVal.toFixed(1)}★
          </p>
          <p className="text-xs font-bold mt-1.5 animate-pop-in" style={{ animationDelay: '7500ms' }}>
            {Math.round(summary.pct_five_star)}% of your ratings are 5 stars
          </p>
        </div>
      )}
    </div>
  )
}

function ShelfSlide({ summary }) {
  const booksVal = useCountUp(summary.books_read, 2650, 1800)
  const pagesVal = useCountUp(summary.total_pages_read, 5400, 1700)
  const avgVal = useCountUp(Math.round(summary.avg_pages_per_book || 0), 7500, 1200)

  return (
    <div className="relative flex flex-col justify-center h-full w-full overflow-visible">
      <Diamond color="var(--rw-accent)" size={16} className="absolute top-8 right-4" />
      <Diamond color="var(--rw-sun)" size={14} className="absolute top-[168px] left-0" />
      <Diamond color="var(--rw-accent)" size={14} className="absolute bottom-6 right-4" />
      <Swoosh color="var(--rw-accent)" className="absolute top-28 right-2 w-20" />
      <Swoosh color="var(--rw-sun)" className="absolute bottom-4 left-0 w-20" />

      <span
        className="self-start inline-flex px-4 py-1.5 rounded-full text-white font-display font-semibold text-xs tracking-wider uppercase animate-pop-in"
        style={{ backgroundColor: 'var(--rw-primary)', animationDelay: '1850ms' }}
      >
        YOUR SHELF
      </span>

      <h2
        className="font-display font-bold text-4xl sm:text-5xl leading-[1.02] mt-4"
        style={{ color: 'var(--rw-primary)' }}
      >
        <IntroTitleLines lines={['Across your', 'library']} startDelayMs={1950} stepMs={32} />
      </h2>

      {/* Number + rotated books.png side by side */}
      <div className="flex items-center justify-between gap-2 mt-3">
        <div className="animate-pop-in" style={{ animationDelay: '2600ms' }}>
          <p
            className="font-display font-bold text-6xl sm:text-7xl leading-none tabular-nums"
            style={{ color: 'var(--rw-accent)' }}
          >
            {booksVal}
          </p>
          <p className="font-display font-bold text-xl sm:text-2xl text-[var(--rw-ink)] mt-1">
            finished {summary.books_read === 1 ? 'book' : 'books'}
          </p>
        </div>

        <img
          src={booksImg}
          alt="Rotated stack of books"
          className="animate-shelf-books w-36 sm:w-44 h-auto object-contain shrink-0 drop-shadow-md select-none"
        />
      </div>

      <div className="relative grid grid-cols-2 gap-3.5 mt-6">
        <div
          className="animate-shelf-tape absolute -top-2.5 left-1/2 w-16 h-4 rounded-[2px] z-20"
          style={{
            backgroundColor: 'rgba(255, 59, 136, 0.82)',
            animationDelay: '1520ms',
          }}
        />

        <div
          className="sticker-card animate-card-drop-left p-4 sm:p-5 text-white"
          style={{ backgroundColor: 'var(--rw-primary)', animationDelay: '920ms' }}
        >
          <div className="animate-pop-in" style={{ animationDelay: '5300ms' }}>
            <p className="font-display font-bold text-2xl sm:text-3xl tabular-nums">
              {pagesVal.toLocaleString()}
            </p>
            <p className="text-xs font-semibold opacity-90 mt-2">pages turned</p>
          </div>
        </div>

        <div
          className="sticker-card animate-card-drop-right p-4 sm:p-5 text-[var(--rw-ink)]"
          style={{ backgroundColor: 'var(--rw-sun)', animationDelay: '1080ms' }}
        >
          <div className="animate-pop-in" style={{ animationDelay: '7400ms' }}>
            <p className="font-display font-bold text-2xl sm:text-3xl tabular-nums">
              {summary.avg_pages_per_book ? avgVal : '—'}
            </p>
            <p className="text-xs font-semibold opacity-80 mt-2">avg pages / book</p>
          </div>
        </div>
      </div>

      {summary.to_read > 0 && (
        <p
          className="text-center font-semibold text-sm text-[var(--rw-ink)] mt-7 animate-pop-in"
          style={{ animationDelay: '8900ms' }}
        >
          …with <strong>{summary.to_read}</strong> more waiting quietly on your TBR.
        </p>
      )}
    </div>
  )
}

function HotTakeSlide({ hot, hof }) {
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 2700)
    return () => clearTimeout(t)
  }, [])

  const loved = hot.lovedMore ?? hof.favorite
  const panned = hot.pannedCrowd ?? hof.shortest

  return (
    <div className="relative flex flex-col items-center justify-center text-center h-full w-full text-white">
      {/* Rich background lines, diamonds, and bubbles */}
      <Diamond color="var(--rw-sun)" size={18} className="absolute top-4 left-2" />
      <Diamond color="#ffffff" size={14} className="absolute top-14 right-3 opacity-80" />
      <Diamond color="var(--rw-primary)" size={15} className="absolute bottom-14 left-3" />
      <Diamond color="var(--rw-sun)" size={12} className="absolute bottom-20 right-5" />
      <Swoosh color="var(--rw-sun)" className="absolute bottom-4 right-0 w-24 opacity-90" />
      <Swoosh color="var(--rw-primary)" className="absolute top-20 left-0 w-20 opacity-85" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -right-5 w-16 h-16 rounded-full bg-white opacity-15"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -left-5 w-14 h-14 rounded-full opacity-25"
        style={{ backgroundColor: 'var(--rw-sun)' }}
      />

      {/* Question starts centered with typewriter, then glides to its place as heading appears */}
      <div
        className={`relative z-10 transition-all duration-700 ease-out ${
          settled ? 'translate-y-0 mb-5' : 'translate-y-24 mb-0'
        }`}
      >
        {settled && (
          <h2 className="font-display font-bold text-5xl sm:text-6xl text-[#fff6ea] animate-pop-in">
            Hot take
          </h2>
        )}
        <p className="text-sm sm:text-base font-semibold text-white/95 mt-1.5">
          <IntroTitleLines
            lines={['Are you right, or is everyone else?']}
            startDelayMs={150}
            stepMs={34}
          />
        </p>
      </div>

      {settled && (
        <>
          <div className="relative z-10 grid grid-cols-2 gap-3.5 w-full max-w-sm items-center">
            <div
              className="relative animate-range-drop"
              style={{ '--card-rot': '-3deg', animationDelay: '1100ms' }}
            >
              <StickerCover
                key={`hot-loved-${loved?.title ?? 'none'}`}
                book={loved}
                bg="var(--rw-primary)"
                className="w-full aspect-[2/3]"
              />
              <StarburstBadge className="absolute -top-4 -right-3 w-16 h-16 rotate-6 z-20">
                <span className="text-sm">{loved?.myRating ?? 5}/5</span>
              </StarburstBadge>
            </div>

            <div
              className="relative animate-range-drop"
              style={{ '--card-rot': '3deg', animationDelay: '2400ms' }}
            >
              <StickerCover
                key={`hot-panned-${panned?.title ?? 'none'}`}
                book={panned}
                bg="var(--rw-sun)"
                className="w-full aspect-[2/3]"
              />
              <span className="absolute -bottom-3 -right-2 w-14 h-14 rounded-full bg-white text-[var(--rw-ink)] font-display font-bold text-sm flex items-center justify-center shadow-lg z-20">
                {panned?.myRating ?? 2}/5
              </span>
            </div>

            <span
              className="animate-vs-punch absolute left-1/2 top-1/2 w-14 h-14 rounded-full bg-[#fff6ea] text-[var(--rw-ink)] font-display font-bold text-base flex items-center justify-center shadow-xl z-30 border-4 border-[var(--rw-accent)]"
              style={{ animationDelay: '3600ms' }}
            >
              VS
            </span>
          </div>

          <div
            className="relative z-10 mt-7 px-7 py-2.5 rounded-full font-display font-bold text-lg animate-pop-in"
            style={{ backgroundColor: 'var(--rw-ink)', color: 'var(--rw-sun)', animationDelay: '4800ms' }}
          >
            You vs. everyone
          </div>

          <div
            className="relative z-10 mt-3.5 space-y-1.5 text-xs sm:text-sm font-medium text-white/95 max-w-sm animate-pop-in"
            style={{ animationDelay: '5600ms' }}
          >
            {hot.lovedMore && (
              <p>
                You liked <strong>{hot.lovedMore.title}</strong> ({hot.lovedMore.myRating}★) whereas average is{' '}
                <strong>{hot.lovedMore.crowdRating}★</strong>.
              </p>
            )}
            {hot.pannedCrowd && (
              <p>
                You hated <strong>{hot.pannedCrowd.title}</strong> ({hot.pannedCrowd.myRating}★) whereas average is{' '}
                <strong>{hot.pannedCrowd.crowdRating}★</strong>.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function TbrClearanceSlide({ tbrYears, toRead, onOpenShare, onExitToReport }) {
  const target = tbrYears ? Math.round(tbrYears * 10) / 10 : toRead
  const isFloat = Boolean(tbrYears && !Number.isInteger(target))
  const [displayVal, setDisplayVal] = useState(0)

  useEffect(() => {
    let intervalId = null
    const startDelay = setTimeout(() => {
      const steps = 28
      let currentStep = 0
      intervalId = setInterval(() => {
        currentStep += 1
        const progress = Math.min(1, currentStep / steps)
        const val = target * progress
        setDisplayVal(isFloat ? Math.round(val * 10) / 10 : Math.round(val))
        if (currentStep >= steps) {
          setDisplayVal(target)
          clearInterval(intervalId)
        }
      }, 38)
    }, 1750)
    return () => {
      clearTimeout(startDelay)
      if (intervalId) clearInterval(intervalId)
    }
  }, [target, isFloat])

  return (
    <div className="relative flex flex-col justify-between h-full w-full py-2">
      {/* Rich background lines, diamonds, and bubbles */}
      <Diamond color="var(--rw-sun)" size={18} className="absolute top-6 right-4" />
      <Diamond color="var(--rw-accent)" size={14} className="absolute bottom-24 left-2" />
      <Diamond color="var(--rw-primary)" size={12} className="absolute top-28 left-4" />
      <Swoosh color="var(--rw-primary)" className="absolute bottom-28 left-0 w-24 opacity-85" />
      <Swoosh color="var(--rw-accent)" className="absolute top-16 right-0 w-20 opacity-85" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -right-5 w-16 h-16 rounded-full opacity-20"
        style={{ backgroundColor: 'var(--rw-primary)' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -left-5 w-14 h-14 rounded-full opacity-25"
        style={{ backgroundColor: 'var(--rw-sun)' }}
      />

      <div className="relative z-10">
        <span
          className="inline-flex px-4 py-1.5 rounded-full text-[var(--rw-ink)] font-display font-bold text-xs tracking-wider uppercase -rotate-2 animate-pop-in"
          style={{ backgroundColor: 'var(--rw-accent)' }}
        >
          TBR CLEARANCE
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-center gap-4 my-2">
        <span
          className="font-display font-bold text-[6.5rem] sm:text-[8.5rem] leading-none -rotate-3 tabular-nums"
          style={{ color: 'var(--rw-primary)' }}
        >
          {isFloat ? displayVal.toFixed(1) : displayVal}
        </span>
        <span
          className="font-display font-bold text-4xl sm:text-5xl -rotate-6"
          style={{ color: 'var(--rw-accent)' }}
        >
          {tbrYears ? 'years' : 'books'}
        </span>
      </div>

      <p
        className="relative z-10 text-center font-semibold text-sm sm:text-base text-[var(--rw-ink)] max-w-xs mx-auto animate-pop-in"
        style={{ animationDelay: '2150ms' }}
      >
        {tbrYears
          ? `At your pace, that's how long your ${toRead}-book TBR will take to clear.`
          : 'Books waiting quietly on your to-read pile. Time to clear the shelf.'}
      </p>

      <div className="relative z-10 flex items-center justify-center mt-4">
        <div
          className="animate-tape-pop absolute top-2 right-12 w-16 h-4 rounded-[2px] z-20"
          style={{
            backgroundColor: 'rgba(255, 225, 69, 0.88)',
            '--tape-rot': '16deg',
            animationDelay: '1520ms',
          }}
        />
        <StackedBooksIllustration animated className="w-[210px] sm:w-[240px]" />
      </div>

      <div
        className="relative z-10 mt-4 flex flex-wrap justify-center gap-2.5 animate-pop-in"
        style={{ animationDelay: '2400ms' }}
      >
        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white shadow-md cursor-pointer"
          style={{ backgroundColor: 'var(--rw-accent)' }}
        >
          <Share2 className="w-4 h-4" />
          Save Share Card
        </button>
        <button
          type="button"
          onClick={onExitToReport}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white shadow-md cursor-pointer"
          style={{ backgroundColor: 'var(--rw-primary)' }}
        >
          <FileText className="w-4 h-4" />
          Full Report Cards
        </button>
      </div>
    </div>
  )
}

function StickerCover({ book, bg = 'var(--rw-accent)', className = '', children }) {
  const [fallbackUrl, setFallbackUrl] = useState(null)
  const [isbnFailed, setIsbnFailed] = useState(!book?.cover)
  const [fallbackFailed, setFallbackFailed] = useState(false)

  useEffect(() => {
    if (!isbnFailed || fallbackUrl || fallbackFailed || !book?.title) return
    let cancelled = false

    const params = new URLSearchParams({ title: book.title, limit: '1', fields: 'cover_i' })
    if (book.author && book.author !== 'Unknown Author') params.set('author', book.author)

    fetch(`https://openlibrary.org/search.json?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return
        const cid = d?.docs?.[0]?.cover_i
        if (cid) setFallbackUrl(`https://covers.openlibrary.org/b/id/${cid}-M.jpg`)
        else setFallbackFailed(true)
      })
      .catch(() => {
        if (!cancelled) setFallbackFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [isbnFailed, fallbackUrl, fallbackFailed, book?.title, book?.author])

  const activeSrc = !isbnFailed ? book?.cover : fallbackUrl

  return (
    <div
      className={`relative rounded-[20px] border-[5px] border-white shadow-lg overflow-hidden flex items-center justify-center text-center p-2.5 ${className}`}
      style={{ backgroundColor: bg }}
    >
      {activeSrc && !fallbackFailed ? (
        <img
          src={activeSrc}
          alt={book?.title ?? 'Book cover'}
          className="absolute inset-0 w-full h-full object-cover"
          onError={() => {
            if (!isbnFailed) setIsbnFailed(true)
            else setFallbackFailed(true)
          }}
        />
      ) : (
        <span className="font-display font-bold text-sm leading-tight text-white drop-shadow-sm line-clamp-4">
          {book?.title ?? 'Book cover'}
        </span>
      )}
      {children}
    </div>
  )
}

export function StoryDeck({ report, onExitToReport, onOpenShare }) {
  const [step, setStep] = useState(0)
  const [muted, setMuted] = useState(() => isAudioMuted())
  const [exporting, setExporting] = useState(false)
  const touchStartXRef = useRef(null)
  const captureRef = useRef(null)
  const { summary, highlights, score_meta, primary_persona, insights } = report
  const mascotSrc = getPersonaMascot(primary_persona.id)
  const year = new Date().getFullYear()

  const matchPct = Math.min(99, Math.max(62, Math.round(60 + (primary_persona.strength ?? 0) * 0.4)))

  const topAxes = [...score_meta].filter((a) => a.available).sort((a, b) => b.value - a.value)
  const leadingNames = topAxes.slice(0, 3).map((a) => a.shortLabel)
  const quietNames = topAxes.slice(-2).map((a) => a.shortLabel)

  const hof = insights?.hallOfFame ?? {}
  const hot = insights?.hotTakes ?? {}
  const tbrYears = insights?.funMath?.tbrClearanceYears ?? null
  const topGenres = summary.top_genres ?? []

  const buildGenreSlide = (entry, rank) => {
    const meta = getGenreMeta(entry[0])
    const isFirst = rank === 1
    return {
      id: `genre-${rank}`,
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => (
        <div className="relative flex flex-col items-center justify-center text-center h-full w-full">
          {isFirst && <ConfettiBurst />}
          {/* Rich playful background doodles for genre slides */}
          <Diamond color="var(--rw-accent)" size={18} className="absolute top-4 right-2" />
          <Diamond color="var(--rw-sun)" size={14} className="absolute top-28 right-8" />
          <Diamond color="var(--rw-primary)" size={14} className="absolute bottom-24 left-1" />
          <Diamond color="var(--rw-accent)" size={12} className="absolute bottom-10 right-6" />
          <Swoosh color="var(--rw-sun)" className="absolute top-14 right-0 w-20 opacity-90" />
          <Swoosh color="var(--rw-primary)" className="absolute bottom-16 left-0 w-24 opacity-85" />
          <Swoosh color="var(--rw-accent)" className="absolute bottom-2 right-0 w-20 opacity-80" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-24 -left-4 w-12 h-12 rounded-full opacity-25"
            style={{ backgroundColor: isFirst ? 'var(--rw-accent)' : 'var(--rw-primary)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -right-5 w-16 h-16 rounded-full opacity-20"
            style={{ backgroundColor: 'var(--rw-sun)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-28 -right-2 w-8 h-8 rounded-full opacity-30"
            style={{ backgroundColor: isFirst ? 'var(--rw-primary)' : 'var(--rw-accent)' }}
          />
          <div className="self-start text-left">
            <span
              className="inline-flex px-4 py-1.5 rounded-full font-display font-bold text-xs tracking-wider uppercase -rotate-2"
              style={{
                backgroundColor: isFirst ? 'var(--rw-primary)' : 'var(--rw-accent)',
                color: isFirst ? '#ffffff' : 'var(--rw-ink)',
              }}
            >
              TOP GENRE #{rank}
            </span>
            <h2
              className="font-display font-bold text-5xl sm:text-6xl leading-[0.98] -rotate-1 mt-3"
              style={{ color: isFirst ? 'var(--rw-accent)' : 'var(--rw-primary)' }}
            >
              {meta.label}
            </h2>
          </div>

          <div
            className="w-56 h-56 sm:w-64 sm:h-64 rounded-full border-[6px] border-white shadow-xl flex items-center justify-center my-7 p-4 overflow-hidden"
            style={{ backgroundColor: isFirst ? 'var(--rw-primary)' : 'var(--rw-accent)' }}
          >
            {meta.icon ? (
              <img
                src={meta.icon}
                alt={meta.label}
                className="w-full h-full object-contain drop-shadow-md"
              />
            ) : (
              <span className="font-display font-bold text-5xl text-white">
                #{rank}
              </span>
            )}
          </div>

          <p className="font-display font-semibold text-lg text-[var(--rw-ink)] max-w-xs leading-snug">
            {meta.description}
          </p>

          <div
            className="mt-6 px-7 py-2.5 rounded-full font-display font-bold text-sm"
            style={{ backgroundColor: 'var(--rw-ink)', color: 'var(--rw-sun)' }}
          >
            Based on your shelf · {entry[1]} {entry[1] === 1 ? 'book' : 'books'}
          </div>
        </div>
      ),
    }
  }

  const slides = [
    // 1. Intro.png
    {
      id: 'intro',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => (
        <div className="relative flex flex-col justify-between h-full w-full py-2">
          <Swoosh color="var(--rw-accent)" className="absolute top-0 right-2 w-20" />
          <Diamond color="var(--rw-primary)" size={16} className="absolute top-16 right-4" />
          <Diamond color="var(--rw-accent)" size={14} className="absolute bottom-14 left-3" />
          <Swoosh color="var(--rw-sun)" className="absolute bottom-4 right-2 w-16 opacity-90" />
          <div>
            <span
              className="inline-flex px-4 py-1.5 rounded-full text-white font-display font-semibold text-xs tracking-wider uppercase"
              style={{ backgroundColor: 'var(--rw-primary)' }}
            >
              READING WRAPPED {year}
            </span>
            <h2
              className="font-display font-bold text-5xl sm:text-6xl leading-[0.98] mt-5"
              style={{ color: 'var(--rw-primary)' }}
            >
              <IntroTitleLines lines={['Your', 'reading, all', 'time']} startDelayMs={820} stepMs={34} />
            </h2>
          </div>

          <div className="relative flex items-center justify-center my-4 px-5 py-3">
            {/* Top-left yellow tape */}
            <span
              aria-hidden="true"
              className="animate-tape-pop absolute top-3 left-2 w-14 h-4 rounded-[2px] z-20"
              style={{
                backgroundColor: 'rgba(255, 225, 69, 0.85)',
                '--tape-rot': '-18deg',
                animationDelay: '740ms',
              }}
            />
            {/* Top-right pink tape */}
            <span
              aria-hidden="true"
              className="animate-tape-pop absolute top-1 right-1 w-16 h-4 rounded-[2px] z-20"
              style={{
                backgroundColor: 'rgba(255, 59, 136, 0.82)',
                '--tape-rot': '14deg',
                animationDelay: '800ms',
              }}
            />
            {/* Bottom-left vertical yellow tape */}
            <span
              aria-hidden="true"
              className="animate-tape-pop absolute bottom-2 left-2 w-4 h-14 rounded-[2px] z-20"
              style={{
                backgroundColor: 'rgba(255, 225, 69, 0.85)',
                '--tape-rot': '-10deg',
                animationDelay: '860ms',
              }}
            />
            {/* Bottom-right vertical pink tape */}
            <span
              aria-hidden="true"
              className="animate-tape-pop absolute bottom-3 right-2 w-4 h-12 rounded-[2px] z-20"
              style={{
                backgroundColor: 'rgba(255, 59, 136, 0.82)',
                '--tape-rot': '12deg',
                animationDelay: '920ms',
              }}
            />

            <img
              src={booksImg}
              alt="Stack of colorful books"
              className="animate-book-drop w-[250px] sm:w-[290px] h-auto object-contain drop-shadow-lg select-none"
            />
          </div>

          <p className="text-center font-semibold text-sm sm:text-base text-[var(--rw-ink)] max-w-xs mx-auto">
            Every book you finished, reread, and abandoned, in one place.
          </p>
        </div>
      ),
    },
    // 2. Shelf.png
    {
      id: 'shelf',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => <ShelfSlide summary={summary} />,
    },
    // 3. Literary range.png
    {
      id: 'range',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => <LiteraryRangeSlide highlights={highlights} summary={summary} />,
    },
    // 4. Fingerprint.png
    {
      id: 'fingerprint',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => (
        <div className="relative flex flex-col justify-center h-full w-full">
          <Diamond color="var(--rw-sun)" size={16} className="absolute top-2 right-2" />
          <h2
            className="font-display font-bold text-4xl sm:text-5xl leading-[1.02]"
            style={{ color: 'var(--rw-primary)' }}
          >
            Your 8-axis
            <br />
            fingerprint
          </h2>
          <p className="text-sm font-semibold text-[var(--rw-ink)] mt-2.5 mb-5">
            Eight scores from your own reading history, each one a visible shape.
          </p>

          <div
            className="rounded-[24px] p-3 sm:p-4 shadow-lg"
            style={{ backgroundColor: 'var(--rw-accent)' }}
          >
            <div className="rounded-[18px] bg-[#fffaf2] p-2">
              <RadarChart scoreMeta={score_meta} />
              <p className="text-center text-[10px] font-semibold text-[var(--rw-ink-muted)] mt-1">
                Scores computed from your reading CSV
              </p>
            </div>
          </div>

          <p className="text-center text-sm font-semibold text-[var(--rw-ink)] mt-5">
            {leadingNames.join(', ')} lead. {quietNames.join(' and ')} are your quiet side.
          </p>
        </div>
      ),
    },
    // Interactive Guess Genre slide + Top Genre #1 & #2 reveal slides
    ...(topGenres.length >= 2
      ? [
          {
            id: 'guess-genre',
            bg: 'var(--rw-bg)',
            dark: false,
            render: () => (
              <GuessGenreSlide
                topGenres={topGenres}
                onCorrect={() => setStep((s) => Math.min(slides.length - 1, s + 1))}
              />
            ),
          },
        ]
      : []),
    ...(topGenres[0] ? [buildGenreSlide(topGenres[0], 1)] : []),
    ...(topGenres[1] ? [buildGenreSlide(topGenres[1], 2)] : []),
    // 5. Persona reveal.png (slot machine jackpot reveal)
    {
      id: 'persona',
      bg: 'var(--rw-primary)',
      dark: true,
      render: () => (
        <PersonaRevealSlide
          persona={primary_persona}
          mascotSrc={mascotSrc}
          matchPct={matchPct}
          booksRead={summary.books_read}
        />
      ),
    },
    // 6. Hall of Fame.png
    {
      id: 'hof',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => {
        const items = [
          { book: hof.favorite, label: 'Favorite', bg: 'var(--rw-accent)', pillBg: 'var(--rw-sun)', pillText: 'var(--rw-ink)', rot: '-3deg', delay: '120ms' },
          { book: hof.mostReread ?? hof.oldest, label: hof.mostReread ? 'Most reread' : 'Oldest read', bg: 'var(--rw-sun)', pillBg: 'var(--rw-primary)', pillText: '#ffffff', rot: '1deg', delay: '480ms' },
          { book: hof.longest, label: 'Longest read', bg: 'var(--rw-primary)', pillBg: 'var(--rw-accent)', pillText: 'var(--rw-ink)', rot: '-1deg', delay: '840ms' },
        ]
        return (
          <div className="relative flex flex-col justify-center h-full w-full">
            {/* Rich background lines, diamonds, and bubbles */}
            <Diamond color="var(--rw-accent)" size={18} className="absolute top-4 right-3" />
            <Diamond color="var(--rw-primary)" size={14} className="absolute bottom-14 left-2" />
            <Diamond color="var(--rw-sun)" size={14} className="absolute bottom-8 right-6" />
            <Swoosh color="var(--rw-accent)" className="absolute bottom-16 left-0 w-24 opacity-85" />
            <Swoosh color="var(--rw-sun)" className="absolute top-12 right-0 w-20 opacity-90" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-20 -left-5 w-14 h-14 rounded-full opacity-20"
              style={{ backgroundColor: 'var(--rw-primary)' }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 -right-4 w-16 h-16 rounded-full opacity-25"
              style={{ backgroundColor: 'var(--rw-accent)' }}
            />

            <h2
              className="relative z-10 font-display font-bold text-4xl sm:text-5xl -rotate-1"
              style={{ color: 'var(--rw-primary)' }}
            >
              <IntroTitleLines lines={['Hall of Fame']} startDelayMs={1520} stepMs={36} />
            </h2>
            <p
              className="relative z-10 text-sm font-semibold text-[var(--rw-ink)] mt-2 mb-7 animate-pop-in"
              style={{ animationDelay: '1980ms' }}
            >
              Three books that earned a permanent spot.
            </p>

            <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-3 items-start">
              <div
                className="animate-tape-pop absolute -top-3 left-6 w-14 h-4 rounded-[2px] z-20"
                style={{
                  backgroundColor: 'rgba(255, 225, 69, 0.88)',
                  '--tape-rot': '-6deg',
                  animationDelay: '1260ms',
                }}
              />
              {items.map((item, idx) => (
                <div key={item.label} className="flex flex-col items-center text-center">
                  <div
                    className="w-full animate-range-drop"
                    style={{ '--card-rot': item.rot, animationDelay: item.delay }}
                  >
                    <StickerCover
                      key={`${item.label}-${item.book?.title ?? 'none'}`}
                      book={item.book}
                      bg={item.bg}
                      className="w-full aspect-[2/3]"
                    />
                  </div>
                  <div
                    className="flex flex-col items-center animate-pop-in"
                    style={{ animationDelay: `${2150 + idx * 140}ms` }}
                  >
                    <span
                      className="mt-3 px-2.5 py-1 rounded-full font-display font-bold text-[10px] sm:text-xs whitespace-nowrap"
                      style={{ backgroundColor: item.pillBg, color: item.pillText }}
                    >
                      {item.label}
                    </span>
                    <p className="mt-1.5 text-[11px] font-bold text-[var(--rw-ink)] leading-tight line-clamp-2">
                      {item.book?.title ?? '—'}
                    </p>
                    <p className="text-[10px] font-medium text-[var(--rw-ink-muted)] line-clamp-1">
                      {item.book?.author ?? ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p
              className="relative z-10 text-center text-xs sm:text-sm font-semibold text-[var(--rw-ink-muted)] mt-8 animate-pop-in"
              style={{ animationDelay: '2600ms' }}
            >
              Your three all-time favourites, in sticker form.
            </p>
          </div>
        )
      },
    },
    // 7. Hot take.png
    {
      id: 'hottake',
      bg: 'var(--rw-accent)',
      dark: true,
      render: () => <HotTakeSlide hot={hot} hof={hof} />,
    },
    // 8. TBR clearance.png
    {
      id: 'tbr',
      bg: 'var(--rw-bg)',
      dark: false,
      render: () => (
        <TbrClearanceSlide
          tbrYears={tbrYears}
          toRead={summary.to_read}
          onOpenShare={onOpenShare}
          onExitToReport={onExitToReport}
        />
      ),
    },
  ]

  const current = slides[step]
  const isLast = step === slides.length - 1

  const toggleMute = () => {
    const nextMuted = !muted
    setMuted(nextMuted)
    setAudioMuted(nextMuted)
  }

  const handleExportCurrentSlide = async () => {
    if (!captureRef.current || exporting) return
    setExporting(true)
    try {
      await document.fonts?.ready
      // Wait one frame so BrandLogo renders visibly in top-right corner
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const dataUrl = await toPng(captureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: current.bg,
      })
      const fileName = `reading-wrapped-${current.id}.png`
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
      // Fallback: open share modal if direct capture fails
      onOpenShare?.()
    } finally {
      setExporting(false)
    }
  }

  // Stop background music when leaving StoryDeck
  useEffect(() => {
    return () => stopMusic()
  }, [])

  // Background music + timed SFX per slide
  useEffect(() => {
    const id = current.id
    const timers = []
    const at = (ms, fn) => timers.push(setTimeout(fn, ms))

    if (id === 'intro') {
      playMusic('intro', { volume: 0.42 })
      at(120, () => playSfx('objectfall', { volume: 0.72 }))
      at(820, () => playSfx('typewriter', { volume: 0.55, durationMs: 1100 }))
    } else if (id === 'shelf') {
      playMusic('intro', { volume: 0.42 })
      at(920, () => playSfx('objectfall', { volume: 0.65 }))
      at(1080, () => playSfx('objectfall', { volume: 0.65 }))
      at(1950, () => playSfx('typewriter', { volume: 0.5, durationMs: 750 }))
      at(2650, () => playSfx('counter', { volume: 0.55, durationMs: 1750 }))
      at(5400, () => playSfx('counter', { volume: 0.55, durationMs: 1650 }))
      at(7500, () => playSfx('counter', { volume: 0.55, durationMs: 1150 }))
    } else if (id === 'range') {
      playMusic('intro', { volume: 0.42 })
      at(520, () => playSfx('objectfall', { volume: 0.68 }))
      at(880, () => playSfx('objectfall', { volume: 0.68 }))
      at(1220, () => playSfx('objectfall', { volume: 0.68 }))
      at(1650, () => playSfx('typewriter', { volume: 0.5, durationMs: 750 }))
      at(2550, () => playSfx('typewriter', { volume: 0.5, durationMs: 750 }))
      at(4300, () => playSfx('typewriter', { volume: 0.5, durationMs: 750 }))
      at(6100, () => playSfx('counter', { volume: 0.55, durationMs: 1450 }))
    } else if (id === 'fingerprint') {
      playMusic('intro', { volume: 0.42 })
      playSfx('pageflip', { volume: 0.6 })
    } else if (id === 'guess-genre') {
      playMusic('guessgenre', { volume: 0.44 })
      at(180, () => playSfx('typewriter', { volume: 0.5, durationMs: 900 }))
      at(1180, () => playSfx('objectfall', { volume: 0.6 }))
      at(1420, () => playSfx('objectfall', { volume: 0.6 }))
      at(1660, () => playSfx('objectfall', { volume: 0.6 }))
    } else if (id === 'persona') {
      playMusic('booksread', { volume: 0.42 })
      at(150, () => playSfx('typewriter', { volume: 0.5, durationMs: 950 }))
      at(1500, () => playSfx('slotmachine', { volume: 0.7 }))
      at(4600, () => playSfx('objectfall', { volume: 0.68 }))
    } else if (id === 'hof') {
      at(120, () => playSfx('objectfall', { volume: 0.68 }))
      at(480, () => playSfx('objectfall', { volume: 0.68 }))
      at(840, () => playSfx('objectfall', { volume: 0.68 }))
      at(1520, () => playSfx('typewriter', { volume: 0.5, durationMs: 650 }))
    } else if (id === 'hottake') {
      playMusic('intro', { volume: 0.42 })
      at(150, () => playSfx('typewriter', { volume: 0.5, durationMs: 1200 }))
      at(3800, () => playSfx('objectfall', { volume: 0.72 }))
      at(5100, () => playSfx('objectfall', { volume: 0.72 }))
      at(6300, () => playSfx('punch', { volume: 0.85 }))
    } else if (id === 'tbr') {
      playMusic('intro', { volume: 0.42 })
      at(120, () => playSfx('stackfalling', { volume: 0.78 }))
      at(1750, () => playSfx('counter', { volume: 0.55, durationMs: 1100 }))
    }

    return () => {
      timers.forEach(clearTimeout)
    }
  }, [current.id])

  const next = () => {
    if (isLast) onExitToReport()
    else setStep((s) => s + 1)
  }
  const prev = () => setStep((s) => Math.max(0, s - 1))

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (e.key === 'ArrowRight' || (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A')) {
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

  const handleStageClick = (e) => {
    unlockAudio()
    // Don't hijack clicks on buttons or links inside a slide
    if (e.target.closest('button, a')) return
    const midpoint = window.innerWidth / 2
    if (e.clientX >= midpoint) next()
    else prev()
  }

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto transition-colors duration-300 cursor-pointer select-none"
      style={{ backgroundColor: current.bg }}
      onClick={handleStageClick}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches?.[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return
        const dx = (e.changedTouches?.[0]?.clientX ?? 0) - touchStartXRef.current
        touchStartXRef.current = null
        if (Math.abs(dx) < 50) return
        if (dx < 0) next()
        else prev()
      }}
    >
      {/* Top progress bars */}
      <div className="max-w-md w-full mx-auto shrink-0">
        <div className="flex gap-1.5 mb-3">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Slide ${i + 1}`}
              className="h-1.5 flex-1 rounded-full overflow-hidden cursor-pointer"
              style={{ backgroundColor: current.dark ? 'rgba(255,255,255,0.28)' : 'rgba(26,17,48,0.14)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: i <= step ? '100%' : '0%',
                  backgroundColor: current.dark ? 'var(--rw-sun)' : 'var(--rw-primary)',
                }}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span
            className="font-display font-bold text-xs"
            style={{ color: current.dark ? 'rgba(255,255,255,0.85)' : 'var(--rw-ink-muted)' }}
          >
            {step + 1} / {slides.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCurrentSlide}
              disabled={exporting}
              aria-label="Save this slide as PNG"
              title="Share / save this slide as PNG"
              className="inline-flex items-center justify-center w-7 h-7 rounded-full cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: current.dark ? 'rgba(255,255,255,0.18)' : 'rgba(26,17,48,0.08)',
                color: current.dark ? '#fff' : 'var(--rw-ink)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center justify-center w-7 h-7 rounded-full cursor-pointer"
              style={{
                backgroundColor: current.dark ? 'rgba(255,255,255,0.18)' : 'rgba(26,17,48,0.08)',
                color: current.dark ? '#fff' : 'var(--rw-ink)',
              }}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onExitToReport}
              className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
              style={{ color: current.dark ? '#fff' : 'var(--rw-ink)' }}
            >
              Skip to report
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Center slide frame (also used as PNG export target with BrandLogo top-right) */}
      <div
        ref={captureRef}
        key={current.id}
        className="relative flex-1 min-h-0 flex items-center justify-center max-w-md w-full mx-auto px-3 py-4 animate-pop-in"
        style={{ backgroundColor: current.bg }}
      >
        {exporting && (
          <div className="absolute top-3 right-3 z-50">
            <BrandLogo compact transparent light={current.dark} />
          </div>
        )}
        {current.render()}
      </div>

      {/* Subtle tap hint (no Back / Next buttons) */}
      <div className="max-w-md w-full mx-auto text-center pt-1 shrink-0">
        <span
          className="text-[11px] font-semibold tracking-wide"
          style={{ color: current.dark ? 'rgba(255,255,255,0.68)' : 'var(--rw-ink-muted)' }}
        >
          Tap left to go back · Tap right to continue
        </span>
      </div>
    </div>
  )
}
