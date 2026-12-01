/**
 * Lightweight Web Audio square-wave piezo synthesizer for 3D IoT lessons
 * (siren, mini piano, keypad beeps, fridge alarm).
 */

let ctx: AudioContext | null = null
let masterGain: GainNode | null = null
let muted = true

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
    masterGain = ctx.createGain()
    masterGain.gain.value = muted ? 0 : 1
    masterGain.connect(ctx.destination)
  }
  if (ctx.state === 'suspended' && !muted) {
    ctx.resume().catch(() => {})
  }
  return ctx
}

export function setStageAudioMuted(isMuted: boolean): void {
  muted = isMuted
  if (!isMuted) {
    ensureContext()
  }
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015)
  }
}

export function isStageAudioMuted(): boolean {
  return muted
}

export function playTone(freq: number, durationMs: number, volume = 0.4): void {
  if (muted || !freq || volume <= 0) return
  const audioCtx = ensureContext()
  if (!audioCtx || !masterGain) return
  const now = audioCtx.currentTime
  const dur = Math.max(0.015, durationMs / 1000)
  const osc = audioCtx.createOscillator()
  osc.type = 'square'
  osc.frequency.value = freq
  const gain = audioCtx.createGain()
  const peak = 0.06 * volume
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(peak, now + 0.006)
  gain.gain.setValueAtTime(peak, Math.max(now + 0.006, now + dur - 0.03))
  gain.gain.linearRampToValueAtTime(0, now + dur)
  osc.connect(gain).connect(masterGain)
  osc.start(now)
  osc.stop(now + dur + 0.02)
}

export interface ContinuousToneHandle {
  setVolume: (volume: number) => void
  setFrequency: (freq: number) => void
  stop: () => void
}

export function startTone(freq: number, volume = 0.4): ContinuousToneHandle | null {
  if (!freq) return null
  const audioCtx = ensureContext()
  if (!audioCtx || !masterGain) return null
  const now = audioCtx.currentTime
  const osc = audioCtx.createOscillator()
  osc.type = 'square'
  osc.frequency.value = freq
  const gain = audioCtx.createGain()
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(muted ? 0 : 0.06 * volume, now + 0.008)
  osc.connect(gain).connect(masterGain)
  osc.start(now)
  let stopped = false

  return {
    setVolume(v: number) {
      if (stopped || !ctx) return
      gain.gain.setTargetAtTime(muted ? 0 : 0.06 * v, ctx.currentTime, 0.02)
    },
    setFrequency(f: number) {
      if (stopped || !ctx) return
      osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.005)
    },
    stop() {
      if (stopped || !ctx) return
      stopped = true
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setValueAtTime(gain.gain.value, t)
      gain.gain.linearRampToValueAtTime(0, t + 0.02)
      try {
        osc.stop(t + 0.03)
      } catch {
        // already stopped
      }
    },
  }
}
