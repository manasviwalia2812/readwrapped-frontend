/**
 * Curated literary color palettes for all 13 ReadWrapped personas.
 * Designed for crisp readability on deep archival ink (#0e0d0b).
 */
export const PERSONA_THEMES = {
  rose: {
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.35)',
    glow: 'rgba(244, 63, 94, 0.24)',
    cardGradient: 'linear-gradient(155deg, #2a1219 0%, #190d11 55%, #0e0d0b 100%)',
    textOnAccent: '#1c070c',
  },
  amber: {
    accent: '#f5b856',
    accentSoft: 'rgba(245, 184, 86, 0.16)',
    border: 'rgba(245, 184, 86, 0.36)',
    glow: 'rgba(217, 119, 6, 0.24)',
    cardGradient: 'linear-gradient(155deg, #2b1e0f 0%, #19130b 55%, #0e0d0b 100%)',
    textOnAccent: '#1b1104',
  },
  emerald: {
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.15)',
    border: 'rgba(52, 211, 153, 0.35)',
    glow: 'rgba(16, 185, 129, 0.22)',
    cardGradient: 'linear-gradient(155deg, #0d261d 0%, #0b1813 55%, #0e0d0b 100%)',
    textOnAccent: '#052016',
  },
  teal: {
    accent: '#2dd4bf',
    accentSoft: 'rgba(45, 212, 191, 0.15)',
    border: 'rgba(45, 212, 191, 0.35)',
    glow: 'rgba(20, 184, 166, 0.22)',
    cardGradient: 'linear-gradient(155deg, #0d2524 0%, #0b1616 55%, #0e0d0b 100%)',
    textOnAccent: '#051f1d',
  },
  indigo: {
    accent: '#818cf8',
    accentSoft: 'rgba(129, 140, 248, 0.16)',
    border: 'rgba(129, 140, 248, 0.36)',
    glow: 'rgba(99, 102, 241, 0.24)',
    cardGradient: 'linear-gradient(155deg, #171834 0%, #111121 55%, #0e0d0b 100%)',
    textOnAccent: '#0d0e26',
  },
  slate: {
    accent: '#cbd5e1',
    accentSoft: 'rgba(203, 213, 225, 0.13)',
    border: 'rgba(203, 213, 225, 0.32)',
    glow: 'rgba(148, 163, 184, 0.2)',
    cardGradient: 'linear-gradient(155deg, #1e2228 0%, #14161a 55%, #0e0d0b 100%)',
    textOnAccent: '#0f172a',
  },
  coral: {
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    border: 'rgba(251, 146, 60, 0.36)',
    glow: 'rgba(249, 115, 22, 0.24)',
    cardGradient: 'linear-gradient(155deg, #2d180e 0%, #1a100c 55%, #0e0d0b 100%)',
    textOnAccent: '#1f0c03',
  },
  plum: {
    accent: '#e879f9',
    accentSoft: 'rgba(232, 121, 249, 0.15)',
    border: 'rgba(232, 121, 249, 0.34)',
    glow: 'rgba(192, 38, 211, 0.22)',
    cardGradient: 'linear-gradient(155deg, #29132b 0%, #180e1a 55%, #0e0d0b 100%)',
    textOnAccent: '#1d0720',
  },
  violet: {
    accent: '#a78bfa',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    border: 'rgba(167, 139, 250, 0.36)',
    glow: 'rgba(139, 92, 246, 0.24)',
    cardGradient: 'linear-gradient(155deg, #1e1532 0%, #130f1e 55%, #0e0d0b 100%)',
    textOnAccent: '#140928',
  },
  orange: {
    accent: '#fdba74',
    accentSoft: 'rgba(253, 186, 116, 0.15)',
    border: 'rgba(253, 186, 116, 0.35)',
    glow: 'rgba(234, 88, 12, 0.22)',
    cardGradient: 'linear-gradient(155deg, #2b1a0e 0%, #19110c 55%, #0e0d0b 100%)',
    textOnAccent: '#1f1003',
  },
  cobalt: {
    accent: '#60a5fa',
    accentSoft: 'rgba(96, 165, 250, 0.16)',
    border: 'rgba(96, 165, 250, 0.35)',
    glow: 'rgba(59, 130, 246, 0.24)',
    cardGradient: 'linear-gradient(155deg, #101e33 0%, #0d141f 55%, #0e0d0b 100%)',
    textOnAccent: '#061529',
  },
  gold: {
    accent: '#fde047',
    accentSoft: 'rgba(253, 224, 71, 0.14)',
    border: 'rgba(253, 224, 71, 0.34)',
    glow: 'rgba(202, 138, 4, 0.22)',
    cardGradient: 'linear-gradient(155deg, #29230d 0%, #18150b 55%, #0e0d0b 100%)',
    textOnAccent: '#1b1603',
  },
  forest: {
    accent: '#86efac',
    accentSoft: 'rgba(134, 239, 172, 0.15)',
    border: 'rgba(134, 239, 172, 0.34)',
    glow: 'rgba(34, 197, 94, 0.2)',
    cardGradient: 'linear-gradient(155deg, #122417 0%, #0e1610 55%, #0e0d0b 100%)',
    textOnAccent: '#071d0e',
  },
}

export function getTheme(paletteKey) {
  return PERSONA_THEMES[paletteKey] ?? PERSONA_THEMES.amber
}
