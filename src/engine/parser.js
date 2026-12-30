/**
 * Robust in-browser Goodreads CSV export parser using PapaParse.
 * Handles quoted titles/authors, BCE publication years, multiple date formats,
 * series detection, and explicit schema validation with friendly error messages.
 */

import Papa from 'papaparse'
import { REQUIRED_COLUMNS } from './referenceData.js'

const SERIES_RE = /\(([^()]+?),\s*#\s*(\d+(?:\.\d+)?)\s*\)/
const SERIES_FALLBACK_RE = /#\s*(\d+(?:\.\d+)?)/

export class CsvParseError extends Error {
  constructor(message, code = 'INVALID_CSV', details = null) {
    super(message)
    this.name = 'CsvParseError'
    this.code = code
    this.details = details
  }
}

export function cleanIsbn(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/^="?/, '')
    .replace(/"$/, '')
    .replace(/[^0-9Xx]/g, '')
    .toUpperCase()
  return cleaned.length === 10 || cleaned.length === 13 ? cleaned : ''
}

export function parseIntSafe(raw, { allowNegative = false } = {}) {
  const text = String(raw ?? '').trim()
  if (!text) return null
  const pattern = allowNegative ? /^-?\d+$/ : /^\d+$/
  if (!pattern.test(text)) return null
  const num = Number.parseInt(text, 10)
  return Number.isFinite(num) ? num : null
}

/**
 * Parses dates exported by Goodreads (YYYY/MM/DD) as well as Excel-resaved
 * variants (YYYY-MM-DD and MM/DD/YYYY).
 * Returns a UTC midnight Date or null.
 */
export function parseDateSafe(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return null

  let y, m, d
  let match = text.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/)
  if (match) {
    y = Number(match[1])
    m = Number(match[2])
    d = Number(match[3])
  } else {
    match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (!match) return null
    m = Number(match[1])
    d = Number(match[2])
    y = Number(match[3])
  }

  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) return null
  const date = new Date(Date.UTC(y, m - 1, d))
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null
  }
  return date
}

export function parseSeries(title) {
  const text = String(title ?? '')
  const fullMatch = text.match(SERIES_RE)
  if (fullMatch) {
    return {
      isSeries: true,
      seriesName: fullMatch[1].trim(),
      seriesIndex: Number.parseFloat(fullMatch[2]),
    }
  }
  const fallback = text.match(SERIES_FALLBACK_RE)
  if (!fallback) return { isSeries: false, seriesName: null, seriesIndex: null }
  return {
    isSeries: true,
    seriesName: null,
    seriesIndex: Number.parseFloat(fallback[1]),
  }
}

function getColumnValue(row, normalizedMap, target) {
  const actualKey = normalizedMap.get(target.toLowerCase())
  return actualKey ? (row[actualKey] ?? '') : ''
}

