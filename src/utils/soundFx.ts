import type { ChaosFxId, SoundboxPad, SoundboxSynthId } from '../types/studio'

let sharedAudioCtx: AudioContext | null = null
const activeAudioElements = new Set<HTMLAudioElement>()
const activeStopCallbacks = new Set<() => void>()

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx()
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => undefined)
  }
  return sharedAudioCtx
}

function registerOscillatorCleanup(
  osc: OscillatorNode,
  gain: GainNode,
  ctx: AudioContext,
): void {
  const stopFn = () => {
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime)
      gain.gain.setValueAtTime(0.0001, ctx.currentTime)
      osc.stop()
      osc.disconnect()
      gain.disconnect()
    } catch {
      // Oscillator already ended
    }
    activeStopCallbacks.delete(stopFn)
  }
  activeStopCallbacks.add(stopFn)
  osc.onended = () => {
    activeStopCallbacks.delete(stopFn)
  }
}

/**
 * Immediately halts all active synthesized audio nodes, HTMLAudioElements, and Web Speech TTS.
 */
export function stopAllSoundboxAudio(): void {
  for (const stopFn of Array.from(activeStopCallbacks)) {
    stopFn()
  }
  activeStopCallbacks.clear()

  for (const audio of Array.from(activeAudioElements)) {
    try {
      audio.pause()
      audio.currentTime = 0
    } catch {
      // Ignore cleanup errors
    }
  }
  activeAudioElements.clear()

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore
    }
  }
}

/**
 * Plays a sleek multi-note Obsidian/Lime digital chime via Web Audio API.
 */
export function playUpiTipChime(muted = false): void {
  if (muted) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [587.33, 880, 1174.66]

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = idx === 2 ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.065)

      gain.gain.setValueAtTime(0.0001, now + idx * 0.065)
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.065 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.48)

      osc.connect(gain)
      gain.connect(ctx.destination)
      registerOscillatorCleanup(osc, gain, ctx)

      osc.start(now + idx * 0.065)
      osc.stop(now + idx * 0.065 + 0.5)
    })
  } catch {
    // Audio playback is optional when browser policy restricts context
  }
}

export interface SpeakTipOptions {
  pitch?: number
  rate?: number
  volume?: number
}

/**
 * Speaks a short TTS tip message using Web Speech API when available.
 */
export function speakTipMessage(
  text: string,
  muted = false,
  options?: SpeakTipOptions,
): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = options?.rate ?? 1.05
    utterance.pitch = options?.pitch ?? 1.0
    utterance.volume = options?.volume ?? 0.85
    window.speechSynthesis.speak(utterance)
  } catch {
    // Graceful no-op when speech synthesis is unavailable
  }
}

/**
 * Synthesizes subtle audio accents for Screen Chaos FX events.
 */
export function playChaosSound(fx: ChaosFxId, muted = false): void {
  if (muted) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime

    if (fx === 'shake') {
      playVineBoomSound(false, 0.85)
      return
    }

    if (fx === 'flashbang') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(2400, now)
      osc.frequency.exponentialRampToValueAtTime(1600, now + 0.55)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6)
      osc.connect(gain)
      gain.connect(ctx.destination)
      registerOscillatorCleanup(osc, gain, ctx)
      osc.start(now)
      osc.stop(now + 0.62)
      return
    }

    if (fx === 'glitch') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(420, now)
      osc.frequency.setValueAtTime(190, now + 0.06)
      osc.frequency.setValueAtTime(640, now + 0.12)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
      osc.connect(gain)
      gain.connect(ctx.destination)
      registerOscillatorCleanup(osc, gain, ctx)
      osc.start(now)
      osc.stop(now + 0.27)
      return
    }

    const notes = [659.25, 987.77, 1318.51]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now + idx * 0.04)
      gain.gain.setValueAtTime(0.1, now + idx * 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      registerOscillatorCleanup(osc, gain, ctx)
      osc.start(now + idx * 0.04)
      osc.stop(now + idx * 0.04 + 0.26)
    })
  } catch {
    // Graceful no-op
  }
}

/**
 * Synthesizes a punchy sub-bass "Vine Boom" thud using Web Audio API.
 */
