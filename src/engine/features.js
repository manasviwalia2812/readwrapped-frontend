/**
 * Turns parsed Book records into aggregate numeric features + rich Wrapped highlights.
 * Pure, auditable arithmetic.
 */

import {
  CLASSICS_SHELF_HINTS,
  isFilteredShelf,
  mapSubjectsToGenres,
} from './referenceData.js'
import { matchPopularBook } from './popularBooks.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24

export function stripSeriesSuffix(title) {
  const base = String(title || '').split(' (')[0]
  return base.trim()
}

function mean(values) {
  if (values.length === 0) return 0
  return values.reduce((acc, v) => acc + v, 0) / values.length
}

function stddev(values) {
  if (values.length < 2) return 0
  const m = mean(values)
  const variance =
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1)
  return Math.sqrt(variance)
}

function median(values) {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2
}

function formatShortTitle(title) {
  return stripSeriesSuffix(title) || String(title || '').trim()
}

export function extractFeatures(allBooks) {
  const read = allBooks.filter((b) => b.exclusiveShelf === 'read')
  const toRead = allBooks.filter((b) => b.exclusiveShelf === 'to-read')
  const currentlyReading = allBooks.filter(
    (b) => b.exclusiveShelf === 'currently-reading',
  )
  const onHold = allBooks.filter((b) => b.exclusiveShelf === 'on-hold')

  const nRead = read.length

  // --- Pages ---
  const pagedBooks = read.filter((b) => b.pages !== null && b.pages > 0)
  const pages = pagedBooks.map((b) => b.pages)
  const avgPages = mean(pages)
  const totalPages = pages.reduce((acc, p) => acc + p, 0)
  const medianPages = median(pages)

  let longestBook = null
  let shortestBook = null
  if (pagedBooks.length > 0) {
    const sortedByPages = [...pagedBooks].sort((a, b) => b.pages - a.pages)
    longestBook = {
      title: formatShortTitle(sortedByPages[0].title),
      author: sortedByPages[0].author,
      pages: sortedByPages[0].pages,
    }
    const last = sortedByPages[sortedByPages.length - 1]
    shortestBook = {
      title: formatShortTitle(last.title),
      author: last.author,
      pages: last.pages,
    }
  }

  // --- Era / Classics (prefers Original Publication Year, falls back only if null? No, stay strict to original pub year like prototype) ---
  const yearBooks = read.filter((b) => b.originalPubYear !== null)
  const years = yearBooks.map((b) => b.originalPubYear)
  const avgOriginalYear = mean(years)
  const pre1970Count = years.filter((y) => y < 1970).length
  const pctPre1970 = years.length > 0 ? (pre1970Count / years.length) * 100 : 0
  const classicsShelfHits = read.filter(
    (b) =>
      b.shelves.some((s) => CLASSICS_SHELF_HINTS.has(s.trim().toLowerCase())) ||
      (Array.isArray(b.canonicalGenres) && b.canonicalGenres.includes('classics')),
  ).length

  let oldestBook = null
  let newestBook = null
  if (yearBooks.length > 0) {
    const sortedByYear = [...yearBooks].sort(
      (a, b) => a.originalPubYear - b.originalPubYear,
    )
    oldestBook = {
      title: formatShortTitle(sortedByYear[0].title),
      author: sortedByYear[0].author,
      year: sortedByYear[0].originalPubYear,
    }
    const newest = sortedByYear[sortedByYear.length - 1]
    newestBook = {
      title: formatShortTitle(newest.title),
      author: newest.author,
      year: newest.originalPubYear,
    }
  }

  // --- Zeitgeist / Popular Books (goodreads_id or title match = 1.0 full weight, author-only match = 0.5 half weight) ---
  const zeitgeistTitleMatches = []
  const zeitgeistAuthorOnlyMatches = []
  for (const b of read) {
    const match = matchPopularBook(b)
    if (match.matchType === 'id' || match.matchType === 'title') {
      zeitgeistTitleMatches.push(formatShortTitle(b.title))
    } else if (match.matchType === 'author') {
      zeitgeistAuthorOnlyMatches.push(formatShortTitle(b.title))
    }
  }
  const zeitgeistTitleHits = zeitgeistTitleMatches.length
  const zeitgeistAuthorOnlyHits = zeitgeistAuthorOnlyMatches.length
  const zeitgeistEffectiveHits = zeitgeistTitleHits + 0.5 * zeitgeistAuthorOnlyHits
  const zeitgeistHits = zeitgeistTitleHits + zeitgeistAuthorOnlyHits
  const pctZeitgeist = nRead > 0 ? (zeitgeistEffectiveHits / nRead) * 100 : 0

  // --- Genre / Shelf Entropy (prefers Open Library canonical genres when present, falls back to filtered shelves) ---
  const hasAnyOpenLibrary = read.some(
    (b) => Array.isArray(b.canonicalGenres) && b.canonicalGenres.length > 0,
  )
  const shelfCounts = new Map()
  let filteredOutShelfTags = 0
  let nOpenLibraryGenres = 0
  let nShelfFallbackBooks = 0
  for (const b of read) {
    if (Array.isArray(b.canonicalGenres) && b.canonicalGenres.length > 0) {
      nOpenLibraryGenres += 1
      for (const genre of b.canonicalGenres) {
        shelfCounts.set(genre, (shelfCounts.get(genre) ?? 0) + 1)
      }
      continue
    }

    nShelfFallbackBooks += 1
    const cleanedShelves = []
    for (const rawShelf of b.shelves) {
      const key = rawShelf.trim().toLowerCase()
      if (!key) continue
      if (isFilteredShelf(key)) {
        filteredOutShelfTags += 1
        continue
      }
      cleanedShelves.push(key)
    }

    // Canonicalize fallback Goodreads shelves through the same 14-genre mapper
    // so synonyms like "rom-com" merge cleanly into "romance" instead of splitting.
    const canonicalFromShelves = hasAnyOpenLibrary
      ? mapSubjectsToGenres(cleanedShelves, 2)
      : []
    const labelsToCount =
      canonicalFromShelves.length > 0 ? canonicalFromShelves : cleanedShelves

    for (const label of labelsToCount) {
      shelfCounts.set(label, (shelfCounts.get(label) ?? 0) + 1)
    }
  }

  const genreSource =
    nOpenLibraryGenres === 0
      ? 'shelves'
      : nShelfFallbackBooks === 0
        ? 'openlibrary'
        : 'mixed'

  const totalShelfTags = [...shelfCounts.values()].reduce((a, b) => a + b, 0)
  let genreEntropy = 0
  if (totalShelfTags > 0) {
    for (const count of shelfCounts.values()) {
      const p = count / totalShelfTags
      genreEntropy -= p * Math.log2(p)
    }
  }

  const topShelves = [...shelfCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)

  // --- Completion Rate ---
  const completionDenom = nRead + toRead.length + onHold.length
  const completionRate =
    completionDenom > 0 ? (nRead / completionDenom) * 100 : 0

  // --- Ratings ---
  const ratings = read.filter((b) => b.myRating > 0).map((b) => b.myRating)
  const avgRatingGiven = mean(ratings)
  const ratingStddev = stddev(ratings)
  const nFiveStar = ratings.filter((r) => r === 5).length
  const pctFiveStar = ratings.length > 0 ? (nFiveStar / ratings.length) * 100 : 0
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const r of ratings) {
    const bucket = Math.min(5, Math.max(1, Math.round(r)))
    ratingDistribution[bucket] += 1
  }

  // --- Rereads ---
  const rereads = read.filter((b) => b.readCount > 1)
  const nRereads = rereads.length
  const rereadRate = nRead > 0 ? (nRereads / nRead) * 100 : 0
  const rereadExamples = [...rereads]
    .sort((a, b) => b.readCount - a.readCount)
    .slice(0, 3)
    .map((b) => ({
      title: formatShortTitle(b.title),
      readCount: b.readCount,
    }))

  // --- Series Bingeing ---
  const nSeries = read.filter((b) => b.isSeries).length
  const seriesRate = nRead > 0 ? (nSeries / nRead) * 100 : 0

  // --- TBR Spontaneity: days between Date Added and Date Read ---
  const tbrPairs = []
  for (const b of read) {
    if (b.dateAdded && b.dateRead) {
      const days = Math.round((b.dateRead.getTime() - b.dateAdded.getTime()) / MS_PER_DAY)
      if (days >= 0) {
        tbrPairs.push({ title: formatShortTitle(b.title), days })
      }
    }
  }
  const tbrDays = tbrPairs.map((p) => p.days)
  const avgTbrDays = mean(tbrDays)
  const medianTbrDays = median(tbrDays)
  let quickestRead = null
  let longestWait = null
  if (tbrPairs.length > 0) {
    const sortedTbr = [...tbrPairs].sort((a, b) => a.days - b.days)
    quickestRead = sortedTbr[0]
    longestWait = sortedTbr[sortedTbr.length - 1]
  }

  // --- Top Authors ---
  const authorCounts = new Map()
  for (const b of read) {
    const author = b.author.trim()
    if (!author || author === 'Unknown Author') continue
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1)
  }
  const topAuthors = [...authorCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)

  // --- Reading date span ---
  const datedReads = read
    .filter((b) => b.dateRead !== null)
    .sort((a, b) => a.dateRead.getTime() - b.dateRead.getTime())
  const readingSpan =
    datedReads.length > 0
      ? {
          firstYear: datedReads[0].dateRead.getUTCFullYear(),
          lastYear: datedReads[datedReads.length - 1].dateRead.getUTCFullYear(),
          datedCount: datedReads.length,
        }
      : null

  return {
    n_read: nRead,
    n_shelved_total: allBooks.length,
    n_to_read: toRead.length,
    n_currently_reading: currentlyReading.length,
    n_on_hold: onHold.length,

    avg_pages: avgPages,
    total_pages: totalPages,
    median_pages: medianPages,
    n_paged_books: pagedBooks.length,
    longest_book: longestBook,
    shortest_book: shortestBook,

    avg_original_year: avgOriginalYear,
    pct_pre_1970: pctPre1970,
    n_dated_years: years.length,
    classics_shelf_hits: classicsShelfHits,
    oldest_book: oldestBook,
    newest_book: newestBook,

    zeitgeist_hits: zeitgeistHits,
    zeitgeist_title_hits: zeitgeistTitleHits,
    zeitgeist_author_only_hits: zeitgeistAuthorOnlyHits,
    zeitgeist_effective_hits: Math.round(zeitgeistEffectiveHits * 10) / 10,
    pct_zeitgeist: pctZeitgeist,
    zeitgeist_examples: [...zeitgeistTitleMatches, ...zeitgeistAuthorOnlyMatches].slice(0, 6),
    zeitgeist_title_examples: zeitgeistTitleMatches.slice(0, 6),
    zeitgeist_author_examples: zeitgeistAuthorOnlyMatches.slice(0, 6),

    genre_entropy: genreEntropy,
    n_distinct_shelves: shelfCounts.size,
    total_shelf_tags: totalShelfTags,
    filtered_out_shelf_tags: filteredOutShelfTags,
    genre_source: genreSource,
    n_openlibrary_genres: nOpenLibraryGenres,
    n_shelf_fallback_books: nShelfFallbackBooks,
    top_shelves: topShelves,

    completion_rate: completionRate,
    completion_denom: completionDenom,

    avg_rating_given: avgRatingGiven,
    rating_stddev: ratingStddev,
    n_rated: ratings.length,
    n_five_star: nFiveStar,
    pct_five_star: pctFiveStar,
    rating_distribution: ratingDistribution,

    reread_rate: rereadRate,
    n_rereads: nRereads,
    reread_examples: rereadExamples,

    series_rate: seriesRate,
    n_series: nSeries,

    avg_tbr_days: avgTbrDays,
    median_tbr_days: medianTbrDays,
    n_dated_pairs: tbrPairs.length,
    quickest_read: quickestRead,
    longest_wait: longestWait,

    top_authors: topAuthors,
    reading_span: readingSpan,
  }
}