export function parseBooksFromCsv(csvText) {
  if (!csvText || !String(csvText).trim()) {
    throw new CsvParseError(
      'This file appears to be empty. Please upload your Goodreads library export CSV.',
      'EMPTY_FILE',
    )
  }

  // Strip UTF-8 BOM if present
  const cleaned = String(csvText).replace(/^\uFEFF/, '')

  const result = Papa.parse(cleaned, {
    header: true,
    skipEmptyLines: 'greedy',
  })

  const fields = result.meta?.fields ?? []
  if (fields.length === 0) {
    throw new CsvParseError(
      'Could not detect CSV column headers. Make sure you uploaded a valid Goodreads CSV export.',
      'NO_HEADERS',
    )
  }

  const normalizedMap = new Map()
  for (const field of fields) {
    normalizedMap.set(field.trim().toLowerCase(), field)
  }

  const missing = REQUIRED_COLUMNS.filter(
    (col) => !normalizedMap.has(col.toLowerCase()),
  )
  if (missing.length > 0) {
    throw new CsvParseError(
      `This doesn't look like a Goodreads library export (missing required columns: ${missing.join(', ')}). Go to Goodreads → My Books → Import and Export → Export Library to download the right CSV.`,
      'MISSING_COLUMNS',
      { missing, found: fields.slice(0, 12) },
    )
  }

  const books = []
  let skippedRows = 0

  for (const row of result.data ?? []) {
    const title = String(getColumnValue(row, normalizedMap, 'Title')).trim()
    if (!title) {
      skippedRows += 1
      continue
    }

    const { isSeries, seriesName, seriesIndex } = parseSeries(title)

    const shelvesRaw = String(
      getColumnValue(row, normalizedMap, 'Bookshelves'),
    ).trim()
    const shelves = shelvesRaw
      ? shelvesRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []

    const ratingRaw = Number.parseFloat(
      String(getColumnValue(row, normalizedMap, 'My Rating') || '0').trim(),
    )
    const myRating = Number.isFinite(ratingRaw) ? ratingRaw : 0

    const avgRatingRaw = Number.parseFloat(
      String(getColumnValue(row, normalizedMap, 'Average Rating') || '').trim(),
    )
    const avgRating =
      Number.isFinite(avgRatingRaw) && avgRatingRaw > 0 ? avgRatingRaw : null

    const readCountRaw = Number.parseInt(
      String(getColumnValue(row, normalizedMap, 'Read Count') || '0').trim(),
      10,
    )
    const readCount = Number.isFinite(readCountRaw) ? Math.max(0, readCountRaw) : 0

    const exclusiveShelf = String(
      getColumnValue(row, normalizedMap, 'Exclusive Shelf'),
    )
      .trim()
      .toLowerCase()

    books.push({
      goodreadsId: String(getColumnValue(row, normalizedMap, 'Book Id')).trim(),
      title,
      author: String(getColumnValue(row, normalizedMap, 'Author')).trim() || 'Unknown Author',
      isbn: cleanIsbn(getColumnValue(row, normalizedMap, 'ISBN')),
      isbn13: cleanIsbn(getColumnValue(row, normalizedMap, 'ISBN13')),
      myRating,
      avgRating,
      pages: parseIntSafe(getColumnValue(row, normalizedMap, 'Number of Pages')),
      yearPublished: parseIntSafe(
        getColumnValue(row, normalizedMap, 'Year Published'),
        { allowNegative: true },
      ),
      originalPubYear: parseIntSafe(
        getColumnValue(row, normalizedMap, 'Original Publication Year'),
        { allowNegative: true },
      ),
      dateRead: parseDateSafe(getColumnValue(row, normalizedMap, 'Date Read')),
      dateAdded: parseDateSafe(getColumnValue(row, normalizedMap, 'Date Added')),
      shelves,
      exclusiveShelf,
      readCount,
      isSeries,
      seriesName,
      seriesIndex,
    })
  }

  if (books.length === 0) {
    throw new CsvParseError(
      'We found the Goodreads headers, but no books were listed inside this file.',
      'NO_BOOKS',
    )
  }

  const warnings = []
  if (skippedRows > 0) {
    warnings.push(
      `Skipped ${skippedRows} incomplete ${skippedRows === 1 ? 'row' : 'rows'} with no title.`,
    )
  }

  const readCountTotal = books.filter((b) => b.exclusiveShelf === 'read').length
  if (readCountTotal === 0) {
    warnings.push(
      'No books are marked on your "read" shelf yet. Mark finished books as read in Goodreads to unlock full results.',
    )
  } else if (readCountTotal < 5) {
    warnings.push(
      `Your library only has ${readCountTotal} finished ${readCountTotal === 1 ? 'book' : 'books'}. Most personas require at least 5 reads to avoid small-sample distortion.`,
    )
  }

  return { books, warnings, totalRows: result.data?.length ?? 0 }
}

export function onlyRead(books) {
  return books.filter((b) => b.exclusiveShelf === 'read')
}
