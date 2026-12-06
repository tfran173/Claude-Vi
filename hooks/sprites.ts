// Pixel art de los 3 personajes, dibujados con cuadritos (rect) y animados con CSS.
// Cada personaje es una cuadricula de texto: un caracter = un pixel.

import type { Mood } from './mood.js'

type Pal = Record<string, string>
type Grid = readonly string[]

const J = (...parts: string[]): string => parts.join('')

/** Convierte una cuadricula en rectangulos, juntando los pixeles contiguos del mismo color. */
function rects(grid: Grid, pal: Pal): string {
  let out = ''

  grid.forEach((row, y) => {
    let x = 0

    while (x < row.length) {
      const ch = row.charAt(x)
      let n = 1

      while (x + n < row.length && row.charAt(x + n) === ch) {
        n += 1
      }
      const color = pal[ch]

      if (ch !== '.' && color !== undefined) {
        out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${color}"/>`
      }
      x += n
    }
  })

  return out
}

/** Pega una cuadricula pequena sobre una en blanco, para hacer capas (colas, parpadeos). */
function overlay(width: number, height: number, parts: { grid: Grid; col: number; row: number }[]): string[] {
  const rows = Array.from({ length: height }, () => '.'.repeat(width).split(''))

  for (const p of parts) {
    p.grid.forEach((line, dy) => {
      line.split('').forEach((ch, dx) => {
        const target = rows[p.row + dy]

        if (target !== undefined && ch !== '.') {
          target[p.col + dx] = ch
        }
      })
    })
  }

  return rows.map(r => r.join(''))
}

/** Alterna frames (uno visible a la vez). El primero queda visible si no hay animacion. */
function cycle(id: string, frames: string[], seconds: number): { css: string; svg: string } {
  const n = frames.length
  let css = ''
  let svg = ''

  frames.forEach((frame, i) => {
    const start = ((i / n) * 100).toFixed(3)
    const end = (((i + 1) / n) * 100).toFixed(3)
    const steps =
      i === 0
        ? `0%{opacity:1}${end}%{opacity:0}`
        : `0%{opacity:0}${start}%{opacity:1}${end}%{opacity:0}`

    css += `@keyframes ${id}${i}{${steps}}.${id}${i}{animation:${id}${i} ${seconds}s step-end infinite}`
    svg += `<g class="${id}${i}" opacity="${i === 0 ? 1 : 0}">${frame}</g>`
  })

  return { css, svg }
}

/** Una capa que aparece solo un instante dentro de cada ciclo (parpadeo). */
function blink(id: string, layer: string, seconds: number, at = 92, until = 96): { css: string; svg: string } {
  return {
    css: `@keyframes ${id}{0%{opacity:0}${at}%{opacity:1}${until}%{opacity:0}}.${id}{animation:${id} ${seconds}s step-end infinite}`,
    svg: `<g class="${id}" opacity="0">${layer}</g>`,
  }
}

/** Pone un sprite en la escena: x,y en pixeles de la escena, p = tamano de cada pixel. */
function place(x: number, y: number, p: number, inner: string): string {
  return `<g transform="translate(${x} ${y}) scale(${p})" shape-rendering="crispEdges">${inner}</g>`
}

const BOB = (id: string, seconds: number, px = 1): string =>
  `@keyframes ${id}{0%{transform:translateY(0)}50%{transform:translateY(${-px}px)}}.${id}{animation:${id} ${seconds}s step-end infinite}`

const TWINKLE = (id: string, seconds: number): string =>
  `@keyframes ${id}{0%{opacity:.15}30%{opacity:.9}60%{opacity:.25}}.${id}{animation:${id} ${seconds}s step-end infinite}`

// ---------------------------------------------------------------------------
// 1. PULPITO NARANJA (Claude Enhanced)
// ---------------------------------------------------------------------------

const OCTO_PAL: Pal = { o: '#d97757', d: '#b0573a', l: '#eba184', k: '#2a1a14', w: '#fff3e6' }

const OCTO_HEAD: Grid = [
  J('.....', 'oooooo', '.....'),
  J('...', 'oooooooooo', '...'),
  J('..', 'oloooooooooo', '..'),
  J('..', 'oooooooooooo', '..'),
  J('.ooo', 'wk', 'oooo', 'wk', 'ooo.'),
  J('.ooo', 'kk', 'oooo', 'kk', 'ooo.'),
  J('.oooooo', 'kk', 'oooooo.'),
  J('.', 'oooooooooooooo', '.'),
  J('..', 'dddddddddddd', '..'),
]

const OCTO_LEGS_A: Grid = [
  '.oo..oo..oo..oo.',
  '.oo..oo..oo..oo.',
  '..oo..oo..oo..oo',
  '...o...o...o...o',
]

