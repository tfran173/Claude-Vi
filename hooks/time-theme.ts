// Tema automatico segun la hora. Modulo puro.
export type TemaSkin = 'enhanced' | 'tokyo' | 'lofi'

export type TemaArgs =
  | { kind: 'list' }
  | { kind: 'auto'; on: boolean }
  | { kind: 'skin'; id: TemaSkin }
  | { kind: 'unknown' }

export const DAY_FROM = 7
export const DAY_TO = 18

/** Lofi (claro) de dia, Tokyo Night de noche. */
export function skinForHour(hour: number): TemaSkin {
  const h = ((Math.floor(hour) % 24) + 24) % 24

  return h >= DAY_FROM && h <= DAY_TO ? 'lofi' : 'tokyo'
}

/** Entiende lo que se escribe despues de /tema. */
export function parseTemaArgs(text: string): TemaArgs {
  const t = text.trim().toLowerCase()

  if (t === '') {
    return { kind: 'list' }
  }

  if (t === 'auto' || t === 'auto on') {
    return { kind: 'auto', on: true }
  }

  if (t === 'auto off') {
    return { kind: 'auto', on: false }
  }

  if (t === '1' || t.includes('enhanced') || t.includes('claude')) {
    return { kind: 'skin', id: 'enhanced' }
  }

  if (t === '2' || t.includes('tokyo') || t.includes('koi') || t.includes('night')) {
    return { kind: 'skin', id: 'tokyo' }
  }

  if (t === '3' || t.includes('lofi') || t.includes('home') || t.includes('gato') || t.includes('cat')) {
    return { kind: 'skin', id: 'lofi' }
  }

  return { kind: 'unknown' }
}