export function playVineBoomSound(muted = false, volume = 1): void {
  if (muted) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const scale = Math.max(0.01, Math.min(1, volume))

    const subOsc = ctx.createOscillator()
    const subGain = ctx.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.setValueAtTime(155, now)
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.36)

    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(0.55 * scale, now + 0.014)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82)

    subOsc.connect(subGain)
    subGain.connect(ctx.destination)
    registerOscillatorCleanup(subOsc, subGain, ctx)
    subOsc.start(now)
    subOsc.stop(now + 0.85)

    const punchOsc = ctx.createOscillator()
    const punchGain = ctx.createGain()
    punchOsc.type = 'triangle'
    punchOsc.frequency.setValueAtTime(210, now)
    punchOsc.frequency.exponentialRampToValueAtTime(48, now + 0.14)

    punchGain.gain.setValueAtTime(0.32 * scale, now)
    punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)

    punchOsc.connect(punchGain)
    punchGain.connect(ctx.destination)
    registerOscillatorCleanup(punchOsc, punchGain, ctx)
    punchOsc.start(now)
    punchOsc.stop(now + 0.2)
  } catch {
    // Graceful fallback
  }
}

function playSynthSequence(
  notes: Array<{ freq: number; endFreq?: number; start: number; dur: number; type: OscillatorType; peak: number }>,
  volume: number,
): void {
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  const scale = Math.max(0.01, Math.min(1, volume))

  for (const n of notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = n.type
    osc.frequency.setValueAtTime(n.freq, now + n.start)
    if (n.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(n.endFreq, now + n.start + n.dur)
    }
    gain.gain.setValueAtTime(0.0001, now + n.start)
    gain.gain.linearRampToValueAtTime(n.peak * scale, now + n.start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur)

    osc.connect(gain)
    gain.connect(ctx.destination)
    registerOscillatorCleanup(osc, gain, ctx)
    osc.start(now + n.start)
    osc.stop(now + n.start + n.dur + 0.03)
  }
}

/**
 * Plays synthesized offline audio for built-in Soundbox & Meme starter pads.
 */
