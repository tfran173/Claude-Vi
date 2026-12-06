// Sonido de cada tema: ambiente suave y sonidos de accion. Modulo puro (solo tipos).
import type { ThemeCue, ThemeSound } from 'claude-code'

type SkinKey = 'enhanced' | 'tokyo' | 'lofi'

// "Tecleo cremoso": un golpecito corto y redondo (ruido suave + un tono grave que muere rapido).
const key = (gain: number, tone: number): ThemeCue => ({
  layers: [
    { wave: 'pink', gain, attack: 0.002, release: 0.07, filter: { type: 'bandpass', hz: 1800 } },
    { wave: 'sine', notes: [tone], gain: gain * 0.9, attack: 0.002, release: 0.09 },
  ],
})

const ENHANCED: ThemeSound = {
  ambience: {
    reverb: 0.25,
    layers: [
      { wave: 'triangle', drone: true, notes: ['A2', 'E3'], gain: 0.14, filter: { type: 'lowpass', hz: 500 } },
      { wave: 'pink', drone: true, gain: 0.056, filter: { type: 'lowpass', hz: 350 } },
      { wave: 'square', scatter: 0.12, notes: ['A4', 'E5', 'C5'], gain: 0.042, attack: 0.01, release: 1.2, filter: { type: 'lowpass', hz: 1200 } },
    ],
  },
  cues: {
    send: key(0.22, 196),
    tool: key(0.12, 220),
    click: { layers: [{ wave: 'square', notes: ['C5', 'E5', 'G5', 'A5'], gain: 0.1, attack: 0.002, release: 0.1 }] },
    done: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['A4', 'C5', 'E5'], step: 0.09, gain: 0.22, release: 0.5 }] },
    ask: { layers: [{ wave: 'triangle', notes: ['E5', 'B4'], step: 0.12, gain: 0.22, release: 0.4 }] },
    error: { layers: [{ wave: 'square', notes: ['E3', 'C3'], step: 0.12, gain: 0.14, release: 0.5, filter: { type: 'lowpass', hz: 700 } }] },
  },
}

const TOKYO: ThemeSound = {
  ambience: {
    reverb: 0.5,
    layers: [
      { wave: 'sine', drone: true, notes: ['D3', 'A3', 'F4'], gain: 0.115, tremolo: { hz: 0.12, depth: 0.3 } },
      { wave: 'brown', drone: true, gain: 0.057, filter: { type: 'lowpass', hz: 300 } },
      { wave: 'bell', scatter: 0.1, notes: ['A5', 'D6', 'F5', 'C6'], gain: 0.046, release: 2.5 },
    ],
  },
  cues: {
    send: key(0.2, 262),
    tool: key(0.1, 294),
    click: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['D5', 'F5', 'A5', 'C6'], gain: 0.14, release: 0.6 }] },
    done: { reverb: 0.5, layers: [{ wave: 'bell', notes: ['D5', 'A5', 'D6'], step: 0.12, gain: 0.24, release: 1.2 }] },
    ask: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['A5', 'F5'], step: 0.14, gain: 0.22, release: 0.9 }] },
    error: { layers: [{ wave: 'sine', notes: ['D3', 'Bb2'], step: 0.14, gain: 0.22, release: 0.9 }] },
  },
}

const LOFI: ThemeSound = {
  // Pad calido (acordes de septima mayor, muy suaves) y notas sueltas con eco: sin ruido de banda ancha.
  ambience: {
    reverb: 0.45,
    layers: [
      { wave: 'sine', drone: true, notes: ['C3', 'G3', 'E4'], gain: 0.115, tremolo: { hz: 0.08, depth: 0.25 } },
      { wave: 'triangle', drone: true, notes: ['B3', 'D4'], gain: 0.057, filter: { type: 'lowpass', hz: 700 }, tremolo: { hz: 0.11, depth: 0.35 } },
      { wave: 'sine', drone: true, notes: ['F2'], gain: 0.081, tremolo: { hz: 0.05, depth: 0.2 } },
      { wave: 'sine', scatter: 0.2, notes: ['E4', 'G4', 'A4', 'C5', 'D5'], gain: 0.063, attack: 0.02, release: 2.2, filter: { type: 'lowpass', hz: 1500 } },
    ],
  },
  cues: {
    send: key(0.2, 175),
    tool: key(0.1, 196),
    click: { layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'B5'], gain: 0.16, attack: 0.003, release: 0.18 }] },
    done: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.1, gain: 0.22, release: 0.8 }] },
    ask: { layers: [{ wave: 'sine', notes: ['G5', 'E5'], step: 0.13, gain: 0.2, release: 0.6 }] },
    error: { layers: [{ wave: 'triangle', notes: ['A3', 'F3'], step: 0.14, gain: 0.2, release: 0.7, filter: { type: 'lowpass', hz: 800 } }] },
  },
}

const SOUNDS: Record<SkinKey, ThemeSound> = { enhanced: ENHANCED, tokyo: TOKYO, lofi: LOFI }

export function soundFor(skin: SkinKey): ThemeSound {
  return SOUNDS[skin]
}
