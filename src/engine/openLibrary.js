/**
 * Browser-side Open Library batch genre enricher.
 * - Free, CORS-enabled, zero backend / zero API key required.
 * - Caches lookups in localStorage (30-day TTL) so repeat uploads are instant.
 * - Batches ISBN lookups first (25 per call), then falls back to title/author
 *   search (up to 120 uncached books) whenever an ISBN is missing OR returns
 *   empty subjects (since Open Library work records often have richer tags).
 * - Gracefully degrades to the user's cleaned Goodreads shelves per book if offline,
 *   rate-limited, aborted, or unmatched.
 */

import { mapSubjectsToGenres, normalizeText } from './referenceData.js'

const CACHE_KEY = 'readwrapped_ol_cache_v2'
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000
const ISBN_BATCH_SIZE = 25
const MAX_TITLE_SEARCHES = 120
const TITLE_SEARCH_CONCURRENCY = 4

function stripSeriesSuffix(title) {
  return String(title || '').split(' (')[0].trim()
}

export function getBookCacheKey(book) {
  const isbn = book.isbn13 || book.isbn
  if (isbn) return `isbn:${isbn}`
  return `ta:${normalizeText(stripSeriesSuffix(book.title))}::${normalizeText(book.author)}`
}

function getTitleCacheKey(book) {
  return `ta:${normalizeText(stripSeriesSuffix(book.title))}::${normalizeText(book.author)}`
}

function loadCache() {
  try {
    if (typeof localStorage === 'undefined') return {}
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveCache(cache) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Ignore quota errors or private browsing restrictions
  }
}

function parsePublishYear(raw) {
  const match = String(raw ?? '').match(/-?\b(\d{4})\b/)
  if (!match) return null
  const year = Number.parseInt(match[1], 10)
  return year >= -3000 && year <= new Date().getFullYear() + 1 ? year : null
}

function isFreshCacheEntry(entry, now = Date.now()) {
  return (
    entry &&
    typeof entry === 'object' &&
    typeof entry.ts === 'number' &&
    now - entry.ts < CACHE_TTL_MS
  )
}

function mergeEntries(primary, secondary) {
  if (!primary) return secondary ?? null
  if (!secondary) return primary
  const primaryGenres = Array.isArray(primary.genres) ? primary.genres : []
  const secondaryGenres = Array.isArray(secondary.genres) ? secondary.genres : []
  return {
    genres: primaryGenres.length > 0 ? primaryGenres : secondaryGenres,
    pages: primary.pages ?? secondary.pages ?? null,
    firstPublishYear: primary.firstPublishYear ?? secondary.firstPublishYear ?? null,
    ts: Math.max(primary.ts ?? 0, secondary.ts ?? 0),
  }
}

async function fetchIsbnBatch(isbns, { fetchImpl, signal }) {
  const bibkeys = isbns.map((isbn) => `ISBN:${isbn}`).join(',')
  const url = `https://openlibrary.org/api/books?bibkeys=${encodeURIComponent(bibkeys)}&format=json&jscmd=data`
  const res = await fetchImpl(url, { signal })
  if (!res.ok) throw new Error(`Open Library HTTP ${res.status}`)
  const data = await res.json()

  const out = new Map()
  for (const isbn of isbns) {
    const entry = data?.[`ISBN:${isbn}`]
    if (!entry) continue
    const genres = mapSubjectsToGenres(entry.subjects, 2)
    const pages =
      Number.isFinite(entry.number_of_pages) && entry.number_of_pages > 0
        ? Math.round(entry.number_of_pages)
        : null
    const firstPublishYear = parsePublishYear(entry.publish_date)
    out.set(isbn, { genres, pages, firstPublishYear })
  }
  return out
}

