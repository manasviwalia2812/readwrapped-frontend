/**
 * Top-level report orchestration + stateless URL-hash share encoding/decoding.
 */

import { parseBooksFromCsv } from './parser.js'
import { extractFeatures } from './features.js'
import { computeAxisScores } from './scoring.js'
import { ALL_PERSONAS, assignPersona, assignTopPersonas } from './personas.js'
import { buildInsights } from './insights.js'

export function buildReportFromBooks(
  books,
  { warnings = [], topNPersonas = 3, sourceName = 'Goodreads Export', enrichmentStats = null } = {},
) {
  const features = extractFeatures(books)
  const { scores, scoreMeta } = computeAxisScores(features)
  const primary = assignPersona(scores, features)
  const topPersonas = assignTopPersonas(scores, features, topNPersonas)

  return {
    summary: {
      books_read: features.n_read,
      total_shelved: features.n_shelved_total,
      to_read: features.n_to_read,
      currently_reading: features.n_currently_reading,
      total_pages_read: features.total_pages,
      avg_pages_per_book: Math.round(features.avg_pages * 10) / 10,
      median_pages: Math.round(features.median_pages),
      n_paged_books: features.n_paged_books,
      avg_rating_given: Math.round(features.avg_rating_given * 100) / 100,
      n_rated: features.n_rated,
      n_five_star: features.n_five_star,
      pct_five_star: Math.round(features.pct_five_star * 10) / 10,
      rating_distribution: features.rating_distribution,
      distinct_genres: features.n_distinct_shelves,
      top_genres: features.top_shelves,
      genre_source: features.genre_source,
      n_openlibrary_genres: features.n_openlibrary_genres,
      n_shelf_fallback_books: features.n_shelf_fallback_books,
      filtered_out_shelf_tags: features.filtered_out_shelf_tags,
      top_authors: features.top_authors,
      series_rate: Math.round(features.series_rate * 10) / 10,
      n_series: features.n_series,
      reread_rate: Math.round(features.reread_rate * 10) / 10,
      n_rereads: features.n_rereads,
      avg_tbr_days: Math.round(features.avg_tbr_days),
      n_dated_pairs: features.n_dated_pairs,
      n_dated_years: features.n_dated_years,
      avg_original_year: features.n_dated_years > 0 ? Math.round(features.avg_original_year) : null,
      pct_pre_1970: Math.round(features.pct_pre_1970 * 10) / 10,
      zeitgeist_hits: features.zeitgeist_hits,
      zeitgeist_title_hits: features.zeitgeist_title_hits,
      zeitgeist_author_only_hits: features.zeitgeist_author_only_hits,
      zeitgeist_effective_hits: features.zeitgeist_effective_hits,
      zeitgeist_examples: features.zeitgeist_examples,
      zeitgeist_title_examples: features.zeitgeist_title_examples,
      zeitgeist_author_examples: features.zeitgeist_author_examples,
    },
    highlights: {
      longest_book: features.longest_book,
      shortest_book: features.shortest_book,
      oldest_book: features.oldest_book,
      newest_book: features.newest_book,
      reread_examples: features.reread_examples,
      quickest_read: features.quickest_read,
      longest_wait: features.longest_wait,
      reading_span: features.reading_span,
    },
    scores,
    score_meta: scoreMeta,
    insights: buildInsights(books, features),
    primary_persona: primary,
    top_personas: topPersonas,
    warnings,
    enrichment_stats: enrichmentStats,
    source_name: sourceName,
    shared_view: false,
  }
}

export function buildReport(csvText, options = {}) {
  const { books, warnings } = parseBooksFromCsv(csvText)
  return buildReportFromBooks(books, { ...options, warnings })
}

/**
 * Encodes a compact, privacy-preserving summary into a URL-safe base64 string
 * (no book list, only persona + scores + headline stats).
 */
