import logoImg from '../design/assets/logo.png'

/**
 * Official Reading Wrapped logo badge (#7b2fff) using src/design/assets/logo.png.
 * Stamped in the top-right corner of exported/shared cards.
 */
export function BrandLogo({ compact = false, className = '' }) {
  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-2xl shadow-md select-none ${
        compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
      } ${className}`}
      style={{ backgroundColor: '#7b2fff' }}
    >
      <img
        src={logoImg}
        alt="Reading Wrapped logo"
        className={`${compact ? 'w-11 h-11' : 'w-14 h-14'} object-contain`}
      />
      <span
        className={`font-display font-bold text-[#fff6ea] leading-none tracking-tight mt-0.5 ${
          compact ? 'text-[10px]' : 'text-xs'
        }`}
      >
        Reading Wrapped
      </span>
    </div>
  )
}
