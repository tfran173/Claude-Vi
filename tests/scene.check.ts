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

test('feliz, preocupado y dormido cambian la cara de cada mascota; reposo no', () => {
  for (const scene of SCENES) {
    assert.ok(!sceneSource(scene, 'idle')?.source.includes('class="face"'), `${scene} idle`)

    for (const mood of ['happy', 'worried', 'sleeping'] as const) {
      assert.ok(sceneSource(scene, mood)?.source.includes('class="face"'), `${scene} ${mood}`)
    }
  }
})

test('las tres caras de un tema son distintas entre si', () => {
  for (const scene of SCENES) {
    const face = (m: (typeof MOODS)[number]): string => /<g class="face">.*?<\/g>/.exec(sceneSource(scene, m)?.source ?? '')?.[0] ?? ''
    const faces = ['happy', 'worried', 'sleeping'].map(m => face(m as (typeof MOODS)[number]))
    assert.equal(new Set(faces).size, 3, scene)
  }
})

test('el pulpo pensando mueve la mirada (3 posiciones distintas)', () => {
  const src = sceneSource('enhanced', 'working')?.source ?? ''

  for (const i of [0, 1, 2, 3]) {
    assert.ok(src.includes(`class="octl${i}"`), `falta octl${i}`)
  }
})