const OCTO_LEGS_B: Grid = [
  '.oo..oo..oo..oo.',
  '.oo..oo..oo..oo.',
  'oo..oo..oo..oo..',
  'o...o...o...o...',
]

const OCTO_BLINK: Grid = overlay(16, 13, [
  { grid: [J('....', 'oo', '....', 'oo', '....'), J('....', 'kk', '....', 'kk', '....')], col: 0, row: 4 },
])

const OCTO_PAL2: Pal = { ...OCTO_PAL, p: '#ff9fb0' }
const EYE3: Grid = ['www', 'www']

/** Mirada del pulpo pensando: la pupila (2 pixeles de alto) cambia de columna dentro del ojo de 3. */
function octoLook(pos: number): Grid {
  return overlay(16, 13, [
    { grid: EYE3, col: 3, row: 4 },
    { grid: EYE3, col: 10, row: 4 },
    { grid: ['k', 'k'], col: 3 + pos, row: 4 },
    { grid: ['k', 'k'], col: 10 + pos, row: 4 },
  ])
}

/** Caras del pulpo: feliz (ojos ^^, mejillas, sonrisa), preocupado (ojos grandes, cejas, boca triste), dormido (ojos cerrados). */
function octoFace(kind: 'happy' | 'worried' | 'sleeping'): Grid {
  const patch: Grid = ['ooo', 'ooo']

  if (kind === 'happy') {
    return overlay(16, 13, [
      { grid: ['kkk', 'kkk'], col: 3, row: 4 },
      { grid: ['kkk', 'kkk'], col: 10, row: 4 },
      { grid: ['w.', '..'], col: 3, row: 4 },
      { grid: ['w.', '..'], col: 10, row: 4 },
      { grid: ['pp'], col: 3, row: 6 },
      { grid: ['pp'], col: 11, row: 6 },
      { grid: ['oo'], col: 7, row: 6 },
      { grid: ['k..k'], col: 6, row: 6 },
      { grid: ['kk'], col: 7, row: 7 },
    ])
  }

  if (kind === 'worried') {
    return overlay(16, 13, [
      { grid: EYE3, col: 3, row: 4 },
      { grid: EYE3, col: 10, row: 4 },
      { grid: ['k'], col: 4, row: 5 },
      { grid: ['k'], col: 11, row: 5 },
      { grid: ['..k', 'kk.'], col: 3, row: 2 },
      { grid: ['k..', '.kk'], col: 10, row: 2 },
      { grid: ['k..k'], col: 6, row: 7 },
    ])
  }

  return overlay(16, 13, [
    { grid: patch, col: 3, row: 4 },
    { grid: patch, col: 10, row: 4 },
    { grid: ['kkk'], col: 3, row: 5 },
    { grid: ['kkk'], col: 10, row: 5 },
  ])
}

const isFaceMood = (m: Mood): m is 'happy' | 'worried' | 'sleeping' => m === 'happy' || m === 'worried' || m === 'sleeping'

function octopus(x: number, y: number, p: number, mood: Mood): { css: string; svg: string } {
  const working = mood === 'working'
  const legSeconds = working ? 0.4 : 0.9
  const legs = cycle('oct', [rects(OCTO_LEGS_A, OCTO_PAL), rects(OCTO_LEGS_B, OCTO_PAL)], legSeconds)
  const blinkEyes = blink('octb', rects(OCTO_BLINK, OCTO_PAL), 5)
  const look = cycle('octl', [0, 1, 2, 1].map(i => rects(octoLook(i), OCTO_PAL2)), 2.4)
  const head = rects(OCTO_HEAD, OCTO_PAL)
  let eyes = { css: blinkEyes.css, svg: blinkEyes.svg }

  if (isFaceMood(mood)) {
    eyes = { css: '', svg: `<g class="face">${rects(octoFace(mood), OCTO_PAL2)}</g>` }
  } else if (working) {
    eyes = look
  }
  // Las patas se dibujan 9 filas mas abajo que la cabeza.
  const body = `<g class="octbob">${head}<g transform="translate(0 9)">${legs.svg}</g>${eyes.svg}</g>`
  // Reposo: de vez en cuando da un saltito. Trabajando: tres puntitos de "pensando".
  const hop = '@keyframes ohop{0%,86%{transform:translateY(0)}88%{transform:translateY(-18px)}92%{transform:translateY(-26px)}96%{transform:translateY(-8px)}100%{transform:translateY(0)}}.ohop{animation:ohop 9s steps(1,end) infinite}'
  const dots =
    '@keyframes odot{0%{opacity:.15}33%{opacity:1}66%{opacity:.15}}' +
    '.odot{animation:odot 1.2s step-end infinite}.odot2{animation-delay:.4s}.odot3{animation-delay:.8s}'
  const dot = (cls: string, dx: number): string =>
    `<rect class="odot ${cls}" x="${x + dx}" y="${y - 30}" width="8" height="8" fill="#d97757" opacity=".15"/>`
  // Feliz: saltitos seguidos.
  const joyHop = '@keyframes ojoy{0%{transform:translateY(0)}50%{transform:translateY(-14px)}}.ojoy{animation:ojoy .5s step-end infinite}'
  const still = mood === 'happy' ? `<g class="ojoy">${place(x, y, p, body)}</g>` : `<g class="ohop">${place(x, y, p, body)}</g>`

  return {
    css: legs.css + eyes.css + BOB('octbob', legSeconds) + (working ? dots : mood === 'happy' ? joyHop : hop),
    svg: working ? place(x, y, p, body) + dot('odot1', 36) + dot('odot2', 60) + dot('odot3', 84) : still,
  }
}

