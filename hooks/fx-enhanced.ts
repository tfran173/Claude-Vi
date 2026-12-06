// Claude Enhanced: estela de cuadritos naranjas que siguen al mouse y se apagan,
// y un anillo cuadrado de pixeles cuando haces clic.
import { buffer, exp, floor, length, max, pointers, picture, shader, smoothstep, step, vec2, vec4, abs, dt } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const CELL = 14

const trail: Buffer = buffer({ scale: 0.5 }, p => {
  let glow = 0

  for (const ptr of pointers) {
    const cell = vec2(floor(p.point / CELL) * CELL + CELL / 2)
    const d = length(cell - ptr.at)
    glow = max(glow, 1 - smoothstep(0, 80, d))
  }
  const old = trail.sample(p.uv).r * exp(-dt * 2.4)

  return vec4(max(old, glow))
})

const view = picture(p => {
  const t = trail.sample(p.uv).r
  let ring = 0

  for (const ptr of pointers) {
    const cell = vec2(floor(p.point / CELL) * CELL + CELL / 2)
    const q = vec2(cell - ptr.at)
    const d = max(abs(q.x), abs(q.y))
    const radius = ptr.age * 300
    const band = 1 - smoothstep(0, 16, abs(d - radius))
    const fresh = step(0.5, ptr.down) * step(ptr.age, 0.8)
    ring = max(ring, band * fresh * (1 - ptr.age / 0.8))
  }
  const a = max(t * 0.5, ring * 0.7)

  return vec4(0.85 * a, 0.47 * a, 0.34 * a, a)
})

export default shader({ fps: 30, passes: [trail, view] })
