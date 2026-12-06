import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, On } from 'claude-code'

import { applyTaskTool, progress } from './tasks-model.js'

type RenderEvent = Parameters<Engine['ui']['resolve']>[0]

const BAR_CELLS = 10

const tasks = atom({ plugin: 'claude-skins', key: 'tasks' } as const, [])

/** Barra de progreso de las tareas; solo mientras queda algo por hacer. */
export async function tasksBlock($: Engine, e: RenderEvent) {
  const items = await read($, tasks)
  const p = progress(items)

  if (p.total === 0 || p.done === p.total) {
    return undefined
  }
  const { Box, Text } = $.ui.resolve(e)
  const filled = Math.round(p.ratio * BAR_CELLS)

  return (
    <Box flexDirection="row">
      <Text color="suggestion">{'▰'.repeat(filled)}</Text>
      <Text dimColor>{'▱'.repeat(BAR_CELLS - filled)}</Text>
      <Text>
        {' '}
        {p.done}/{p.total}
      </Text>
      {p.current === '' ? null : <Text dimColor>{` · ${p.current}`}</Text>}
    </Box>
  )
}

/** La barra solo vive mientras se trabaja: al terminar el turno principal, sin tarea en curso, se limpia. */
export async function clearIdleTasks($: Engine): Promise<void> {
  await update($, tasks, items => (items.some(t => t.status === 'in_progress') ? items : []))
}

export function registerTasks(on: On): void {

}

/** Aplica una llamada de herramienta a la lista de tareas (la llama el unico hook tool.call). */
export async function noteTaskCall($: Engine, tool: string, input: unknown, result: unknown): Promise<void> {
  await update($, tasks, items => applyTaskTool(items, tool, input, result))
}