// ---------------------------------------------------------------------------
// 2. KOI AZUL con algas (Tokyo Night)
// ---------------------------------------------------------------------------

const KOI_PAL: Pal = { b: '#5b8def', B: '#3c5fcf', l: '#b7ccff', p: '#9a7cf2', k: '#14183a', w: '#ffffff' }

const KOI_BODY: Grid = [
  J('..........', 'BBBB', '.....'),
  J('......', 'bbbbbbbbbbb', '..'),
  J('....', 'bbbbbbb', 'pp', 'bbbbbb'),
  J('...', 'bbb', 'wk', 'bb', 'ppp', 'bbbbbb'),
  J('..', 'bbbbbbbbbbbbbbbbb'),
  J('..', 'bb', 'lllllllllll', 'bbbb'),
  J('...', 'bb', 'llllllll', 'bbbbbb'),
  J('....', 'bbbbbbbbbbbbbb', 'B'),
  J('......', 'BBB', 'bbbbbb', 'BBB', '.'),
  J('........', 'BB', '.........'),
]

const KOI_TAIL_A: Grid = ['.....B', '...BBB', 'bbBBB.', 'bbBB..', 'bbbB..', 'bbB...', 'bB....', 'B.....', '......', '......']
const KOI_TAIL_B: Grid = ['......', '......', 'B.....', 'bB....', 'bbB...', 'bbbB..', 'bbBB..', 'bbBBB.', '...BBB', '.....B']

const KOI_PAL2: Pal = { ...KOI_PAL, P: '#ff9fc0' }

function koiFace(kind: 'happy' | 'worried' | 'sleeping'): string {
  const parts =
    kind === 'happy'
      ? [{ grid: ['kk'], col: 6, row: 3 }, { grid: ['PP'], col: 7, row: 4 }]
      : kind === 'worried'
        ? [{ grid: ['ww', 'wk'], col: 6, row: 3 }, { grid: ['..k'], col: 5, row: 2 }]
        : [{ grid: ['bb'], col: 6, row: 3 }, { grid: ['.k'], col: 6, row: 3 }]

  return `<g class="face">${rects(overlay(24, 10, parts), KOI_PAL2)}</g>`
}

function koi(x: number, y: number, p: number, mood: Mood): { css: string; svg: string } {
  const working = mood === 'working'
  const face = isFaceMood(mood) ? koiFace(mood) : ''
  const body = rects(KOI_BODY, KOI_PAL) + face
  const tail = cycle(
    'koit',
    [
      `<g transform="translate(19 0)">${rects(KOI_TAIL_A, KOI_PAL)}</g>`,
      `<g transform="translate(19 0)">${rects(KOI_TAIL_B, KOI_PAL)}</g>`,
    ],
    working ? 0.35 : mood === 'sleeping' ? 2.4 : 1.2,
  )
  // Vuelta rapida por la pantalla: sale por la izquierda y vuelve a entrar por la derecha.
  const lap = working
    ? '@keyframes koilap{0%{transform:translateX(0)}40%{transform:translateX(-1100px)}40.1%{transform:translateX(340px)}80%{transform:translateX(0)}100%{transform:translateX(0)}}.koilap{animation:koilap 6s steps(26,end) infinite}'
    : '@keyframes koilap{0%{transform:translateX(0)}66%{transform:translateX(0)}76%{transform:translateX(-1100px)}76.1%{transform:translateX(340px)}86%{transform:translateX(0)}100%{transform:translateX(0)}}.koilap{animation:koilap 22s steps(26,end) infinite}'

  return {
    css: tail.css + BOB('koibob', working ? 0.7 : 2.4) + lap,
    svg: `<g class="koilap">${place(x, y, p, `<g class="koibob">${body}${tail.svg}</g>`)}</g>`,
  }
}

const ALGAE_PAL: Pal = { g: '#35c9a0', G: '#1f8f7a' }

