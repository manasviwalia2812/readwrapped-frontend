/**
 * Threshold-based persona assignment with sample-size guards and normalized
 * "strongest match wins" ranking (0-100 excess margin over each rule's cutoff).
 * Curated rule order is used solely as a deterministic tie-breaker.
 */

import { formatYear } from './scoring.js'

const hasScore = (v) => v !== null && Number.isFinite(v)
const clip = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))

/**
 * Normalizes how strongly a value clears its rule threshold into 0-100.
 * e.g. excess(85, 70, 100) = 50 (halfway from threshold to ceiling).
 */
const excessAbove = (value, threshold, ceiling = 100) =>
  clip(((value - threshold) / Math.max(1, ceiling - threshold)) * 100)

const excessBelow = (value, threshold, floor = 0) =>
  clip(((threshold - value) / Math.max(1, threshold - floor)) * 100)

export const PERSONA_RULES = [
  {
    id: 'booktoker',
    name: 'The BookToker',
    tagline: 'Your shelf reads like the FYP.',
    palette: 'rose',
    badge: 'TRENDSETTER',
    condition: (a, f) =>
      hasScore(a.zeitgeist) &&
      hasScore(a.completion) &&
      a.zeitgeist >= 55 &&
      a.completion >= 60 &&
      f.n_read >= 5,
    strength: (a) =>
      0.7 * excessAbove(a.zeitgeist, 55, 100) +
      0.3 * excessAbove(a.completion, 60, 100),
    reason: (a, f) => {
      const breakdown =
        f.zeitgeist_author_only_hits > 0
          ? `${f.zeitgeist_title_hits} viral ${f.zeitgeist_title_hits === 1 ? 'title' : 'titles'} + ${f.zeitgeist_author_only_hits} author-only (half-weight)`
          : `${f.zeitgeist_title_hits} certified viral-era ${f.zeitgeist_title_hits === 1 ? 'hit' : 'hits'}`
      return `${breakdown} across ${f.n_read} reads, with ${Math.round(a.completion)}% completion.`
    },
  },
  {
    id: 'classicist',
    name: 'The Classicist',
    tagline: "You'd rather argue with a dead author than trend with a live one.",
    palette: 'amber',
    badge: 'ARCHIVIST',
    condition: (a, f) =>
      hasScore(a.classics_affinity) &&
      a.classics_affinity >= 65 &&
      (!hasScore(a.genre_entropy_score) || a.genre_entropy_score <= 60) &&
      f.n_dated_years >= 5,
    strength: (a) => excessAbove(a.classics_affinity, 65, 100),
    reason: (_a, f) =>
      `Your average book was originally published around ${formatYear(f.avg_original_year)}, and ${Math.round(f.pct_pre_1970)}% of your ${f.n_dated_years} dated reads predate 1970.`,
  },
  {
    id: 'tome-slayer',
    name: 'The Tome Slayer',
    tagline: 'Page counts are a suggestion you routinely ignore.',
    palette: 'emerald',
    badge: 'ENDURANCE',
    condition: (a, f) =>
      hasScore(a.page_stamina) && a.page_stamina >= 75 && f.n_paged_books >= 5,
    strength: (a) => excessAbove(a.page_stamina, 75, 100),
    reason: (_a, f) =>
      `You average ${Math.round(f.avg_pages)} pages per book across ${f.total_pages.toLocaleString()} total pages read (${f.n_paged_books} of ${f.n_read} reads have page counts).`,
  },
  {
    id: 'genre-explorer',
    name: 'The Genre Explorer',
    tagline: 'Loyalty is for other readers.',
    palette: 'teal',
    badge: 'POLYGLOT',
    condition: (a, f) =>
      hasScore(a.genre_entropy_score) &&
      a.genre_entropy_score >= 75 &&
      f.n_distinct_shelves >= 4 &&
      f.total_shelf_tags >= 10,
    strength: (a) => excessAbove(a.genre_entropy_score, 75, 100),
    reason: (_a, f) =>
      f.genre_source === 'openlibrary'
        ? `Your reading spans ${f.n_distinct_shelves} Open Library genres evenly with no single category dominating.`
        : `Your reading spans ${f.n_distinct_shelves} distinct tags with no single category dominating your diet.`,
  },
  {
    id: 'genre-loyalist',
    name: 'The Genre Loyalist',
    tagline: "You found your lane and you're staying in it.",
    palette: 'indigo',
    badge: 'DEVOTEE',
    condition: (a, f) =>
      hasScore(a.genre_entropy_score) &&
      a.genre_entropy_score <= 25 &&
      f.n_distinct_shelves >= 1 &&
      f.total_shelf_tags >= 5,
    strength: (a) => excessBelow(a.genre_entropy_score, 25, 0),
    reason: (_a, f) =>
      f.top_shelves.length > 0
        ? `Your library is tightly anchored around "${f.top_shelves[0][0]}" (${f.top_shelves[0][1]} tagged reads).`
        : 'You keep tightly within a focused set of genres.',
  },
  {
    id: 'harsh-critic',
    name: 'The Harsh Critic',
    tagline: 'Five stars is earned, not given.',
    palette: 'slate',
    badge: 'DISCERNING',
    condition: (a, f) =>
      hasScore(a.critic_index) && a.critic_index >= 70 && f.n_rated >= 5,
    strength: (a) => excessAbove(a.critic_index, 70, 100),
    reason: (_a, f) =>
      `You average ${f.avg_rating_given.toFixed(1)}/5 stars across ${f.n_rated} rated reads and only ${Math.round(f.pct_five_star)}% are perfect scores.`,
  },
  {
    id: 'cheerleader',
    name: 'The Cheerleader',
    tagline: "Every book is somebody's favorite, and you agree.",
    palette: 'coral',
    badge: 'OPTIMIST',
    condition: (a, f) =>
      hasScore(a.critic_index) && a.critic_index <= 25 && f.n_rated >= 5,
    strength: (a) => excessBelow(a.critic_index, 25, 0),
    reason: (_a, f) =>
      `You average ${f.avg_rating_given.toFixed(1)}/5 stars across ${f.n_rated} rated books — generosity is your love language.`,
  },
  {
    id: 'comfort-rereader',
    name: 'The Comfort Rereader',
    tagline: 'Why read something new when an old favorite is right there?',
    palette: 'plum',
    badge: 'NOSTALGIC',
    condition: (a, f) =>
      hasScore(a.comfort_reader) && a.comfort_reader >= 40 && f.n_read >= 5,
    strength: (a) => excessAbove(a.comfort_reader, 40, 100),
    reason: (_a, f) =>
      `${f.n_rereads} of your ${f.n_read} finished books have been read more than once.`,
  },
  {
    id: 'series-binger',
    name: 'The Series Binger',
    tagline: 'One book was never going to be enough.',
    palette: 'violet',
    badge: 'MARATHONER',
    condition: (_a, f) => f.series_rate >= 55 && f.n_read >= 5,
    strength: (_a, f) => excessAbove(f.series_rate, 55, 100),
    reason: (_a, f) =>
      `${Math.round(f.series_rate)}% of what you read (${f.n_series} of ${f.n_read} books) belongs to a numbered series.`,
  },
  {
    id: 'impulse-reader',
    name: 'The Impulse Reader',
    tagline: 'It goes on the shelf and gets read practically the same day.',
    palette: 'orange',
    badge: 'SPONTANEOUS',
    condition: (a, f) =>
      hasScore(a.tbr_spontaneity) &&
      a.tbr_spontaneity >= 70 &&
      f.n_dated_pairs >= 5,
    strength: (a) => excessAbove(a.tbr_spontaneity, 70, 100),
    reason: (_a, f) =>
      `You finish books an average of ${Math.round(f.avg_tbr_days)} days after adding them (${f.n_dated_pairs} dated reads).`,
  },
  {
    id: 'meticulous-planner',
    name: 'The Meticulous Planner',
    tagline: 'Your TBR is a long-term investment strategy.',
    palette: 'cobalt',
    badge: 'STRATEGIST',
    condition: (a, f) =>
      hasScore(a.tbr_spontaneity) &&
      a.tbr_spontaneity <= 25 &&
      f.n_dated_pairs >= 5,
    strength: (a) => excessBelow(a.tbr_spontaneity, 25, 0),
    reason: (_a, f) =>
      `Books marinate on your list for an average of ${Math.round(f.avg_tbr_days)} days before you pick them up (${f.n_dated_pairs} dated reads).`,
  },
  {
    id: 'completionist',
    name: 'The Completionist',
    tagline: "If it's on the list, it gets finished.",
    palette: 'gold',
    badge: 'FINISHER',
    condition: (a, f) =>
      hasScore(a.completion) && a.completion >= 90 && f.n_read >= 10,
    strength: (a) => excessAbove(a.completion, 90, 100),
    reason: (a, f) =>
      `You've completed ${Math.round(a.completion)}% of everything you've ever shelved (${f.n_read} of ${f.completion_denom}).`,
  },
]

