/**
 * Static, hand-curated reference tables used by the deterministic scoring engine.
 * Zero ML, zero external API calls — easy to extend or audit.
 */

/**
 * Normalizes titles/authors for resilient case- and punctuation-insensitive matching.
 * e.g. "Red, White & Royal Blue" -> "red white and royal blue"
 *      "V. E. Schwab" -> "v e schwab"
 */
export function normalizeText(raw = '') {
  return String(raw)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Titles widely associated with viral BookTok / BookTube popularity (2018-2026 era).
// Matched against the normalized title with any trailing "(Series, #N)" suffix removed.
const RAW_ZEITGEIST_TITLES = [
  'the song of achilles',
  'circe',
  'fourth wing',
  'iron flame',
  'onyx storm',
  'a court of thorns and roses',
  'a court of mist and fury',
  'a court of wings and ruin',
  'a court of frost and starlight',
  'a court of silver flames',
  'it ends with us',
  'it starts with us',
  'the seven husbands of evelyn hugo',
  'the love hypothesis',
  'verity',
  'ugly love',
  'reminders of him',
  'the hunger games',
  'throne of glass',
  'crown of midnight',
  'heir of fire',
  'shadow and bone',
  'six of crows',
  'crooked kingdom',
  'the cruel prince',
  'the invisible life of addie larue',
  'people we meet on vacation',
  'beach read',
  'book lovers',
  'twisted love',
  'haunting adeline',
  'the housemaid',
  'where the crawdads sing',
  'the silent patient',
  'the maid',
  'daisy jones & the six',
  'tomorrow, and tomorrow, and tomorrow',
  'babel',
  'a little life',
  'normal people',
  'conversations with friends',
  'red, white & royal blue',
  'the atlas six',
  'legendborn',
  'powerless',
  'divine rivals',
  'ruthless vows',
  'hello beautiful',
  'the woman in me',
  'yellowface',
  'iron widow',
]

// Authors closely associated with viral BookTok/BookTube catalogs.
// Note: Replaced misattributed "rin chupeco" from prototype with "xiran jay zhao" (Iron Widow).
const RAW_ZEITGEIST_AUTHORS = [
  'colleen hoover',
  'sarah j. maas',
  'rebecca yarros',
  'taylor jenkins reid',
  'emily henry',
  'freida mcfadden',
  'ali hazelwood',
  'madeline miller',
  'v.e. schwab',
  'leigh bardugo',
  'holly black',
  'elena armas',
  'ana huang',
  'tarryn fisher',
  'xiran jay zhao',
  'casey mcquiston',
  'r.f. kuang',
]

export const ZEITGEIST_TITLES = new Set(RAW_ZEITGEIST_TITLES.map(normalizeText))
export const ZEITGEIST_AUTHORS = new Set(RAW_ZEITGEIST_AUTHORS.map(normalizeText))

// Shelf/genre tags treated as explicit "classics" signals independent of pub year.
export const CLASSICS_SHELF_HINTS = new Set([
  'classic',
  'classics',
  'literary-fiction',
  'literature',
  'canon',
  '19th-century-classics',
  '20th-century-classics',
  'modern-classics',
])

// Goodreads exports user-created shelves rather than canonical genres.
// Filter out status/format/personal-management shelves so they don't distort entropy or "Top Shelves".
export const ADMIN_AND_NON_GENRE_SHELVES = new Set([
  'read',
  'to-read',
  'currently-reading',
  'on-hold',
  'dnf',
  'did-not-finish',
  'abandoned',
  'owned',
  'owned-books',
  'books-i-own',
  'my-books',
  'my-library',
  'library',
  'favorites',
  'favourites',
  'favorite',
  'favourite',
  'all-time-favorites',
  'all-time-favourites',
  'faves',
  'best-of',
  'kindle',
  'kindle-unlimited',
  'ku',
  'ebook',
  'e-book',
  'ebooks',
  'e-books',
  'audiobook',
  'audiobooks',
  'audio',
  'audible',
  'physical',
  'hardcover',
  'paperback',
  'signed',
  'arc',
  'arcs',
  'netgalley',
  'tbr',
  'to-buy',
  'wishlist',
  'wish-list',
  'borrowed',
  'loaned',
  'gift',
  'gifted',
  'book-club',
  'bookclub',
  'buddy-read',
  'reread',
  're-read',
  'rereads',
  're-reads',
  'reviewed',
  'default',
  'unshelved',
  'series',
  'standalone',
  'standalones',
  'short',
  'long',
  'unreleased',
  'upcoming',
  'challenge',
  'reading-challenge',
  'next-up',
  'priority',
  'maybe',
  'later',
  'home-library',
  'personal-library',
  'school',
  'college',
  'work',
  'for-later',
  'read-again',
  '5-stars',
  'five-stars',
  '4-stars',
  'four-stars',
])

const NON_GENRE_PATTERNS = [
  /^to-read/i,
  /^read-in-\d{4}/i,
  /^\d{4}-reads?$/i,
  /^(19|20)\d{2}$/,
  /^\d{4}-tbr$/i,
  /^\d-stars?$/i,
  /^dnf/i,
]

export function isFilteredShelf(shelf) {
  const key = String(shelf || '').trim().toLowerCase()
  if (!key) return true
  if (ADMIN_AND_NON_GENRE_SHELVES.has(key)) return true
  return NON_GENRE_PATTERNS.some((re) => re.test(key))
}

export function getCurrentYear() {
  return new Date().getFullYear()
}

export const REQUIRED_COLUMNS = ['Title', 'Author', 'Exclusive Shelf']

// Open Library returns messy library-catalog subjects ("FICTION / Fantasy / Epic",
// "Accessible book", "Protected DAISY"). Map them cleanly into 14 canonical genres.
export const CANONICAL_GENRE_RULES = [
  {
    genre: 'fantasy',
    label: 'Fantasy',
    keywords: [
      'fantasy', 'magic', 'wizards', 'dragons', 'fae', 'fairy tale', 'fairies',
      'mythology', 'sword and sorcery', 'epic fantasy', 'urban fantasy',
      'witchcraft', 'witches', 'supernatural', 'imaginary places', 'folklore',
    ],
  },
  {
    genre: 'sci-fi',
    label: 'Sci-Fi',
    keywords: [
      'science fiction', 'sci-fi', 'space opera', 'dystopia', 'dystopian',
      'cyberpunk', 'time travel', 'extraterrestrial', 'aliens', 'robots',
      'artificial intelligence', 'post-apocalyptic', 'speculative fiction',
      'interplanetary', 'life on other planets', 'genetic engineering',
    ],
  },
  {
    genre: 'romance',
    label: 'Romance',
    keywords: [
      'romance', 'love stories', 'romantic comedy', 'rom-com',
      'contemporary romance', 'historical romance', 'man-woman relationships',
      'enemies to lovers', 'dating', 'courtship', 'marriage', 'romantic suspense',
    ],
  },
  {
    genre: 'mystery-thriller',
    label: 'Mystery & Thriller',
    keywords: [
      'mystery', 'thriller', 'detective', 'suspense', 'crime fiction', 'murder',
      'whodunit', 'espionage', 'spy', 'police', 'investigation', 'noir',
      'psychological thriller', 'serial killer', 'forensic', 'heist',
    ],
  },
  {
    genre: 'horror',
    label: 'Horror',
    keywords: [
      'horror', 'ghost stories', 'ghosts', 'haunted', 'vampires', 'occult',
      'gothic fiction', 'gothic', 'macabre', 'monsters', 'zombies', 'paranormal',
    ],
  },
  {
    genre: 'historical-fiction',
    label: 'Historical Fiction',
    keywords: [
      'historical fiction', 'historical novels', 'world war', 'victorian',
      'medieval', 'ancient greece', 'ancient rome', 'regency', '19th century',
      '20th century', 'renaissance', 'civil war', 'period drama',
    ],
  },
  {
    genre: 'classics',
    label: 'Classics',
    keywords: [
      'classic', 'classics', 'world literature', 'epic poetry', 'greek literature',
      'english literature', 'french literature', 'russian literature',
      'american literature', 'canon', '19th-century classics',
    ],
  },
  {
    genre: 'literary-fiction',
    label: 'Literary Fiction',
    keywords: [
      'literary fiction', 'psychological fiction', 'bildungsroman',
      'coming of age', 'coming-of-age', 'satire', 'domestic fiction',
      'family saga', 'contemporary fiction', 'modern fiction', 'novels',
    ],
  },
  {
    genre: 'young-adult',
    label: 'Young Adult',
    keywords: [
      'young adult', 'ya fiction', 'juvenile fiction', 'teenagers', 'teenage',
      'high school', 'adolescence', 'coming of age',
    ],
  },
  {
    genre: 'biography-memoir',
    label: 'Biography & Memoir',
    keywords: [
      'biography', 'biographies', 'autobiography', 'memoir', 'memoirs',
      'personal narratives', 'diaries', 'letters', 'true story',
    ],
  },
  {
    genre: 'history',
    label: 'History',
    keywords: [
      'history', 'historiography', 'civilization', 'archaeology',
      'cultural history', 'military history', 'political history',
      'world history', 'ancient history',
    ],
  },
  {
    genre: 'philosophy-psychology',
    label: 'Philosophy & Psychology',
    keywords: [
      'philosophy', 'psychology', 'ethics', 'stoicism', 'existentialism',
      'cognitive', 'mental health', 'neuroscience', 'sociology', 'politics',
      'economics', 'self-help', 'personal growth', 'behavior',
    ],
  },
  {
    genre: 'poetry-drama',
    label: 'Poetry & Drama',
    keywords: [
      'poetry', 'poems', 'poets', 'drama', 'plays', 'theater', 'theatre',
      'tragedies', 'sonnets', 'verse', 'anthologies',
    ],
  },
  {
    genre: 'non-fiction',
    label: 'Non-Fiction',
    keywords: [
      'nonfiction', 'non-fiction', 'essays', 'journalism', 'science',
      'nature', 'true crime', 'technology', 'business', 'popular science',
      'cultural criticism', 'travel', 'cooking', 'art', 'music',
    ],
  },
]

const IGNORED_SUBJECT_PATTERNS = [
  /accessible book/i,
  /protected daisy/i,
  /in library/i,
  /lending library/i,
  /open library/i,
  /new york times bestseller/i,
  /^nyt:/i,
  /large type/i,
  /overdrive/i,
  /reading level/i,
  /translations? into/i,
  /award/i,
  /study guide/i,
  /sparknotes/i,
  /internet archive/i,
  /^fiction$/i,
  /^general$/i,
]

/**
 * Maps messy Open Library subjects into up to `maxGenres` clean canonical genre keys.
 * Returns e.g. ['fantasy', 'young-adult'].
 */
export function mapSubjectsToGenres(subjects, maxGenres = 2) {
  if (!Array.isArray(subjects) || subjects.length === 0) return []

  const scores = new Map()
  for (const raw of subjects) {
    const subject = String(typeof raw === 'string' ? raw : raw?.name ?? '')
      .trim()
      .toLowerCase()
    if (!subject || subject.length < 3) continue
    if (IGNORED_SUBJECT_PATTERNS.some((re) => re.test(subject))) continue

    for (const rule of CANONICAL_GENRE_RULES) {
      let matched = false
      for (const kw of rule.keywords) {
        if (subject.includes(kw)) {
          const weight = subject === kw ? 2 : 1
          scores.set(rule.genre, (scores.get(rule.genre) ?? 0) + weight)
          matched = true
          break
        }
      }
      if (matched && subject.startsWith(`${rule.genre} `)) {
        scores.set(rule.genre, (scores.get(rule.genre) ?? 0) + 1)
      }
    }
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maxGenres)
    .map(([genre]) => genre)
}
