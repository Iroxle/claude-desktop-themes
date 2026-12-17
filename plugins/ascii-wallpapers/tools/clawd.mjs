// The Clawd wallpaper, the one scene not baked from the original's code: node tools/clawd.mjs writes
// hooks/scenes/clawd.ts. Its spark turns without a shader: the rays are plain shapes that CSS turns and
// stretches, and an SVG filter reads them one grid cell at a time, so tiles light and go out as a ray passes.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { LAND, footDef, footOf, thumbOf } from './bake.mjs'
import { hash, RAYS } from './clawd-font.mjs'
import { THEMES, dockOf } from './themes.mjs'

const CELL = 22, TAU = Math.PI * 2
const COLS = 72, ROWS = 45 // the picture is drawn for a window of this many cells, and cropped to any other
const W = COLS * CELL, H = ROWS * CELL
// (the scene fills the rows above the foot: see LAND in bake.mjs)
// (a little lower than the original's three tenths: a wide window crops the top of the picture, not its foot)
const CX = COLS * .8, CY = LAND * .36
const DOCK = dockOf(THEMES.find(t => t.id === 'clawd'))
const GLYPHS = 'St%;:X'
const esc = ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;' })[ch] ?? ch
const n = v => +v.toFixed(2)

// The square of cells the spark can reach
const SPAN = 26
const X0 = (Math.floor(CX) - SPAN / 2) * CELL, Y0 = (Math.floor(CY) - SPAN / 2) * CELL, SIDE = SPAN * CELL

// One ray, a cell wide at its foot and a third of one at its tip, drawn one unit long: scaleX gives it its length
const FAT = .22 // (a cell is read at its middle alone, so each shape is this much fatter than the ray it stands for)
let ray = `M0 ${-(.9 + FAT)}`
for (let i = 1; i <= 10; i++) ray += `L${i / 10} ${n(-(.35 + FAT + .55 * (1 - i / 10) ** .7))}`
for (let i = 10; i >= 0; i--) ray += `L${i / 10} ${n(.35 + FAT + .55 * (1 - i / 10) ** .7)}`
ray += 'Z'
// Everything in the scene moves on one beat, four times a second: a ray's length, the spark's turn, Clawd's step,
// an ember's climb. Between beats nothing changes, so the app draws the picture, filter and all, four times a
// second and not sixty. Drawn at every frame it was heavy enough for the app to hold the whole scene still.
const BEAT = Math.PI / 1.4 // seconds from a ray's shortest to its longest
const TICK = BEAT / 9
const ticks = count => `${(count * TICK).toFixed(5)}s`
const rays = RAYS.map((len, k) => {
  const deg = n(k * 360 / 11)
  // (as sin(1.4 t + k): the stretch starts where that sine stands at t = 0)
  const delay = `-${ticks(Math.round((((k + Math.PI / 2) / 1.4) % (2 * BEAT)) / TICK))}`
  return {
    css: `@keyframes r${k}{from{transform:rotate(${deg}deg) scaleX(${n(len - .7 + FAT)})}to{transform:rotate(${deg}deg) scaleX(${n(len + .7 + FAT)})}}`
      + `.r${k}{animation:r${k} ${ticks(9)} steps(9) ${delay} infinite alternate}`,
    tag: `<path class="r${k}" d="${ray}" transform="rotate(${deg}) scale(${len} 1)"/>`,
  }
})

// A glyph in every cell of the square: the mask shows the ones on lit tiles
let glyphs = ''
for (let y = 0; y < SPAN; y++) {
  const xs = [], chars = []
  for (let x = 0; x < SPAN; x++) {
    xs.push(X0 + x * CELL + 11)
    chars.push(esc(GLYPHS[Math.floor(hash(x, y, 7) * GLYPHS.length)]))
  }
  glyphs += `<text y="${Y0 + y * CELL + 12}" x="${xs.join(' ')}">${chars.join('')}</text>`
}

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

// Embers that rise and loose characters that glimmer
let seed = 4711
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
let embers = '', glints = ''
for (let i = 0; i < 16; i++)
  embers += `<rect class="m d${i % 8}" x="${n(rnd() * 100)}%" y="${n(rnd() * 100)}%" width="2.6" height="2.6" rx="1"/>`
