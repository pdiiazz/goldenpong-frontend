const MUTED_STORAGE_KEY = 'goldenpong:match-muted'

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    try {
      audioCtx = new Ctx()
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function loadMutedPreference(): boolean {
  try {
    return window.localStorage.getItem(MUTED_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function saveMutedPreference(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTED_STORAGE_KEY, muted ? '1' : '0')
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function playTone(
  frequency: number,
  duration: number,
  options?: {
    type?: OscillatorType
    volume?: number
    delay?: number
    endFrequency?: number
  },
): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime + (options?.delay ?? 0)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = options?.type ?? 'triangle'
  osc.frequency.setValueAtTime(frequency, now)
  if (options?.endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(options.endFrequency, now + duration)
  }

  const volume = options?.volume ?? 0.08
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.01)
}

export function playPaddleHit(muted: boolean, speedFactor = 0): void {
  if (muted) return
  const baseFreq = 290 + Math.min(140, speedFactor * 90)
  playTone(baseFreq, 0.075, { type: 'triangle', volume: 0.09, endFrequency: baseFreq * 0.85 })
}

export function playTableBounce(muted: boolean): void {
  if (muted) return
  playTone(560, 0.06, { type: 'triangle', volume: 0.065, endFrequency: 460 })
}

export function playServe(muted: boolean): void {
  if (muted) return
  playTone(340, 0.08, { type: 'triangle', volume: 0.08, endFrequency: 420 })
}

export function playPointScored(muted: boolean): void {
  if (muted) return
  playTone(440, 0.08, { type: 'square', volume: 0.045, delay: 0 })
  playTone(660, 0.13, { type: 'square', volume: 0.05, delay: 0.075 })
}

export function playVictoryFanfare(muted: boolean): void {
  if (muted) return
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, idx) => {
    playTone(freq, idx === notes.length - 1 ? 0.28 : 0.1, {
      type: 'square',
      volume: 0.05,
      delay: idx * 0.095,
    })
  })
}
