// Turns an original scene into one SVG that moves by CSS alone.
//
// A scene of extension/src/scenes is code the extension ran on a canvas, thirty times a second. The Claude app's
// own backdrop takes no code, only an SVG. So this runs the scene here, over two minutes of its time, measures
// how each thing in it moves (a drift, a swing, a blink, a change of frame), and writes shapes that CSS moves the
// same way: node tools/bake.mjs [scene ...] writes hooks/scenes/<id>.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadScenes } from './kit.mjs'
import { THEMES, dockOf } from './themes.mjs'

export const CELL = 22, COLS = 72, ROWS = 45
export const W = COLS * CELL, H = ROWS * CELL
// The scene itself fills the rows above the foot. The app paints the bar that holds the prompt box over the
// bottom of the window, in its surface color; the last rows are that same color, with the scene fading into it,
// so the bar does not cut through the scene. (The picture is pinned to the window's bottom edge for this.)
export const LAND = ROWS - 4, FADE = 3
export const footOf = dock => `<rect y="${(LAND - FADE) * CELL}" width="${W}" height="${FADE * CELL}" fill="url(#foot)"/><rect y="${LAND * CELL}" width="${W}" height="${H - LAND * CELL}" fill="${dock}"/>`
export const footDef = dock => `<linearGradient id="foot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dock}" stop-opacity="0"/><stop offset="1" stop-color="${dock}"/></linearGradient>`
const HORIZON = 120, DT = 0.1
const K = loadScenes()
const n = v => +(+v).toFixed(2)
// (the app takes no backslash in a scene, so that one glyph becomes the box-drawing diagonal)
const esc = ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;', '\\': '\u2572' })[ch] ?? ch
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0
const bucket = a => Math.max(0.1, Math.min(1, Math.round(a * 10) / 10))
// (a glyph's strength is told apart less finely than a tile's: fewer rows of text, which are what a scene's size is made of)
const glyphBucket = a => Math.max(0.2, Math.min(1, Math.round(a * 5) / 5))
const px = v => Math.round(v)
const pct = v => +(+v).toFixed(1)

// ── how a number moves over time ────────────────────────────────────────────────────────────────────────────────
// const: it stays. saw: it runs one way and jumps back (a drift that wraps). sine: it swings. sampled: anything
// else, kept as the points of one loop.
export const fit = (ts, vs, loop = 60) => {
  const lo = Math.min(...vs), hi = Math.max(...vs), range = hi - lo
  if (range < 0.06) return { kind: 'const', v: (lo + hi) / 2 }
  const d = vs.slice(1).map((v, i) => v - vs[i])
  const jumps = d.map((x, i) => (Math.abs(x) > range * 0.5 ? i : -1)).filter(i => i >= 0)
  if (jumps.length) {
    const steps = d.filter((_, i) => !jumps.includes(i))
    const slope = median(steps)
    if (slope !== 0 && steps.every(s => Math.abs(s - slope) <= Math.abs(slope) * 0.3 + 1e-6)) {
      const gaps = jumps.slice(1).map((j, i) => ts[j] - ts[jumps[i]])
      const period = gaps.length ? median(gaps) : range / Math.abs(slope / DT)
      return { kind: 'saw', from: slope > 0 ? lo : hi, to: slope > 0 ? hi : lo, period, at: ts[jumps[0] + 1] }
    }
  } else {
    const mid = (lo + hi) / 2, amp = range / 2, ups = []
    for (let i = 1; i < vs.length; i++)
      if (vs[i - 1] < mid && vs[i] >= mid) ups.push(ts[i - 1] + (mid - vs[i - 1]) / (vs[i] - vs[i - 1]) * DT)
    if (ups.length >= 2) {
      const period = (ups.at(-1) - ups[0]) / (ups.length - 1)
      let err = 0
      vs.forEach((v, i) => { err += (v - mid - amp * Math.sin((ts[i] - ups[0]) / period * 2 * Math.PI)) ** 2 })
      if (Math.sqrt(err / vs.length) < amp * 0.15) return { kind: 'sine', lo, hi, period, at: ups[0] - period / 4 }
    }
  }
  // the points of one loop, thinned to those that bend the line
  const end = ts.findIndex(t => t >= loop), pts = []
  const last = end < 0 ? ts.length - 1 : end
  const thin = (a, b, tol) => {
    let worst = 0, at = -1
    for (let i = a + 1; i < b; i++) {
      const line = vs[a] + (vs[b] - vs[a]) * (ts[i] - ts[a]) / (ts[b] - ts[a])
      if (Math.abs(vs[i] - line) > worst) { worst = Math.abs(vs[i] - line); at = i }
    }
    if (worst > tol) { thin(a, at, tol); pts.push(at); thin(at, b, tol) }
  }
  pts.push(0)
  thin(0, last, Math.max(0.1, range * 0.03))
  pts.push(last)
  return { kind: 'sampled', loop: ts[last], pts: pts.map(i => [ts[i], vs[i]]) }
}

