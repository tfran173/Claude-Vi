import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  assignNumbers,
  buildRows,
  describeAction,
  formatElapsed,
  panelVisible,
  pruneFinished,
  type AgentInfoLite,
  type AgentRow,
} from '../hooks/agents-model.ts'

const NOW = 1_000_000

function info(over: Partial<AgentInfoLite> & { id: string }): AgentInfoLite {
  return {
    type: 'Explore',
    description: 'busca cosas',
    model: 'haiku',
    status: 'running',
    taskStatus: 'running',
    startTime: NOW - 10_000,
    label: '',
    ...over,
  } as AgentInfoLite
}

function row(over: Partial<AgentRow>): AgentRow {
  return {
    id: 'a',
    n: 1,
    type: 'Explore',
    description: 'x',
    model: 'haiku',
    status: 'working',
    action: '',
    elapsedMs: 0,
    depth: 0,
    ...over,
  }
}

test('describeAction: Read muestra solo el nombre del archivo', () => {
  assert.equal(describeAction('Read', { file_path: 'C:/a/b/Scene.tsx' }), 'Leyendo Scene.tsx')
  assert.equal(describeAction('Read', { file_path: 'C:\\a\\b\\Scene.tsx' }), 'Leyendo Scene.tsx')
})

test('describeAction: Edit y Write usan verbos distintos', () => {
  assert.equal(describeAction('Edit', { file_path: '/x/Intro.tsx' }), 'Editando Intro.tsx')
  assert.equal(describeAction('Write', { file_path: '/x/Intro.tsx' }), 'Escribiendo Intro.tsx')
})

test('describeAction: Bash no revela el comando', () => {
  assert.equal(describeAction('Bash', { command: 'rm -rf secreto' }), 'Ejecutando comando')
})

test('describeAction: busquedas, web y subagentes', () => {
  assert.equal(describeAction('Grep', { pattern: 'x' }), 'Buscando')
  assert.equal(describeAction('Glob', { pattern: 'x' }), 'Buscando')
  assert.equal(describeAction('WebSearch', { query: 'x' }), 'Buscando en la web')
  assert.equal(describeAction('WebFetch', { url: 'x' }), 'Buscando en la web')
  assert.equal(describeAction('Agent', {}), 'Lanzando subagente')
})

test('describeAction: herramienta desconocida y entrada rara no lanzan', () => {
  assert.equal(describeAction('Foo', {}), 'Usando Foo')
  assert.equal(describeAction('Read', null), 'Leyendo archivo')
  assert.equal(describeAction('Read', 'texto'), 'Leyendo archivo')
})

test('describeAction: nombre de archivo largo se acorta a 40 caracteres con …', () => {
  const out = describeAction('Read', { file_path: '/x/' + 'a'.repeat(80) + '.ts' })
  assert.ok(out.length <= 40, `largo ${out.length}`)
  assert.ok(out.endsWith('…'))
})

test('formatElapsed: minutos y segundos', () => {
  assert.equal(formatElapsed(42_000), '0:42')
  assert.equal(formatElapsed(725_000), '12:05')
  assert.equal(formatElapsed(-5), '0:00')
})

test('assignNumbers: estable y secuencial', () => {
  const first = assignNumbers({}, ['a', 'b'])
  assert.deepEqual(first, { a: 1, b: 2 })
  const second = assignNumbers(first, ['b', 'c', 'a'])
  assert.deepEqual(second, { a: 1, b: 2, c: 3 })
})

test('buildRows: los que trabajan van antes que los terminados', () => {
  const list = [
    info({ id: 'done', taskStatus: 'completed', status: 'completed' }),
    info({ id: 'busy' }),
  ]
  const { rows } = buildRows(list, {}, { done: 1, busy: 2 }, NOW, 10)
  assert.deepEqual(rows.map(r => r.id), ['busy', 'done'])
})

test('buildRows: un hijo queda debajo de su padre con depth 1', () => {
  const list = [
    info({ id: 'p' }),
    info({ id: 'otro' }),
    info({ id: 'h', parentId: 'p' }),
  ]
  const { rows } = buildRows(list, {}, { p: 1, otro: 2, h: 3 }, NOW, 10)
  assert.deepEqual(rows.map(r => r.id), ['p', 'h', 'otro'])
  assert.equal(rows[1]?.depth, 1)
  assert.equal(rows[0]?.depth, 0)
})