/** Algas que se mecen: tallos en zigzag con hojitas. */
function algaeFrame(frame: number): Grid {
  const W = 15
  const H = 18
  const rows = Array.from({ length: H }, () => '.'.repeat(W).split(''))
  const stalks = [
    { cx: 1, h: 12 },
    { cx: 6, h: 17 },
    { cx: 11, h: 10 },
  ]

  for (const s of stalks) {
    for (let t = 0; t < s.h; t++) {
      const y = H - 1 - t
      const x = s.cx + (((t >> 1) + frame) & 1)
      const row = rows[y]

      if (row !== undefined) {
        row[x] = t % 3 === 0 ? 'G' : 'g'
        row[x + 1] = 'g'

        if (t % 4 === 3 && x + 2 < W) {
          row[x + 2] = 'g'
        }
      }
    }
  }

  return rows.map(r => r.join(''))
}

function algae(x: number, y: number, p: number): { css: string; svg: string } {
  const sway = cycle('alg', [rects(algaeFrame(0), ALGAE_PAL), rects(algaeFrame(1), ALGAE_PAL)], 1.8)

  return { css: sway.css, svg: place(x, y, p, sway.svg) }
}

/** Burbujitas cuadradas que suben desde la boca del koi. */
function bubbles(x: number, y: number, seconds: number): { css: string; svg: string } {
  const css =
    '@keyframes bub{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(-70px);opacity:0}}' +
    `.bub{animation:bub ${seconds}s steps(7,end) infinite}.bub2{animation-delay:${seconds / 3}s}.bub3{animation-delay:${(seconds * 2) / 3}s}`
  const one = (cls: string, dx: number): string =>
    `<rect class="bub ${cls}" x="${x + dx}" y="${y}" width="6" height="6" fill="#cfe0ff" opacity="0"/>`

  return { css, svg: one('bub1', 0) + one('bub2', 10) + one('bub3', -6) }
}

// ---------------------------------------------------------------------------
// 3. GATITO NEGRO de ojos esmeralda (Lofi Home)
// ---------------------------------------------------------------------------

const CAT_PAL: Pal = {
  c: '#1f1f27',
  K: '#3a3a48',
  e: '#27c987',
  h: '#d9fff0',
  p: '#0b0b10',
  n: '#e58aa0',
  q: '#cdA672',
  Q: '#b08a5c',
  L: '#8f98a8',
  D: '#5f6676',
  S: '#cfeee0',
  g: '#3fae7a',
}

const CAT_BODY: Grid = [
  J('..', 'cc', '........', 'cc', '..'),
  J('..', 'cKcc', '....', 'ccKc', '..'),
  J('..', 'cccccccccccc', '..'),
  J('..', 'cccccccccccc', '..'),
  J('..c', 'hpe', 'cccc', 'hpe', 'c..'),
  J('..c', 'epe', 'cccc', 'epe', 'c..'),
  J('..ccccc', 'nn', 'ccccc..'),
  J('..ccccc', 'KK', 'ccccc..'),
  J('...', 'cccccccccc', '...'),
  J('..', 'cccccccccccc', '..'),
  J('..', 'cc', 'K', 'cccccc', 'K', 'cc', '..'),
  J('..', 'cccccccccccc', '..'),
  J('..', 'cccccccccccc', '..'),
  J('..ccccc', '..', 'ccccc..'),
  J('.', 'qqqqqqqqqqqqqq', '.'),
  J('..', 'QQQQQQQQQQQQ', '..'),
]

const CAT_BLINK: Grid = overlay(16, 16, [
  {
    grid: [J('..c', 'ccc', 'cccc', 'ccc', 'c..'), J('..c', 'eee', 'cccc', 'eee', 'c..')],
    col: 0,
    row: 4,
  },
])

// Colas de 6 columnas, que arrancan en la columna 14 del cuerpo.
const CAT_TAIL_A: Grid = ['....cc', '....cc', '...cc.', '..cc..', '.cc...', 'cc....']
const CAT_TAIL_B: Grid = ['...cc.', '...cc.', '..cc..', '..cc..', '.cc...', '.cc...', 'cc....']

// Laptop (solo cuando trabaja): 10 columnas, empieza en la columna 3 del cuerpo.
const SCREEN_A: Grid = ['SggSgggS', 'SSgggSSS']
const SCREEN_B: Grid = ['gggSSggS', 'SgSggggS']
const laptopRows = (screen: Grid): Grid => [
  'LLLLLLLLLL',
  J('L', screen[0] ?? '', 'L'),
  J('L', screen[1] ?? '', 'L'),
  'DDDDDDDDDD',
]
const HEART: Grid = ['.h.h.', 'hhhhh', 'hhhhh', '.hhh.', '..h..']
const HEART_PAL: Pal = { h: '#ef7f9a' }

