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
    noiseFreq: number
    noiseQ: number
    noiseDur: number
    gain: number
    snapFreq?: number
  },
) {
  const {
    pitchStart,
    pitchEnd,
    bodyDur,
    noiseFreq,
    noiseQ,
    noiseDur,
    gain,
    snapFreq,
  } = options

  // Hollow wooden piece-on-board resonance
  const osc = audio.createOscillator()
  const bodyFilter = audio.createBiquadFilter()
  const bodyGain = audio.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pitchStart, at)
  osc.frequency.exponentialRampToValueAtTime(pitchEnd, at + bodyDur)

  bodyFilter.type = 'lowpass'
  bodyFilter.frequency.setValueAtTime(680, at)

  bodyGain.gain.setValueAtTime(0.0001, at)
  bodyGain.gain.linearRampToValueAtTime(0.28 * gain, at + 0.0025)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + bodyDur)

  osc.connect(bodyFilter)
  bodyFilter.connect(bodyGain)
  bodyGain.connect(audio.destination)
  osc.start(at)
  osc.stop(at + bodyDur + 0.01)

  // Crisp contact transient
  const noise = audio.createBufferSource()
  noise.buffer = getNoiseBuffer(audio)

  const band = audio.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(noiseFreq, at)
  band.Q.setValueAtTime(noiseQ, at)

  const noiseGain = audio.createGain()
  noiseGain.gain.setValueAtTime(0.0001, at)
  noiseGain.gain.linearRampToValueAtTime(0.32 * gain, at + 0.0012)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + noiseDur)

  noise.connect(band)
  band.connect(noiseGain)
  noiseGain.connect(audio.destination)
  noise.start(at)
  noise.stop(at + noiseDur + 0.01)

  // Optional sharp slap transient for captures
  if (snapFreq) {
    const snap = audio.createBufferSource()
    snap.buffer = getNoiseBuffer(audio)

    const high = audio.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.setValueAtTime(snapFreq, at)

    const snapGain = audio.createGain()
    snapGain.gain.setValueAtTime(0.0001, at)
    snapGain.gain.linearRampToValueAtTime(0.18 * gain, at + 0.001)
    snapGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.014)

    snap.connect(high)
    high.connect(snapGain)
    snapGain.connect(audio.destination)
    snap.start(at)
    snap.stop(at + 0.02)
  }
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
    pitchStart: 195,
    pitchEnd: 88,
    bodyDur: 0.042,
    noiseFreq: 1150,
    noiseQ: 1.5,
    noiseDur: 0.012,
    gain: 0.72,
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
    woodTap(audio, t, {
      pitchStart: 270,
      pitchEnd: 76,
      bodyDur: 0.065,
      noiseFreq: 2050,
      noiseQ: 1.1,
      noiseDur: 0.024,
      gain: isOpponent ? 1.05 : 1.18,
      snapFreq: 3100,
    })
  } else if (isCastle) {
    woodTap(audio, t, {
      pitchStart: 210,
      pitchEnd: 92,
      bodyDur: 0.044,
      noiseFreq: 1200,
      noiseQ: 1.5,
      noiseDur: 0.014,
      gain: 0.88,
    })
    woodTap(audio, t + 0.072, {
      pitchStart: 238,
      pitchEnd: 104,
      bodyDur: 0.044,
      noiseFreq: 1450,
      noiseQ: 1.6,
      noiseDur: 0.014,
      gain: 0.88,
    })
  } else {
    woodTap(audio, t, {
      pitchStart: isOpponent ? 185 : 215,
      pitchEnd: isOpponent ? 82 : 92,
      bodyDur: isOpponent ? 0.052 : 0.048,
      noiseFreq: isOpponent ? 1050 : 1280,
      noiseQ: 1.45,
      noiseDur: 0.015,
      gain: isOpponent ? 0.82 : 0.92,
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
