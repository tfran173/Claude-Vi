import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, On } from 'claude-code'

import { assignNumbers, buildRows, formatElapsed, newlyFinished, panelVisible, pruneFinished } from './agents-model.js'
import type { AgentRow } from './agents-model.js'
import { AGENT_HUES, avatarSvg, shiftHue } from './sprites.js'
import type { SkinId } from './sprites.js'
import type { AgentsView } from '../types'

const PANE = 'agentes'
const MAX_ROWS = 8
const TICK_MS = 1000
const KEEP_DONE_MS = 20_000

type RenderEvent = Parameters<Engine['ui']['resolve']>[0]

const actions = atom({ plugin: 'claude-skins', key: 'actions' } as const, {})
const numbers = atom({ plugin: 'claude-skins', key: 'numbers' } as const, {})
const lastWorkingAt = atom({ plugin: 'claude-skins', key: 'lastWorkingAt' } as const, 0)
const isDismissed = atom({ plugin: 'claude-skins', key: 'isDismissed' } as const, false)
const view = atom({ plugin: 'claude-skins', key: 'view' } as const, {
  rows: [],
  hidden: 0,
  isVisible: false,
  isPlaced: false,
  skin: 'enhanced',
})

// Variables del modulo: se reinician al recargar, y refreshAgents las reconstruye.
let seenDone: Record<string, number> = {}
let isOpen = false
// Agentes de los que ya se aviso con sonido; undefined hasta el primer refresco tras cargar.
let announced: Set<string> | undefined
let ticker: { cancel: () => void } | undefined

/** Suena el clip de "subagente terminado" del tema. Nunca lanza. */
async function playAgentDone($: Engine): Promise<void> {
  try {
    await $.audio.play({ asset: `sounds/agent-done-${await currentSkin($)}.wav` }, { gain: 0.5 })
  } catch (error) {
    $.ui.log(`claude-skins sonido: ${String(error)}`)
  }
}

/** Lee los agentes, recalcula lo que se ve y abre, cierra o redibuja el panel. Nunca lanza. */
export async function refreshAgents($: Engine): Promise<void> {
  try {
    const now = await $.clock.now()
    const pruned = pruneFinished(await $.agent.list(), seenDone, now, KEEP_DONE_MS)
    seenDone = pruned.seenDone

    const known = await read($, numbers)
    const nums = assignNumbers(known, pruned.list.map(a => a.id))

    if (Object.keys(nums).length !== Object.keys(known).length) {
      await update($, numbers, () => nums)
    }
    const all = buildRows(pruned.list, await read($, actions), nums, now, 1000).rows

    // Sonido corto cuando un subagente termina (no al recargar por los que ya habian terminado).
    const found = newlyFinished(all, announced ?? new Set())
    const isFirst = announced === undefined
    announced = found.seen

    if (!isFirst && found.fresh.length > 0) {
      void playAgentDone($)
    }

    if (all.some(r => r.status === 'working')) {
      await update($, lastWorkingAt, () => now)
    }
    const isVisible = all.length > 0 && panelVisible(all, now, await read($, lastWorkingAt))
    const rows = all.slice(0, MAX_ROWS)
    let isPlaced = false

    if (isVisible && !(await read($, isDismissed)) && !isOpen) {
      isOpen = true
      await $.ui.open({ id: PANE, title: 'Agentes', placement: 'widget' })
    }

    if (!isVisible) {
      if (isOpen) {
        isOpen = false
        await $.ui.close({ id: PANE })
      }
      await update($, isDismissed, () => false)

      if (Object.keys(nums).length > 0 && all.every(r => r.status !== 'working')) {
        await update($, numbers, () => ({}))
      }
    }

    if (isOpen) {
      isPlaced = (await $.ui.panes()).some(p => p.id === PANE && p.isPlaced)
    } else {
      // Panel cerrado a mano: la fila de respaldo tampoco debe aparecer.
      isPlaced = await read($, isDismissed)
    }
    const skin = await currentSkin($)
    await update($, view, () => ({ rows, hidden: all.length - rows.length, isVisible, isPlaced, skin }))

    if (isVisible && ticker === undefined) {
      ticker = $.clock.every(TICK_MS, () => {
        void refreshAgents($)
      })
    } else if (!isVisible && ticker !== undefined) {
      ticker.cancel()
      ticker = undefined
    }
  } catch (error) {
    $.ui.log(`claude-skins agentes: ${String(error)}`)
  }
}

