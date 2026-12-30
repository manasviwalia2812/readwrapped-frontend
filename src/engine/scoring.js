/**
 * Converts aggregate Features into eight 0-100 axis scores.
 * Every formula is closed-form, deterministic, and documented verbatim.
 *
 * Axes without sufficient underlying data return `null` (displayed as
 * "Not enough data" in the UI) instead of misleadingly returning 0.
 */

import { getCurrentYear } from './referenceData.js'
import { POPULAR_BOOKS_META } from './popularBooks.js'

const clip = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
const round1 = (x) => (x === null ? null : Math.round(x * 10) / 10)

export function formatYear(year) {
  if (!Number.isFinite(year)) return '—'
  const rounded = Math.round(year)
  return rounded < 0 ? `${Math.abs(rounded)} BCE` : `${rounded}`
}

export function scoreClassicsAffinity(f, currentYear = getCurrentYear()) {
  if (f.n_dated_years === 0) return null
  const age = Math.max(0, currentYear - f.avg_original_year)
  // Exponential saturation curve: 0 yrs -> 0, ~50 yrs -> ~57, ~150 yrs -> ~92
  const ageComponent = clip(100 * (1 - Math.exp(-age / 60)))
  const pre1970Component = clip(f.pct_pre_1970)
  const shelfComponent = clip(
    (f.classics_shelf_hits / Math.max(f.n_read, 1)) * 100 * 3,
  )
  return clip(
    0.45 * ageComponent + 0.35 * pre1970Component + 0.2 * shelfComponent,
  )
}

export function scoreZeitgeist(f) {
  if (f.n_read === 0) return null
  return clip(f.pct_zeitgeist * 1.35)
}

export function scoreGenreEntropy(f) {
  if (f.n_distinct_shelves === 0 || f.total_shelf_tags < 3) return null
  if (f.n_distinct_shelves === 1) return 0
  const maxEntropy = Math.log2(f.n_distinct_shelves)
  if (maxEntropy === 0) return 0
  return clip((f.genre_entropy / maxEntropy) * 100)
}

export function scoreCompletion(f) {
  if (f.completion_denom === 0) return null
  return clip(f.completion_rate)
}

export function scorePageStamina(f) {
  if (f.n_paged_books === 0) return null
  if (f.avg_pages <= 100) return 0
  // Exponential saturation curve: 150pp -> ~18, 400pp -> ~70, 800pp -> ~94
  return clip(100 * (1 - Math.exp(-(f.avg_pages - 100) / 250)))
}

export function scoreCriticIndex(f) {
  if (f.n_rated === 0) return null
  const avgComponent = clip(((5 - f.avg_rating_given) / 4) * 100)
  const fiveStarComponent = clip(100 - f.pct_five_star)
  return clip(0.6 * avgComponent + 0.4 * fiveStarComponent)
}

export function scoreComfortReader(f) {
  if (f.n_read === 0) return null
  return clip(f.reread_rate * 4)
}

export function scoreTbrSpontaneity(f) {
  if (f.n_dated_pairs === 0) return null
  // Exponential decay curve: 0 days -> 100, 180 days -> ~37, 365 days -> ~13
  return clip(100 * Math.exp(-f.avg_tbr_days / 180))
}

