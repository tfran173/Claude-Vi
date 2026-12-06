import type { EngineInterface as Engine, Register } from 'claude-code'

import { noteAction, refreshAgents, registerAgents } from './agents.js'
import { describeAction } from './agents-model.js'
import { registerBand } from './band.js'
import { clearIdleTasks, noteTaskCall } from './tasks.js'
import { initialMood, moodAfter } from './mood.js'
import type { MoodEvent, MoodState } from './mood.js'
import { sceneSource } from './sprites.js'
import { soundFor } from './sound.js'
import { SKINS, SKIN_IDS } from './themes.js'
import { parseTemaArgs, skinForHour } from './time-theme.js'
import type { SkinId } from './sprites.js'

const STORE_KEY = 'skin'
const DEFAULT_SKIN: SkinId = 'enhanced'

/** Aplica un tema. Si la app no acepta `style`, reintenta sin el. */
async function apply($: Engine, id: SkinId): Promise<string | undefined> {
  const skin = SKINS[id]

  // Primero con sonido; si la app no lo acepta, sin sonido; si tampoco, sin estilo.
  try {
    const set = await $.theme.set({ ...skin.args, sound: soundFor(id) })

    return set.isDrawn ? undefined : set.reason
  } catch (error) {
    $.ui.log(`claude-skins (con sonido): ${String(error)}`)
  }

  try {
    const set = await $.theme.set(skin.args)

    return set.isDrawn ? undefined : set.reason
  } catch (error) {
    $.ui.log(`claude-skins: ${String(error)}`)
    const { style: _style, ...rest } = skin.args
    const set = await $.theme.set(rest)

    return set.isDrawn ? undefined : set.reason
  }
}

async function saved($: Engine): Promise<SkinId> {
  const value = await $.store.get(STORE_KEY)

  return value === 'tokyo' || value === 'lofi' || value === 'enhanced' ? value : DEFAULT_SKIN
}

const AUTO_KEY = 'auto'
const AUTO_TICK_MS = 600_000
let autoTimer: { cancel: () => void } | undefined

async function isAuto($: Engine): Promise<boolean> {
  return (await $.store.get(AUTO_KEY)) === 'on'
}

/** Con el modo auto encendido, pone el tema que toca a esta hora (solo si cambio). */
async function autoTheme($: Engine): Promise<void> {
  if (!(await isAuto($))) {
    return
  }
  const want = skinForHour(new Date(await $.clock.now()).getHours())

  if (want !== (await saved($))) {
    await $.store.set(STORE_KEY, want)
    await apply($, want)
  }
}

// Animo de la mascota (reposo, trabajando, feliz, preocupada, dormida).
let mood: MoodState | undefined
let moodTimer: { cancel: () => void } | undefined
const MOOD_TICK_MS = 1000

/** Aplica un evento al animo y redibuja el fondo solo si cambio. */
async function feel($: Engine, event: MoodEvent): Promise<void> {
  const now = await $.clock.now()
  const before = mood ?? initialMood(now)
  const after = moodAfter(before, event, now)
  mood = after

  if (after.mood !== before.mood) {
    $.ui.invalidate('ui.render')
  }
}