function catFace(kind: 'happy' | 'worried' | 'sleeping'): string {
  const patch: Grid = ['ccc', 'ccc']
  const parts =
    kind === 'happy'
      ? [
          { grid: patch, col: 3, row: 4 },
          { grid: patch, col: 10, row: 4 },
          { grid: ['.e.', 'e.e'], col: 3, row: 4 },
          { grid: ['.e.', 'e.e'], col: 10, row: 4 },
          { grid: ['n'], col: 3, row: 6 },
          { grid: ['n'], col: 12, row: 6 },
        ]
      : kind === 'worried'
        ? [
            { grid: ['eee', 'epe'], col: 3, row: 4 },
            { grid: ['eee', 'epe'], col: 10, row: 4 },
            { grid: ['..L', 'LL.'], col: 3, row: 2 },
            { grid: ['L..', '.LL'], col: 10, row: 2 },
            { grid: ['K..K'], col: 6, row: 8 },
          ]
        : [
            { grid: patch, col: 3, row: 4 },
            { grid: patch, col: 10, row: 4 },
            { grid: ['eee'], col: 3, row: 5 },
            { grid: ['eee'], col: 10, row: 5 },
          ]

  return `<g class="face">${rects(overlay(20, 16, parts), CAT_PAL)}</g>`
}

function cat(x: number, y: number, p: number, mood: Mood): { css: string; svg: string } {
  const working = mood === 'working'
  const face = isFaceMood(mood) ? catFace(mood) : ''
  const tails = [
    overlay(20, 16, [{ grid: CAT_TAIL_A, col: 14, row: 6 }]),
    overlay(20, 16, [{ grid: CAT_TAIL_B, col: 14, row: 5 }]),
  ]
  const tail = cycle('catt', tails.map(t => rects(t, CAT_PAL)), working ? 0.8 : 2.2)
  const eyes = isFaceMood(mood) ? { css: '', svg: '' } : blink('catb', rects(CAT_BLINK, CAT_PAL), 5.5, 90, 94)
  let css = tail.css + eyes.css
  let extra = ''

  if (working) {
    // Escribe en una laptop: pantalla que cambia y patitas que se alternan.
    const typing = cycle(
      'catk',
      [0, 1].map(i =>
        rects(
          overlay(20, 16, [
            { grid: laptopRows(i === 0 ? SCREEN_A : SCREEN_B), col: 3, row: 10 },
            { grid: ['cc'], col: i === 0 ? 5 : 10, row: 13 },
          ]),
          CAT_PAL,
        ),
      ),
      0.4,
    )
    css += typing.css
    extra = typing.svg
  } else {
    // Reposo: cada tanto le sale un corazoncito.
    css +=
      '@keyframes heart{0%,78%{opacity:0;transform:translateY(0)}79%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-6px)}}' +
      '.heart{animation:heart 14s steps(8,end) infinite}'
    extra = `<g class="heart" opacity="0" transform="translate(7 -4)">${rects(HEART, HEART_PAL)}</g>`
  }

  return {
    css,
    svg: place(x, y, p, `${rects(CAT_BODY, CAT_PAL)}${tail.svg}${eyes.svg}${face}${extra}`),
  }
}

// ---------------------------------------------------------------------------
// ESCENAS (fondo + personaje, ancladas abajo a la derecha)
// ---------------------------------------------------------------------------