for (let i = 0; i < 22; i++) {
  const ch = '<>()=$/*'[Math.floor(rnd() * 8)]
  glints += `<text class="s d${i % 8}" x="${n(rnd() * 100)}%" y="${n(rnd() * 100)}%" opacity=".3">${esc(ch)}</text>`
}
const WALK_FROM = n(W * .2), WALK_TO = n(W * .9 - 9 * CELL), WALK_Y = (LAND - 8) * CELL
const delays = Array.from({ length: 8 }, (_, i) => `.d${i}{animation-delay:-${ticks(i * 18)}}`).join('')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<style>
text{font-family:monospace;font-weight:bold;font-size:13px;text-anchor:middle;dominant-baseline:central}
.k{fill:#3b1d12;opacity:.85}.o{fill:#d97757}
.s{fill:#d97757;animation:glint ${ticks(9)} steps(9) infinite alternate}
@keyframes glint{from{opacity:.15}to{opacity:.45}}
.m{fill:#e9a083;opacity:.5;animation:rise ${ticks(144)} steps(144) infinite}
@keyframes rise{from{y:104%}to{y:-4%}}
${delays}
.halo{animation:halo ${ticks(9)} steps(9) infinite alternate}
@keyframes halo{from{opacity:.25}to{opacity:.35}}
.spin{animation:spin ${ticks(630)} steps(630) infinite}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
${rays.map(r => r.css).join('\n')}
.veil{animation:veil .9s ease-out}@keyframes veil{from{opacity:1}}
.walk{animation:walk ${ticks(72)} steps(72) infinite alternate}
@keyframes walk{from{transform:translate(${WALK_FROM}px,${WALK_Y}px)}to{transform:translate(${WALK_TO}px,${WALK_Y}px)}}
.la{animation:la ${ticks(2)} steps(1) infinite}.lb{animation:lb ${ticks(2)} steps(1) infinite}
@keyframes la{0%{opacity:1}50%{opacity:0}100%{opacity:1}}
@keyframes lb{0%{opacity:0}50%{opacity:1}100%{opacity:0}}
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
<radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${n(CX * CELL)}" cy="${n(CY * CELL)}" r="264"><stop offset="0" stop-color="#1f1714" stop-opacity="0.05"/><stop offset="1" stop-color="#1f1714" stop-opacity="0.45"/></radialGradient>
<pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0.5H22M0.5 0V22" fill="none" stroke="#a0b4ff" stroke-opacity="0.05"/></pattern>
<pattern id="tiles" width="22" height="22" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="18" height="18" rx="3" fill="#d97757"/></pattern>
<filter id="cells" filterUnits="userSpaceOnUse" x="${X0}" y="${Y0}" width="${SIDE}" height="${SIDE}">
<feFlood x="${X0 + 10}" y="${Y0 + 10}" width="2" height="2" flood-color="#ffffff"/>
<feComposite x="${X0}" y="${Y0}" width="22" height="22" operator="over"/>
<feTile result="points"/>
<feComposite in="SourceGraphic" in2="points" operator="in"/>
<feMorphology operator="dilate" radius="10"/>
</filter>
<mask id="lit" maskUnits="userSpaceOnUse" x="${X0}" y="${Y0}" width="${SIDE}" height="${SIDE}">
<g filter="url(#cells)"><g transform="translate(${n(CX * CELL)} ${n(CY * CELL)}) scale(${CELL})" fill="#ffffff"><g class="spin"><circle r="1.45"/>${rays.map(r => r.tag).join('')}</g></g></g>
</mask>
<rect id="t" x="2" y="2" width="18" height="18" rx="3" fill="#d97757"/>
<rect id="e" x="2" y="2" width="18" height="18" rx="3" fill="#2a1a14"/>
</defs>
<rect width="100%" height="100%" fill="url(#sky)"/>
<rect width="100%" height="100%" fill="url(#bands)"/>
<rect width="100%" height="100%" fill="url(#grid)"/>
<circle class="halo" cx="${n(CX * CELL)}" cy="${n(CY * CELL)}" r="264" fill="url(#glow)" opacity="0.3"/>
<g mask="url(#lit)">
<rect x="${X0}" y="${Y0}" width="${SIDE}" height="${SIDE}" fill="url(#tiles)"/>
<g class="k">${glyphs}</g>
<rect x="${X0}" y="${Y0}" width="${SIDE}" height="${SIDE}" fill="url(#fade)"/>
</g>
${glints}
${embers}
<g class="walk" transform="translate(${n((WALK_FROM + WALK_TO) / 2)} ${WALK_Y})" opacity="0.95">${clawd}</g>
<rect id="veil" class="veil" width="${W}" height="${H}" fill="#1f1714" opacity="0"/>
${footOf(DOCK)}
</svg>`
if (svg.includes('\\')) throw new Error('a backslash in the scene')
// the small picture: the spark as it stands at the start, and Clawd
const small = []
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < COLS; x++) {
    let cover = 0
    for (const [sx, sy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
      const dx = x + sx - CX, dy = y + sy - CY, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx)
      if (r <= 1.2) { cover++; continue }
      for (let k = 0; k < 11; k++) {
        let da = Math.abs(ang - k * TAU / 11) % TAU
        da = Math.min(da, TAU - da)
        if (da < Math.PI / 2 && r * Math.cos(da) <= RAYS[k] && r * Math.sin(da) <= .35 + .55 * (1 - r * Math.cos(da) / RAYS[k]) ** .7) { cover++; break }
      }
    }
    if (cover >= 2) small.push({ x, y, color: '#d97757', a: .55 + .1 * cover })
  }
BODY.forEach((row, gy) => [...row].forEach((c, gx) => { if (c !== '.') small.push({ x: 31 + gx, y: LAND - 8 + gy, color: c === 'o' ? '#2a1a14' : '#d97757', a: .95 }) }))
;[...LEGS[0]].forEach((c, gx) => { if (c !== '.') small.push({ x: 31 + gx, y: LAND - 4, color: '#d97757', a: .95 }) })
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'scenes', 'clawd.ts')
writeFileSync(out, `// Generated by tools/clawd.mjs.\nexport const SCENE = ${JSON.stringify(svg)}\nexport const THUMB = ${JSON.stringify(thumbOf(THEMES.find(t => t.id === 'clawd'), small))}\n`)
if (process.argv[2]) writeFileSync(join(process.argv[2], 'clawd.svg'), svg)
console.log('clawd:', svg.length, 'characters')