export function computeAxisScores(f, currentYear = getCurrentYear()) {
  const scores = {
    classics_affinity: round1(scoreClassicsAffinity(f, currentYear)),
    zeitgeist: round1(scoreZeitgeist(f)),
    genre_entropy_score: round1(scoreGenreEntropy(f)),
    completion: round1(scoreCompletion(f)),
    page_stamina: round1(scorePageStamina(f)),
    critic_index: round1(scoreCriticIndex(f)),
    comfort_reader: round1(scoreComfortReader(f)),
    tbr_spontaneity: round1(scoreTbrSpontaneity(f)),
  }

  const scoreMeta = [
    {
      key: 'classics_affinity',
      label: 'Classics Affinity',
      shortLabel: 'Classics',
      lowLabel: 'Contemporary',
      highLabel: 'Timeless Canon',
      value: scores.classics_affinity,
      available: scores.classics_affinity !== null,
      formula:
        '0.45 × 100(1 − e^(−age/60)) + 0.35 × % pre-1970 + 0.20 × classics shelf score',
      detail:
        f.n_dated_years > 0
          ? `Avg original pub year: ${formatYear(f.avg_original_year)} · ${Math.round(f.pct_pre_1970)}% pre-1970 (${f.n_dated_years} of ${f.n_read} reads have original years)`
          : 'No original publication years found in your CSV.',
    },
    {
      key: 'zeitgeist',
      label: 'Zeitgeist',
      shortLabel: 'Zeitgeist',
      lowLabel: 'Off-Grid',
      highLabel: 'BookTok Viral',
      value: scores.zeitgeist,
      available: scores.zeitgeist !== null,
      formula: `min(100, ((id_or_title_hits × 1.0 + author_only_hits × 0.5) / n_read × 100) × 1.35) — vs ${POPULAR_BOOKS_META.count.toLocaleString()} popular Goodreads books (${POPULAR_BOOKS_META.minYear}–${POPULAR_BOOKS_META.maxYear})`,
      detail:
        f.n_read > 0
          ? `${f.zeitgeist_title_hits} popular ${f.zeitgeist_title_hits === 1 ? 'title' : 'titles'} + ${f.zeitgeist_author_only_hits} author-only (${f.zeitgeist_effective_hits} weighted pts / ${f.n_read} reads)`
          : 'No read books found.',
    },
    {
      key: 'genre_entropy_score',
      label: f.genre_source === 'openlibrary' ? 'Genre Variety' : 'Genre / Shelf Variety',
      shortLabel: 'Variety',
      lowLabel: 'Specialist',
      highLabel: 'Explorer',
      value: scores.genre_entropy_score,
      available: scores.genre_entropy_score !== null,
      formula: '(−Σ pᵢ log₂ pᵢ) / log₂(distinct genres) × 100',
      detail:
        scores.genre_entropy_score !== null
          ? f.genre_source === 'openlibrary'
            ? `Spread across ${f.n_distinct_shelves} Open Library genres (${f.n_openlibrary_genres} of ${f.n_read} reads matched)`
            : f.genre_source === 'mixed'
              ? `${f.n_distinct_shelves} categories · ${f.n_openlibrary_genres} via Open Library, ${f.n_shelf_fallback_books} via Goodreads shelves`
              : `Spread across ${f.n_distinct_shelves} custom Goodreads ${f.n_distinct_shelves === 1 ? 'shelf' : 'shelves'} (${f.total_shelf_tags} tags)`
          : 'Needs at least 3 genre/shelf tags on read books (enable Open Library or add custom shelves in Goodreads).',
    },
    {
      key: 'completion',
      label: 'Completion',
      shortLabel: 'Completion',
      lowLabel: 'TBR Collector',
      highLabel: 'Finisher',
      value: scores.completion,
      available: scores.completion !== null,
      formula: 'read / (read + to-read + on-hold) × 100',
      detail:
        f.completion_denom > 0
          ? `${f.n_read} read out of ${f.completion_denom} shelved (${f.n_to_read} still on TBR)`
          : 'No shelved books found.',
    },
    {
      key: 'page_stamina',
      label: 'Page Stamina',
      shortLabel: 'Stamina',
      lowLabel: 'Crisp Reads',
      highLabel: 'Doorstoppers',
      value: scores.page_stamina,
      available: scores.page_stamina !== null,
      formula: '100 × (1 − e^(−(avg_pages − 100) / 250))',
      detail:
        f.n_paged_books > 0
          ? `Avg ${Math.round(f.avg_pages)} pages · median ${Math.round(f.median_pages)} pages (${f.n_paged_books} of ${f.n_read} reads)`
          : 'No page count data found in your CSV.',
    },
    {
      key: 'critic_index',
      label: 'Critic Index',
      shortLabel: 'Critic',
      lowLabel: '5-Star Giver',
      highLabel: 'Tough Judge',
      value: scores.critic_index,
      available: scores.critic_index !== null,
      formula: '0.60 × ((5 − avg_rating)/4 × 100) + 0.40 × (100 − % 5-stars)',
      detail:
        f.n_rated > 0
          ? `Avg ${f.avg_rating_given.toFixed(2)}★ across ${f.n_rated} of ${f.n_read} reads (${Math.round(f.pct_five_star)}% five-star)`
          : 'No star ratings recorded yet.',
    },
    {
      key: 'comfort_reader',
      label: 'Comfort Reader',
      shortLabel: 'Rereads',
      lowLabel: 'Always New',
      highLabel: 'Old Favorites',
      value: scores.comfort_reader,
      available: scores.comfort_reader !== null,
      formula: 'min(100, (% of books with Read Count > 1) × 4)',
      detail:
        f.n_read > 0
          ? `${f.n_rereads} ${f.n_rereads === 1 ? 'book' : 'books'} reread (${f.reread_rate.toFixed(1)}% of library)`
          : 'No read books found.',
    },
    {
      key: 'tbr_spontaneity',
      label: 'TBR Spontaneity',
      shortLabel: 'Spontaneity',
      lowLabel: 'Slow Burn',
      highLabel: 'Instant Read',
      value: scores.tbr_spontaneity,
      available: scores.tbr_spontaneity !== null,
      formula: '100 × e^(−avg_days_on_tbr / 180)',
      detail:
        f.n_dated_pairs > 0
          ? `Avg ${Math.round(f.avg_tbr_days)} days from added to read (${f.n_dated_pairs} of ${f.n_read} dated pairs)`
          : 'No Date Added / Date Read pairs found.',
    },
  ]

  return { scores, scoreMeta }
}
