// The Clawd wallpaper with a spark that stands still: node tools/scene-still.mjs hooks/scene-text.ts
import { writeFileSync } from 'node:fs'
import { hash, RAYS } from './font.mjs'

const CELL = 22, TAU = Math.PI * 2
const COLS = 72, ROWS = 45 // the still is drawn for a window of this many cells, and cropped to any other
const CX = COLS * .8, CY = ROWS * .3
const T0 = 7.3 // the moment of the turn that the still shows
const GLYPHS = 'St%;:X', LOOSE = ".:',o"
const esc = ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;' })[ch] ?? ch
const n = v => +v.toFixed(2)

// What the scene's cell function answers for the spark, with the pulse of the rays at `phase` (0 to 1 of one beat)
const spark = (x, y, phase) => {
  let cover = 0, glow = false
  const tp = phase * TAU / 1.4
  for (const [sx, sy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
    const dx = x + sx - CX, dy = y + sy - CY, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx)
    if (r <= 1.2) { cover++; continue }
    for (let k = 0; k < 11; k++) {
      let da = Math.abs(ang - (k * TAU / 11 + T0 * .04)) % TAU
      da = Math.min(da, TAU - da)
      if (da >= Math.PI / 2) continue
      const len = RAYS[k] + Math.sin(tp + k) * .7, along = r * Math.cos(da), off = r * Math.sin(da)
      if (along <= len && off <= .35 + .55 * (1 - along / len) ** .7) { cover++; break }
      if (along <= len + 1.2 && off <= 1.6) glow = true
    }
  }
  return { cover, glow }
}

const PHASES = 8
const tiles = [], rowsText = new Map(), loose = [], masks = new Map()
for (let y = Math.floor(CY) - 14; y <= Math.floor(CY) + 14; y++)
  for (let x = Math.floor(CX) - 14; x <= Math.floor(CX) + 14; x++) {
    const at = Array.from({ length: PHASES }, (_, i) => spark(x, y, i / PHASES))
    const on = at.map(c => c.cover >= 2)
    if (!on.some(Boolean)) {
      if (at[0].glow && hash(x, y, 3) < .3) loose.push([x, y, LOOSE[Math.floor(hash(x, y, 5) * LOOSE.length)]])
      continue
    }
    const most = Math.max(...at.map(c => c.cover))
    const far = Math.min(1, Math.hypot(x + .5 - CX, y + .5 - CY) / 12)
    const a = n((.55 + .1 * most) * (1 - .35 * far))
    const mask = on.map(v => (v ? 1 : 0)).join('')
    let cls = ''
    if (on.some(v => !v)) {
      if (!masks.has(mask)) masks.set(mask, `p${masks.size}`)
      cls = masks.get(mask)
    }
    tiles.push({ x, y, a, cls, ch: GLYPHS[Math.floor(hash(x, y, 7) * GLYPHS.length)] })
  }

const px = c => n((c - CX) * CELL), py = c => n((c - CY) * CELL)
// A tile and its glyph share a group only where the tile comes and goes
const steady = tiles.filter(t => !t.cls), beating = tiles.filter(t => t.cls)
const use = t => `<use href="#t" x="${px(t.x)}" y="${py(t.y)}" opacity="${t.a}"/>`
const byRow = list => {
  const rows = new Map()
  for (const t of list) rows.set(t.y, [...(rows.get(t.y) ?? []), t])
  return [...rows].map(([y, row]) =>
    `<text y="${n(py(y) + 12)}" x="${row.map(t => n(px(t.x) + 11)).join(' ')}">${row.map(t => esc(t.ch)).join('')}</text>`).join('')
}
const beat = [...masks].map(([mask, cls]) => {
  // The tile shows through the phases its mask names, and steps between them
  const stops = [...mask].map((v, i) => `${n(i * 100 / PHASES)}%{opacity:${v}}`).join('')
  return `@keyframes ${cls}{${stops}100%{opacity:${mask[0]}}}.${cls}{animation:${cls} 4.49s steps(1) infinite}`
}).join('')
const beatGroups = [...masks.values()].map(cls => {
  const list = beating.filter(t => t.cls === cls)
  return `<g class="${cls}">${list.map(use).join('')}<g class="k">${byRow(list)}</g></g>`
}).join('')

// Clawd
const BODY = ['.#######.', '.#o###o#.', '#########', '.#######.']
const LEGS = ['.#.#.#.#.', '#.#.#.#..']
const clawdRow = (row, gy) => {
  let out = '', xs = [], chars = '', eyeXs = [], eyeChars = ''
  ;[...row].forEach((c, gx) => {
    if (c === '.') return
    const ch = GLYPHS[Math.floor(hash(gx + 997, gy, 7) * GLYPHS.length)]
    out += `<use href="#${c === 'o' ? 'e' : 't'}" x="${gx * CELL}" y="${gy * CELL}"/>`
    if (c === 'o') { eyeXs.push(gx * CELL + 11); eyeChars += esc(ch) } else { xs.push(gx * CELL + 11); chars += esc(ch) }
  })
  out += `<text class="k" y="${gy * CELL + 12}" x="${xs.join(' ')}">${chars}</text>`
  if (eyeXs.length) out += `<text class="o" y="${gy * CELL + 12}" x="${eyeXs.join(' ')}">${eyeChars}</text>`
  return out
}
const clawd = BODY.map(clawdRow).join('') + `<g class="la">${clawdRow(LEGS[0], 4)}</g><g class="lb" opacity="0">${clawdRow(LEGS[1], 4)}</g>`