export const register: Register = on => {
  registerAgents(on)
  registerBand(on)

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'tema',
      description: 'Cambia el diseño: Claude Enhanced, Tokyo Night o Lofi Home',
      argumentHint: '[1|2|3 | enhanced | tokyo | lofi | auto | auto off]',
    })

    if (moodTimer === undefined) {
      moodTimer = $.clock.every(MOOD_TICK_MS, () => {
        void feel($, 'tick')
      })
    }
    await refreshAgents($)
    await autoTheme($)

    if (autoTimer === undefined) {
      autoTimer = $.clock.every(AUTO_TICK_MS, () => {
        void autoTheme($)
      })
    }
    const id = await saved($)
    const notDrawn = await apply($, id)

    if (notDrawn !== undefined) {
      $.ui.status(notDrawn)
    }

    return next(e)
  })

  on('command.run', { command: 'tema' }, async ($, e) => {
    const current = await saved($)
    const auto = await isAuto($)
    const args = parseTemaArgs(e.args)

    if (args.kind === 'auto') {
      await $.store.set(AUTO_KEY, args.on ? 'on' : 'off')

      if (args.on) {
        await autoTheme($)

        return { text: 'Tema automatico: Lofi Home de dia (7 a 19 h), Tokyo Night de noche.' }
      }

      return { text: 'Tema automatico apagado.' }
    }

    if (args.kind !== 'skin') {
      const list = SKIN_IDS.map((id, i) => `${i + 1}. ${SKINS[id].name}${id === current ? '  (actual)' : ''}`).join('\n')
      const note = args.kind === 'unknown' ? 'No conozco ese tema.\n\n' : ''
      const mode = auto ? 'encendido' : 'apagado'

      return {
        text: `${note}Temas disponibles:\n${list}\n\nAutomatico: ${mode} (/tema auto, /tema auto off).\nUsa /tema 1, /tema 2 o /tema 3 (o el nombre).`,
      }
    }

    // Elegir a mano apaga el modo automatico.
    await $.store.set(AUTO_KEY, 'off')
    const notDrawn = await apply($, args.id)
    await $.store.set(STORE_KEY, args.id)

    if (notDrawn !== undefined) {
      return { text: `Elegiste ${SKINS[args.id].name}, pero esta pantalla no dibuja temas: ${notDrawn}` }
    }

    return { text: `Tema: ${SKINS[args.id].name}${auto ? ' (modo automatico apagado)' : ''}` }
  })

  // El animo cambia con el turno y con los fallos de herramientas.
  // Los turnos de subagentes (e.agentId) no cuentan: solo el hilo principal mueve el animo.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await feel($, 'turn.start')
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await feel($, e.reason === 'answer' ? 'turn.complete' : e.reason === 'aborted' ? 'turn.abort' : 'turn.fail')
      await clearIdleTasks($)
    }

    return next(e)
  })

  on('session.stop', async ($, e, next) => {
    await feel($, 'turn.abort')

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await feel($, 'activity')

    return next(e)
  })

  // UN solo hook tool.call (el motor no admite varios sin filtro): agentes, tareas y animo.
  on('tool.call', async ($, e, next) => {
    try {
      if (e.agentId !== undefined) {
        await noteAction($, e.agentId, describeAction(e.tool, e))
      }
    } catch (error) {
      $.ui.log(`claude-skins tool.call: ${String(error)}`)
    }
    const out = await next(e)

    try {
      if (e.agentId === undefined) {
        await feel($, out.isError === true ? 'tool.fail' : 'tool.ok')
      }
      const isTask = e.tool === 'TaskCreate' || e.tool === 'TaskUpdate' || e.tool === 'TodoWrite'
      // TodoWrite reemplaza la lista entera: la de un subagente no debe pisar la del hilo principal.
      const isOwn = e.tool !== 'TodoWrite' || e.agentId === undefined

      if (isTask && isOwn && out.isError !== true) {
        await noteTaskCall($, e.tool, e, 'result' in out ? out.result : undefined)
      }
    } catch (error) {
      $.ui.log(`claude-skins tool.call: ${String(error)}`)
    }

    return out
  })

  // El fondo animado con el personaje de cada tema y su efecto de mouse (shader).
  // Si el shader no corre (app sin GPU, "reducir movimiento"), se ve la escena sin el efecto.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const scene = sceneSource(e.props.scene, (mood ?? initialMood(0)).mood)

    if (scene === undefined) {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)

    if (e.props.scene === 'enhanced') {
      return (
        <Shader module="./fx-enhanced.ts">
          <Svg source={scene.source} alt={scene.alt} />
        </Shader>
      )
    }

    if (e.props.scene === 'tokyo') {
      return (
        <Shader module="./fx-tokyo.ts">
          <Svg source={scene.source} alt={scene.alt} />
        </Shader>
      )
    }

    return (
      <Shader module="./fx-lofi.ts">
        <Svg source={scene.source} alt={scene.alt} />
      </Shader>
    )
  })
}