const wrap = (css: string, defs: string, inner: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" preserveAspectRatio="xMaxYMax slice">` +
  `<style>${css}</style><defs>${defs}</defs>${inner}</svg>`

function enhancedScene(mood: Mood): string {
  const working = mood === 'working'
  const o = octopus(832, 396, 8, mood)
  const sparkle = (cls: string, x: number, y: number): string =>
    `<rect class="${cls}" x="${x}" y="${y}" width="8" height="8" fill="#d97757" opacity=".4"/>`
  const speed = working ? 0.5 : 1
  const css =
    '.s0{stop-color:#f3f1ea}.s1{stop-color:#e4e0d6}.dot{fill:#000;opacity:.07}.shade{fill:#000;opacity:.16}' +
    '@media (prefers-color-scheme: dark){.s0{stop-color:#262523}.s1{stop-color:#1a1918}.dot{fill:#fff;opacity:.06}.shade{opacity:.35}}' +
    TWINKLE('tw1', 2.4 * speed) +
    TWINKLE('tw2', 3.1 * speed) +
    TWINKLE('tw3', 1.9 * speed) +
    o.css

  const defs =
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop class="s0" offset="0"/><stop class="s1" offset="1"/></linearGradient>' +
    '<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="2" height="2" class="dot"/></pattern>'

  const inner =
    '<rect width="1000" height="600" fill="url(#bg)"/><rect width="1000" height="600" fill="url(#dots)"/>' +
    '<rect class="shade" x="824" y="500" width="144" height="8" shape-rendering="crispEdges"/>' +
    sparkle('tw1', 800, 400) +
    sparkle('tw2', 976, 420) +
    sparkle('tw3', 960, 372) +
    o.svg

  return wrap(css, defs, inner)
}

function tokyoScene(mood: Mood): string {
  const a = algae(872, 356, 8)
  const k = koi(764, 330, 8, mood)
  const b = bubbles(772, 340, mood === 'working' ? 1.4 : 3)
  const star = (cls: string, x: number, y: number, s: number): string =>
    `<rect class="${cls}" x="${x}" y="${y}" width="${s}" height="${s}" fill="#e6e9ff" opacity=".6" shape-rendering="crispEdges"/>`
  const css = TWINKLE('st1', 3.2) + TWINKLE('st2', 4.1) + TWINKLE('st3', 2.7) + a.css + k.css + b.css

  const defs =
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f66"/><stop offset=".55" stop-color="#37377a"/><stop offset="1" stop-color="#5a4a92"/></linearGradient>' +
    '<radialGradient id="glow" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#e0689a" stop-opacity=".35"/><stop offset="1" stop-color="#e0689a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f86ff" stop-opacity=".16"/><stop offset="1" stop-color="#1f2a6e" stop-opacity=".7"/></linearGradient>' +
    '<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset=".4" stop-color="#e8ecff" stop-opacity=".5"/><stop offset="1" stop-color="#e8ecff" stop-opacity="0"/></radialGradient>'

  const inner =
    '<rect width="1000" height="600" fill="url(#sky)"/><rect width="1000" height="600" fill="url(#glow)"/>' +
    '<circle cx="150" cy="110" r="90" fill="url(#moon)"/><circle cx="150" cy="110" r="34" fill="#e8ecff" opacity=".85"/>' +
    star('st1', 330, 70, 4) +
    star('st2', 520, 130, 4) +
    star('st3', 700, 60, 4) +
    star('st2', 860, 150, 4) +
    star('st1', 90, 280, 4) +
    star('st3', 420, 240, 4) +
    '<rect x="0" y="300" width="1000" height="300" fill="url(#water)"/>' +
    '<rect x="0" y="298" width="1000" height="3" fill="#9fc0ff" opacity=".35"/>' +
    '<rect x="0" y="508" width="1000" height="92" fill="#171d52" opacity=".55"/>' +
    a.svg +
    k.svg +
    b.svg

  return wrap(css, defs, inner)
}

function lofiScene(mood: Mood): string {
  const c = cat(800, 372, 8, mood)
  const css =
    '@keyframes lamp{0%{opacity:.55}50%{opacity:.7}}.lamp{animation:lamp 6s step-end infinite}' + c.css

  const defs =
    '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f2e4"/><stop offset="1" stop-color="#e1ead0"/></linearGradient>' +
    '<radialGradient id="lampglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf" stop-opacity=".55"/><stop offset="1" stop-color="#fff6cf" stop-opacity="0"/></linearGradient>'

  const inner =
    '<rect width="1000" height="600" fill="url(#wall)"/>' +
    '<rect x="0" y="510" width="1000" height="90" fill="#e6d8bb" opacity=".7"/>' +
    '<rect x="0" y="506" width="1000" height="6" fill="#d3bf98" opacity=".8"/>' +
    '<polygon points="90,70 330,70 430,510 40,510" fill="url(#beam)"/>' +
    '<rect x="90" y="70" width="240" height="300" rx="14" fill="#fffbe8" opacity=".55" stroke="#d6c39b" stroke-width="10"/>' +
    '<line x1="210" y1="70" x2="210" y2="370" stroke="#d6c39b" stroke-width="6"/>' +
    '<line x1="90" y1="220" x2="330" y2="220" stroke="#d6c39b" stroke-width="6"/>' +
    '<line x1="860" y1="0" x2="860" y2="70" stroke="#b9a37a" stroke-width="4"/>' +
    '<circle class="lamp" cx="860" cy="84" r="92" fill="url(#lampglow)"/>' +
    '<path d="M836 86 Q860 56 884 86 Z" fill="#c9a272"/>' +
    '<ellipse cx="880" cy="508" rx="96" ry="9" fill="#a88a5c" opacity=".25"/>' +
    c.svg

  return wrap(css, defs, inner)
}

export type SkinId = 'enhanced' | 'tokyo' | 'lofi'

const SCENES: Record<SkinId, (mood: Mood) => string> = {
  enhanced: enhancedScene,
  tokyo: tokyoScene,
  lofi: lofiScene,
}

const ALT: Record<SkinId, string> = {
  enhanced: 'Un pulpito naranja pixelado que mueve los tentaculos',
  tokyo: 'Un pez koi azul pixelado nadando entre algas',
  lofi: 'Un gatito negro de ojos esmeralda sentado en un cojin',
}

const cache = new Map<string, string>()

// Marcas de animo: se dibujan encima de la escena, cerca del personaje.
const Z_GRID: Grid = ['ZZZZZ', '...Z.', '..Z..', '.Z...', 'ZZZZZ']
const SPARK_GRID: Grid = ['..y..', '..y..', 'yyyyy', '..y..', '..y..']
const DROP_GRID: Grid = ['..d..', '.ddd.', 'ddddd', 'ddddd', '.ddd.']
const BANG_GRID: Grid = ['rr', 'rr', 'rr', 'rr', '..', 'rr']

const MARK_ANCHOR: Record<SkinId, { x: number; y: number }> = {
  enhanced: { x: 900, y: 340 },
  tokyo: { x: 880, y: 270 },
  lofi: { x: 900, y: 320 },
}

function moodMark(scene: SkinId, mood: Mood): { css: string; svg: string } {
  const { x, y } = MARK_ANCHOR[scene]
  const at = (cls: string, dx: number, dy: number, grid: Grid, pal: Pal, size: number): string =>
    `<g class="${cls}" transform="translate(${x + dx} ${y + dy}) scale(${size})">${rects(grid, pal)}</g>`

  if (mood === 'sleeping') {
    return {
      css:
        '@keyframes zzf{0%{opacity:0;transform:translateY(0)}20%{opacity:.9}100%{opacity:0;transform:translateY(-34px)}}' +
        '.zz1{animation:zzf 3s steps(10,end) infinite}.zz2{animation:zzf 3s steps(10,end) 1s infinite}.zz3{animation:zzf 3s steps(10,end) 2s infinite}',
      svg:
        at('zz1', 0, 0, Z_GRID, { Z: '#8fa3d8' }, 3) +
        at('zz2', 18, -16, Z_GRID, { Z: '#8fa3d8' }, 4) +
        at('zz3', 40, -34, Z_GRID, { Z: '#8fa3d8' }, 5),
    }
  }

  if (mood === 'happy') {
    return {
      css:
        '@keyframes joyf{0%{opacity:0;transform:translateY(8px)}25%{opacity:1}100%{opacity:0;transform:translateY(-18px)}}' +
        '.joy1{animation:joyf 1.4s steps(7,end) infinite}.joy2{animation:joyf 1.4s steps(7,end) .45s infinite}.joy3{animation:joyf 1.4s steps(7,end) .9s infinite}',
      svg:
        at('joy1', 0, 0, SPARK_GRID, { y: '#ffd75e' }, 4) +
        at('joy2', 34, -14, SPARK_GRID, { y: '#ffe9a8' }, 3) +
        at('joy3', -26, -8, SPARK_GRID, { y: '#ffd75e' }, 3),
    }
  }

  if (mood === 'worried') {
    return {
      css:
        '@keyframes sweatf{0%{opacity:1;transform:translateY(0)}100%{opacity:.2;transform:translateY(14px)}}' +
        '.sweat{animation:sweatf 1s steps(5,end) infinite}',
      svg: at('sweat', 0, 0, DROP_GRID, { d: '#6fb3ff' }, 4) + at('bang', 34, -4, BANG_GRID, { r: '#e5484d' }, 4),
    }
  }

  return { css: '', svg: '' }
}

export function sceneSource(scene: string, mood: Mood): { source: string; alt: string } | undefined {
  if (scene !== 'enhanced' && scene !== 'tokyo' && scene !== 'lofi') {
    return undefined
  }
  const key = `${scene}:${mood}`
  let source = cache.get(key)

  if (source === undefined) {
    const base = SCENES[scene](mood)
    const mark = moodMark(scene, mood)
    source = base.replace('</style>', `${mark.css}</style>`).replace(/<\/svg>$/, `${mark.svg}</svg>`)
    cache.set(key, source)
  }

  return { source, alt: ALT[scene] }
}

// ---------------------------------------------------------------------------
// AVATARES: el personaje del tema en pequeno, un color distinto por agente
// ---------------------------------------------------------------------------

export const AGENT_HUES = [0, 60, 150, 210, 280, 330] as const

function parseHex(hex: string): [number, number, number] {
  const v = hex.replace('#', '')

  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)]
}

