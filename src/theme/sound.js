/**
 * Preloaded audio controller for Reading Wrapped background music & SFX.
 * - Preloads all 13 audio files during the loader screen so playback is instant (zero lag).
 * - Clones preloaded SFX nodes so overlapping sound effects never cut each other off.
 * - Supports browser audio unlock on first user gesture + instant mute/unmute.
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

const preloadedMusic = new Map()
const preloadedSfx = new Map()
let currentMusic = null
let currentMusicKey = null
let muted = false
let unlocked = false
const activeSfx = new Set()

function preloadSingle(src, timeoutMs = 4500) {
  return new Promise((resolve) => {
    const audio = new Audio()
    audio.preload = 'auto'
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(audio)
    }
    const timer = setTimeout(done, timeoutMs)
    audio.addEventListener('canplaythrough', done, { once: true })
    audio.addEventListener('loadeddata', done, { once: true })
    audio.addEventListener('error', done, { once: true })
    audio.src = src
    audio.load()
  })
}

/**
 * Preloads all background tracks and SFX before the story starts.
 */
export async function preloadAllAudio({ onProgress, signal } = {}) {
  const entries = [
    ...Object.entries(MUSIC_TRACKS).map(([k, src]) => ({ type: 'music', key: k, src })),
    ...Object.entries(SFX_CLIPS).map(([k, src]) => ({ type: 'sfx', key: k, src })),
  ]

  let done = 0
  onProgress?.({ phase: 'audio', done: 0, total: entries.length, matched: 0 })

  await Promise.all(
    entries.map(async (item) => {
      if (signal?.aborted) return
      const store = item.type === 'music' ? preloadedMusic : preloadedSfx
      if (!store.has(item.key)) {
        const audio = await preloadSingle(item.src)
        store.set(item.key, audio)
      }
      done += 1
      onProgress?.({ phase: 'audio', done, total: entries.length, matched: done })
    }),
  )
}

/**
 * Unlocks audio playback on browsers that require a user gesture.
 */
export function unlockAudio() {
  if (unlocked) return
  unlocked = true
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (AudioCtx) {
      const ctx = new AudioCtx()
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      gain.gain.value = 0
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(0)
      osc.stop(0.01)
    }
  } catch {
    // Ignore if AudioContext is unavailable
  }
}

export function isAudioMuted() {
  return muted
}

export function setAudioMuted(nextMuted) {
  muted = Boolean(nextMuted)
  if (currentMusic) {
    currentMusic.muted = muted
  }
  if (muted) {
    activeSfx.forEach((a) => {
      try {
        a.pause()
      } catch {
        // ignore
      }
    })
    activeSfx.clear()
  }
}

export function playMusic(key, { volume = 0.42, loop = true } = {}) {
  const src = MUSIC_TRACKS[key]
  if (!src) return
  if (currentMusicKey === key && currentMusic) {
    currentMusic.muted = muted
    return
  }

  stopMusic()
  const base = preloadedMusic.get(key)
  const audio = base ? base.cloneNode() : new Audio(src)
  audio.loop = loop
  audio.volume = volume
  audio.muted = muted
  currentMusic = audio
  currentMusicKey = key
  audio.play().catch(() => {
    // Browser blocked autoplay before user gesture
  })
}

export function stopMusic() {
  if (currentMusic) {
    try {
      currentMusic.pause()
      currentMusic.currentTime = 0
    } catch {
      // ignore
    }
    currentMusic = null
    currentMusicKey = null
  }
}

/**
 * Plays a preloaded one-shot sound effect instantaneously.
 * Supports optional `durationMs` to stop longer clips like counter.mp3 / typewriter.mp3.
 */
export function playSfx(key, { volume = 0.72, durationMs = null } = {}) {
  if (muted) return null
  const src = SFX_CLIPS[key]
  if (!src) return null

  const base = preloadedSfx.get(key)
  const audio = base ? base.cloneNode() : new Audio(src)
  audio.volume = volume
  activeSfx.add(audio)

  let stopTimer = null
  const cleanup = () => {
    if (stopTimer) clearTimeout(stopTimer)
    activeSfx.delete(audio)
  }

  audio.addEventListener('ended', cleanup, { once: true })
  audio.play().catch(cleanup)

  if (durationMs && durationMs > 0) {
    stopTimer = setTimeout(() => {
      try {
        audio.pause()
      } catch {
        // ignore
      }
      cleanup()
    }, durationMs)
  }

  return () => {
    try {
      audio.pause()
    } catch {
      // ignore
    }
    cleanup()
  }
}
