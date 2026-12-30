import biographyIcon from '../design/genres/biography.png'
import classicsIcon from '../design/genres/classics.png'
import fantasyIcon from '../design/genres/fantasy.png'
import historicalFictionIcon from '../design/genres/historical_fiction.png'
import historyIcon from '../design/genres/history.png'
import horrorIcon from '../design/genres/horror.png'
import literaryFictionIcon from '../design/genres/literary_fiction.png'
import mysteryThrillerIcon from '../design/genres/mystery_thriller.png'
import nonFictionIcon from '../design/genres/non_fiction.png'
import philosophyIcon from '../design/genres/philosophy.png'
import poetryIcon from '../design/genres/poetry.png'
import romanceIcon from '../design/genres/romance.png'
import sciFiIcon from '../design/genres/sci-fi.png'
import yaIcon from '../design/genres/ya.png'

export const GENRE_META = {
  fantasy: {
    label: 'Fantasy',
    description: 'Magic, quests and worlds with their own rules.',
    icon: fantasyIcon,
  },
  'sci-fi': {
    label: 'Sci-Fi',
    description: 'Future tech, space travel and what-ifs about us.',
    icon: sciFiIcon,
  },
  romance: {
    label: 'Romance',
    description: 'Slow burns, big feelings and well-earned happily ever afters.',
    icon: romanceIcon,
  },
  'mystery-thriller': {
    label: 'Mystery & Thriller',
    description: 'Twists, alibis and pages turned past midnight.',
    icon: mysteryThrillerIcon,
  },
  horror: {
    label: 'Horror',
    description: 'Late-night chills, creaking doors and things in the dark.',
    icon: horrorIcon,
  },
  'historical-fiction': {
    label: 'Historical Fiction',
    description: 'Borrowed time machines dressed in period detail.',
    icon: historicalFictionIcon,
  },
  classics: {
    label: 'Classics',
    description: 'Stories that refused to go out of print.',
    icon: classicsIcon,
  },
  'literary-fiction': {
    label: 'Literary Fiction',
    description: 'Sharp prose, messy people and quiet revelations.',
    icon: literaryFictionIcon,
  },
  'young-adult': {
    label: 'Young Adult',
    description: 'First loves, high stakes and coming-of-age drama.',
    icon: yaIcon,
  },
  'biography-memoir': {
    label: 'Biography & Memoir',
    description: 'Real lives, told in their own words and scars.',
    icon: biographyIcon,
  },
  history: {
    label: 'History',
    description: 'The true stories that shaped where we ended up.',
    icon: historyIcon,
  },
  'philosophy-psychology': {
    label: 'Philosophy & Psychology',
    description: 'Big questions about minds, meaning and how to live.',
    icon: philosophyIcon,
  },
  'poetry-drama': {
    label: 'Poetry & Drama',
    description: 'Every line chosen to hit twice as hard.',
    icon: poetryIcon,
  },
  'non-fiction': {
    label: 'Non-Fiction',
    description: 'Curiosity turned into deep dives and dog-eared notes.',
    icon: nonFictionIcon,
  },
}

const FALLBACK_LABELS = {
  ya: 'Young Adult',
  scifi: 'Sci-Fi',
  nonfiction: 'Non-Fiction',
  'rom-com': 'Rom-Com',
  lgbtq: 'LGBTQ',
  'russian-lit': 'Russian Lit',
}

export function getGenreMeta(rawKey) {
  const key = String(rawKey || '').trim().toLowerCase()
  if (GENRE_META[key]) return GENRE_META[key]
  const label =
    FALLBACK_LABELS[key] ??
    key
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  return {
    label: label || 'Books',
    description: 'A shelf tag that kept showing up in your reading history.',
    icon: null,
  }
}
