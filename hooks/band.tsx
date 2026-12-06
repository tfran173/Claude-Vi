// Un plugin solo puede dibujar UNA fila sobre el cuadro de mensaje: aqui se juntan
// todos los bloques (agentes y tareas) en esa unica fila.
import type { EngineInterface as Engine, On } from 'claude-code'

import { agentsBlock } from './agents.js'
import { registerTasks, tasksBlock } from './tasks.js'

type RenderEvent = Parameters<Engine['ui']['resolve']>[0]

/** Devuelve los bloques que toca dibujar; vacio si no hay ninguno. */
async function blocks($: Engine, e: RenderEvent) {
  const found = await Promise.all([agentsBlock($, e), tasksBlock($, e)])

  return found.filter(b => b !== undefined)
}

export function registerBand(on: On): void {
  registerTasks(on)

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }
    const found = await blocks($, e)

    if (found.length === 0) {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box flexDirection="column">{found}</Box>
  })
}
