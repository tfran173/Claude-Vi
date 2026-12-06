import assert from 'node:assert/strict'
import { test } from 'node:test'

import { HAPPY_MS, initialMood, moodAfter, SLEEP_AFTER_MS, WORRIED_MS } from '../hooks/mood.ts'

const T0 = 1_000_000

test('empieza en reposo', () => {
  assert.equal(initialMood(T0).mood, 'idle')
})

test('turn.start pasa a trabajando', () => {
  assert.equal(moodAfter(initialMood(T0), 'turn.start', T0 + 1).mood, 'working')
})

test('turn.complete pasa a feliz y luego vuelve a reposo con el tiempo', () => {
  let s = moodAfter(moodAfter(initialMood(T0), 'turn.start', T0), 'turn.complete', T0 + 100)
  assert.equal(s.mood, 'happy')
  s = moodAfter(s, 'tick', T0 + 100 + HAPPY_MS - 1)
  assert.equal(s.mood, 'happy')
  s = moodAfter(s, 'tick', T0 + 100 + HAPPY_MS)
  assert.equal(s.mood, 'idle')
})

test('un fallo de herramienta preocupa y luego vuelve a trabajando si el turno sigue', () => {
  let s = moodAfter(initialMood(T0), 'turn.start', T0)
  s = moodAfter(s, 'tool.fail', T0 + 10)
  assert.equal(s.mood, 'worried')
  s = moodAfter(s, 'tick', T0 + 10 + WORRIED_MS)
  assert.equal(s.mood, 'working')
})

test('si el turno ya termino, preocupado vuelve a reposo', () => {
  let s = moodAfter(initialMood(T0), 'turn.start', T0)
  s = moodAfter(s, 'tool.fail', T0 + 10)
  s = moodAfter(s, 'turn.complete', T0 + 20)
  assert.equal(s.mood, 'happy')
})

test('un fallo en reposo (sin turno) no cambia nada', () => {
  assert.equal(moodAfter(initialMood(T0), 'tool.fail', T0 + 5).mood, 'idle')
})

test('duerme tras SLEEP_AFTER_MS sin actividad', () => {
  let s = initialMood(T0)
  s = moodAfter(s, 'tick', T0 + SLEEP_AFTER_MS - 1)
  assert.equal(s.mood, 'idle')
  s = moodAfter(s, 'tick', T0 + SLEEP_AFTER_MS)
  assert.equal(s.mood, 'sleeping')
})

test('no se duerme mientras trabaja', () => {
  let s = moodAfter(initialMood(T0), 'turn.start', T0)
  s = moodAfter(s, 'tick', T0 + SLEEP_AFTER_MS * 3)
  assert.equal(s.mood, 'working')
})

test('actividad despierta al que duerme; turn.start tambien', () => {
  let s = moodAfter(initialMood(T0), 'tick', T0 + SLEEP_AFTER_MS)
  assert.equal(s.mood, 'sleeping')
  assert.equal(moodAfter(s, 'activity', T0 + SLEEP_AFTER_MS + 1).mood, 'idle')
  assert.equal(moodAfter(s, 'turn.start', T0 + SLEEP_AFTER_MS + 1).mood, 'working')
})

test('un tick sin cambios devuelve el mismo estado (sin redibujar)', () => {
  const s = initialMood(T0)
  assert.equal(moodAfter(s, 'tick', T0 + 10), s)
})

test('tool.ok no cambia el animo', () => {
  const s = moodAfter(initialMood(T0), 'turn.start', T0)
  assert.equal(moodAfter(s, 'tool.ok', T0 + 5).mood, 'working')
})

test('turn.abort (Esc) deja en reposo, no feliz', () => {
  const s = moodAfter(initialMood(T0), 'turn.start', T0)
  const out = moodAfter(s, 'turn.abort', T0 + 5)
  assert.equal(out.mood, 'idle')
  assert.equal(out.turnOn, false)
})

test('turn.fail (error de API) preocupa y apaga el turno', () => {
  const s = moodAfter(initialMood(T0), 'turn.start', T0)
  const out = moodAfter(s, 'turn.fail', T0 + 5)
  assert.equal(out.mood, 'worried')
  assert.equal(out.turnOn, false)
  assert.equal(moodAfter(out, 'tick', T0 + 5 + WORRIED_MS).mood, 'idle')
})
