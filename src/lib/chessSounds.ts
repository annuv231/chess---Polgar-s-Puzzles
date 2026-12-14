import type { Move } from 'chess.js'

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext
}

let ctx: AudioContext | null = null
let noiseBuffer: AudioBuffer | null = null
let unlocked = false

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ?? (window as WebkitWindow).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  return ctx
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) {
    return noiseBuffer
  }
  const length = Math.floor(audio.sampleRate * 0.25)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  noiseBuffer = buffer
  return buffer
}

/** Call on user interaction so mobile and desktop browsers allow audio. */
export function unlockMoveSounds() {
  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  if (!unlocked) {
    unlocked = true
    try {
      const silent = audio.createBuffer(1, 1, audio.sampleRate)
      const src = audio.createBufferSource()
      src.buffer = silent
      src.connect(audio.destination)
      src.start(0)
    } catch {
      // Ignore if browser blocks buffer start before first gesture
    }
  }
}

function woodTap(
  audio: AudioContext,
  at: number,
  options: {
    pitchStart: number
    pitchEnd: number
    bodyDur: number
    bodyFilterFreq?: number
    noiseFreq: number
    noiseQ: number
    noiseDur: number
    gain: number
  },
) {
  const {
    pitchStart,
    pitchEnd,
    bodyDur,
    bodyFilterFreq = 580,
    noiseFreq,
    noiseQ,
    noiseDur,
    gain,
  } = options

  const osc = audio.createOscillator()
  const bodyFilter = audio.createBiquadFilter()
  const bodyGain = audio.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pitchStart, at)
  osc.frequency.exponentialRampToValueAtTime(pitchEnd, at + bodyDur)

  bodyFilter.type = 'lowpass'
  bodyFilter.frequency.setValueAtTime(bodyFilterFreq, at)

  bodyGain.gain.setValueAtTime(0.0001, at)
  bodyGain.gain.linearRampToValueAtTime(0.24 * gain, at + 0.002)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + bodyDur)

  osc.connect(bodyFilter)
  bodyFilter.connect(bodyGain)
  bodyGain.connect(audio.destination)
  osc.start(at)
  osc.stop(at + bodyDur + 0.01)

  const noise = audio.createBufferSource()
  noise.buffer = getNoiseBuffer(audio)

  const band = audio.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(noiseFreq, at)
  band.Q.setValueAtTime(noiseQ, at)

  const noiseGain = audio.createGain()
  noiseGain.gain.setValueAtTime(0.0001, at)
  noiseGain.gain.linearRampToValueAtTime(0.24 * gain, at + 0.0012)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + noiseDur)

  noise.connect(band)
  band.connect(noiseGain)
  noiseGain.connect(audio.destination)
  noise.start(at)
  noise.stop(at + noiseDur + 0.01)
}

function captureCrack(audio: AudioContext, at: number, gain: number) {
  // 1. Sharp crisp wood-on-wood strike crack
  const strike = audio.createBufferSource()
  strike.buffer = getNoiseBuffer(audio)
  const strikeFilter = audio.createBiquadFilter()
  strikeFilter.type = 'bandpass'
  strikeFilter.frequency.setValueAtTime(2800, at)
  strikeFilter.Q.setValueAtTime(0.85, at)
  const strikeGain = audio.createGain()
  strikeGain.gain.setValueAtTime(0.0001, at)
  strikeGain.gain.linearRampToValueAtTime(0.55 * gain, at + 0.001)
  strikeGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.024)
  strike.connect(strikeFilter)
  strikeFilter.connect(strikeGain)
  strikeGain.connect(audio.destination)
  strike.start(at)
  strike.stop(at + 0.03)

  // 2. High crisp snap edge
  const snap = audio.createBufferSource()
  snap.buffer = getNoiseBuffer(audio)
  const snapFilter = audio.createBiquadFilter()
  snapFilter.type = 'highpass'
  snapFilter.frequency.setValueAtTime(4200, at)
  const snapGain = audio.createGain()
  snapGain.gain.setValueAtTime(0.0001, at)
  snapGain.gain.linearRampToValueAtTime(0.3 * gain, at + 0.001)
  snapGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.016)
  snap.connect(snapFilter)
  snapFilter.connect(snapGain)
  snapGain.connect(audio.destination)
  snap.start(at)
  snap.stop(at + 0.022)

  // 3. Heavy punchy low thud
  const thud = audio.createOscillator()
  const thudFilter = audio.createBiquadFilter()
  const thudGain = audio.createGain()
  thud.type = 'sawtooth'
  thud.frequency.setValueAtTime(340, at)
  thud.frequency.exponentialRampToValueAtTime(58, at + 0.08)
  thudFilter.type = 'lowpass'
  thudFilter.frequency.setValueAtTime(880, at)
  thudGain.gain.setValueAtTime(0.0001, at)
  thudGain.gain.linearRampToValueAtTime(0.32 * gain, at + 0.002)
  thudGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.085)
  thud.connect(thudFilter)
  thudFilter.connect(thudGain)
  thudGain.connect(audio.destination)
  thud.start(at)
  thud.stop(at + 0.095)

  // 4. Secondary piece-knocking clack ~16ms later
  const knockAt = at + 0.016
  const knock = audio.createBufferSource()
  knock.buffer = getNoiseBuffer(audio)
  const knockFilter = audio.createBiquadFilter()
  knockFilter.type = 'bandpass'
  knockFilter.frequency.setValueAtTime(1650, knockAt)
  knockFilter.Q.setValueAtTime(1.2, knockAt)
  const knockGain = audio.createGain()
  knockGain.gain.setValueAtTime(0.0001, knockAt)
  knockGain.gain.linearRampToValueAtTime(0.28 * gain, knockAt + 0.0015)
  knockGain.gain.exponentialRampToValueAtTime(0.0001, knockAt + 0.022)
  knock.connect(knockFilter)
  knockFilter.connect(knockGain)
  knockGain.connect(audio.destination)
  knock.start(knockAt)
  knock.stop(knockAt + 0.028)
}

