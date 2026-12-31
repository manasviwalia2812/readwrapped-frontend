/**
 * Mobile-reliable Web Audio API engine for Reading Wrapped music & SFX.
 * Why Web Audio API instead of HTMLAudioElement?
 * - Mobile Chrome & iOS Safari block `new Audio().play()` inside setTimeout().
 * - With Web Audio API, ONE `ctx.resume()` inside the user's tap/upload gesture
 *   unlocks ALL future music & overlapping SFX with zero lag — even on fresh
 *   uncached mobile browsers.
 * - Preloading fetches + decodes every MP3 straight into RAM during the loader.
 */
import introMusic from '../design/audio/1.intro.mp3'
import booksReadMusic from '../design/audio/2.booksread.mp3'
import guessGenreMusic from '../design/audio/3.guessgenre.mp3'
import confettiSfx from '../design/audio/confetti.mp3'
import correctSfx from '../design/audio/correct.mp3'
import wrongSfx from '../design/audio/wrong.mp3'
import counterSfx from '../design/audio/counter.mp3'
import objectFallSfx from '../design/audio/objectfall.mp3'
import pageFlipSfx from '../design/audio/page_flip.mp3'
import punchSfx from '../design/audio/punch.mp3'
import slotMachineSfx from '../design/audio/slotmachine.mp3'
import stackFallingSfx from '../design/audio/stackfalling.mp3'
import typewriterSfx from '../design/audio/typewriter.mp3'

const MUSIC_TRACKS = {
  intro: introMusic,
  booksread: booksReadMusic,
  guessgenre: guessGenreMusic,
}

const SFX_CLIPS = {
  confetti: confettiSfx,
  correct: correctSfx,
  wrong: wrongSfx,
  counter: counterSfx,
  objectfall: objectFallSfx,
  pageflip: pageFlipSfx,
  punch: punchSfx,
  slotmachine: slotMachineSfx,
  stackfalling: stackFallingSfx,
  typewriter: typewriterSfx,
}

let audioCtx = null
const buffers = new Map()
let currentMusicSource = null
let currentMusicGain = null
let currentMusicKey = null
let muted = false
const activeSfx = new Set()

function getAudioContext() {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    audioCtx = new Ctx()
  }
  return audioCtx
}

/**
 * Call inside any user gesture (file upload, button click, screen tap).
 * Permanently unlocks Web Audio playback on mobile Chrome & iOS Safari.
 */
export function unlockAudio() {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  try {
    // Silent 1-sample buffer guarantees unlock on iOS Safari
    const silent = ctx.createBuffer(1, 1, 22050)
    const src = ctx.createBufferSource()
    src.buffer = silent
    src.connect(ctx.destination)
    src.start(0)
  } catch {
    // Ignore
  }
}

async function fetchAndDecode(key, url, signal) {
  const ctx = getAudioContext()
  if (!ctx) return null
  try {
    const res = await fetch(url, { signal })
    if (!res.ok) return null
    const arrayBuf = await res.arrayBuffer()
    const decoded = await ctx.decodeAudioData(arrayBuf)
    buffers.set(key, decoded)
    return decoded
  } catch {
    return null
  }
}

/**
 * Downloads & decodes all 13 audio files into memory during the loader screen.
 */
export async function preloadAllAudio({ onProgress, signal } = {}) {
  const entries = [
    ...Object.entries(MUSIC_TRACKS).map(([k, url]) => ({ key: `music:${k}`, url })),
    ...Object.entries(SFX_CLIPS).map(([k, url]) => ({ key: `sfx:${k}`, url })),
  ]

  let done = 0
  onProgress?.({ phase: 'audio', done: 0, total: entries.length, matched: 0 })

  await Promise.all(
    entries.map(async (item) => {
      if (signal?.aborted) return
      if (!buffers.has(item.key)) {
        await fetchAndDecode(item.key, item.url, signal)
      }
      done += 1
      onProgress?.({ phase: 'audio', done, total: entries.length, matched: done })
    }),
  )
}

export function isAudioMuted() {
  return muted
}

export function setAudioMuted(nextMuted) {
  muted = Boolean(nextMuted)
  if (currentMusicGain) {
    currentMusicGain.gain.value = muted ? 0 : 0.42
  }
  if (muted) {
    activeSfx.forEach((src) => {
      try {
        src.stop()
      } catch {
        // ignore
      }
    })
    activeSfx.clear()
  }
}

export function playMusic(key, { volume = 0.42, loop = true } = {}) {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})

  if (currentMusicKey === key && currentMusicSource) {
    if (currentMusicGain) currentMusicGain.gain.value = muted ? 0 : volume
    return
  }

  stopMusic()
  const buffer = buffers.get(`music:${key}`)
  if (!buffer) {
    // Fallback if a track hasn't finished decoding yet
    const url = MUSIC_TRACKS[key]
    if (url) {
      fetchAndDecode(`music:${key}`, url).then((decoded) => {
        if (decoded && currentMusicKey === null) {
          playMusic(key, { volume, loop })
        }
      })
    }
    return
  }

  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = loop

  const gain = ctx.createGain()
  gain.gain.value = muted ? 0 : volume

  source.connect(gain)
  gain.connect(ctx.destination)
  source.start(0)

  currentMusicSource = source
  currentMusicGain = gain
  currentMusicKey = key
}

export function stopMusic() {
  if (currentMusicSource) {
    try {
      currentMusicSource.stop()
      currentMusicSource.disconnect()
    } catch {
      // ignore
    }
    currentMusicSource = null
    currentMusicGain = null
    currentMusicKey = null
  }
}

/**
 * Plays a decoded SFX buffer instantaneously with zero lag.
 * Safe inside setTimeout() and requestAnimationFrame() on mobile browsers.
 */
export function playSfx(key, { volume = 0.72, durationMs = null } = {}) {
  if (muted) return null
  const ctx = getAudioContext()
  if (!ctx) return null
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})

  const buffer = buffers.get(`sfx:${key}`)
  if (!buffer) return null

  const source = ctx.createBufferSource()
  source.buffer = buffer

  const gain = ctx.createGain()
  gain.gain.value = volume

  source.connect(gain)
  gain.connect(ctx.destination)
  activeSfx.add(source)

  let stopTimer = null
  const cleanup = () => {
    if (stopTimer) clearTimeout(stopTimer)
    activeSfx.delete(source)
  }

  source.onended = cleanup
  source.start(0)

  if (durationMs && durationMs > 0) {
    stopTimer = setTimeout(() => {
      try {
        source.stop()
      } catch {
        // ignore
      }
      cleanup()
    }, durationMs)
  }

  return () => {
    try {
      source.stop()
    } catch {
      // ignore
    }
    cleanup()
  }
}
