import { describe, expect, it, vi } from 'vitest'
import { extractFeatures } from './features.js'
import { clearOpenLibraryCache, enrichBooksWithOpenLibrary } from './openLibrary.js'
import { cleanIsbn, CsvParseError, parseBooksFromCsv, parseDateSafe, parseIntSafe } from './parser.js'
import { assignPersona, assignTopPersonas, ALL_PERSONAS } from './personas.js'
import { mapSubjectsToGenres } from './referenceData.js'
import { buildReport, decodeSharePayload, encodeSharePayload } from './report.js'
import { computeAxisScores } from './scoring.js'

function makeBook(overrides = {}) {
  return {
    goodreadsId: '1',
    title: 'Test Book',
    author: 'Test Author',
    myRating: 0,
    pages: 300,
    yearPublished: 2020,
    originalPubYear: 2020,
    dateRead: null,
    dateAdded: null,
    shelves: [],
    exclusiveShelf: 'read',
    readCount: 1,
    isSeries: false,
    seriesIndex: null,
    ...overrides,
  }
}

describe('parser edge cases', () => {
  it('parses BCE negative publication years', () => {
    expect(parseIntSafe('-800', { allowNegative: true })).toBe(-800)
    expect(parseIntSafe('-800')).toBeNull()
    expect(parseIntSafe('350')).toBe(350)
  })

  it('parses Goodreads, ISO, and US date formats', () => {
    expect(parseDateSafe('2024/05/19')?.toISOString().slice(0, 10)).toBe('2024-05-19')
    expect(parseDateSafe('2024-05-19')?.toISOString().slice(0, 10)).toBe('2024-05-19')
    expect(parseDateSafe('05/19/2024')?.toISOString().slice(0, 10)).toBe('2024-05-19')
    expect(parseDateSafe('2024/02/30')).toBeNull()
    expect(parseDateSafe('')).toBeNull()
  })

  it('throws friendly CsvParseError for invalid or empty CSV', () => {
    expect(() => parseBooksFromCsv('')).toThrow(CsvParseError)
    expect(() => parseBooksFromCsv('Name,Age\nAlice,30')).toThrow(/Goodreads library export/i)
  })

  it('parses quoted titles, commas, and case-insensitive shelves', () => {
    const csv = [
      'Book Id,Title,Author,My Rating,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Exclusive Shelf,Read Count',
      '1,"Red, White & Royal Blue",Casey McQuiston,5,421,2019,2019,2024/01/10,2024/01/05,"favorites, romance",Read,1',
      '2,"The Odyssey",Homer,4,541,1996,-800,2024/02/01,2024/01/20,"classics, owned",read,2',
    ].join('\n')

    const { books } = parseBooksFromCsv(csv)
    expect(books).toHaveLength(2)
    expect(books[0].exclusiveShelf).toBe('read')
    expect(books[1].originalPubYear).toBe(-800)
  })
})

describe('scoring formulas (parity + audit fixes)', () => {
  it('classics-heavy reader scores high classics_affinity', () => {
    const books = [1850, 1880, 1900, 1920, 1950].map((y) =>
      makeBook({ originalPubYear: y, shelves: ['classic'] }),
    )
    const f = extractFeatures(books)
    const { scores } = computeAxisScores(f, 2026)
    expect(scores.classics_affinity).toBeGreaterThan(70)
  })

  it('single genre loyalist with enough tags has zero entropy', () => {
    const books = Array.from({ length: 10 }, () => makeBook({ shelves: ['fantasy'] }))
    const f = extractFeatures(books)
    const { scores } = computeAxisScores(f)
    expect(scores.genre_entropy_score).toBe(0)
  })

  it('filters out non-genre admin/format shelves like owned & favorites', () => {
    const books = Array.from({ length: 5 }, () =>
      makeBook({ shelves: ['favorites', 'owned', 'kindle', '2024-reads'] }),
    )
    const f = extractFeatures(books)
    expect(f.n_distinct_shelves).toBe(0)
    const { scores } = computeAxisScores(f)
    expect(scores.genre_entropy_score).toBeNull()
    const persona = assignPersona(scores, f)
    expect(persona.id).not.toBe('genre-loyalist')
  })

  it('matches punctuated zeitgeist titles and spaced author initials', () => {
    const books = [
      makeBook({ title: 'Red, White & Royal Blue', author: 'Casey McQuiston' }),
      makeBook({ title: 'The Invisible Life of Addie LaRue', author: 'V. E. Schwab' }),
      makeBook({ title: 'Iron Widow (Iron Widow, #1)', author: 'Xiran Jay Zhao' }),
    ]
    const f = extractFeatures(books)
    expect(f.zeitgeist_hits).toBe(3)
  })

  it('perfect completion rate scores 100', () => {
    const books = Array.from({ length: 5 }, () => makeBook({ exclusiveShelf: 'read' }))
    const { scores } = computeAxisScores(extractFeatures(books))
    expect(scores.completion).toBe(100)
  })

  it('all five-star ratings yields low critic_index', () => {
    const books = Array.from({ length: 10 }, () => makeBook({ myRating: 5 }))
    const { scores } = computeAxisScores(extractFeatures(books))
    expect(scores.critic_index).toBeLessThan(10)
  })

  it('instant reads score high tbr_spontaneity', () => {
    const books = Array.from({ length: 5 }, () =>
      makeBook({
        dateAdded: new Date(Date.UTC(2024, 0, 1)),
        dateRead: new Date(Date.UTC(2024, 0, 2)),
      }),
    )
    const { scores } = computeAxisScores(extractFeatures(books))
    expect(scores.tbr_spontaneity).toBeGreaterThan(90)
  })

  it('returns null (not 0 or fake 50) when underlying data is missing', () => {
    const books = [
      makeBook({
        pages: null,
        originalPubYear: null,
        myRating: 0,
        shelves: [],
        dateAdded: null,
        dateRead: null,
      }),
    ]
    const { scores } = computeAxisScores(extractFeatures(books))
    expect(scores.classics_affinity).toBeNull()
    expect(scores.genre_entropy_score).toBeNull()
    expect(scores.page_stamina).toBeNull()
    expect(scores.critic_index).toBeNull()
    expect(scores.tbr_spontaneity).toBeNull()
  })
})