const SYMBOL: Record<AgentRow['status'], string> = { working: '●', done: '✓', failed: '✕', stopped: '■' }
const COLOR: Record<AgentRow['status'], 'suggestion' | 'success' | 'error' | 'inactive'> = {
  working: 'suggestion',
  done: 'success',
  failed: 'error',
  stopped: 'inactive',
}
const WORD: Record<AgentRow['status'], string> = { working: 'trabajando', done: 'listo', failed: 'falló', stopped: 'detenido' }

async function currentSkin($: Engine): Promise<SkinId> {
  const value = await $.store.get('skin')

  return value === 'tokyo' || value === 'lofi' ? value : 'enhanced'
}

/** Un color distinto por agente (el mismo del avatar). */
function agentColor(n: number): string {
  return shiftHue('#e0825a', AGENT_HUES[(Math.max(1, n) - 1) % AGENT_HUES.length] ?? 0)
}

/** Las filas del panel: el mismo dibujo en el panel y en la fila de respaldo. */
export async function renderRows($: Engine, e: RenderEvent, v: AgentsView) {
  const table = $.ui.resolve(e)
  const { Box, Text } = table
  // La terminal no tiene Svg: ahi las filas salen solo con la bolita de color.
  const Svg = 'Svg' in table ? table.Svg : undefined

  return (
    <Box flexDirection="column">
      {v.rows.map(r => (
        <Box flexDirection="row" key={r.id}>
          {Svg !== undefined && <Svg source={avatarSvg(v.skin, r.n, r.status)} alt={`Agente ${r.n}: ${r.type}`} />}
          <Box flexDirection="column">
          <Text>
            {'  '.repeat(r.depth)}
            <Text color={agentColor(r.n)}>{r.status === 'working' ? '●' : SYMBOL[r.status]}</Text> #{r.n} <Text weight="bold">{r.type}</Text>
            {r.model === '' ? '' : ` (${r.model.replace(/^claude-/, '')})`} · {r.description}
          </Text>
          <Text dimColor>
            {'  '.repeat(r.depth)}
            {'  '}
            <Text color={COLOR[r.status]}>{WORD[r.status]}</Text> {formatElapsed(r.elapsedMs)}
            {r.action === '' ? '' : ` · ${r.action}`}
          </Text>
          </Box>
        </Box>
      ))}
      {v.hidden > 0 && <Text dimColor>+{v.hidden} más</Text>}
    </Box>
  )
}

/** Bloque para la fila sobre el cuadro de mensaje: solo cuando la pantalla no coloca el panel. */
export async function agentsBlock($: Engine, e: RenderEvent) {
  const v = await read($, view)

  if (!v.isVisible || v.isPlaced || v.rows.length === 0) {
    return undefined
  }

  return renderRows($, e, v)
}

/** Guarda la ultima accion en vivo de un subagente (la llama el unico hook tool.call). */
export async function noteAction($: Engine, agentId: string, text: string): Promise<void> {
  await update($, actions, a => ({ ...a, [agentId]: text }))
}

export function registerAgents(on: On): void {
  on('agent.spawn', async ($, e, next) => {
    const out = await next(e)
    await refreshAgents($)

    return out
  })

  on('agent.report', async ($, e, next) => {
    const out = await next(e)
    await refreshAgents($)

    return out
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (e.origin.kind === 'person') {
      isOpen = false
      await update($, isDismissed, () => true)
    }

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    return renderRows($, e, await read($, view))
  })
}