function chimeTone(
  audio: AudioContext,
  at: number,
  frequency: number,
  durationSec: number,
  volume: number,
) {
  const osc = audio.createOscillator()
  const gain = audio.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(frequency, at)

  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.linearRampToValueAtTime(volume, at + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + durationSec)

  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(at)
  osc.stop(at + durationSec + 0.01)
}

export function playStepSound() {
  unlockMoveSounds()
  const audio = getContext()
  if (!audio) return
  const t = audio.currentTime
  woodTap(audio, t, {
    pitchStart: 175,
    pitchEnd: 82,
    bodyDur: 0.038,
    noiseFreq: 950,
    noiseQ: 1.5,
    noiseDur: 0.011,
    gain: 0.65,
  })
}

export function playMoveSound(
  move: Move,
  options?: { isOpponent?: boolean },
) {
  unlockMoveSounds()
  const audio = getContext()
  if (!audio) return

  const t = audio.currentTime
  const isOpponent = options?.isOpponent ?? false
  const captured = Boolean(move.captured)
  const isCastle = move.flags.includes('k') || move.flags.includes('q')
  const isPromotion = Boolean(move.promotion)
  const isCheckmate = move.san.includes('#')
  const isCheck = isCheckmate || move.san.includes('+')

  if (captured) {
    captureCrack(audio, t, isOpponent ? 0.92 : 1.05)
  } else if (isCastle) {
    woodTap(audio, t, {
      pitchStart: 190,
      pitchEnd: 86,
      bodyDur: 0.042,
      noiseFreq: 1000,
      noiseQ: 1.5,
      noiseDur: 0.012,
      gain: 0.85,
    })
    woodTap(audio, t + 0.075, {
      pitchStart: 220,
      pitchEnd: 98,
      bodyDur: 0.042,
      noiseFreq: 1200,
      noiseQ: 1.6,
      noiseDur: 0.012,
      gain: 0.85,
    })
  } else {
    woodTap(audio, t, {
      pitchStart: isOpponent ? 168 : 192,
      pitchEnd: isOpponent ? 78 : 88,
      bodyDur: 0.042,
      noiseFreq: isOpponent ? 880 : 1020,
      noiseQ: 1.5,
      noiseDur: 0.011,
      gain: isOpponent ? 0.78 : 0.86,
    })
  }

  if (isPromotion) {
    chimeTone(audio, t + 0.012, 587.33, 0.09, 0.1)
    chimeTone(audio, t + 0.065, 880, 0.14, 0.12)
  }

  if (isCheck) {
    chimeTone(audio, t + 0.008, 932.33, 0.15, 0.12)
    chimeTone(audio, t + 0.008, 1864.66, 0.09, 0.04)
    if (isCheckmate) {
      chimeTone(audio, t + 0.085, 1174.66, 0.22, 0.12)
    }
  }
}
