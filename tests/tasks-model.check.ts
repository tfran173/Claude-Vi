import assert from 'node:assert/strict'
import { test } from 'node:test'

import { applyTaskTool, progress } from '../hooks/tasks-model.ts'
import type { TaskItem } from '../hooks/tasks-model.ts'

const none: TaskItem[] = []

test('TodoWrite reemplaza toda la lista', () => {
  const out = applyTaskTool(
    [{ id: 'x', subject: 'viejo', status: 'pending' }],
    'TodoWrite',
    { todos: [{ content: 'A', status: 'completed', activeForm: 'Haciendo A' }, { content: 'B', status: 'in_progress', activeForm: 'Haciendo B' }] },
    undefined,
  )
  assert.deepEqual(
    out.map(t => [t.subject, t.status]),
    [['A', 'completed'], ['B', 'in_progress']],
  )
})

test('TaskCreate agrega una tarea pendiente con el id del resultado', () => {
  const out = applyTaskTool(none, 'TaskCreate', { subject: 'Leer', description: 'd' }, { task: { id: '7', subject: 'Leer' } })
  assert.deepEqual(out, [{ id: '7', subject: 'Leer', status: 'pending' }])
})

test('TaskCreate sin resultado usable no cambia nada', () => {
  assert.deepEqual(applyTaskTool(none, 'TaskCreate', { subject: 'Leer', description: 'd' }, undefined), none)
})

test('TaskUpdate cambia el estado y el titulo', () => {
  const start: TaskItem[] = [{ id: '1', subject: 'A', status: 'pending' }]
  const a = applyTaskTool(start, 'TaskUpdate', { taskId: '1', status: 'in_progress' }, undefined)
  assert.equal(a[0]?.status, 'in_progress')
  const b = applyTaskTool(a, 'TaskUpdate', { taskId: '1', subject: 'A2' }, undefined)
  assert.equal(b[0]?.subject, 'A2')
})

test('TaskUpdate con deleted quita la tarea', () => {
  const start: TaskItem[] = [{ id: '1', subject: 'A', status: 'pending' }, { id: '2', subject: 'B', status: 'pending' }]
  assert.deepEqual(applyTaskTool(start, 'TaskUpdate', { taskId: '1', status: 'deleted' }, undefined), [start[1]])
})

test('TaskUpdate de un id desconocido no cambia nada', () => {
  const start: TaskItem[] = [{ id: '1', subject: 'A', status: 'pending' }]
  assert.deepEqual(applyTaskTool(start, 'TaskUpdate', { taskId: '9', status: 'completed' }, undefined), start)
})

test('otra herramienta no toca la lista', () => {
  const start: TaskItem[] = [{ id: '1', subject: 'A', status: 'pending' }]
  assert.equal(applyTaskTool(start, 'Bash', { command: 'ls' }, undefined), start)
})

test('entradas mal formadas no lanzan', () => {
  assert.doesNotThrow(() => applyTaskTool(none, 'TodoWrite', { todos: 'nope' }, undefined))
  assert.doesNotThrow(() => applyTaskTool(none, 'TaskUpdate', null, undefined))
  assert.doesNotThrow(() => applyTaskTool(none, 'TaskCreate', undefined, { task: 5 }))
})

test('progress: cuenta, actual y fraccion', () => {
  const items: TaskItem[] = [
    { id: '1', subject: 'A', status: 'completed' },
    { id: '2', subject: 'B', status: 'in_progress' },
    { id: '3', subject: 'C', status: 'pending' },
    { id: '4', subject: 'D', status: 'pending' },
  ]
  const p = progress(items)
  assert.equal(p.done, 1)
  assert.equal(p.total, 4)
  assert.equal(p.current, 'B')
  assert.equal(p.ratio, 0.25)
})

test('progress: lista vacia o toda completa', () => {
  assert.deepEqual(progress([]), { done: 0, total: 0, current: '', ratio: 0 })
  const all = progress([{ id: '1', subject: 'A', status: 'completed' }])
  assert.equal(all.ratio, 1)
  assert.equal(all.current, '')
})
