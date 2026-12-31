import logoImg from '../design/assets/logo.png'

/**
 * Official Reading Wrapped logo using src/design/assets/logo.png.
 * - `transparent`: renders just the book icon + text (no purple badge box).
 * - `light`: white text for purple/pink/dark backgrounds; purple (#7b2fff) on cream/light.
 */
export function BrandLogo({
  compact = false,
  transparent = false,
  light = false,
  horizontal = false,
  className = '',
}) {
  if (horizontal) {
    return (
      <div className={`inline-flex items-center gap-2 select-none ${className}`}>
        <img
          src={logoImg}
          alt="Reading Wrapped logo"
          className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} object-contain shrink-0`}
        />
        <span
          className={`font-display font-bold leading-none tracking-tight ${
            compact ? 'text-base' : 'text-lg'
          }`}
          style={{ color: light ? '#fff6ea' : '#7b2fff' }}
        >
          Reading Wrapped
        </span>
      </div>
    )
  }

  return (
    <div
      className={`inline-flex flex-col items-center justify-center select-none ${
        transparent ? 'p-1' : compact ? 'rounded-2xl px-2.5 py-2 shadow-md' : 'rounded-2xl px-3.5 py-2.5 shadow-md'
      } ${className}`}
      style={transparent ? undefined : { backgroundColor: '#7b2fff' }}
    >
      <img
        src={logoImg}
        alt="Reading Wrapped logo"
        className={`${compact ? 'w-11 h-11' : 'w-14 h-14'} object-contain`}
      />
      <span
        className={`font-display font-bold leading-none tracking-tight mt-0.5 ${
          compact ? 'text-[10px]' : 'text-xs'
        }`}
        style={{ color: transparent && !light ? '#7b2fff' : '#fff6ea' }}
      >
        Reading Wrapped
      </span>
    </div>
  )
}
