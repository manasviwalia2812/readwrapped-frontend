import booksImg from '../design/assets/books.png'
import logoImg from '../design/assets/logo.png'
import trendReaderIcon from '../design/mascots/trend_reader.png'
import fantasyIcon from '../design/genres/fantasy.png'
import classicsIcon from '../design/genres/classics.png'
import seriesBingerIcon from '../design/mascots/series_binger.png'
import { Diamond, Swoosh } from './Doodles.jsx'

const STEPS = [
  {
    number: '01',
    title: 'Export your Goodreads CSV',
    description:
      'On Goodreads desktop, go to My Books → Import and Export → Export Library to download your library file.',
    icon: booksImg,
    bg: 'var(--rw-sun)',
    rot: '-rotate-1',
  },
  {
    number: '02',
    title: 'Pick a year & upload',
    description:
      'Choose 2026, any previous year, or All time and drop your CSV. Everything is analyzed privately right in your browser.',
    icon: logoImg,
    bg: '#ffffff',
    rot: 'rotate-1',
  },
  {
    number: '03',
    title: 'Play your Wrapped story',
    description:
      'Step through an interactive, sound-backed reveal with falling books, a genre guessing game, confetti bombs, and a slot-machine persona reveal.',
    icon: trendReaderIcon,
    bg: 'var(--rw-primary)',
    dark: true,
    rot: '-rotate-1',
  },
  {
    number: '04',
    title: 'See your Top 5 Genres',
    description:
      'Your reads are mapped cleanly into 14 canonical genres via Open Library — complete with icons, descriptions, and book lists.',
    icon: fantasyIcon,
    bg: 'var(--rw-accent)',
    dark: true,
    rot: 'rotate-1',
  },
  {
    number: '05',
    title: 'Explore Hall of Fame & Hot Takes',
    description:
      'Discover your favorite book, longest read, oldest classic, biggest rating disagreements with Goodreads, and your decade breakdown.',
    icon: classicsIcon,
    bg: '#ffffff',
    rot: '-rotate-1',
  },
  {
    number: '06',
    title: 'Download & share any card',
    description:
      'Export any story slide or report card as a crisp PNG with the Reading Wrapped watermark — ready for Instagram Stories.',
    icon: seriesBingerIcon,
    bg: 'var(--rw-sun)',
    rot: 'rotate-1',
  },
]

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative mt-16 sm:mt-24 pt-12 pb-8 border-t border-[var(--rw-ink)]/10"
    >
      <Diamond color="var(--rw-accent)" size={16} className="hidden sm:block absolute top-14 right-8" />
      <Swoosh color="var(--rw-primary)" className="hidden sm:block absolute top-20 left-6 w-20 opacity-75" />

      <div className="text-center max-w-xl mx-auto mb-10">
        <span
          className="inline-flex px-4 py-1.5 rounded-full text-white font-display font-bold text-xs tracking-wider uppercase"
          style={{ backgroundColor: 'var(--rw-accent)' }}
        >
          How it works
        </span>
        <h2
          className="font-display font-bold text-4xl sm:text-5xl mt-4 leading-tight"
          style={{ color: 'var(--rw-primary)' }}
        >
          From CSV to shareable Wrapped
        </h2>
        <p className="text-sm sm:text-base font-medium text-[var(--rw-ink-muted)] mt-2">
          No sign-up, no server uploads — here’s everything you get in under a minute.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {STEPS.map((step) => (
          <div
            key={step.number}
            className={`sticker-card p-5 flex flex-col justify-between ${step.rot} hover:rotate-0 hover:-translate-y-1`}
            style={{
              backgroundColor: step.bg,
              color: step.dark ? '#ffffff' : 'var(--rw-ink)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="font-display font-bold text-xs px-2.5 py-1 rounded-full"
                style={{
                  backgroundColor: step.dark ? 'rgba(255,255,255,0.22)' : 'var(--rw-ink)',
                  color: '#ffffff',
                }}
              >
                {step.number}
              </span>
              <img
                src={step.icon}
                alt={step.title}
                className="w-12 h-12 object-contain shrink-0 drop-shadow-sm"
                loading="lazy"
              />
            </div>

            <div className="mt-4">
              <h3 className="font-display font-bold text-xl leading-tight">
                {step.title}
              </h3>
              <p
                className={`text-xs sm:text-sm font-medium mt-2 leading-relaxed ${
                  step.dark ? 'text-white/90' : 'text-[var(--rw-ink-muted)]'
                }`}
              >
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
