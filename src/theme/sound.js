/**
 * Lightweight audio controller for Reading Wrapped background music & SFX.
 * Safely handles browser autoplay policies and supports instant mute/unmute.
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

let currentMusic = null
let currentMusicKey = null
let muted = false
const activeSfx = new Set()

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
  const audio = new Audio(src)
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
 * Plays a one-shot sound effect. Optionally stops it after `durationMs`
 * (useful for longer looping-style clips like typewriter.mp3 or counter.mp3).
 */
export function playSfx(key, { volume = 0.72, durationMs = null } = {}) {
  if (muted) return null
  const src = SFX_CLIPS[key]
  if (!src) return null

  const audio = new Audio(src)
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
