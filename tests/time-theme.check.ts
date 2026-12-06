import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseTemaArgs, skinForHour } from '../hooks/time-theme.ts'

test('de 7 a 18 es Lofi (dia), el resto Tokyo (noche)', () => {
  assert.equal(skinForHour(7), 'lofi')
  assert.equal(skinForHour(12), 'lofi')
  assert.equal(skinForHour(18), 'lofi')
  assert.equal(skinForHour(19), 'tokyo')
  assert.equal(skinForHour(0), 'tokyo')
  assert.equal(skinForHour(6), 'tokyo')
})

test('horas fuera de rango se acomodan (24 = 0, -1 = 23)', () => {
  assert.equal(skinForHour(24), 'tokyo')
  assert.equal(skinForHour(-1), 'tokyo')
  assert.equal(skinForHour(31), 'lofi')
})

test('parseTemaArgs: vacio lista', () => {
  assert.deepEqual(parseTemaArgs(''), { kind: 'list' })
  assert.deepEqual(parseTemaArgs('   '), { kind: 'list' })
})

test('parseTemaArgs: numeros y nombres', () => {
  assert.deepEqual(parseTemaArgs('1'), { kind: 'skin', id: 'enhanced' })
  assert.deepEqual(parseTemaArgs(' 2 '), { kind: 'skin', id: 'tokyo' })
  assert.deepEqual(parseTemaArgs('LOFI'), { kind: 'skin', id: 'lofi' })
  assert.deepEqual(parseTemaArgs('tokyo night'), { kind: 'skin', id: 'tokyo' })
})

test('parseTemaArgs: auto y auto off', () => {
  assert.deepEqual(parseTemaArgs('auto'), { kind: 'auto', on: true })
  assert.deepEqual(parseTemaArgs('AUTO on'), { kind: 'auto', on: true })
  assert.deepEqual(parseTemaArgs('auto off'), { kind: 'auto', on: false })
})

test('parseTemaArgs: texto desconocido', () => {
  assert.deepEqual(parseTemaArgs('rosa'), { kind: 'unknown' })
  assert.deepEqual(parseTemaArgs('4'), { kind: 'unknown' })
})
