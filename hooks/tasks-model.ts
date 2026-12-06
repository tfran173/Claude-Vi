// Seguimiento de la lista de tareas a partir de las llamadas a herramientas. Modulo puro.
export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type TaskItem = { id: string; subject: string; status: TaskStatus }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isStatus = (v: unknown): v is TaskStatus => v === 'pending' || v === 'in_progress' || v === 'completed'

/** Devuelve la lista nueva (o la MISMA si la herramienta no la toca). Nunca lanza. */
export function applyTaskTool(items: TaskItem[], tool: string, input: unknown, result: unknown): TaskItem[] {
  if (tool === 'TodoWrite') {
    const todos = isRecord(input) ? input.todos : undefined

    if (!Array.isArray(todos)) {
      return items
    }

    return todos.flatMap((t, i): TaskItem[] =>
      isRecord(t) && typeof t.content === 'string' && isStatus(t.status)
        ? [{ id: String(i), subject: t.content, status: t.status }]
        : [],
    )
  }

  if (tool === 'TaskCreate') {
    const task = isRecord(result) && isRecord(result.task) ? result.task : undefined

    if (task === undefined || typeof task.id !== 'string') {
      return items
    }
    const subject = typeof task.subject === 'string' ? task.subject : isRecord(input) && typeof input.subject === 'string' ? input.subject : ''

    return [...items.filter(t => t.id !== task.id), { id: task.id, subject, status: 'pending' }]
  }

  if (tool === 'TaskUpdate') {
    if (!isRecord(input) || typeof input.taskId !== 'string' || !items.some(t => t.id === input.taskId)) {
      return items
    }
    const { taskId, status, subject } = input

    if (status === 'deleted') {
      return items.filter(t => t.id !== taskId)
    }

    return items.map(t =>
      t.id === taskId
        ? { ...t, status: isStatus(status) ? status : t.status, subject: typeof subject === 'string' ? subject : t.subject }
        : t,
    )
  }

  return items
}

export type TaskProgress = { done: number; total: number; current: string; ratio: number }

export function progress(items: TaskItem[]): TaskProgress {
  const done = items.filter(t => t.status === 'completed').length
  const active = items.find(t => t.status === 'in_progress')

  return {
    done,
    total: items.length,
    current: active?.subject ?? '',
    ratio: items.length === 0 ? 0 : done / items.length,
  }
}