test('buildRows: failed, killed y completed se ven distintos', () => {
  const list = [
    info({ id: 'f', taskStatus: 'failed', status: 'failed' }),
    info({ id: 'k', taskStatus: 'killed', status: 'killed' }),
    info({ id: 'c', taskStatus: 'completed', status: 'completed' }),
  ]
  const { rows } = buildRows(list, {}, { f: 1, k: 2, c: 3 }, NOW, 10)
  const by = Object.fromEntries(rows.map(r => [r.id, r.status]))
  assert.deepEqual(by, { f: 'failed', k: 'stopped', c: 'done' })
})

test('buildRows: un agente terminado no muestra la accion guardada', () => {
  const list = [
    info({ id: 'c', taskStatus: 'completed', status: 'completed' }),
    info({ id: 'w' }),
  ]
  const { rows } = buildRows(list, { c: 'Leyendo X', w: 'Leyendo Y' }, { c: 1, w: 2 }, NOW, 10)
  assert.equal(rows.find(r => r.id === 'c')?.action, '')
  assert.equal(rows.find(r => r.id === 'w')?.action, 'Leyendo Y')
})

test('buildRows: con 5 agentes y maxRows 3 muestra 3 y oculta 2', () => {
  const list = ['a', 'b', 'c', 'd', 'e'].map(id => info({ id }))
  const numbers = { a: 1, b: 2, c: 3, d: 4, e: 5 }
  const out = buildRows(list, {}, numbers, NOW, 3)
  assert.equal(out.rows.length, 3)
  assert.equal(out.hidden, 2)
})

test('buildRows: descripcion larga se corta a 60 y vacia usa el tipo', () => {
  const list = [
    info({ id: 'l', description: 'x'.repeat(200) }),
    info({ id: 'v', description: '', type: 'explorador' }),
  ]
  const { rows } = buildRows(list, {}, { l: 1, v: 2 }, NOW, 10)
  assert.ok((rows.find(r => r.id === 'l')?.description.length ?? 999) <= 60)
  assert.equal(rows.find(r => r.id === 'v')?.description, 'explorador')
})

test('buildRows: calcula el tiempo transcurrido', () => {
  const { rows } = buildRows([info({ id: 'a', startTime: NOW - 42_000 })], {}, { a: 1 }, NOW, 10)
  assert.equal(rows[0]?.elapsedMs, 42_000)
})

test('panelVisible: oculto sin filas pasado el margen', () => {
  assert.equal(panelVisible([], NOW, NOW - 9_000), false)
})

test('panelVisible: visible con una fila trabajando', () => {
  assert.equal(panelVisible([row({ status: 'working' })], NOW, NOW - 99_000), true)
})

test('panelVisible: visible dentro del margen aunque nadie trabaje', () => {
  assert.equal(panelVisible([row({ status: 'done' })], NOW, NOW - 3_000), true)
  assert.equal(panelVisible([row({ status: 'done' })], NOW, NOW - 9_000), false)
})

test('pruneFinished: un agente que trabaja siempre se queda', () => {
  const out = pruneFinished([info({ id: 'w' })], {}, NOW, 20_000)
  assert.deepEqual(out.list.map(a => a.id), ['w'])
  assert.deepEqual(out.seenDone, {})
})

test('pruneFinished: un agente recien terminado se queda y se anota cuando se vio', () => {
  const done = info({ id: 'd', taskStatus: 'completed', status: 'completed' })
  const out = pruneFinished([done], {}, NOW, 20_000)
  assert.deepEqual(out.list.map(a => a.id), ['d'])
  assert.equal(out.seenDone.d, NOW)
})

test('pruneFinished: un terminado visto hace mas de keepMs desaparece', () => {
  const done = info({ id: 'd', taskStatus: 'completed', status: 'completed' })
  const out = pruneFinished([done], { d: NOW - 25_000 }, NOW, 20_000)
  assert.deepEqual(out.list, [])
})

test('pruneFinished: olvida los ids que ya no estan en la lista', () => {
  const out = pruneFinished([], { fantasma: NOW - 1_000 }, NOW, 20_000)
  assert.deepEqual(out.seenDone, {})
})
