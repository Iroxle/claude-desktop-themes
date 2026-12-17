// The Clawd wallpaper, the one scene not baked from the original's code: node tools/clawd.mjs writes
// hooks/scenes/clawd.ts.
//
// The original turns its spark by working out every cell at every frame, and its rays have eleven different
// lengths, so the picture only repeats after a whole turn: far too many states to write down. Here the eleven
// rays share one length and swell one after the other, each a set time behind the last. After an eleventh of a
// turn, some fourteen seconds, every ray stands where its neighbor stood, swollen as its neighbor was, and the
// picture is the first one again. So each cell needs only its on and off times within those fourteen seconds,
// which CSS plays in a loop: no filter and no mask, only tiles that show and hide, as in the baked scenes.
// (An earlier version read turning ray shapes through an SVG filter. The app held that scene still.)
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { CELL, COLS, H, LAND, W, footDef, footOf, thumbOf } from './bake.mjs'
import { hash } from './clawd-font.mjs'
import { THEMES, dockOf } from './themes.mjs'

const TAU = Math.PI * 2
const THEME = THEMES.find(t => t.id === 'clawd'), DOCK = dockOf(THEME)
// (a little lower than the original's three tenths: a wide window crops the top of the picture, not its foot)
const CX = COLS * .8, CY = LAND * .36
const GLYPHS = 'St%;:X'
const esc = ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;' })[ch] ?? ch
const n = v => +v.toFixed(2)

// The turn, as the original's: .04 radians a second. The swell, as the original's: 1.4 radians a second.
const TURN = .04, SWELL = 1.4
const LOOP = TAU / 11 / TURN // seconds for an eleventh of a turn
const TICKS = 56, TICK = LOOP / TICKS // four states a second
const LENGTH = 8.7, REACH = 1.6 // a ray's length in cells, and how far it swells either way
const lit = (x, y, t) => {
  let cover = 0
  for (const [sx, sy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
    const dx = x + sx - CX, dy = y + sy - CY, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx)
    if (r <= 1.2) { cover++; continue }
    for (let k = 0; k < 11; k++) {
      let da = Math.abs(ang - (k * TAU / 11 + t * TURN)) % TAU
      da = Math.min(da, TAU - da)
      if (da >= Math.PI / 2) continue
      // (ray k swells as ray k + 1 will one loop later, which is what makes the loop close)
      const len = LENGTH + REACH * Math.sin(SWELL * (t + k * LOOP)), along = r * Math.cos(da), off = r * Math.sin(da)
      if (along <= len && off <= .35 + .55 * (1 - along / len) ** .7) { cover++; break }
    }
  }
  return cover >= 2
}

// Each cell the spark can reach: always lit, or lit at some of the loop's states
const SPAN = Math.ceil(LENGTH + REACH) + 1
let steady = '', steadyInk = [], turning = ''
const rules = [], small = []
let count = 0
for (let y = Math.floor(CY) - SPAN; y <= Math.floor(CY) + SPAN; y++) {
  const row = []
  for (let x = Math.floor(CX) - SPAN; x <= Math.floor(CX) + SPAN; x++) {
    const on = Array.from({ length: TICKS }, (_, j) => lit(x, y, j * TICK))
    if (!on.some(Boolean)) continue
    const far = Math.min(1, Math.hypot(x + .5 - CX, y + .5 - CY) / 12)
    const a = n(.9 * (1 - .35 * far))
    const ch = esc(GLYPHS[Math.floor(hash(x, y, 7) * GLYPHS.length)])
    if (on[0]) small.push({ x, y, color: '#d97757', a })
    if (on.every(Boolean)) {
      steady += `<use href="#t" x="${x * CELL}" y="${y * CELL}" opacity="${a}"/>`
      row.push([x, ch])
      continue
    }
    const name = `c${count++}`
    const stops = on.map((v, j) => (j === 0 || v !== on[j - 1] ? `${n(j / TICKS * 100)}%{opacity:${v ? a : 0}}` : '')).join('')
    rules.push(`@keyframes ${name}{${stops}}.${name}{animation-name:${name}}`)
    turning += `<g class="c ${name}" opacity="${on[0] ? a : 0}"><use href="#t" x="${x * CELL}" y="${y * CELL}"/><text x="${x * CELL + 11}" y="${y * CELL + 12}">${ch}</text></g>`
  }
  if (row.length) steadyInk.push(`<text y="${y * CELL + 12}" x="${row.map(([x]) => x * CELL + 11).join(' ')}">${row.map(([, ch]) => ch).join('')}</text>`)
}