export function playSoundboxSynth(
  synthId: SoundboxSynthId,
  volume = 0.85,
  muted = false,
): void {
  if (muted || volume <= 0) return
  try {
    switch (synthId) {
      case 'vine-boom':
        playVineBoomSound(false, volume)
        return
      case 'airhorn':
        playSynthSequence(
          [
            { freq: 440, start: 0, dur: 0.14, type: 'sawtooth', peak: 0.14 },
            { freq: 554.37, start: 0, dur: 0.14, type: 'sawtooth', peak: 0.12 },
            { freq: 440, start: 0.17, dur: 0.14, type: 'sawtooth', peak: 0.14 },
            { freq: 554.37, start: 0.17, dur: 0.14, type: 'sawtooth', peak: 0.12 },
            { freq: 440, start: 0.34, dur: 0.48, type: 'sawtooth', peak: 0.16 },
            { freq: 554.37, start: 0.34, dur: 0.48, type: 'sawtooth', peak: 0.14 },
            { freq: 659.25, start: 0.34, dur: 0.48, type: 'sawtooth', peak: 0.11 },
          ],
          volume,
        )
        return
      case 'sad-violin':
        playSynthSequence(
          [
            { freq: 523.25, endFreq: 493.88, start: 0, dur: 0.42, type: 'triangle', peak: 0.2 },
            { freq: 466.16, endFreq: 440, start: 0.44, dur: 0.45, type: 'triangle', peak: 0.18 },
            { freq: 415.3, endFreq: 392, start: 0.92, dur: 0.58, type: 'triangle', peak: 0.16 },
          ],
          volume,
        )
        return
      case 'bruh':
        playSynthSequence(
          [
            { freq: 145, endFreq: 94, start: 0, dur: 0.46, type: 'sawtooth', peak: 0.22 },
            { freq: 290, endFreq: 186, start: 0, dur: 0.38, type: 'triangle', peak: 0.12 },
          ],
          volume,
        )
        return
      case 'cash-register':
        playSynthSequence(
          [
            { freq: 1318.51, start: 0, dur: 0.1, type: 'triangle', peak: 0.16 },
            { freq: 1975.53, start: 0.09, dur: 0.36, type: 'sine', peak: 0.24 },
            { freq: 2637.02, start: 0.11, dur: 0.42, type: 'sine', peak: 0.18 },
          ],
          volume,
        )
        return
      case 'dramatic-reveal':
        playSynthSequence(
          [
            { freq: 110, endFreq: 220, start: 0, dur: 0.42, type: 'sawtooth', peak: 0.14 },
            { freq: 220, start: 0.42, dur: 0.65, type: 'triangle', peak: 0.28 },
            { freq: 329.63, start: 0.42, dur: 0.65, type: 'sawtooth', peak: 0.12 },
            { freq: 440, start: 0.42, dur: 0.65, type: 'sine', peak: 0.16 },
          ],
          volume,
        )
        return
      case 'emotional-damage':
        playVineBoomSound(false, volume * 0.9)
        playSynthSequence(
          [
            { freq: 620, endFreq: 260, start: 0.05, dur: 0.35, type: 'sawtooth', peak: 0.14 },
          ],
          volume,
        )
        return
      case 'gg-ez':
        playSynthSequence(
          [
            { freq: 523.25, start: 0, dur: 0.1, type: 'triangle', peak: 0.2 },
            { freq: 659.25, start: 0.1, dur: 0.1, type: 'triangle', peak: 0.2 },
            { freq: 783.99, start: 0.2, dur: 0.12, type: 'triangle', peak: 0.22 },
            { freq: 1046.5, start: 0.32, dur: 0.38, type: 'triangle', peak: 0.24 },
          ],
          volume,
        )
        return
      case 'clutch-god':
        playSynthSequence(
          [
            { freq: 180, endFreq: 880, start: 0, dur: 0.26, type: 'sawtooth', peak: 0.14 },
            { freq: 120, endFreq: 42, start: 0.24, dur: 0.42, type: 'sine', peak: 0.38 },
            { freq: 880, start: 0.26, dur: 0.36, type: 'triangle', peak: 0.18 },
          ],
          volume,
        )
        return
      case 'skill-issue':
        playSynthSequence(
          [
            { freq: 311.13, start: 0, dur: 0.18, type: 'sawtooth', peak: 0.14 },
            { freq: 293.66, start: 0.2, dur: 0.18, type: 'sawtooth', peak: 0.14 },
            { freq: 277.18, start: 0.4, dur: 0.18, type: 'sawtooth', peak: 0.14 },
            { freq: 261.63, endFreq: 220, start: 0.6, dur: 0.45, type: 'sawtooth', peak: 0.16 },
          ],
          volume,
        )
        return
    }
  } catch {
    // Graceful no-op
  }
}

/**
 * Plays audio for any SoundboxPad (built-in synth or uploaded audio/image pad).
 * Video pads play audio directly via their rendered <video> element or fallback chime.
 */
export function playSoundboxPadAudio(
  pad: SoundboxPad,
  masterVolume: number,
  muted = false,
): void {
  if (muted) return
  const effectiveVolume = Math.max(0, Math.min(1, pad.volume * masterVolume))
  if (effectiveVolume <= 0) return

  if (pad.mediaType === 'synth' && pad.synthId) {
    playSoundboxSynth(pad.synthId, effectiveVolume, false)
    return
  }

  if (pad.mediaType === 'audio-file' && pad.mediaUrl) {
    try {
      const audio = new Audio(pad.mediaUrl)
      audio.volume = effectiveVolume
      activeAudioElements.add(audio)
      audio.onended = () => {
        activeAudioElements.delete(audio)
      }
      audio.onerror = () => {
        activeAudioElements.delete(audio)
      }
      void audio.play().catch(() => {
        activeAudioElements.delete(audio)
      })
    } catch {
      // Fallback chime if audio element fails
      playUpiTipChime(false)
    }
    return
  }

  if (pad.mediaType === 'image-file') {
    playSoundboxSynth('dramatic-reveal', effectiveVolume * 0.75, false)
  }
}
