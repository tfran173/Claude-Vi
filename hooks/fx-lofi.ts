// Lofi Home: brillo dorado calido que sigue al mouse y motitas de luz
// (como polvo al sol) que titilan suavemente cerca del cursor.
import { buffer, dot, dt, exp, fract, length, max, picture, pointers, shader, sin, smoothstep, step, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const MOTE = 26

const trail: Buffer = buffer({ scale: 0.5 }, p => {
  let glow = 0

  for (const ptr of pointers) {
    const d = length(p.point - ptr.at)
    glow = max(glow, 1 - smoothstep(0, 140, d))
  }
  const old = trail.sample(p.uv).r * exp(-dt * 1.4)

  return vec4(max(old, glow))
})

const view = picture(p => {
  const t = trail.sample(p.uv).r
  const cell = vec2(p.point / MOTE)
  const id = vec2(cell - fract(cell))
  const h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453)
  const local = vec2(fract(cell) - 0.5)
  const spot = 1 - smoothstep(0.04, 0.16, length(local))
  const twinkle = 0.55 + 0.45 * sin(time * 2.2 + h * 60)
  const mote = spot * twinkle * t * step(0.93, h)
  const a = max(t * 0.3, mote * 0.9)

  return vec4(1 * a, 0.82 * a, 0.45 * a, a)
})

export default shader({ fps: 30, passes: [trail, view] })