export const DEFAULT_PERSONA = {
  id: 'balanced-reader',
  name: 'The Balanced Reader',
  tagline: 'No single axis dominates — which is its own kind of rare.',
  palette: 'forest',
  badge: 'HARMONIST',
  reason:
    'Your scores stay evenly spread across reading styles rather than spiking hard in one direction.',
}

export const ALL_PERSONAS = [
  ...PERSONA_RULES.map(({ id, name, tagline, palette, badge }) => ({
    id,
    name,
    tagline,
    palette,
    badge,
  })),
  {
    id: DEFAULT_PERSONA.id,
    name: DEFAULT_PERSONA.name,
    tagline: DEFAULT_PERSONA.tagline,
    palette: DEFAULT_PERSONA.palette,
    badge: DEFAULT_PERSONA.badge,
  },
]

function materialize(rule, scores, features) {
  return {
    id: rule.id,
    name: rule.name,
    tagline: rule.tagline,
    palette: rule.palette,
    badge: rule.badge,
    reason: rule.reason(scores, features),
    strength: Math.round(clip(rule.strength(scores, features)) * 10) / 10,
  }
}

function rankMatches(scores, features) {
  const matches = []
  PERSONA_RULES.forEach((rule, index) => {
    if (rule.condition(scores, features)) {
      matches.push({ persona: materialize(rule, scores, features), order: index })
    }
  })

  // Strongest normalized match wins; curated order breaks exact ties.
  matches.sort((a, b) => b.persona.strength - a.persona.strength || a.order - b.order)
  return matches.map((entry) => entry.persona)
}

export function assignPersona(scores, features) {
  const ranked = rankMatches(scores, features)
  return ranked[0] ?? { ...DEFAULT_PERSONA, strength: 0 }
}

/**
 * Returns up to n matching personas ranked by normalized strength (strongest first).
 */
export function assignTopPersonas(scores, features, n = 3) {
  const ranked = rankMatches(scores, features)
  if (ranked.length === 0) {
    return [{ ...DEFAULT_PERSONA, strength: 0 }]
  }
  return ranked.slice(0, n)
}