function toHex(r: number, g: number, b: number): string {
  const part = (x: number): string => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')

  return `#${part(r)}${part(g)}${part(b)}`
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min

  if (d === 0) {
    return [0, 0, l]
  }
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number

  if (max === R) {
    h = (G - B) / d + (G < B ? 6 : 0)
  } else if (max === G) {
    h = (B - R) / d + 2
  } else {
    h = (R - G) / d + 4
  }

  return [h * 60, s, l]
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number): number => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))

  return toHex(f(0) * 255, f(8) * 255, f(4) * 255)
}

/** Gira el matiz de un color `#rrggbb`. 0 grados lo deja igual. */
export function shiftHue(hex: string, degrees: number): string {
  const d = ((degrees % 360) + 360) % 360

  if (d === 0) {
    return hex.toLowerCase()
  }
  const [r, g, b] = parseHex(hex)
  const [h, s, l] = rgbToHsl(r, g, b)

  return hslToHex((h + d) % 360, s, l)
}

function greyOf(hex: string): string {
  const [r, g, b] = parseHex(hex)
  const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b)

  return toHex(y, y, y)
}

function recolor(pal: Pal, f: (hex: string) => string): Pal {
  return Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, f(v)]))
}

/** Como rects(), pero un solo <path> por color: mucho mas corto para avatares chicos. */
function paths(grid: Grid, pal: Pal): string {
  const byColor = new Map<string, string>()

  grid.forEach((row, y) => {
    let x = 0

    while (x < row.length) {
      const ch = row.charAt(x)
      let n = 1

      while (x + n < row.length && row.charAt(x + n) === ch) {
        n += 1
      }
      const color = pal[ch]

      if (ch !== '.' && color !== undefined) {
        byColor.set(color, `${byColor.get(color) ?? ''}M${x} ${y}h${n}v1h-${n}z`)
      }
      x += n
    }
  })

  return [...byColor].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('')
}