// The CSS for one fitted number: `css(v)` spells a value as the property's, `name` is the keyframes' name
const animate = (f, name, css) => {
  const stop = (at, v) => `${at}{${css(v)}}`
  if (f.kind === 'saw') {
    const delay = -(((0 - f.at) % f.period) + f.period) % f.period
    return { rule: `@keyframes ${name}{${stop('from', f.from)}${stop('to', f.to)}}`, use: `${name} ${n(f.period)}s linear ${n(delay)}s infinite` }
  }
  if (f.kind === 'sine') {
    const delay = -(((0 - f.at) % f.period) + f.period) % f.period
    return { rule: `@keyframes ${name}{${stop('from', f.lo)}${stop('to', f.hi)}}`, use: `${name} ${n(f.period / 2)}s ease-in-out ${n(delay)}s infinite alternate` }
  }
  const stops = f.pts.map(([t, v]) => stop(`${pct(t / f.loop * 100)}%`, v)).join('')
  return { rule: `@keyframes ${name}{${stops}}`, use: `${name} ${n(f.loop)}s linear infinite` }
}

// ── drawing cells ───────────────────────────────────────────────────────────────────────────────────────────────
// Tiles are rects filled with a pattern of one rounded tile, so a block of tiles is one rect; glyphs are rows of
// text. Cells are { x, y, bg?, fg, ch, a }, x and y whole numbers of cells.
const makeInk = () => {
  const patterns = new Map()
  const pattern = color => {
    if (!patterns.has(color)) patterns.set(color, `p${patterns.size}`)
    return patterns.get(color)
  }
  const draw = cells => {
    let out = ''
    const tiles = new Map(), glyphs = new Map()
    for (const c of cells) {
      const a = bucket(c.a)
      if (c.bg) {
        const key = `${c.bg}|${a}`
        if (!tiles.has(key)) tiles.set(key, new Set())
        tiles.get(key).add(`${c.x},${c.y}`)
      }
      if (c.ch && c.ch !== ' ') {
        const key = `${c.fg}|${glyphBucket(c.a)}`
        if (!glyphs.has(key)) glyphs.set(key, new Map())
        const rows = glyphs.get(key)
        if (!rows.has(c.y)) rows.set(c.y, [])
        rows.get(c.y).push(c)
      }
    }
    for (const [key, set] of tiles) {
      const [color, a] = key.split('|')
      // runs along each row, then runs of equal rows downward
      const runs = new Map()
      const rows = [...new Set([...set].map(k => +k.split(',')[1]))].sort((p, q) => p - q)
      for (const y of rows) {
        const xs = [...set].filter(k => +k.split(',')[1] === y).map(k => +k.split(',')[0]).sort((p, q) => p - q)
        for (let i = 0; i < xs.length;) {
          let j = i
          while (xs[j + 1] === xs[j] + 1) j++
          const id = `${xs[i]},${j - i + 1}`, above = runs.get(`${id},${y - 1}`)
          if (above) { above.h++; runs.delete(`${id},${y - 1}`); runs.set(`${id},${y}`, above) }
          else runs.set(`${id},${y}`, { x: xs[i], y, w: j - i + 1, h: 1 })
          i = j + 1
        }
      }
      const boxes = [...runs.values()].map(r => `M${r.x * CELL} ${r.y * CELL}h${r.w * CELL}v${r.h * CELL}h-${r.w * CELL}z`).join('')
      out += `<path fill="url(#${pattern(color)})"${+a < 1 ? ` opacity="${a}"` : ''} d="${boxes}"/>`
    }
    for (const [key, rows] of glyphs) {
      const [color, a] = key.split('|')
      const text = [...rows].map(([y, row]) => {
        row.sort((p, q) => p.x - q.x)
        return `<text y="${y * CELL + 12}" x="${row.map(c => c.x * CELL + 11).join(' ')}">${row.map(c => esc(c.ch)).join('')}</text>`
      }).join('')
      out += `<g fill="${color}"${+a < 1 ? ` opacity="${a}"` : ''}>${text}</g>`
    }
    return out
  }
  const defs = () => [...patterns].map(([color, id]) =>
    `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="18" height="18" rx="3" fill="${color}"/></pattern>`).join('')
  return { draw, defs }
}
const glyphOf = (c, x, y) => c.ch ?? (c.bg ? K.GLYPHS : K.LOOSE)[Math.floor(K.hash(x, y, 7) * (c.bg ? K.GLYPHS : K.LOOSE).length)]