// Clawd, drawn at the origin and walked by a transform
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
const WALK_FROM = n(W * .2), WALK_TO = n(W * .9 - 9 * CELL), WALK_Y = (LAND - 8) * CELL
BODY.forEach((row, gy) => [...row].forEach((c, gx) => { if (c !== '.') small.push({ x: 31 + gx, y: LAND - 8 + gy, color: c === 'o' ? '#2a1a14' : '#d97757', a: .95 }) }))
;[...LEGS[0]].forEach((c, gx) => { if (c !== '.') small.push({ x: 31 + gx, y: LAND - 4, color: '#d97757', a: .95 }) })

// Embers that climb cell by cell and loose characters that glimmer
let seed = 4711
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
let embers = '', glints = ''
for (let i = 0; i < 16; i++)
  embers += `<g class="m d${i % 8}" transform="translate(0 ${Math.floor(rnd() * LAND) * CELL})"><text x="${Math.floor(rnd() * COLS) * CELL + 11}" y="12">.</text></g>`
for (let i = 0; i < 22; i++) {
  const ch = '<>()=$/*'[Math.floor(rnd() * 8)]
  glints += `<text class="s d${i % 8}" x="${Math.floor(rnd() * COLS) * CELL + 11}" y="${Math.floor(rnd() * LAND) * CELL + 12}" opacity=".3">${esc(ch)}</text>`
}
const delays = Array.from({ length: 8 }, (_, i) => `.d${i}{animation-delay:-${n(i * 4.37)}s}`).join('')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<style>
text{font-family:monospace;font-weight:bold;font-size:13px;text-anchor:middle;dominant-baseline:central}
.veil{animation:veil .9s ease-out}@keyframes veil{from{opacity:1}}
.k,.c text{fill:#3b1d12;opacity:.85}.o{fill:#d97757}
.c{animation-duration:${n(LOOP)}s;animation-timing-function:step-end;animation-iteration-count:infinite}
${rules.join('\n')}
.s{fill:#d97757;animation:glint 2.4s ease-in-out infinite alternate}
@keyframes glint{from{opacity:.15}to{opacity:.45}}
.m{fill:#e9a083;opacity:.5;animation:rise ${n((LAND + 2) / 1.2)}s steps(${LAND + 2}) infinite}
@keyframes rise{from{transform:translateY(${(LAND + 1) * CELL}px)}to{transform:translateY(${-CELL}px)}}
${delays}
.halo{animation:halo 2.24s ease-in-out infinite alternate}
@keyframes halo{from{opacity:.25}to{opacity:.35}}
.walk{animation:walk 18s linear infinite alternate}
@keyframes walk{from{transform:translate(${WALK_FROM}px,${WALK_Y}px)}to{transform:translate(${WALK_TO}px,${WALK_Y}px)}}
.la{animation:la .5s step-end infinite}.lb{animation:lb .5s step-end infinite}
@keyframes la{0%{opacity:1}50%{opacity:0}}
@keyframes lb{0%{opacity:0}50%{opacity:1}}
</style>
<defs>
${footDef(DOCK)}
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
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#bands)"/>
<rect width="${W}" height="${H}" fill="url(#grid)"/>
<circle class="halo" cx="${n(CX * CELL)}" cy="${n(CY * CELL)}" r="264" fill="url(#glow)" opacity="0.3"/>
${steady}
<g class="k">${steadyInk.join('')}</g>
${turning}
${glints}
${embers}
<g class="walk" transform="translate(${n((WALK_FROM + WALK_TO) / 2)} ${WALK_Y})" opacity="0.95">${clawd}</g>
<rect id="veil" class="veil" width="${W}" height="${H}" fill="${THEME.colors[0]}" opacity="0"/>
${footOf(DOCK)}
</svg>`
if (svg.includes('\\')) throw new Error('a backslash in the scene')
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'scenes', 'clawd.ts')
writeFileSync(out, `// Generated by tools/clawd.mjs.\nexport const SCENE = ${JSON.stringify(svg)}\nexport const THUMB = ${JSON.stringify(thumbOf(THEME, small))}\n`)
if (process.argv[2]) writeFileSync(join(process.argv[2], 'clawd.svg'), svg)
console.log('clawd:', svg.length, 'characters;', count, 'cells that come and go')