// Embers that rise and loose characters that glimmer, placed by a share of the window
let seed = 4711
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
let embers = '', glints = ''
for (let i = 0; i < 16; i++)
  embers += `<rect class="m d${i % 8}" x="${n(rnd() * 100)}%" y="${n(rnd() * 100)}%" width="2.6" height="2.6" rx="1"/>`
for (let i = 0; i < 22; i++) {
  const ch = '<>()=$/*'[Math.floor(rnd() * 8)]
  glints += `<text class="s d${i % 8}" x="${n(rnd() * 100)}%" y="${n(rnd() * 100)}%" opacity=".3">${esc(ch)}</text>`
}
const delays = Array.from({ length: 8 }, (_, i) => `.d${i}{animation-delay:-${n(i * 4.37)}s}`).join('')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * CELL} ${ROWS * CELL}" preserveAspectRatio="xMidYMid slice">
<style>
text{font-family:monospace;font-weight:bold;font-size:13px;text-anchor:middle;dominant-baseline:central}
.k{fill:#3b1d12;opacity:.85}.o{fill:#d97757}.q{fill:#e9a083;opacity:.25}
.s{fill:#d97757;animation:glint 4.8s ease-in-out infinite}
@keyframes glint{0%,100%{opacity:.15}50%{opacity:.45}}
.m{fill:#e9a083;opacity:.5;animation:rise 36s linear infinite}
@keyframes rise{from{y:104%}to{y:-4%}}
${delays}
.halo{animation:halo 4.49s ease-in-out infinite}
@keyframes halo{0%,100%{opacity:.25}50%{opacity:.35}}
${beat}
.walk{animation:walk 18s linear infinite alternate}
@keyframes walk{from{x:20%}to{x:calc(90% - 198px)}}
.la{animation:la .5s steps(1) infinite}.lb{animation:lb .5s steps(1) infinite}
@keyframes la{0%{opacity:1}50%{opacity:0}100%{opacity:1}}
@keyframes lb{0%{opacity:0}50%{opacity:1}100%{opacity:0}}
</style>
<defs>
<radialGradient id="sky" cx="0.7" cy="0.3" r="1" gradientTransform="translate(0.7 0.3) scale(0.9 0.8) translate(-0.7 -0.3)">
<stop offset="0" stop-color="#3a2219"/><stop offset="0.55" stop-color="#1f1714"/><stop offset="1" stop-color="#150f0d"/>
</radialGradient>
<linearGradient id="bands">
<stop offset="0.16" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.25" stop-color="#ffffff" stop-opacity="0.04"/><stop offset="0.35" stop-color="#ffffff" stop-opacity="0"/>
<stop offset="0.66" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.77" stop-color="#ffffff" stop-opacity="0.028"/><stop offset="0.88" stop-color="#ffffff" stop-opacity="0"/>
</linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#d97757"/><stop offset="1" stop-color="#d97757" stop-opacity="0"/></radialGradient>
<pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0.5H22M0.5 0V22" fill="none" stroke="#a0b4ff" stroke-opacity="0.05"/></pattern>
<rect id="t" x="2" y="2" width="18" height="18" rx="3" fill="#d97757"/>
<rect id="e" x="2" y="2" width="18" height="18" rx="3" fill="#2a1a14"/>
</defs>
<rect width="100%" height="100%" fill="url(#sky)"/>
<rect width="100%" height="100%" fill="url(#bands)"/>
<rect width="100%" height="100%" fill="url(#grid)"/>
<svg x="80%" y="30%" overflow="visible">
<circle class="halo" r="264" fill="url(#glow)" opacity="0.3"/>
<g class="q">${loose.map(([x, y, ch]) => `<text x="${n(px(x) + 11)}" y="${n(py(y) + 12)}">${esc(ch)}</text>`).join('')}</g>
${steady.map(use).join('')}
<g class="k">${byRow(steady)}</g>
${beatGroups}
</svg>
${glints}
${embers}
<svg class="walk" x="45%" y="100%" overflow="visible"><g transform="translate(0 -176)" opacity="0.95">${clawd}</g></svg>
</svg>`
if (svg.includes('\\')) throw new Error('a backslash in the scene')
writeFileSync(process.argv[2], `// Generated by tools/scene-still.mjs: the Clawd wallpaper as one SVG, its spark standing still.\nexport const SCENE = ${JSON.stringify(svg)}\n`)
console.log('chars', svg.length, 'tiles', tiles.length, 'beating', beating.length, 'masks', masks.size, 'loose', loose.length)