// ── the sky ─────────────────────────────────────────────────────────────────────────────────────────────────────
const sky = (css, id = 'sky') => {
  const m = /^(radial|linear)-gradient\((.*)\)$/.exec(css.trim())
  const parts = m[2].split(/,\s*(?![^(]*\))/)
  let head = ''
  if (!/^#|^rgb/.test(parts[0])) head = parts.shift()
  const stops = parts.map(p => { const [color, at] = p.trim().split(/\s+/); return { color, at: at ? parseFloat(at) / 100 : undefined } })
  stops[0].at ??= 0
  stops.at(-1).at ??= 1
  stops.forEach((s, i) => { if (s.at === undefined) { const next = stops.findIndex((q, j) => j > i && q.at !== undefined); s.at = stops[i - 1].at + (stops[next].at - stops[i - 1].at) / (next - i + 1) } })
  const tags = stops.map(s => `<stop offset="${n(s.at)}" stop-color="${s.color}"/>`).join('')
  if (m[1] === 'radial') {
    const [, rx, ry, cx, cy] = /([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%/.exec(head).map(Number)
    return `<radialGradient id="${id}" cx="${cx / 100}" cy="${cy / 100}" r="1" gradientTransform="translate(${cx / 100} ${cy / 100}) scale(${rx / 100} ${ry / 100}) translate(${-cx / 100} ${-cy / 100})">${tags}</radialGradient>`
  }
  const turn = head ? parseFloat(head) - 180 : 0
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"${turn ? ` gradientTransform="rotate(${turn} 0.5 0.5)"` : ''}>${tags}</linearGradient>`
}
const bands = a => {
  const w = k => `stop-color="#ffffff" stop-opacity="${n(a * k)}"`
  return `<linearGradient id="bands"><stop offset="0.16" ${w(0)}/><stop offset="0.25" ${w(1)}/><stop offset="0.35" ${w(0)}/><stop offset="0.66" ${w(0)}/><stop offset="0.77" ${w(0.7)}/><stop offset="0.88" ${w(0)}/></linearGradient>`
}

// The small picture of a scene for the picker: its sky, and each cell as a dot two units wide
export const thumbOf = (theme, cells) => {
  const by = new Map()
  for (const c of cells) {
    if (c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS) continue
    const key = `${c.color}|${bucket(c.a)}`
    if (!by.has(key)) by.set(key, new Map())
    by.get(key).set(`${c.x},${c.y}`, c)
  }
  let out = ''
  for (const [key, set] of by) {
    const [color, a] = key.split('|')
    let d = ''
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (!set.has(`${x},${y}`)) continue
        let run = 1
        while (set.has(`${x + run},${y}`)) run++
        d += `M${x * 2} ${y * 2}h${run * 2}v2h-${run * 2}z`
        x += run
      }
    out += `<path fill="${color}"${+a < 1 ? ` opacity="${a}"` : ''} d="${d}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="90" viewBox="0 0 ${COLS * 2} ${ROWS * 2}"><defs>${sky(theme.sky, `sky-${theme.id}`)}<clipPath id="round-${theme.id}"><rect width="${COLS * 2}" height="${ROWS * 2}" rx="9"/></clipPath></defs><g clip-path="url(#round-${theme.id})"><rect width="${COLS * 2}" height="${ROWS * 2}" fill="url(#sky-${theme.id})"/>${out}</g></svg>`
}

// ── one scene ───────────────────────────────────────────────────────────────────────────────────────────────────
export const bake = id => {
  const theme = THEMES.find(t => t.id === id), scene = K.SCENES[id]
  const ink = makeInk()
  const rules = [], notes = []
  let body = ''
  const ts = Array.from({ length: HORIZON / DT + 1 }, (_, i) => n(i * DT))

  // The dots `rising` draws are marks that climb the window: found here, left out of the cells, and drawn as marks
  const risers = new Map()
  K.hooks.rising = (own, x, y, t, v, odds) => { risers.set(`${v}|${odds}`, { v, odds }); return false }
  const cellAt = (x, y, t) => scene.cell?.(x, y, COLS, LAND, t)

  // cells: what stays, what swings in strength, what comes and goes
  const still = [], swings = [], blinks = []
  const LOOK = [0, 0.37, 0.91, 1.7, 2.9, 4.3, 6.1, 8.8, 13.3, 21.7, 34.1, 55.5]
  for (let y = 0; y < LAND; y++)
    for (let x = 0; x < COLS; x++) {
      const seen = LOOK.map(t => cellAt(x, y, t))
      if (seen.every(c => !c)) continue
      const first = seen.find(Boolean)
      const same = seen.every(c => c && c.bg === first.bg && c.fg === first.fg)
      const as = seen.filter(Boolean).map(c => c.a ?? 1)
      const cell = { x, y, bg: first.bg, fg: first.fg, ch: glyphOf(first, x, y), a: Math.max(...as) }
      if (same && Math.max(...as) - Math.min(...as) < 0.05) { still.push(cell); continue }
      // looked at closely, over 40 seconds
      const fine = []
      for (let t = 0; t <= 40; t += 0.1) fine.push(cellAt(x, y, t))
      const on = fine.map(c => (c ? c.a ?? 1 : 0))
      if (fine.every(Boolean)) {
        const f = fit(ts.slice(0, on.length), on)
        swings.push({ ...cell, lo: Math.min(...on), hi: Math.max(...on), period: f.kind === 'sine' ? f.period : 4, at: f.kind === 'sine' ? f.at : K.hash(x, y, 3) * 4 })
      } else blinks.push({ ...cell, on: fine.map(Boolean), hi: Math.max(...on) })
    }
  body += ink.draw(still)
  const small = still.map(c => ({ x: c.x, y: c.y, color: c.bg ?? c.fg, a: c.bg ? c.a : c.a * 0.6 }))
  for (const c of swings) small.push({ x: c.x, y: c.y, color: c.bg ?? c.fg, a: c.bg ? c.hi : c.hi * 0.6 })

  // cells that move alike share one group, which CSS moves: `rest` is how strongly it shows with no motion
  const groups = new Map()
  const group = (cls, rest, c) => {
    const key = `${cls}|${rest}`
    if (!groups.has(key)) groups.set(key, { cls, rest, cells: [] })
    groups.get(key).cells.push(c)
  }
  // a swing is one of a few classes: from, to, and how long
  const swingClass = new Map()
  const periods = [1.5, 2.5, 4, 6, 9]
  for (const c of swings) {
    const lo = Math.round(c.lo * 5) / 5, hi = Math.max(lo + 0.2, Math.round(c.hi * 5) / 5)
    const period = periods.reduce((best, p) => (Math.abs(p - c.period) < Math.abs(best - c.period) ? p : best))
    const key = `${lo}|${hi}|${period}`
    if (!swingClass.has(key)) {
      const name = `w${swingClass.size}`
      swingClass.set(key, name)
      rules.push(`@keyframes ${name}{from{opacity:${n(lo)}}to{opacity:${n(hi)}}}.${name}{animation:${name} ${n(period / 2)}s ease-in-out infinite alternate}`)
    }
    group(`${swingClass.get(key)} d${Math.floor(K.hash(c.x, c.y, 21) * 8)}`, hi, { ...c, a: 1 })
  }
  for (let i = 0; i < 8; i++) rules.push(`.d${i}{animation-delay:-${n(i * 1.37)}s}`)

  // what comes and goes: its own on and off times over 40 seconds, while there are few enough of them
  const timed = new Map()
  blinks.forEach(c => {
    const turns = []
    c.on.forEach((v, j) => { if (j === 0 || v !== c.on[j - 1]) turns.push([j, v]) })
    const stops = turns.map(([j, v]) => `${n(j / c.on.length * 100)}%{opacity:${v ? 1 : 0}}`).join('')
    let cls
    if (turns.length <= 12 && (timed.has(stops) || timed.size < 48)) {
      if (!timed.has(stops)) {
        timed.set(stops, `b${timed.size}`)
        rules.push(`@keyframes ${timed.get(stops)}{${stops}}.${timed.get(stops)}{animation:${timed.get(stops)} 40s step-end infinite}`)
      }
      cls = timed.get(stops)
    } else {
      const share = c.on.filter(Boolean).length / c.on.length
      cls = `k${Math.min(3, Math.floor(share * 4))} d${Math.floor(K.hash(c.x, c.y, 21) * 8)}`
    }
    group(cls, c.on[0] ? 1 : 0, { ...c, a: c.hi })
  })
  for (const g of groups.values()) body += `<g class="${g.cls}" opacity="${g.rest}">${ink.draw(g.cells)}</g>`
  if (blinks.length) for (let i = 0; i < 4; i++)
    rules.push(`@keyframes k${i}{0%{opacity:0}${n(60 - i * 15)}%{opacity:0}${n(70 - i * 15)}%{opacity:.7}100%{opacity:.7}}.k${i}{animation:k${i} ${3 + i}s step-end infinite}`)

  // the climbing marks: where one would show, and as what
  let mark = 0, seed = 20261217
  // (the scenes' own hash gives numbers that follow one another for inputs that do, which lines the marks up)
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
  for (const { v, odds } of risers.values()) {
    K.hooks.rising = (own, x, y, t, v2, odds2) => v2 === v && odds2 === odds
    const columns = new Map()
    let style
    for (let y = 0; y < LAND; y++)
      for (let x = 0; x < COLS; x++) {
        const c = cellAt(x, y, 0)
        K.hooks.rising = () => false
        const plain = cellAt(x, y, 0)
        K.hooks.rising = (own, x2, y2, t, v2, odds2) => v2 === v && odds2 === odds
        if (c && JSON.stringify(c) !== JSON.stringify(plain)) {
          style ??= c
          const col = columns.get(x) ?? { lo: y, hi: y }
          col.lo = Math.min(col.lo, y); col.hi = Math.max(col.hi, y)
          columns.set(x, col)
        }
      }
    if (!style) continue
    const open = [...columns].reduce((sum, [, c]) => sum + c.hi - c.lo + 1, 0)
    const count = Math.max(1, Math.round(open * odds))
    const cols = [...columns]
    for (let i = 0; i < count; i++) {
      const [x, col] = cols[Math.floor(rnd() * cols.length)]
      const span = col.hi - col.lo + 2, name = `m${mark}_${span}`
      const from = v > 0 ? col.hi + 1 : col.lo - 1, to = v > 0 ? col.lo - 1 : col.hi + 1
      if (!rules.some(r => r.startsWith(`@keyframes ${name}{`)))
        rules.push(`@keyframes ${name}{from{transform:translateY(${from * CELL}px)}to{transform:translateY(${to * CELL}px)}}.${name}{animation:${name} ${n(span / Math.abs(v))}s steps(${span}) infinite}`)
      const delay = n(rnd() * span / Math.abs(v))
      const rest = col.lo + Math.floor(rnd() * (col.hi - col.lo + 1))
      body += `<g transform="translate(0 ${rest * CELL})" class="${name}" style="animation-delay:-${delay}s"><text x="${x * CELL + 11}" y="12" fill="${style.fg}" opacity="${n(style.a ?? 1)}">${esc(style.ch ?? '.')}</text></g>`
    }
    mark++
  }
  K.hooks.rising = () => false

  // sprites: each one followed by its key through the two minutes
  const tracks = new Map()
  ts.forEach((t, i) => {
    for (const s of scene.sprites?.(COLS, LAND, t) ?? []) {
      if (!tracks.has(s.key)) tracks.set(s.key, { key: s.key, at: [] })
      tracks.get(s.key).at[i] = s
    }
  })
  const glows = new Map()
  let frameCount = 0
  // the points of a path that bend it: `cols` are its numbers, read at the samples `from` to `to`
  const bends = (cols, from, to, tol) => {
    const keep = [from]
    const thin = (a, b) => {
      let worst = 0, at = -1
      for (let i = a + 1; i < b; i++)
        for (const vs of cols) {
          const off = Math.abs(vs[i] - (vs[a] + (vs[b] - vs[a]) * (i - a) / (b - a)))
          if (off > worst) { worst = off; at = i }
        }
      if (worst > tol) { thin(a, at); keep.push(at); thin(at, b) }
    }
    thin(from, to)
    keep.push(to)
    return keep
  }
  for (const track of [...tracks.values()]) {
    const here = track.at.map(Boolean), first = track.at.find(Boolean)
    const always = here.filter(Boolean).length === ts.length
    const name = `s${String(track.key).replace(/\W/g, '_')}`
    const cellsOf = s => {
      const cells = []
      const put = (gx, gy, c) => cells.push({ x: gx, y: gy, bg: c.bg, fg: c.fg, ch: c.ch ?? (c.bg ? K.GLYPHS : K.LOOSE)[Math.floor(K.hash(gx + s.key * 997, gy, 7) * (c.bg ? 6 : 5))], a: c.a ?? 1 })
      const own = []
      if (s.art) s.art.forEach((row, gy) => { for (let gx = 0; gx < row.length; gx++) if (s.pal[row[gx]]) own.push([gx, gy, s.pal[row[gx]]]) })
      else for (let gy = 0; gy < s.h; gy++) for (let gx = 0; gx < s.w; gx++) { const f = s.field(gx, gy); if (f) own.push([gx, gy, f.c]) }
      const under = []
      if (s.shadow) for (const [gx, gy, c] of own) if (c.bg) under.push({ x: gx, y: gy, bg: s.shadow, fg: s.shadow, ch: '', a: 0.4 })
      if (s.halo && s.art) for (const [gx, gy] of K.haloOf(s.art)) put(gx, gy, { fg: s.halo, a: 0.3 })
      for (const [gx, gy, c] of own) put(gx, gy, c)
      return { cells, under }
    }
    const signOf = c => `${c.x},${c.y},${c.bg ?? ''},${c.fg},${c.ch},${Math.round(c.a * 10)}`

    // how it moves and how strongly it shows
    const xs = track.at.map(s => (s ? s.x * CELL : 0)), ys = track.at.map(s => (s ? s.y * CELL : 0))
    const as = track.at.map(s => (s ? s.a ?? 1 : 0))
    const outer = [], inner = []
    let rest = [xs[here.indexOf(true)], ys[here.indexOf(true)]], opacity = Math.max(...as), loop = 0
    if (always) {
      const fx = fit(ts, xs), fy = fit(ts, ys), fa = fit(ts, as)
      const saw = fx.kind === 'saw' ? fx : fy.kind === 'saw' ? fy : undefined
      const path = (cols, from, to, span, tag, css) => {
        const pts = bends(cols, from, to, 6).map(i => `${pct((ts[i] - ts[from]) / span * 100)}%{${css(i)}}`)
        rules.push(`@keyframes ${name}${tag}{${pts.join('')}}`)
      }
      if (saw && (fx.kind === 'sampled' || fy.kind === 'sampled')) {
        // one runs and wraps, the other wanders: the wanderer's path over one run, in step with it
        const from = ts.findIndex(t => t >= saw.at), to = Math.min(ts.length - 1, from + Math.round(saw.period / DT) - 1)
        const delay = n(-(((0 - saw.at) % saw.period) + saw.period) % saw.period)
        if (fx.kind === 'saw') { const a = animate(fx, `${name}x`, v => `transform:translateX(${px(v)}px)`); rules.push(a.rule); outer.push(a.use) }
        else { path([xs], from, to, saw.period, 'x', i => `transform:translateX(${px(xs[i])}px)`); outer.push(`${name}x ${n(saw.period)}s linear ${delay}s infinite`) }
        if (fy.kind === 'saw') { const a = animate(fy, `${name}y`, v => `transform:translateY(${px(v)}px)`); rules.push(a.rule); inner.push(a.use) }
        else { path([ys], from, to, saw.period, 'y', i => `transform:translateY(${px(ys[i])}px)`); inner.push(`${name}y ${n(saw.period)}s linear ${delay}s infinite`) }
        rest = [0, 0]
      } else if (fx.kind === 'sampled' || fy.kind === 'sampled') {
        // a path of its own: x and y together over a minute, so the turns of one fall on the turns of the other
        loop = 60
        path([xs, ys], 0, loop / DT, loop, 'p', i => `transform:translate(${px(xs[i])}px,${px(ys[i])}px)`)
        outer.push(`${name}p ${loop}s linear infinite`)
        rest = [0, 0]
      } else {
        if (fx.kind !== 'const') { const a = animate(fx, `${name}x`, v => `transform:translateX(${px(v)}px)`); rules.push(a.rule); outer.push(a.use); rest[0] = 0 }
        if (fy.kind !== 'const') { const a = animate(fy, `${name}y`, v => `transform:translateY(${px(v)}px)`); rules.push(a.rule); inner.push(a.use); rest[1] = 0 }
      }
      if (fa.kind === 'sampled') {
        const span = 30, pts = bends([as.map(a => a * 40)], 0, span / DT, 2).map(i => `${pct(ts[i] / span * 100)}%{opacity:${pct(Math.max(0, Math.min(1, as[i])))}}`)
        rules.push(`@keyframes ${name}a{${pts.join('')}}`)
        inner.push(`${name}a ${span}s linear infinite`)
      } else if (fa.kind !== 'const') { const a = animate(fa, `${name}a`, v => `opacity:${n(Math.max(0, Math.min(1, v)))}`); rules.push(a.rule); inner.push(a.use) }
    } else {
      // it comes and goes: its visits within the first 48 seconds, as one loop, unseen in between
      loop = 48
      const pts = ['0%{opacity:0}']
      let was = false
      for (let i = 0; ts[i] <= loop; i++) {
        const s = track.at[i], at = pct(ts[i] / loop * 100)
        if (s && (!was || i % 3 === 0)) pts.push(`${at}%{transform:translate(${px(s.x * CELL)}px,${px(s.y * CELL)}px);opacity:${pct(Math.max(0, Math.min(1, s.a ?? 1)))}}`)
        else if (!s && was) pts.push(`${at}%{opacity:0}`)
        was = Boolean(s)
      }
      rules.push(`@keyframes ${name}v{${pts.join('')}}`)
      outer.push(`${name}v ${loop}s linear infinite`)
      rest = [0, 0]
      opacity = 0
    }

    // its frames: the different drawings it shows, and when
    const ids = [], frames = []
    track.at.forEach((s, i) => {
      if (!s) { ids[i] = -1; return }
      const sig = s.art ? `${s.art.join('/')}|${JSON.stringify(s.pal)}` : cellsOf(s).cells.map(signOf).join(';')
      let at = frames.findIndex(f => f.sig === sig)
      if (at < 0) { at = frames.length; frames.push({ sig, s }) }
      ids[i] = at
    })
    const shown = ids.filter(i => i >= 0)
    let schedule = [{ id: shown[0], from: 0, to: 1 }], cycle = 0
    if (frames.length > 1) {
      // the shortest time after which the frames repeat
      let period = 0
      if (always) for (let p = 1; p <= ids.length / 2 && !period; p++) if (ids.every((v, i) => i + p >= ids.length || v === ids[i + p])) period = p
      const turns = period ? ids.slice(0, period).filter((v, i) => i === 0 || v !== ids[i - 1]).length : 0
      if (period && new Set(ids.slice(0, period)).size <= 14 && turns <= 16) {
        schedule = []
        for (let i = 0; i < period; i++)
          if (i === 0 || ids[i] !== ids[i - 1]) schedule.push({ id: ids[i], from: i / period, to: 1 })
        cycle = period * DT
      } else {
        // no short round of frames: a few of them, each shown through its share of the time, in step with the path
        const span = Math.round((loop || 12) / DT), count = Math.min(8, new Set(shown).size)
        schedule = []
        for (let k = 0; k < count; k++) {
          let at = Math.round(k * span / count)
          while (ids[at] < 0 && at < ids.length - 1) at++
          if (ids[at] >= 0) schedule.push({ id: ids[at], from: k / count, to: 1 })
        }
        cycle = span * DT
        notes.push(`${name}: ${frames.length} drawings, ${schedule.length} kept`)
      }
      schedule.forEach((f, i) => { f.to = schedule[i + 1]?.from ?? 1 })
    }
    let art = ''
    const used = [...new Set(schedule.map(f => f.id))]
    const drawn = used.map(fid => cellsOf(frames[fid].s))
    // what every frame shows is drawn once, under the frames
    const inAll = sign => drawn.every(d => d.cells.some(c => signOf(c) === sign))
    const shared = used.length > 1 ? new Set(drawn[0].cells.map(signOf).filter(inAll)) : new Set()
    const shadow = drawn[0].under.length ? `<g transform="translate(${n(0.8 * CELL)} ${n(0.8 * CELL)})">${ink.draw(drawn[0].under)}</g>` : ''
    if (used.length === 1) art = shadow + ink.draw(drawn[0].cells)
    else {
      art = shadow + ink.draw(drawn[0].cells.filter(c => shared.has(signOf(c))))
      used.forEach((fid, order) => {
        const cls = `f${frameCount++}`
        const stops = schedule.filter(f => f.id === fid).map(f => `${pct(f.from * 100)}%{opacity:1}${f.to < 1 ? `${pct(f.to * 100)}%{opacity:0}` : ''}`).join('')
        rules.push(`@keyframes ${cls}{${schedule[0].id === fid ? '' : '0%{opacity:0}'}${stops}}.${cls}{animation:${cls} ${n(cycle)}s step-end infinite}`)
        art += `<g class="${cls}"${order ? ' opacity="0"' : ''}>${ink.draw(drawn[order].cells.filter(c => !shared.has(signOf(c))))}</g>`
      })
    }
    // its glow, drawn under it
    if (first.glow) {
      const g = first.glow
      if (!glows.has(g.color)) glows.set(g.color, `g${glows.size}`)
      const bw = first.art ? first.art[0].length : first.w, bh = first.art ? first.art.length : first.h
      const alphas = track.at.filter(Boolean).map(s => s.glow?.a ?? 0)
      art = `<circle cx="${n(bw / 2 * CELL)}" cy="${n(bh / 2 * CELL)}" r="${n(g.r * CELL)}" fill="url(#${glows.get(g.color)})" opacity="${n(Math.max(...alphas))}"/>${art}`
    }
    {
      const at = here.indexOf(true)
      for (const c of drawn[0].cells) if (c.bg) small.push({ x: Math.round(xs[at] / CELL) + c.x, y: Math.round(ys[at] / CELL) + c.y, color: c.bg, a: c.a })
    }
    const y = `<g${inner.length ? ` style="animation:${inner.join(',')}"` : ''}${rest[1] ? ` transform="translate(0 ${n(rest[1])})"` : ''}${opacity < 1 ? ` opacity="${n(opacity)}"` : ''}>${art}</g>`
    body += `<g${outer.length ? ` style="animation:${outer.join(',')}"` : ''}${rest[0] ? ` transform="translate(${n(rest[0])} 0)"` : ''}>${y}</g>`
  }
  K.hooks.rising = undefined

  const glowDefs = [...glows].map(([color, gid]) => `<radialGradient id="${gid}"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<style>
text{font-family:monospace;font-weight:bold;font-size:13px;text-anchor:middle;dominant-baseline:central}
.veil{animation:veil .9s ease-out}@keyframes veil{from{opacity:1}}
${rules.join('\n')}
</style>
<defs>${sky(theme.sky)}${theme.bands ? bands(theme.bands) : ''}${footDef(dockOf(theme))}${glowDefs}${ink.defs()}
<pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0.5H22M0.5 0V22" fill="none" stroke="#a0b4ff" stroke-opacity="0.05"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>${theme.bands ? `<rect width="${W}" height="${H}" fill="url(#bands)"/>` : ''}
<rect width="${W}" height="${H}" fill="url(#grid)"/>
${body}
<rect id="veil" class="veil" width="${W}" height="${H}" fill="${theme.colors[0]}" opacity="0"/>
${footOf(dockOf(theme))}
</svg>`
  if (svg.includes('\\')) throw new Error(`${id}: a backslash in the scene`)
  return { svg, thumb: thumbOf(theme, small), notes: [`${svg.length} characters`, `${still.length} still, ${swings.length} swinging, ${blinks.length} blinking cells`, `${tracks.size} sprites`, ...notes] }
}

// node tools/bake.mjs [--preview dir] [scene ...]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const at = args.indexOf('--preview')
  const preview = at >= 0 ? args.splice(at, 2)[1] : undefined
  const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'scenes')
  mkdirSync(out, { recursive: true })
  for (const theme of THEMES.filter(t => !t.custom && (!args.length || args.includes(t.id)))) {
    const { svg, thumb, notes } = bake(theme.id)
    writeFileSync(join(out, `${theme.id}.ts`), `// Generated by tools/bake.mjs from extension/src/scenes/${theme.id}.js.\nexport const SCENE = ${JSON.stringify(svg)}\nexport const THUMB = ${JSON.stringify(thumb)}\n`)
    if (preview) writeFileSync(join(preview, `${theme.id}.thumb.svg`), thumb)
    notes.push(`thumb ${thumb.length}`)
    if (preview) writeFileSync(join(preview, `${theme.id}.svg`), svg)
    console.log(`${theme.id}: ${notes.join('; ')}`)
  }
  // hooks/themes.ts: every wallpaper with its scene, in the picker's order
  const name = id => id.replace(/-(.)/g, (_, c) => c.toUpperCase())
  const list = THEMES.map(t => `  { id: ${JSON.stringify(t.id)}, name: ${JSON.stringify(t.name)}, tagline: ${JSON.stringify(t.tagline)}, colors: ${JSON.stringify(t.colors)}, dock: ${JSON.stringify(dockOf(t))}, isLight: ${Boolean(t.light)}, scene: ${name(t.id)}.SCENE, thumb: ${name(t.id)}.THUMB },`)
  writeFileSync(join(out, '..', 'themes.ts'), `// Generated by tools/bake.mjs from tools/themes.mjs.
${THEMES.map(t => `import * as ${name(t.id)} from './scenes/${t.id}'`).join('\n')}

export type Wallpaper = {
  id: string
  name: string
  tagline: string
  colors: readonly [page: string, text: string, accent: string]
  // the app's surface color under this wallpaper, which its scene ends in
  dock: string
  isLight: boolean
  scene: string
  thumb: string
}

export const THEMES: readonly Wallpaper[] = [
${list.join('\n')}
]
`)
}
