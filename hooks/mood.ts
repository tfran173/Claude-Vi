// Estado de animo de la mascota. Modulo puro: sin imports de la app.
export type Mood = 'idle' | 'working' | 'happy' | 'worried' | 'sleeping'
export type MoodEvent = 'turn.start' | 'turn.complete' | 'turn.abort' | 'turn.fail' | 'tool.fail' | 'tool.ok' | 'activity' | 'tick'

export type MoodState = {
  mood: Mood
  /** Desde cuando esta en este animo (ms). */
  since: number
  /** Ultima vez que paso algo (ms): sirve para dormirse. */
  lastActivity: number
  /** Hay un turno en curso. */
  turnOn: boolean
}

export const HAPPY_MS = 4000
export const WORRIED_MS = 3000
export const SLEEP_AFTER_MS = 300_000

export function initialMood(now: number): MoodState {
  return { mood: 'idle', since: now, lastActivity: now, turnOn: false }
}

const to = (s: MoodState, mood: Mood, now: number, turnOn: boolean = s.turnOn): MoodState => ({
  mood,
  since: now,
  lastActivity: now,
  turnOn,
})

/** Siguiente estado. Devuelve el MISMO objeto si nada cambia. */
export function moodAfter(s: MoodState, event: MoodEvent, now: number): MoodState {
  switch (event) {
    case 'turn.start':
      return to(s, 'working', now, true)
    case 'turn.complete':
      return to(s, 'happy', now, false)
    case 'turn.abort':
      return to(s, 'idle', now, false)
    case 'turn.fail':
      return to(s, 'worried', now, false)
    case 'tool.fail':
      return s.turnOn ? to(s, 'worried', now) : s
    case 'tool.ok':
      return s
    case 'activity':
      return s.mood === 'sleeping' ? to(s, 'idle', now) : { ...s, lastActivity: now }
    case 'tick': {
      if (s.mood === 'happy' && now - s.since >= HAPPY_MS) {
        return { ...s, mood: 'idle', since: now }
      }

      if (s.mood === 'worried' && now - s.since >= WORRIED_MS) {
        return { ...s, mood: s.turnOn ? 'working' : 'idle', since: now }
      }

      if (s.mood === 'idle' && now - s.lastActivity >= SLEEP_AFTER_MS) {
        return { ...s, mood: 'sleeping', since: now }
      }

      return s
    }
  }
}
