import type { AgentRow } from '../hooks/agents-model'
import type { TaskItem } from '../hooks/tasks-model'

/** Lo que dibuja el panel de agentes (o la fila, si la pantalla no coloca el panel). */
export type AgentsView = {
  rows: AgentRow[]
  hidden: number
  isVisible: boolean
  isPlaced: boolean
  /** Tema activo (se guarda aqui porque el dibujo no lee el store). */
  skin: 'enhanced' | 'tokyo' | 'lofi'
}

declare module 'claude-code' {
  interface PluginState {
    'claude-skins': {
      /** Ultima accion en vivo de cada agente, por id. */
      actions: Record<string, string>
      /** Numero estable (#1, #2...) de cada agente, por id. */
      numbers: Record<string, number>
      /** Cuando se vio a alguien trabajando por ultima vez (ms). */
      lastWorkingAt: number
      /** El usuario cerro el panel a mano: no se reabre hasta que no haya agentes. */
      isDismissed: boolean
      view: AgentsView
      /** Lista de tareas vista en las llamadas TaskCreate / TaskUpdate / TodoWrite. */
      tasks: TaskItem[]
    }
  }
}
