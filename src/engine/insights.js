/**
 * Compact, self-contained extra insights builder:
 * Hall of Fame (+ covers), Top Authors, Hot Takes, Fun Math, Habit Patterns,
 * Longest Series, and per-axis "Receipts" (exact books behind each score).
 * Pure functions over parsed books — easy to extend without touching scoring.js.
 */

import { matchPopularBook } from './popularBooks.js'
import { CLASSICS_SHELF_HINTS } from './referenceData.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WORDS_PER_PAGE = 300
const WORDS_PER_HOUR = 250 * 60 // 250 WPM avg reading speed
const WAR_AND_PEACE_PAGES = 1225

const shortTitle = (title) => String(title || '').split(' (')[0].trim() || String(title || '').trim()

const coverUrl = (book) => {
  const isbn = book.isbn13 || book.isbn
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false` : null
}

const bookCard = (b, extra = {}) => ({
  title: shortTitle(b.title),
  author: b.author,
  cover: coverUrl(b),
  year: b.originalPubYear ?? b.yearPublished ?? null,
  pages: b.pages ?? null,
  myRating: b.myRating || null,
  readCount: b.readCount || 0,
  ...extra,
})

function computeHallOfFame(read) {
  const favorite = [...read]
    .filter((b) => b.myRating > 0)
    .sort((a, b) => b.myRating - a.myRating || b.readCount - a.readCount)[0] ?? null

  const mostReread = [...read]
    .filter((b) => b.readCount > 1)
    .sort((a, b) => b.readCount - a.readCount || b.myRating - a.myRating)[0] ?? null

  const paged = read.filter((b) => b.pages > 0)
  const longest = [...paged].sort((a, b) => b.pages - a.pages)[0] ?? null
  const shortest = [...paged].sort((a, b) => a.pages - b.pages)[0] ?? null

  const withYear = read.filter((b) => b.originalPubYear !== null)
  const oldest = [...withYear].sort((a, b) => a.originalPubYear - b.originalPubYear)[0] ?? null
  const newest = [...withYear].sort((a, b) => b.originalPubYear - a.originalPubYear)[0] ?? null

  return {
    favorite: favorite ? bookCard(favorite) : null,
    mostReread: mostReread ? bookCard(mostReread) : null,
    longest: longest ? bookCard(longest) : null,
    shortest: shortest ? bookCard(shortest) : null,
    oldest: oldest ? bookCard(oldest, { year: oldest.originalPubYear }) : null,
    newest: newest ? bookCard(newest, { year: newest.originalPubYear }) : null,
  }
}

function computeAuthorStats(read) {
  const byAuthor = new Map()
  for (const b of read) {
    const name = b.author?.trim()
    if (!name || name === 'Unknown Author') continue
    if (!byAuthor.has(name)) byAuthor.set(name, { name, count: 0, ratings: [] })
    const entry = byAuthor.get(name)
    entry.count += 1
    if (b.myRating > 0) entry.ratings.push(b.myRating)
  }

  const all = [...byAuthor.values()].map((a) => ({
    name: a.name,
    count: a.count,
    ratedCount: a.ratings.length,
    avgRating: a.ratings.length
      ? Math.round((a.ratings.reduce((s, r) => s + r, 0) / a.ratings.length) * 100) / 100
      : null,
  }))

  const sortedByCount = [...all].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const top5Count = sortedByCount.slice(0, 5).reduce((s, a) => s + a.count, 0)
  const top5SharePct = read.length > 0 ? Math.round((top5Count / read.length) * 1000) / 10 : 0

  const mostLoved = [...all]
    .filter((a) => a.ratedCount >= 2 && a.avgRating !== null)
    .sort((a, b) => b.avgRating - a.avgRating || b.ratedCount - a.ratedCount)[0] ?? null

  return {
    distinctAuthors: all.length,
    top5SharePct,
    mostRead: sortedByCount[0] ?? null,
    mostLoved,
  }
}

function computeHotTakes(read) {
  const comparisons = []
  for (const b of read) {
    if (!b.myRating || b.myRating <= 0) continue
    const crowd = b.avgRating ?? matchPopularBook(b).entry?.avgRating ?? null
    if (!crowd || crowd <= 0) continue
    const diff = Math.round((b.myRating - crowd) * 100) / 100
    comparisons.push(bookCard(b, { crowdRating: Math.round(crowd * 100) / 100, diff }))
  }

  if (comparisons.length === 0) {
    return { nCompared: 0, contrarianScore: null, avgSignedDiff: null, lovedMore: null, pannedCrowd: null }
  }

  const lovedMore = [...comparisons].sort((a, b) => b.diff - a.diff)[0]
  const pannedCrowd = [...comparisons].sort((a, b) => a.diff - b.diff)[0]
  const avgAbsDiff = comparisons.reduce((s, c) => s + Math.abs(c.diff), 0) / comparisons.length
  const avgSignedDiff = comparisons.reduce((s, c) => s + c.diff, 0) / comparisons.length
  // 0 = perfectly matches crowd, 100 = average gap of 1.5+ stars
  const contrarianScore = Math.round(Math.min(100, (avgAbsDiff / 1.5) * 100))

  return {
    nCompared: comparisons.length,
    contrarianScore,
    avgSignedDiff: Math.round(avgSignedDiff * 100) / 100,
    lovedMore: lovedMore.diff > 0 ? lovedMore : null,
    pannedCrowd: pannedCrowd.diff < 0 ? pannedCrowd : null,
  }
}

function computeFunMath(read, toReadCount, totalPages) {
  // Pace over last 365 days relative to latest read date (or all-time span)
  const dated = read.filter((b) => b.dateRead).sort((a, b) => a.dateRead - b.dateRead)
  let pacePerYear = null
  let tbrClearanceYears = null
  if (dated.length >= 2) {
    const spanDays = Math.max(30, (dated[dated.length - 1] - dated[0]) / MS_PER_DAY)
    pacePerYear = Math.round((dated.length / (spanDays / 365.25)) * 10) / 10
    if (pacePerYear > 0 && toReadCount > 0) {
      tbrClearanceYears = Math.round((toReadCount / pacePerYear) * 10) / 10
    }
  }

  // Longest wait on TBR
  let longestWait = null
  for (const b of read) {
    if (!b.dateAdded || !b.dateRead) continue
    const days = Math.round((b.dateRead - b.dateAdded) / MS_PER_DAY)
    if (days >= 0 && (!longestWait || days > longestWait.days)) {
      longestWait = { title: shortTitle(b.title), author: b.author, days, years: Math.round((days / 365.25) * 10) / 10 }
    }
  }

  // Publishing time span + decade histogram
  const years = read.map((b) => b.originalPubYear).filter((y) => y !== null)
  let publishingSpan = null
  let decadeHistogram = []
  if (years.length > 0) {
    const min = Math.min(...years)
    const max = Math.max(...years)
    publishingSpan = { min, max, spanYears: max - min }

    const buckets = new Map()
    for (const b of read) {
      if (b.originalPubYear === null) continue
      const decade = Math.floor(b.originalPubYear / 10) * 10
      if (!buckets.has(decade)) buckets.set(decade, [])
      buckets.get(decade).push(shortTitle(b.title))
    }
    decadeHistogram = [...buckets.entries()]
      .sort((a, b) => a[0] - b[0])
      .slice(-10)
      .map(([decade, titles]) => ({
        label: decade < 0 ? `${Math.abs(decade)}s BCE` : `${decade}s`,
        count: titles.length,
        books: titles.slice(0, 8),
      }))
  }

  const estWords = totalPages * WORDS_PER_PAGE
  const estHours = Math.round(estWords / WORDS_PER_HOUR)
  const warAndPeaceStacks = Math.round((totalPages / WAR_AND_PEACE_PAGES) * 10) / 10

  return {
    pacePerYear,
    tbrClearanceYears,
    toReadCount,
    longestWait,
    pagesInContext: {
      totalPages,
      estWords,
      estHours,
      warAndPeaceStacks,
    },
    publishingSpan,
    decadeHistogram,
  }
}

function computeHabits(allBooks, read) {
  const dated = read.filter((b) => b.dateRead).sort((a, b) => a.dateRead - b.dateRead)

  const yearCounts = new Map()
  const monthCounts = new Map()
  const ymSet = new Set()

  for (const b of dated) {
    const y = b.dateRead.getUTCFullYear()
    const m = b.dateRead.getUTCMonth()
    yearCounts.set(y, (yearCounts.get(y) ?? 0) + 1)
    monthCounts.set(`${y}-${m}`, { year: y, month: m, count: (monthCounts.get(`${y}-${m}`)?.count ?? 0) + 1 })
    ymSet.add(y * 12 + m)
  }

  const bestYearEntry = [...yearCounts.entries()].sort((a, b) => b[1] - a[1])[0]
  const bestYear = bestYearEntry ? { year: bestYearEntry[0], count: bestYearEntry[1] } : null

  const busiestMonthEntry = [...monthCounts.values()].sort((a, b) => b.count - a.count)[0]
  const busiestMonth = busiestMonthEntry
    ? { label: `${MONTH_NAMES[busiestMonthEntry.month]} ${busiestMonthEntry.year}`, count: busiestMonthEntry.count }
    : null

  // Longest consecutive month streak & longest dry spell
  let longestStreakMonths = 0
  let longestDrySpellMonths = 0
  const sortedYm = [...ymSet].sort((a, b) => a - b)
  if (sortedYm.length > 0) {
    let curStreak = 1
    longestStreakMonths = 1
    for (let i = 1; i < sortedYm.length; i += 1) {
      const gap = sortedYm[i] - sortedYm[i - 1]
      if (gap === 1) {
        curStreak += 1
        if (curStreak > longestStreakMonths) longestStreakMonths = curStreak
      } else {
        curStreak = 1
        const dryMonths = gap - 1
        if (dryMonths > longestDrySpellMonths) longestDrySpellMonths = dryMonths
      }
    }
  }

  // Milestone books (50th, 100th, 150th, 200th, ...)
  const milestoneTargets = [50, 100, 150, 200, 300, 500]
  const milestones = milestoneTargets
    .filter((n) => dated.length >= n)
    .map((n) => ({
      number: n,
      title: shortTitle(dated[n - 1].title),
      author: dated[n - 1].author,
      year: dated[n - 1].dateRead.getUTCFullYear(),
    }))

  // First book added to library
  const addedSorted = allBooks
    .filter((b) => b.dateAdded)
    .sort((a, b) => a.dateAdded - b.dateAdded)
  const firstBook = addedSorted[0]
    ? {
        title: shortTitle(addedSorted[0].title),
        author: addedSorted[0].author,
        year: addedSorted[0].dateAdded.getUTCFullYear(),
      }
    : null

  return {
    bestYear,
    busiestMonth,
    longestStreakMonths,
    longestDrySpellMonths,
    milestones,
    firstBook,
  }
}

function computeSeriesStats(read) {
  const bySeries = new Map()
  for (const b of read) {
    if (!b.isSeries || !b.seriesName) continue
    const key = b.seriesName.trim()
    if (!bySeries.has(key)) bySeries.set(key, { name: key, count: 0, books: [] })
    const entry = bySeries.get(key)
    entry.count += 1
    entry.books.push(shortTitle(b.title))
  }

  const topSeries = [...bySeries.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5)

  return {
    longestSeries: topSeries[0] ?? null,
    topSeries,
  }
}

function computeAxisReceipts(allBooks, read) {
  const classics = read
    .filter(
      (b) =>
        (b.originalPubYear !== null && b.originalPubYear < 1970) ||
        b.shelves.some((s) => CLASSICS_SHELF_HINTS.has(s.trim().toLowerCase())) ||
        (Array.isArray(b.canonicalGenres) && b.canonicalGenres.includes('classics')),
    )
    .sort((a, b) => (a.originalPubYear ?? 9999) - (b.originalPubYear ?? 9999))
    .slice(0, 6)
    .map((b) => `${shortTitle(b.title)}${b.originalPubYear !== null ? ` (${b.originalPubYear})` : ''}`)

  const zeitgeist = []
  for (const b of read) {
    const m = matchPopularBook(b)
    if (m.matchType === 'id' || m.matchType === 'title') {
      zeitgeist.push(shortTitle(b.title))
    }
    if (zeitgeist.length >= 6) break
  }

  const longest = [...read]
    .filter((b) => b.pages > 0)
    .sort((a, b) => b.pages - a.pages)
    .slice(0, 5)
    .map((b) => `${shortTitle(b.title)} (${b.pages} pp)`)

  const rereads = [...read]
    .filter((b) => b.readCount > 1)
    .sort((a, b) => b.readCount - a.readCount)
    .slice(0, 5)
    .map((b) => `${shortTitle(b.title)} (${b.readCount}×)`)

  const tbrPairs = read
    .filter((b) => b.dateAdded && b.dateRead && b.dateRead >= b.dateAdded)
    .map((b) => ({ title: shortTitle(b.title), days: Math.round((b.dateRead - b.dateAdded) / MS_PER_DAY) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 5)
    .map((p) => `${p.title} (${p.days}d)`)

  const toughRatings = [...read]
    .filter((b) => b.myRating > 0)
    .sort((a, b) => a.myRating - b.myRating)
    .slice(0, 5)
    .map((b) => `${shortTitle(b.title)} (${b.myRating}★)`)

  const recentTbr = allBooks
    .filter((b) => b.exclusiveShelf === 'to-read')
    .slice(0, 5)
    .map((b) => shortTitle(b.title))

  return {
    classics_affinity: classics,
    zeitgeist,
    page_stamina: longest,
    comfort_reader: rereads,
    tbr_spontaneity: tbrPairs,
    critic_index: toughRatings,
    completion: recentTbr,
    genre_entropy_score: [],
  }
}

function computeBookLists(read) {
  const byAuthor = {}
  const byGenre = {}

  for (const b of read) {
    const title = shortTitle(b.title)
    const author = b.author?.trim()
    if (author && author !== 'Unknown Author') {
      if (!byAuthor[author]) byAuthor[author] = []
      if (byAuthor[author].length < 10) byAuthor[author].push(title)
    }

    const tags =
      Array.isArray(b.canonicalGenres) && b.canonicalGenres.length > 0
        ? b.canonicalGenres
        : b.shelves.map((s) => s.trim().toLowerCase()).filter(Boolean)

    for (const tag of new Set(tags)) {
      if (!byGenre[tag]) byGenre[tag] = []
      if (byGenre[tag].length < 10) byGenre[tag].push(title)
    }
  }

  return { byAuthor, byGenre }
}

export function buildInsights(allBooks, features) {
  const read = allBooks.filter((b) => b.exclusiveShelf === 'read')
  const { byAuthor, byGenre } = computeBookLists(read)
  return {
    hallOfFame: computeHallOfFame(read),
    authorStats: computeAuthorStats(read),
    hotTakes: computeHotTakes(read),
    funMath: computeFunMath(read, features.n_to_read, features.total_pages),
    habits: computeHabits(allBooks, read),
    seriesStats: computeSeriesStats(read),
    axisReceipts: computeAxisReceipts(allBooks, read),
    booksByAuthor: byAuthor,
    booksByGenre: byGenre,
  }
}
