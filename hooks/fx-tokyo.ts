// Tokyo Night: brillo azul violeta (bioluminiscencia) que sigue al mouse
// y una onda de agua cuando haces clic.
import { abs, buffer, dt, exp, length, max, picture, pointers, shader, smoothstep, step, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const trail: Buffer = buffer({ scale: 0.5 }, p => {
  let glow = 0

  for (const ptr of pointers) {
    const d = length(p.point - ptr.at)
    glow = max(glow, 1 - smoothstep(0, 120, d))
  }
  const old = trail.sample(p.uv).r * exp(-dt * 1.6)

  return vec4(max(old, glow))
})

const view = picture(p => {
  const t = trail.sample(p.uv).r
  let ring = 0

  for (const ptr of pointers) {
    const d = length(p.point - ptr.at)
    const radius = ptr.age * 340
    const band = 1 - smoothstep(0, 9, abs(d - radius))
    const fresh = step(0.5, ptr.down) * step(ptr.age, 1)
    ring = max(ring, band * fresh * (1 - ptr.age))
  }
  const a = max(t * 0.42, ring * 0.6)

  return vec4(0.45 * a, 0.62 * a, 1 * a, a)
})

export default shader({ fps: 30, passes: [trail, view] })
