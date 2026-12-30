/**
 * Loads and indexes src/data/popular_books.csv (Goodreads popular books by year).
 * Matching priority:
 *   1. Exact `goodreads_id` match against the user's `Book Id` (1.0 full weight)
 *   2. Normalized `title` match with `(Series, #N)` suffix stripped (1.0 full weight)
 *   3. Normalized `author` match (0.5 half weight fallback)
 */

import Papa from 'papaparse'
import popularBooksCsv from '../data/popular_books.csv?raw'
import { normalizeText } from './referenceData.js'

function stripSeriesSuffix(title) {
  return String(title || '').split(' (')[0].trim()
}

function parseNumber(raw) {
  const num = Number(String(raw ?? '').trim())
  return Number.isFinite(num) ? num : 0
}

function isBetterEntry(candidate, existing) {
  if (!existing) return true
  if (candidate.ratingsCount !== existing.ratingsCount) {
    return candidate.ratingsCount > existing.ratingsCount
  }
  if (candidate.rank && existing.rank) {
    return candidate.rank < existing.rank
  }
  return candidate.year > existing.year
}

function buildIndex(csvText) {
  const parsed = Papa.parse(String(csvText || '').replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
  })

  const byId = new Map()
  const byTitle = new Map()
  const authors = new Set()
  let minYear = Infinity
  let maxYear = -Infinity
  let count = 0

  for (const row of parsed.data ?? []) {
    const title = String(row.title ?? '').trim()
    if (!title) continue

    const entry = {
      goodreadsId: String(row.goodreads_id ?? '').trim(),
      title,
      author: String(row.author ?? '').trim(),
      authorId: String(row.author_id ?? '').trim(),
      year: parseNumber(row.year),
      rank: parseNumber(row.rank),
      avgRating: parseNumber(row.avg_rating),
      ratingsCount: parseNumber(row.ratings_count),
      addedCount: parseNumber(row.added_count),
    }

    count += 1
    if (entry.year > 0) {
      if (entry.year < minYear) minYear = entry.year
      if (entry.year > maxYear) maxYear = entry.year
    }

    if (entry.goodreadsId) {
      byId.set(entry.goodreadsId, entry)
    }

    const titleKey = normalizeText(stripSeriesSuffix(title))
    if (titleKey && isBetterEntry(entry, byTitle.get(titleKey))) {
      byTitle.set(titleKey, entry)
    }

    const authorKey = normalizeText(entry.author)
    if (authorKey) {
      authors.add(authorKey)
    }
  }

  return {
    byId,
    byTitle,
    authors,
    meta: {
      count,
      minYear: Number.isFinite(minYear) ? minYear : 0,
      maxYear: Number.isFinite(maxYear) ? maxYear : 0,
    },
  }
}

const INDEX = buildIndex(popularBooksCsv)

export const POPULAR_BOOKS_META = INDEX.meta
export const POPULAR_BY_ID = INDEX.byId
export const POPULAR_BY_TITLE = INDEX.byTitle
export const POPULAR_AUTHORS = INDEX.authors

/**
 * Matches a parsed Book against the Goodreads popular books dataset.
 * Returns { matchType, weight, entry }.
 */
export function matchPopularBook(book) {
  const id = String(book?.goodreadsId ?? '').trim()
  if (id && POPULAR_BY_ID.has(id)) {
    return { matchType: 'id', weight: 1.0, entry: POPULAR_BY_ID.get(id) }
  }

  const titleKey = normalizeText(stripSeriesSuffix(book?.title))
  if (titleKey && POPULAR_BY_TITLE.has(titleKey)) {
    return { matchType: 'title', weight: 1.0, entry: POPULAR_BY_TITLE.get(titleKey) }
  }

  const authorKey = normalizeText(book?.author)
  if (authorKey && POPULAR_AUTHORS.has(authorKey)) {
    return { matchType: 'author', weight: 0.5, entry: null }
  }

  return { matchType: null, weight: 0, entry: null }
}
