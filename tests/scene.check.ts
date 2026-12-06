import assert from 'node:assert/strict'
import { test } from 'node:test'

import { sceneSource } from '../hooks/sprites.ts'

const SCENES = ['enhanced', 'tokyo', 'lofi'] as const
const MOODS = ['idle', 'working', 'happy', 'worried', 'sleeping'] as const

test('cada animo da una escena distinta en cada tema', () => {
  for (const scene of SCENES) {
    const sources = MOODS.map(m => sceneSource(scene, m)?.source)
    assert.equal(new Set(sources).size, MOODS.length, scene)
  }
})

test('la escena es un svg y se reutiliza (cache)', () => {
  for (const scene of SCENES) {
    for (const mood of MOODS) {
      const a = sceneSource(scene, mood)
      assert.ok(a?.source.startsWith('<svg'))
      assert.equal(sceneSource(scene, mood)?.source, a?.source)
    }
  }
})

test('tema desconocido no da escena', () => {
  assert.equal(sceneSource('otro', 'idle'), undefined)
})

test('dormido lleva zZ animadas; feliz y preocupado llevan su marca', () => {
  assert.ok(sceneSource('lofi', 'sleeping')?.source.includes('class="zz'))
  assert.ok(sceneSource('lofi', 'happy')?.source.includes('class="joy'))
  assert.ok(sceneSource('lofi', 'worried')?.source.includes('class="sweat'))
})