type AvatarSpec = { w: number; h: number; pal: Pal; frames: [Grid, Grid] }

function avatarSpec(skin: SkinId, degrees: number, accent: string): AvatarSpec {
  if (skin === 'enhanced') {
    const frame = (legs: Grid): Grid =>
      overlay(16, 13, [
        { grid: OCTO_HEAD, col: 0, row: 0 },
        { grid: legs, col: 0, row: 9 },
      ])

    return { w: 16, h: 13, pal: recolor(OCTO_PAL, c => shiftHue(c, degrees)), frames: [frame(OCTO_LEGS_A), frame(OCTO_LEGS_B)] }
  }

  if (skin === 'tokyo') {
    const frame = (tail: Grid): Grid =>
      overlay(25, 10, [
        { grid: KOI_BODY, col: 0, row: 0 },
        { grid: tail, col: 19, row: 0 },
      ])

    return { w: 25, h: 10, pal: recolor(KOI_PAL, c => shiftHue(c, degrees)), frames: [frame(KOI_TAIL_A), frame(KOI_TAIL_B)] }
  }
  // El gatito es negro: lo que lo distingue es el collar de color.
  const frame = (tail: Grid, row: number): Grid =>
    overlay(20, 16, [
      { grid: CAT_BODY, col: 0, row: 0 },
      { grid: tail, col: 14, row },
      { grid: ['AAAAAAAA'], col: 4, row: 8 },
    ])

  return { w: 20, h: 16, pal: { ...CAT_PAL, A: accent }, frames: [frame(CAT_TAIL_A, 6), frame(CAT_TAIL_B, 5)] }
}

const AV_CHECK: Grid = ['....c', '...c.', 'c.c..', '.c...']
const AV_CROSS: Grid = ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x']

/** Personaje del tema, con el color del agente #n y la marca de su estado. */
export function avatarSvg(skin: SkinId, n: number, status: 'working' | 'done' | 'failed' | 'stopped'): string {
  const degrees = AGENT_HUES[(((n - 1) % 6) + 6) % 6] ?? 0
  const spec = avatarSpec(skin, degrees, hslToHex(degrees, 0.7, 0.6))
  const pal = status === 'stopped' ? recolor(spec.pal, greyOf) : spec.pal
  let css = ''
  let body: string

  if (status === 'working') {
    const moving = cycle('av', [paths(spec.frames[0], pal), paths(spec.frames[1], pal)], 0.5)
    css = `<style>${moving.css}</style>`
    body = moving.svg
  } else {
    body = paths(spec.frames[0], pal)
  }
  let mark = ''

  if (status === 'done') {
    mark = `<g transform="translate(${spec.w - 5} 0)">${paths(AV_CHECK, { c: '#3fb97a' })}</g>`
  } else if (status === 'failed') {
    mark = `<g transform="translate(${spec.w - 5} 0)">${paths(AV_CROSS, { x: '#e5484d' })}</g>`
  }
  const height = 28
  const width = Math.round((height * spec.w) / spec.h)

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${spec.w} ${spec.h}" width="${width}" height="${height}" shape-rendering="crispEdges">` +
    `${css}${body}${mark}</svg>`
  )
}