async function fetchTitleAuthor(book, { fetchImpl, signal }) {
  const cleanTitle = stripSeriesSuffix(book.title)
  const params = new URLSearchParams({
    title: cleanTitle,
    limit: '1',
    fields: 'subject,first_publish_year,number_of_pages_median',
  })
  if (book.author && book.author !== 'Unknown Author') {
    params.set('author', book.author)
  }

  const url = `https://openlibrary.org/search.json?${params.toString()}`
  const res = await fetchImpl(url, { signal })
  if (!res.ok) throw new Error(`Open Library search HTTP ${res.status}`)
  const data = await res.json()
  const doc = data?.docs?.[0]
  if (!doc) return { genres: [], pages: null, firstPublishYear: null }

  return {
    genres: mapSubjectsToGenres(doc.subject, 2),
    pages:
      Number.isFinite(doc.number_of_pages_median) && doc.number_of_pages_median > 0
        ? Math.round(doc.number_of_pages_median)
        : null,
    firstPublishYear:
      Number.isFinite(doc.first_publish_year) ? Math.round(doc.first_publish_year) : null,
  }
}

function applyEnrichment(book, entry) {
  if (!entry) {
    return { ...book, canonicalGenres: null, genreSource: 'shelves' }
  }
  const hasGenres = Array.isArray(entry.genres) && entry.genres.length > 0
  return {
    ...book,
    canonicalGenres: hasGenres ? entry.genres : null,
    genreSource: hasGenres ? 'openlibrary' : 'shelves',
    // Keep Goodreads data authoritative; only fill blanks from Open Library
    pages: book.pages ?? entry.pages ?? null,
    pagesSource: book.pages ? 'goodreads' : entry.pages ? 'openlibrary' : null,
    originalPubYear: book.originalPubYear ?? entry.firstPublishYear ?? null,
    yearSource:
      book.originalPubYear !== null
        ? 'goodreads'
        : entry.firstPublishYear !== null
          ? 'openlibrary'
          : null,
  }
}

/**
 * Enriches finished ("read") books with Open Library canonical genres (+ missing pages/years).
 * Never throws on network failure — always returns usable books with stats.
 */
