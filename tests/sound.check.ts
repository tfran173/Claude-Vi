import assert from 'node:assert/strict'
import { test } from 'node:test'

import { newlyFinished } from '../hooks/agents-model.ts'
import { soundFor } from '../hooks/sound.ts'

const SKINS = ['enhanced', 'tokyo', 'lofi'] as const
const CUES = ['send', 'tool', 'done', 'ask', 'error', 'click'] as const

type Layer = Record<string, unknown>

function layersOf(skin: (typeof SKINS)[number]): { where: string; layer: Layer; isCue: boolean }[] {
  const s = soundFor(skin)
  const out: { where: string; layer: Layer; isCue: boolean }[] = []

  for (const [i, l] of (s.ambience?.layers ?? []).entries()) {
    out.push({ where: `${skin} ambience[${i}]`, layer: l as Layer, isCue: false })
  }

  for (const cue of CUES) {
    for (const [i, l] of (s.cues?.[cue]?.layers ?? []).entries()) {
      out.push({ where: `${skin} ${cue}[${i}]`, layer: l as Layer, isCue: true })
    }
  }

  return out
}

test('cada tema tiene ambiente y los 6 sonidos de accion', () => {
  for (const skin of SKINS) {
    const s = soundFor(skin)
    assert.ok((s.ambience?.layers.length ?? 0) >= 2, `${skin} sin ambiente`)

    for (const cue of CUES) {
      assert.ok((s.cues?.[cue]?.layers.length ?? 0) >= 1, `${skin} sin ${cue}`)
    }
  }
})

test('capas dentro de los rangos del motor', () => {
  for (const skin of SKINS) {
    const s = soundFor(skin)
    assert.ok((s.ambience?.layers.length ?? 0) <= 8)

    for (const { where, layer } of layersOf(skin)) {
      const gain = layer.gain as number | undefined
      assert.ok(gain === undefined || (gain >= 0 && gain <= 1), `${where} gain`)
      const notes = layer.notes as unknown[] | undefined
      assert.ok(notes === undefined || (notes.length >= 1 && notes.length <= 16), `${where} notes`)
      const step = layer.step as number | undefined
      assert.ok(step === undefined || (step >= 0 && step <= 2), `${where} step`)
      const scatter = layer.scatter as number | undefined
      assert.ok(scatter === undefined || (scatter >= 0.02 && scatter <= 10), `${where} scatter`)
      const attack = layer.attack as number | undefined
      assert.ok(attack === undefined || (attack >= 0.002 && attack <= 2), `${where} attack`)
      const release = layer.release as number | undefined
      assert.ok(release === undefined || (release >= 0.01 && release <= 4), `${where} release`)
    }
  }
})

test('los sonidos de accion duran menos de 4 segundos', () => {
  for (const skin of SKINS) {
    for (const { where, layer, isCue } of layersOf(skin).filter(l => l.isCue)) {
      const notes = (layer.notes as unknown[] | undefined)?.length ?? 1
      const total = (notes - 1) * ((layer.step as number | undefined) ?? 0) + ((layer.release as number | undefined) ?? 0.4)
      assert.ok(isCue && total <= 4, `${where} dura ${total}`)
    }
  }
})

test('suave: ninguna capa pasa de gain 0.4, y la de herramienta es aun mas baja', () => {
  for (const skin of SKINS) {
    for (const { where, layer } of layersOf(skin)) {
      assert.ok(((layer.gain as number | undefined) ?? 0.5) <= 0.4, `${where} muy fuerte`)
    }
    const tool = soundFor(skin).cues?.tool?.layers ?? []
    const send = soundFor(skin).cues?.send?.layers ?? []
    const top = (ls: readonly Layer[]): number => Math.max(...ls.map(l => (l.gain as number | undefined) ?? 0.5))
    assert.ok(top(tool as Layer[]) <= top(send as Layer[]), `${skin} tool mas fuerte que send`)
  }
})

test('cada tema suena distinto', () => {
  const json = SKINS.map(s => JSON.stringify(soundFor(s)))
  assert.equal(new Set(json).size, 3)
})

test('newlyFinished: avisa una sola vez por agente terminado', () => {
  const rows = [
    { id: 'a', status: 'done' },
    { id: 'b', status: 'working' },
    { id: 'c', status: 'failed' },
  ]
  const first = newlyFinished(rows, new Set())
  assert.deepEqual(first.fresh, ['a', 'c'])
  const second = newlyFinished(rows, first.seen)
  assert.deepEqual(second.fresh, [])
})

test('newlyFinished: un agente que sigue trabajando no avisa, y avisa al terminar', () => {
  const a = newlyFinished([{ id: 'b', status: 'working' }], new Set())
  assert.deepEqual(a.fresh, [])
  const b = newlyFinished([{ id: 'b', status: 'done' }], a.seen)
  assert.deepEqual(b.fresh, ['b'])
})

test('newlyFinished: detenido (stopped) no suena', () => {
  assert.deepEqual(newlyFinished([{ id: 'x', status: 'stopped' }], new Set()).fresh, [])
})

test('lofi: el ambiente no usa crackle ni ruido de banda ancha (suena a fritura)', () => {
  const waves = (soundFor('lofi').ambience?.layers ?? []).map(l => (l as { wave: string }).wave)
  assert.ok(!waves.includes('crackle'), 'crackle')
  assert.ok(!waves.includes('white'), 'white')
  assert.ok(!waves.includes('brown'), 'brown')
})

test('lofi: el ambiente es musical (al menos dos capas de tonos, una con acorde)', () => {
  const layers = (soundFor('lofi').ambience?.layers ?? []) as { notes?: unknown[]; drone?: boolean }[]
  const tones = layers.filter(l => l.notes !== undefined)
  assert.ok(tones.length >= 3)
  assert.ok(tones.some(l => l.drone === true && (l.notes?.length ?? 0) >= 3))
})
