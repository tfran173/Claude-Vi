// Logica pura del panel de agentes: sin `$`, sin imports en tiempo de ejecucion
// (asi se prueba con `node --test`).
import type { AgentInfo } from 'claude-code'

export type AgentStatusView = 'working' | 'done' | 'failed' | 'stopped'

export type AgentRow = {
  id: string
  n: number
  type: string
  description: string
  model: string
  status: AgentStatusView
  action: string
  elapsedMs: number
  depth: number
}

export type AgentInfoLite = Pick<
  AgentInfo,
  'id' | 'type' | 'description' | 'model' | 'status' | 'taskStatus' | 'parentId' | 'startTime' | 'label'
>

const ACTION_MAX = 40
const DESCRIPTION_MAX = 60

function cut(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`
}

function fileName(input: unknown): string {
  if (typeof input !== 'object' || input === null) {
    return 'archivo'
  }
  const record = input as Record<string, unknown>
  const raw = record.file_path ?? record.path ?? record.notebook_path

  if (typeof raw !== 'string' || raw === '') {
    return 'archivo'
  }
  const last = raw.split(/[\\/]/).filter(Boolean).pop()

  return last ?? 'archivo'
}

const FILE_VERBS: Record<string, string> = {
  Read: 'Leyendo',
  Edit: 'Editando',
  Write: 'Escribiendo',
  NotebookEdit: 'Editando',
}

/** Frase corta de lo que hace un agente: solo el nombre de la herramienta y del archivo. */
export function describeAction(tool: string, input: unknown): string {
  const verb = FILE_VERBS[tool]

  if (verb !== undefined) {
    return cut(`${verb} ${fileName(input)}`, ACTION_MAX)
  }

  switch (tool) {
    case 'Bash':
      return 'Ejecutando comando'
    case 'Grep':
    case 'Glob':
      return 'Buscando'
    case 'WebSearch':
    case 'WebFetch':
      return 'Buscando en la web'
    case 'Agent':
      return 'Lanzando subagente'
    default:
      return cut(`Usando ${tool}`, ACTION_MAX)
  }
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60

  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** Un id conserva su numero; los nuevos siguen la secuencia. */
export function assignNumbers(prev: Record<string, number>, ids: readonly string[]): Record<string, number> {
  const next: Record<string, number> = { ...prev }
  let top = Object.values(next).reduce((a, b) => Math.max(a, b), 0)

  for (const id of ids) {
    if (next[id] === undefined) {
      top += 1
      next[id] = top
    }
  }

  return next
}

function viewStatus(taskStatus: AgentInfoLite['taskStatus']): AgentStatusView {
  switch (taskStatus) {
    case 'completed':
      return 'done'
    case 'failed':
      return 'failed'
    case 'killed':
      return 'stopped'
    default:
      return 'working'
  }
}

/** Filas del panel: primero los que trabajan, hijos bajo su padre, recortadas a `maxRows`. */
export function buildRows(
  list: readonly AgentInfoLite[],
  actions: Record<string, string>,
  numbers: Record<string, number>,
  now: number,
  maxRows: number,
): { rows: AgentRow[]; hidden: number } {
  const ids = new Set(list.map(a => a.id))
  const childrenOf = new Map<string, AgentInfoLite[]>()
  const roots: AgentInfoLite[] = []

  for (const agent of list) {
    if (agent.parentId !== undefined && ids.has(agent.parentId)) {
      const siblings = childrenOf.get(agent.parentId) ?? []
      siblings.push(agent)
      childrenOf.set(agent.parentId, siblings)
    } else {
      roots.push(agent)
    }
  }

  const rank = (a: AgentInfoLite): number => (viewStatus(a.taskStatus) === 'working' ? 0 : 1)
  const order = (items: AgentInfoLite[]): AgentInfoLite[] =>
    items
      .map((item, index) => ({ item, index }))
      .sort((x, y) => rank(x.item) - rank(y.item) || x.index - y.index)
      .map(entry => entry.item)

  const all: AgentRow[] = []
  const visit = (agent: AgentInfoLite, depth: number): void => {
    const status = viewStatus(agent.taskStatus)

    all.push({
      id: agent.id,
      n: numbers[agent.id] ?? 0,
      type: agent.type,
      description: cut(agent.description === '' ? agent.type : agent.description, DESCRIPTION_MAX),
      model: agent.model ?? '',
      status,
      action: status === 'working' ? (actions[agent.id] ?? '') : '',
      elapsedMs: Math.max(0, now - agent.startTime),
      depth,
    })

    for (const child of order(childrenOf.get(agent.id) ?? [])) {
      visit(child, depth + 1)
    }
  }

  for (const root of order(roots)) {
    visit(root, 0)
  }

  const rows = all.slice(0, Math.max(0, maxRows))

  return { rows, hidden: all.length - rows.length }
}

/** El panel se ve mientras alguien trabaja y unos segundos despues de que termine el ultimo. */
export function panelVisible(
  rows: readonly AgentRow[],
  now: number,
  lastWorkingAt: number,
  graceMs = 8000,
): boolean {
  return rows.some(r => r.status === 'working') || now - lastWorkingAt < graceMs
}

/**
 * `$.agent.list()` conserva a los agentes ya terminados. Los terminados se quedan `keepMs`
 * desde que se vieron terminar; despues se quitan, para que el panel no junte agentes viejos.
 */
export function pruneFinished(
  list: readonly AgentInfoLite[],
  seenDone: Record<string, number>,
  now: number,
  keepMs: number,
): { list: AgentInfoLite[]; seenDone: Record<string, number> } {
  const nextSeen: Record<string, number> = {}
  const kept: AgentInfoLite[] = []

  for (const agent of list) {
    if (viewStatus(agent.taskStatus) === 'working') {
      kept.push(agent)
      continue
    }
    const since = seenDone[agent.id] ?? now
    nextSeen[agent.id] = since

    if (now - since <= keepMs) {
      kept.push(agent)
    }
  }

  return { list: kept, seenDone: nextSeen }
}

/** Agentes que acaban de terminar (done o failed) y de los que aun no se ha avisado. Puro. */
export function newlyFinished(
  rows: readonly { id: string; status: string }[],
  seen: ReadonlySet<string>,
): { fresh: string[]; seen: Set<string> } {
  const next = new Set(seen)
  const fresh: string[] = []

  for (const r of rows) {
    if ((r.status === 'done' || r.status === 'failed') && !next.has(r.id)) {
      next.add(r.id)
      fresh.push(r.id)
    }
  }

  return { fresh, seen: next }
}