export async function enrichBooksWithOpenLibrary(
  books,
  {
    onProgress,
    signal,
    fetchImpl = (...args) => fetch(...args),
    maxTitleSearches = MAX_TITLE_SEARCHES,
  } = {},
) {
  const now = Date.now()
  const cache = loadCache()
  const readBooks = books.filter((b) => b.exclusiveShelf === 'read')
  const totalRead = readBooks.length

  const entryByBook = new Map()
  const completedBooks = new Set()
  const missingIsbnBooks = []
  const missingTitleBooks = []
  let resolvedFromCache = 0
  let resolvedFromApi = 0
  let failedRequests = 0

  for (const book of readBooks) {
    const primaryKey = getBookCacheKey(book)
    const titleKey = getTitleCacheKey(book)
    const cachedPrimary = isFreshCacheEntry(cache[primaryKey], now) ? cache[primaryKey] : null
    const cachedTitle = isFreshCacheEntry(cache[titleKey], now) ? cache[titleKey] : null
    const merged = mergeEntries(cachedPrimary, cachedTitle)

    if (merged && merged.genres?.length > 0) {
      entryByBook.set(book, merged)
      completedBooks.add(book)
      resolvedFromCache += 1
      continue
    }

    if (merged) {
      entryByBook.set(book, merged)
    }

    // If we already tried title search and cached an empty result, don't re-hit the API
    if (cachedTitle) {
      completedBooks.add(book)
      continue
    }

    if ((book.isbn13 || book.isbn) && !cachedPrimary) {
      missingIsbnBooks.push(book)
    } else {
      missingTitleBooks.push(book)
    }
  }

  const countMatched = () =>
    readBooks.filter((b) => entryByBook.get(b)?.genres?.length > 0).length

  const emitProgress = (phase) => {
    if (onProgress) {
      onProgress({
        phase,
        done: Math.min(completedBooks.size, totalRead),
        total: totalRead,
        matched: countMatched(),
      })
    }
  }

  emitProgress('cache')

  // 1. Batch ISBN lookups
  const isbnToBooks = new Map()
  for (const book of missingIsbnBooks) {
    const isbn = book.isbn13 || book.isbn
    if (!isbnToBooks.has(isbn)) isbnToBooks.set(isbn, [])
    isbnToBooks.get(isbn).push(book)
  }
  const uniqueIsbns = [...isbnToBooks.keys()]

  for (let i = 0; i < uniqueIsbns.length; i += ISBN_BATCH_SIZE) {
    if (signal?.aborted) break
    const batch = uniqueIsbns.slice(i, i + ISBN_BATCH_SIZE)
    try {
      const results = await fetchIsbnBatch(batch, { fetchImpl, signal })
      for (const isbn of batch) {
        const result = results.get(isbn)
        const key = `isbn:${isbn}`
        const affectedBooks = isbnToBooks.get(isbn) ?? []

        if (result) {
          const entry = { ...result, ts: now }
          cache[key] = entry
          for (const b of affectedBooks) {
            entryByBook.set(b, mergeEntries(entryByBook.get(b), entry))
            if (entry.genres.length > 0) {
              completedBooks.add(b)
              resolvedFromApi += 1
            } else {
              // ISBN matched an edition with NO subjects — check broader work record via title search!
              missingTitleBooks.push(b)
            }
          }
        } else {
          // ISBN wasn't in Open Library — queue for title/author fallback
          missingTitleBooks.push(...affectedBooks)
        }
      }
      saveCache(cache)
    } catch (err) {
      if (err?.name === 'AbortError') break
      failedRequests += 1
      for (const isbn of batch) {
        for (const b of isbnToBooks.get(isbn) ?? []) {
          completedBooks.add(b)
        }
      }
    }
    emitProgress('isbn')
  }

  // Deduplicate title fallbacks while preserving order
  const uniqueTitleBooks = []
  const seenTitleKeys = new Set()
  for (const book of missingTitleBooks) {
    const tKey = getTitleCacheKey(book)
    if (seenTitleKeys.has(tKey)) {
      if (entryByBook.get(book)?.genres?.length > 0) {
        completedBooks.add(book)
      }
      continue
    }
    seenTitleKeys.add(tKey)
    uniqueTitleBooks.push(book)
  }

  // 2. Title/Author fallback (checks richer work-level subjects)
  const cappedTitleBooks = uniqueTitleBooks.slice(0, maxTitleSearches)
  let nextIdx = 0

  async function worker() {
    while (nextIdx < cappedTitleBooks.length && !signal?.aborted) {
      const book = cappedTitleBooks[nextIdx]
      nextIdx += 1
      const titleKey = getTitleCacheKey(book)
      const isbnKey = book.isbn13 || book.isbn ? `isbn:${book.isbn13 || book.isbn}` : null
      try {
        const result = await fetchTitleAuthor(book, { fetchImpl, signal })
        const entry = { ...result, ts: now }
        cache[titleKey] = entry
        const merged = mergeEntries(entryByBook.get(book), entry)
        entryByBook.set(book, merged)
        if (isbnKey && merged?.genres?.length > 0) {
          cache[isbnKey] = merged
        }
        if (entry.genres.length > 0) {
          resolvedFromApi += 1
        }
      } catch (err) {
        if (err?.name === 'AbortError') break
        failedRequests += 1
      } finally {
        completedBooks.add(book)
        emitProgress('title')
      }
    }
  }

  if (cappedTitleBooks.length > 0 && !signal?.aborted) {
    const workers = Array.from(
      { length: Math.min(TITLE_SEARCH_CONCURRENCY, cappedTitleBooks.length) },
      () => worker(),
    )
    await Promise.all(workers)
    saveCache(cache)
  }

  const enrichedBooks = books.map((book) => {
    if (book.exclusiveShelf !== 'read') return book
    return applyEnrichment(book, entryByBook.get(book))
  })

  const olMatchedCount = enrichedBooks.filter(
    (b) => b.exclusiveShelf === 'read' && b.genreSource === 'openlibrary',
  ).length

  return {
    books: enrichedBooks,
    stats: {
      totalRead,
      resolvedFromCache,
      resolvedFromApi,
      olMatchedCount,
      fallbackToShelves: Math.max(0, totalRead - olMatchedCount),
      skippedTitleLookups: Math.max(0, uniqueTitleBooks.length - cappedTitleBooks.length),
      failedRequests,
      aborted: Boolean(signal?.aborted),
    },
  }
}

export function clearOpenLibraryCache() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(CACHE_KEY)
  } catch {
    // Ignore storage restrictions
  }
}
