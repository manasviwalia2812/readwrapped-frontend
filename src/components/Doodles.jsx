/**
 * Playful minimal geometric doodles (diamonds, curved arcs, sunburst badge)
 * used across the Reading Wrapped story & report cards.
 */
export function Diamond({ color = 'var(--rw-accent)', size = 18, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rotate-45 ${className}`}
      style={{ width: size, height: size, backgroundColor: color }}
    />
  )
}

export function Swoosh({ color = 'var(--rw-accent)', className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 38"
      fill="none"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M6 32C28 8 72 4 104 16"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function StarburstBadge({ children, className = '' }) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
        <path
          d="M60 4 L71 21 L91 12 L91 32 L112 33 L101 51 L117 65 L98 73 L106 93 L86 91 L82 111 L65 100 L50 115 L44 95 L24 102 L27 82 L7 76 L20 60 L7 43 L27 38 L24 18 L44 25 L52 6 Z"
          fill="var(--rw-sun)"
          stroke="var(--rw-ink)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight text-[var(--rw-ink)] font-display font-bold">
        {children}
      </div>
    </div>
  )
}

export function StandingBooksIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 320 260" fill="none" className={className} aria-hidden="true">
      {/* Pink book */}
      <g transform="rotate(-12 110 140)">
        <rect x="42" y="34" width="76" height="202" rx="14" fill="var(--rw-accent)" stroke="var(--rw-ink)" strokeWidth="7" />
        <path d="M52 44 L108 44 L108 70 L52 70 Z" fill="#fff6ea" stroke="var(--rw-ink)" strokeWidth="4" />
        <line x1="42" y1="92" x2="118" y2="92" stroke="var(--rw-ink)" strokeWidth="5" />
        <line x1="42" y1="200" x2="118" y2="200" stroke="var(--rw-ink)" strokeWidth="5" />
      </g>
      {/* Purple book */}
      <g transform="rotate(-1 160 135)">
        <rect x="118" y="28" width="74" height="206" rx="14" fill="var(--rw-primary)" stroke="var(--rw-ink)" strokeWidth="7" />
        <path d="M128 38 L182 38 L182 64 L128 64 Z" fill="#fff6ea" stroke="var(--rw-ink)" strokeWidth="4" />
        <line x1="118" y1="88" x2="192" y2="88" stroke="var(--rw-ink)" strokeWidth="5" />
        <line x1="118" y1="198" x2="192" y2="198" stroke="var(--rw-ink)" strokeWidth="5" />
      </g>
      {/* Yellow book */}
      <g transform="rotate(11 225 140)">
        <rect x="192" y="36" width="74" height="198" rx="14" fill="var(--rw-sun)" stroke="var(--rw-ink)" strokeWidth="7" />
        <path d="M202 46 L256 46 L256 72 L202 72 Z" fill="#fff6ea" stroke="var(--rw-ink)" strokeWidth="4" />
        <line x1="192" y1="96" x2="266" y2="96" stroke="var(--rw-ink)" strokeWidth="5" />
        <line x1="192" y1="196" x2="266" y2="196" stroke="var(--rw-ink)" strokeWidth="5" />
      </g>
    </svg>
  )
}

export function StackedBooksIllustration({ className = '', animated = false }) {
  const books = [
    { y: 18, fill: 'var(--rw-accent)', rot: -3, order: 4 },
    { y: 58, fill: 'var(--rw-primary)', rot: 2, order: 3 },
    { y: 98, fill: 'var(--rw-sun)', rot: -1.5, order: 2 },
    { y: 138, fill: '#fff6ea', rot: 2.5, order: 1 },
    { y: 178, fill: 'var(--rw-accent)', rot: -1, order: 0 },
  ]
  return (
    <svg viewBox="0 0 260 235" fill="none" className={`${className} overflow-visible`} aria-hidden="true">
      {books.map((b, i) => (
        <g
          key={i}
          className={animated ? 'animate-range-drop' : undefined}
          style={
            animated
              ? { '--card-rot': `${b.rot}deg`, animationDelay: `${120 + b.order * 260}ms` }
              : { transform: `rotate(${b.rot}deg)`, transformOrigin: `130px ${b.y + 20}px` }
          }
        >
          <rect
            x="38"
            y={b.y}
            width="184"
            height="42"
            rx="12"
            fill={b.fill}
            stroke="var(--rw-ink)"
            strokeWidth="6"
          />
          <rect
            x="162"
            y={b.y + 8}
            width="50"
            height="26"
            rx="5"
            fill="#ffffff"
            stroke="var(--rw-ink)"
            strokeWidth="4"
          />
          <line x1="60" y1={b.y + 12} x2="60" y2={b.y + 30} stroke="var(--rw-ink)" strokeWidth="4" />
          <line x1="72" y1={b.y + 12} x2="72" y2={b.y + 30} stroke="var(--rw-ink)" strokeWidth="4" />
        </g>
      ))}
    </svg>
  )
}
