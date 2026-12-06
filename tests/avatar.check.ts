import assert from 'node:assert/strict'
import { test } from 'node:test'

import { AGENT_HUES, avatarSvg, shiftHue } from '../hooks/sprites.ts'

const SKINS = ['enhanced', 'tokyo', 'lofi'] as const
const STATUSES = ['working', 'done', 'failed', 'stopped'] as const

test('shiftHue: 0 grados deja el color igual', () => {
  assert.equal(shiftHue('#ff0000', 0), '#ff0000')
  assert.equal(shiftHue('#D97757', 360), '#d97757')
})

test('shiftHue: 120 grados cambia el rojo puro a verde puro', () => {
  assert.equal(shiftHue('#ff0000', 120), '#00ff00')
})

test('shiftHue: siempre devuelve #rrggbb', () => {
  for (const hex of ['#d97757', '#5b8def', '#1f1f27', '#ffffff', '#000000']) {
    for (const deg of AGENT_HUES) {
      assert.match(shiftHue(hex, deg), /^#[0-9a-f]{6}$/)
    }
  }
})

test('avatarSvg: agentes distintos se ven distintos', () => {
  for (const skin of SKINS) {
    assert.notEqual(avatarSvg(skin, 1, 'done'), avatarSvg(skin, 2, 'done'), skin)
  }
})

test('avatarSvg: el agente 7 repite el color del agente 1', () => {
  for (const skin of SKINS) {
    assert.equal(avatarSvg(skin, 7, 'done'), avatarSvg(skin, 1, 'done'), skin)
  }
})

test('avatarSvg: todas las combinaciones son un svg corto y valido', () => {
  for (const skin of SKINS) {
    for (const status of STATUSES) {
      const svg = avatarSvg(skin, 3, status)
      assert.ok(svg.startsWith('<svg'), `${skin}/${status} empieza mal`)
      assert.ok(svg.endsWith('</svg>'), `${skin}/${status} termina mal`)
      assert.ok(svg.length < 3000, `${skin}/${status} mide ${svg.length}`)
    }
  }
})

test('avatarSvg: failed lleva la marca roja de fallo y done la verde', () => {
  assert.ok(avatarSvg('tokyo', 1, 'failed').includes('#e5484d'))
  assert.ok(avatarSvg('tokyo', 1, 'done').includes('#3fb97a'))
  assert.ok(!avatarSvg('tokyo', 1, 'working').includes('#e5484d'))
})

test('avatarSvg: working se anima y los demas estados quedan quietos', () => {
  assert.ok(avatarSvg('lofi', 1, 'working').includes('@keyframes'))
  assert.ok(!avatarSvg('lofi', 1, 'done').includes('@keyframes'))
})

test('avatarSvg: stopped va en grises (sin color del agente)', () => {
  const svg = avatarSvg('enhanced', 2, 'stopped')
  const colors = svg.match(/#[0-9a-f]{6}/g) ?? []
  assert.ok(colors.length > 0)

  for (const c of colors) {
    const r = c.slice(1, 3)
    assert.equal(c.slice(3, 5), r, `${c} no es gris`)
    assert.equal(c.slice(5, 7), r, `${c} no es gris`)
  }
})

test('avatarSvg: numero invalido (0 o negativo) no lanza', () => {
  assert.doesNotThrow(() => avatarSvg('tokyo', 0, 'working'))
  assert.doesNotThrow(() => avatarSvg('tokyo', -4, 'done'))
})