describe('personas & share payload', () => {
  it('applies sample-size guards so a 1-book library gets Balanced Reader', () => {
    const books = [
      makeBook({
        title: 'Fourth Wing',
        author: 'Rebecca Yarros',
        pages: 900,
        myRating: 5,
        readCount: 3,
        isSeries: true,
        dateAdded: new Date(Date.UTC(2024, 0, 1)),
        dateRead: new Date(Date.UTC(2024, 0, 1)),
      }),
    ]
    const f = extractFeatures(books)
    const { scores } = computeAxisScores(f)
    expect(assignPersona(scores, f).id).toBe('balanced-reader')
  })

  it('exposes all 13 personas including fallback', () => {
    expect(ALL_PERSONAS).toHaveLength(13)
    expect(ALL_PERSONAS.some((p) => p.id === 'balanced-reader')).toBe(true)
  })

  it('cleans Goodreads Excel-wrapped ISBN and ISBN13 values', () => {
    expect(cleanIsbn('="0439136350"')).toBe('0439136350')
    expect(cleanIsbn('="978-0-439-13635-8"')).toBe('9780439136358')
    expect(cleanIsbn('=""')).toBe('')
    expect(cleanIsbn('not-an-isbn')).toBe('')
  })

  it('weights Zeitgeist title matches as 1.0 and author-only matches as 0.5', () => {
    const books = [
      makeBook({ title: 'Fourth Wing', author: 'Rebecca Yarros' }), // title hit = 1.0
      makeBook({ title: 'Some Obscure Backlist Novel', author: 'Rebecca Yarros' }), // author-only = 0.5
      makeBook({ title: 'Totally Indie Book', author: 'Unknown Person' }), // 0
    ]
    const f = extractFeatures(books)
    expect(f.zeitgeist_title_hits).toBe(1)
    expect(f.zeitgeist_author_only_hits).toBe(1)
    expect(f.zeitgeist_effective_hits).toBe(1.5)
    expect(f.pct_zeitgeist).toBeCloseTo(50, 1)
  })

  it('shows coverage counts for missing original publication years', () => {
    const books = [
      makeBook({ originalPubYear: 1850 }),
      makeBook({ originalPubYear: null }),
    ]
    const { scoreMeta } = computeAxisScores(extractFeatures(books))
    const classicsMeta = scoreMeta.find((a) => a.key === 'classics_affinity')
    expect(classicsMeta.detail).toContain('1 of 2 reads have original years')
  })

  it('maps messy Open Library subjects into clean canonical genres', () => {
    const genres = mapSubjectsToGenres([
      'Accessible book',
      'Protected DAISY',
      'New York Times bestseller',
      'FICTION / Fantasy / Epic',
      'Dragons',
      'Young adult fiction',
    ])
    expect(genres).toEqual(['fantasy', 'young-adult'])
  })

  it('enriches books via batched Open Library ISBN API and falls back gracefully on error', async () => {
    clearOpenLibraryCache()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        'ISBN:9780439136358': {
          subjects: [{ name: 'Fantasy fiction' }, { name: 'Wizards' }, { name: 'Young adult' }],
          number_of_pages: 435,
          publish_date: 'September 8, 1999',
        },
      }),
    })

    const books = [
      makeBook({
        title: 'Harry Potter and the Prisoner of Azkaban',
        author: 'J.K. Rowling',
        isbn13: '9780439136358',
        pages: null,
        originalPubYear: null,
        shelves: ['favorites'],
      }),
    ]

    const { books: enriched, stats } = await enrichBooksWithOpenLibrary(books, {
      fetchImpl: fetchMock,
      maxTitleSearches: 0,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(stats.olMatchedCount).toBe(1)
    expect(enriched[0].canonicalGenres).toContain('fantasy')
    expect(enriched[0].pages).toBe(435)
    expect(enriched[0].originalPubYear).toBe(1999)

    // Network failure gracefully falls back to shelves without throwing
    const offlineFetch = vi.fn().mockRejectedValue(new Error('Network down'))
    const offlineBook = makeBook({
      title: 'Offline Book',
      isbn13: '9780140449136',
      shelves: ['classics'],
    })
    const offlineResult = await enrichBooksWithOpenLibrary([offlineBook], {
      fetchImpl: offlineFetch,
      maxTitleSearches: 0,
    })
    expect(offlineResult.stats.failedRequests).toBe(1)
    expect(offlineResult.books[0].genreSource).toBe('shelves')
  })

  it('falls back to Open Library search.json when ISBN record has empty subjects', async () => {
    clearOpenLibraryCache()
    const fetchMock = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/books')) {
        return {
          ok: true,
          json: async () => ({
            'ISBN:9780000000001': {
              subjects: [], // empty edition subjects
              number_of_pages: 312,
              publish_date: '2021',
            },
          }),
        }
      }
      return {
        ok: true,
        json: async () => ({
          docs: [
            {
              subject: ['Romantic comedy', 'Contemporary romance'],
              first_publish_year: 2020,
            },
          ],
        }),
      }
    })

    const books = [
      makeBook({
        title: 'Book Lovers',
        author: 'Emily Henry',
        isbn13: '9780000000001',
        pages: null,
        originalPubYear: null,
      }),
    ]

    const { books: enriched, stats } = await enrichBooksWithOpenLibrary(books, {
      fetchImpl: fetchMock,
      maxTitleSearches: 5,
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(stats.olMatchedCount).toBe(1)
    expect(enriched[0].canonicalGenres).toEqual(['romance'])
    // Preserves ISBN edition pages while grabbing work-level genres
    expect(enriched[0].pages).toBe(312)
  })

  it('merges fallback Goodreads synonym shelves (e.g. rom-com) into canonical genres when Open Library is active', () => {
    const books = [
      makeBook({
        title: 'OL Romance Book',
        canonicalGenres: ['romance'],
        genreSource: 'openlibrary',
        shelves: [],
      }),
      makeBook({
        title: 'Fallback Rom-Com',
        canonicalGenres: null,
        genreSource: 'shelves',
        shelves: ['rom-com', 'favorites'],
      }),
    ]
    const f = extractFeatures(books)
    expect(f.top_shelves).toEqual([['romance', 2]])
  })

  it('picks the strongest normalized persona match instead of first-match order', () => {
    const readBooks = Array.from({ length: 12 }, (_, i) =>
      makeBook({
        title: i < 4 ? ['Fourth Wing', 'Circe', 'Babel', 'Yellowface'][i] : `Epic Novel #${i + 1}`,
        author: i < 4 ? 'Rebecca Yarros' : `Author ${i}`,
        pages: 1000, // huge stamina (~97.3 -> very strong Tome Slayer margin)
        exclusiveShelf: 'read',
        myRating: 4,
      }),
    )
    const tbrBooks = Array.from({ length: 4 }, (_, i) =>
      makeBook({ title: `TBR Book ${i + 1}`, exclusiveShelf: 'to-read' }),
    )
    const f = extractFeatures([...readBooks, ...tbrBooks])
    const { scores } = computeAxisScores(f)
    const primary = assignPersona(scores, f)
    // Both BookToker (completion=75%, zeitgeist=73.3) and Tome Slayer (97.3) qualify,
    // and Tome Slayer clears its threshold much more strongly.
    expect(primary.id).toBe('tome-slayer')
  })

  it('ranks secondary personas by match strength', () => {
    const books = Array.from({ length: 12 }, (_, i) =>
      makeBook({
        title: `Tome Series Book (Epic, #${i + 1})`,
        isSeries: true,
        pages: 900,
        myRating: 5,
        exclusiveShelf: 'read',
        dateAdded: new Date(Date.UTC(2024, 0, 1)),
        dateRead: new Date(Date.UTC(2024, 0, 1)),
      }),
    )
    const f = extractFeatures(books)
    const { scores } = computeAxisScores(f)
    const top = assignTopPersonas(scores, f, 3)
    expect(top).toHaveLength(3)
    expect(top[0].strength).toBeGreaterThanOrEqual(top[1].strength)
    expect(top[1].strength).toBeGreaterThanOrEqual(top[2].strength)
  })

  it('round-trips compact share payload losslessly', () => {
    const csv = [
      'Book Id,Title,Author,My Rating,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Exclusive Shelf,Read Count',
      ...Array.from({ length: 8 }, (_, i) =>
        `${i + 1},"Dune #${i + 1}",Frank Herbert,5,650,1965,1965,2024/03/01,2024/02/20,"sci-fi, classics",read,1`,
      ),
    ].join('\n')

    const report = buildReport(csv)
    const encoded = encodeSharePayload(report)
    const decoded = decodeSharePayload(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded.shared_view).toBe(true)
    expect(decoded.primary_persona.id).toBe(report.primary_persona.id)
    expect(decoded.summary.books_read).toBe(8)
    expect(decoded.scores.page_stamina).toBe(report.scores.page_stamina)
  })
})