export function encodeSharePayload(report) {
  const compact = {
    v: 1,
    p: report.primary_persona.id,
    pr: report.primary_persona.reason,
    tp: report.top_personas.map((p) => [p.id, p.reason]),
    s: report.scores,
    sm: {
      br: report.summary.books_read,
      ts: report.summary.total_shelved,
      tr: report.summary.to_read,
      pg: report.summary.total_pages_read,
      ap: report.summary.avg_pages_per_book,
      ar: report.summary.avg_rating_given,
      nr: report.summary.n_rated,
      fs: report.summary.pct_five_star,
      rd: report.summary.rating_distribution,
      dg: report.summary.distinct_genres,
      tg: report.summary.top_genres.slice(0, 5),
      ta: report.summary.top_authors.slice(0, 5),
      sr: report.summary.series_rate,
      rr: report.summary.n_rereads,
      tb: report.summary.avg_tbr_days,
      oy: report.summary.avg_original_year,
      zh: report.summary.zeitgeist_hits,
    },
    hl: {
      lb: report.highlights.longest_book,
      ob: report.highlights.oldest_book,
      rs: report.highlights.reading_span,
    },
  }

  const json = JSON.stringify(compact)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeSharePayload(encoded) {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const compact = JSON.parse(new TextDecoder().decode(bytes))
    if (!compact || compact.v !== 1 || !compact.s || !compact.sm) return null

    const personaLookup = new Map(ALL_PERSONAS.map((p) => [p.id, p]))
    const primaryBase = personaLookup.get(compact.p) ?? ALL_PERSONAS[ALL_PERSONAS.length - 1]
    const primary = { ...primaryBase, reason: compact.pr || '', strength: 0 }

    const topPersonas = Array.isArray(compact.tp)
      ? compact.tp.map(([id, reason]) => {
          const base = personaLookup.get(id) ?? primaryBase
          return { ...base, reason: reason || '', strength: 0 }
        })
      : [primary]

    const axisLabels = [
      ['classics_affinity', 'Classics Affinity', 'Classics', 'Contemporary', 'Timeless Canon'],
      ['zeitgeist', 'Zeitgeist', 'Zeitgeist', 'Off-Grid', 'BookTok Viral'],
      ['genre_entropy_score', 'Shelf Entropy', 'Variety', 'Specialist', 'Explorer'],
      ['completion', 'Completion', 'Completion', 'TBR Collector', 'Finisher'],
      ['page_stamina', 'Page Stamina', 'Stamina', 'Crisp Reads', 'Doorstoppers'],
      ['critic_index', 'Critic Index', 'Critic', '5-Star Giver', 'Tough Judge'],
      ['comfort_reader', 'Comfort Reader', 'Rereads', 'Always New', 'Old Favorites'],
      ['tbr_spontaneity', 'TBR Spontaneity', 'Spontaneity', 'Slow Burn', 'Instant Read'],
    ]

    const scoreMeta = axisLabels.map(([key, label, shortLabel, lowLabel, highLabel]) => {
      const value = compact.s[key] ?? null
      return {
        key,
        label,
        shortLabel,
        lowLabel,
        highLabel,
        value,
        available: value !== null,
        formula: 'Calculated on the sender’s device before sharing.',
        detail: value !== null ? `Score: ${value}/100` : 'Insufficient data in shared library.',
      }
    })

    return {
      summary: {
        books_read: compact.sm.br ?? 0,
        total_shelved: compact.sm.ts ?? compact.sm.br ?? 0,
        to_read: compact.sm.tr ?? 0,
        currently_reading: 0,
        total_pages_read: compact.sm.pg ?? 0,
        avg_pages_per_book: compact.sm.ap ?? 0,
        median_pages: 0,
        avg_rating_given: compact.sm.ar ?? 0,
        n_rated: compact.sm.nr ?? 0,
        n_five_star: 0,
        pct_five_star: compact.sm.fs ?? 0,
        rating_distribution: compact.sm.rd ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        distinct_genres: compact.sm.dg ?? 0,
        top_genres: compact.sm.tg ?? [],
        filtered_out_shelf_tags: 0,
        top_authors: compact.sm.ta ?? [],
        series_rate: compact.sm.sr ?? 0,
        n_series: 0,
        reread_rate: 0,
        n_rereads: compact.sm.rr ?? 0,
        avg_tbr_days: compact.sm.tb ?? 0,
        n_dated_pairs: 0,
        avg_original_year: compact.sm.oy ?? null,
        pct_pre_1970: 0,
        zeitgeist_hits: compact.sm.zh ?? 0,
        zeitgeist_examples: [],
      },
      highlights: {
        longest_book: compact.hl?.lb ?? null,
        shortest_book: null,
        oldest_book: compact.hl?.ob ?? null,
        newest_book: null,
        reread_examples: [],
        quickest_read: null,
        longest_wait: null,
        reading_span: compact.hl?.rs ?? null,
      },
      scores: compact.s,
      score_meta: scoreMeta,
      primary_persona: primary,
      top_personas: topPersonas,
      warnings: [],
      source_name: 'Shared ReadWrapped',
      shared_view: true,
    }
  } catch {
    return null
  }
}
