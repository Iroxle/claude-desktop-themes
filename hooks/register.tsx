import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { THEMES } from './themes'
import type { Wallpaper } from './themes'

// 'off': the app's own look
const current = atom({ plugin: 'ascii-wallpapers', key: 'current' } as const, 'off')
// how strongly the page color lies over the scene, so the words stay easy to read
const veil = atom({ plugin: 'ascii-wallpapers', key: 'veil' } as const, 0.3)
const VEILS = [0, 0.15, 0.3, 0.45, 0.6]
const isStripOpen = atom({ plugin: 'ascii-wallpapers', key: 'isStripOpen' } as const, false)
// whether the conversation's own rows are dressed to the wallpaper too: messages as cards, headings in its accent
const isDressed = atom({ plugin: 'ascii-wallpapers', key: 'isDressed' } as const, true)
// whether the app's raised surfaces (the left sidebar among them) are made see-through, so the scene shows under
// them. Off by default: the app's glass hid whole scenes on some builds, and this asks the same of the app a
// different way, so the person turns it on and keeps it only if it works for them.
const isSeeThrough = atom({ plugin: 'ascii-wallpapers', key: 'isSeeThrough' } as const, false)
// whether the scene quickens while Claude works and flashes on an error
const isReactive = atom({ plugin: 'ascii-wallpapers', key: 'isReactive' } as const, true)

// How the scene is drawn right now, kept in the module since the backdrop reads it as it draws: 'busy' while a
// turn runs (its animations sped up), 'flash' for one error pulse, 'idle' at rest. A reload starts it at rest.
let pace: 'idle' | 'busy' = 'idle'
let flashPending = false
let lastDrawn = ''

// A red vignette that pulses once, added over the scene on an error.
const ERROR_KEYFRAMES = '.err{animation:err 1.3s ease-out}@keyframes err{0%{opacity:0}16%{opacity:.6}100%{opacity:0}}'
const ERROR_OVERLAY = '<radialGradient id="err-g"><stop offset="52%" stop-color="#ff3b30" stop-opacity="0"/>'
  + '<stop offset="100%" stop-color="#ff3b30" stop-opacity="1"/></radialGradient>'
  + '<rect class="err" width="100%" height="100%" fill="url(#err-g)" opacity="0"/>'

// The scene as it should show now: the veil at its strength, the intro fade only on a fresh scene, the animations
// quickened while busy, and an error pulse when one is pending.
export const liveScene = (scene: string, strength: number, intro: boolean, busy: boolean, flash: boolean) => {
  let svg = scene.replace(/(<rect id="veil"[^>]*opacity=")0(")/, `$1${strength}$2`)

  if (!intro) {
    // (do not replay the one-second fade from the page color on a live update mid-session)
    svg = svg.replace(/\.veil\{animation:veil [^}]*\}/, '')
  }

  if (busy) {
    // (quicken only the time values inside the stylesheet, so every animation runs about 1.8x faster together)
    svg = svg.replace(/<style>([\s\S]*?)<\/style>/, (_m: string, css: string) =>
      `<style>${css.replace(/(\d+(?:\.\d+)?)s\b/g, (_s: string, n: string) => `${(Number(n) * 0.55).toFixed(3)}s`)}</style>`)
  }

  if (flash) {
    svg = svg.replace('</style>', `${ERROR_KEYFRAMES}</style>`).replace('</svg>', `${ERROR_OVERLAY}</svg>`)
  }

  return svg
}
// the surface grays the app paints its panels and sidebar with; gray-0 is the page, which already shows the scene
const PANEL_GRAYS = ['gray-10', 'gray-20', 'gray-30', 'gray-40', 'gray-50', 'gray-60', 'gray-70', 'gray-80', 'gray-90', 'gray-100', 'gray-150', 'gray-200']
const FIRST = 'clawd'

type Hex = `#${string}`
// (a wallpaper's colors are six-digit hex, which the generated list types as plain text)
const hex = (color: string) => color as Hex
const mix = (a: string, b: string, k: number): Hex =>
  `#${[1, 3, 5].map(i => {
    const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16)

    return Math.round(x + (y - x) * k).toString(16).padStart(2, '0')
  }).join('')}`

// A wallpaper's palette, from its page, text and accent colors. One that the app would not paint is left out,
// so the scene still shows over the app's own colors. The first surface color is the wallpaper's `dock`: the app
// paints the bar that holds the prompt box in it, and the scene ends in that same color.
const paletteOf = (t: Wallpaper) => {
  const [page, text, accent] = t.colors
  const words = { 'text-primary': text, 'text-secondary': mix(text, page, 0.2), 'text-muted': mix(text, page, 0.35) }

  try {
    const { theme, problems } = makeColors(t.isLight
      ? {
          label: t.name, only: 'light', roles: { accent },
          light: { gray: { anchors: { 'surface-0': page, 'surface-1': t.dock, 'surface-2': mix(page, '#ffffff', 0.7), ...words } } },
        }
      : {
          label: t.name, only: 'dark', roles: { accent },
          dark: { gray: { anchors: { 'surface-0': page, 'surface-1': t.dock, 'surface-2': mix(page, text, 0.06), 'surface-3': mix(page, text, 0.09), ...words } } },
        })

    return problems.some(line => line.startsWith("Desktop won't paint")) ? undefined : theme
  } catch {
    return undefined
  }
}

// The conversation dressed to a wallpaper: what the person writes in a bubble tinted with its accent, a reply on a
// card of its page color (nearly solid, so the words stay easy to read over the scene), tool rows on its surface
// color, and headings in its accent.
const styleOf = (t: Wallpaper): ThemeStyle => {
  const [page, text, accent] = [hex(t.colors[0]), hex(t.colors[1]), hex(t.colors[2])]

  return {
    Heading: { color: accent, fontWeight: 'semibold' },
    UserMessage: {
      color: text,
      backgroundColor: mix(page, accent, 0.24),
      borderColor: mix(page, accent, 0.6),
      borderWidth: 1,
      radius: 16,
      paddingX: 14,
      paddingY: 10,
      shadow: { y: 4, blur: 14, color: '#00000059' },
    },
    AssistantMessage: {
      color: text,
      backgroundColor: `${page}e0`,
      borderColor: `${accent}40`,
      borderWidth: 1,
      radius: 12,
      paddingX: 14,
      paddingY: 10,
    },
    ToolUse: { color: mix(text, page, 0.2), backgroundColor: `${hex(t.dock)}e0`, radius: 8, paddingX: 8 },
  }
}

// The scenes go without glass. On the Windows app, glass over a scene hid the whole scene behind its tint, and so
// did glass with no tint and no blur: the bar that holds the prompt box therefore stays as the app paints it.
const wear = async ($: EngineInterface, id: string) => {
  const t = THEMES.find(one => one.id === id)

  if (t === undefined) {
    return
  }
  const look: ThemeSetArgs = { backdrop: { scene: t.id, glass: false } }
  const colors = paletteOf(t)

  if (colors !== undefined) {
    if (await read($, isSeeThrough)) {
      // make the sidebar and the other raised panels about three-quarters opaque, so the scene shows under them
      const dark = colors.inputs.dark

      if (dark !== undefined) {
        for (const token of PANEL_GRAYS) {
          const value = dark[token]

          if (typeof value === 'string' && value.length === 7) {
            dark[token] = `${value}c0` as `#${string}`
          }
        }
      }
    }
    look.colors = colors
  }
  // (a build that takes no `style` throws on it: the look is then set without)
  const set = (await read($, isDressed))
    ? await $.theme.set({ ...look, style: styleOf(t) }).catch(() => $.theme.set(look))
    : await $.theme.set(look)

  if (!set.isDrawn) {
    $.ui.status(set.reason)
  }
}

const pick = async ($: EngineInterface, id: string) => {
  await update($, current, () => id)
  await $.store.set('current', id)

  if (id === 'off') {
    // (the person's own ask: the one time a mod may clear the theme)
    await $.theme.clear()
    $.ui.toast('Wallpaper off')

    return
  }
  await wear($, id)
  $.ui.toast(`Wallpaper: ${THEMES.find(t => t.id === id)?.name ?? id}`)
}

const dress = async ($: EngineInterface, value: boolean) => {
  await update($, isDressed, () => value)
  await $.store.set('isDressed', value)
  const id = await read($, current)

  if (id !== 'off') {
    await wear($, id)
  }
}

const seeThrough = async ($: EngineInterface, value: boolean) => {
  await update($, isSeeThrough, () => value)
  await $.store.set('isSeeThrough', value)
  const id = await read($, current)

  if (id !== 'off') {
    await wear($, id)
  }
}

const react = async ($: EngineInterface, value: boolean) => {
  await update($, isReactive, () => value)
  await $.store.set('isReactive', value)

  if (!value) {
    pace = 'idle'
  }
  $.ui.invalidate('ui.render')
}

const shade = async ($: EngineInterface, value: number) => {
  await update($, veil, () => value)
  await $.store.set('veil', value)
}

// A wallpaper's small picture, ringed in its accent color when it is the one worn
const tileOf = (t: Wallpaper, isWorn: boolean) =>
  isWorn
    ? t.thumb.replace('</svg>', `<rect x="1.5" y="1.5" width="141" height="87" rx="7.5" fill="none" stroke="${t.colors[2]}" stroke-width="3"/></svg>`)
    : t.thumb
// The same for no wallpaper: an empty frame
const BARE = '<svg xmlns="http://www.w3.org/2000/svg" width="144" height="90" viewBox="0 0 144 90">'
  + '<rect x="1.5" y="1.5" width="141" height="87" rx="7.5" fill="#80808022" stroke="#808080" stroke-width="RING" stroke-dasharray="5 5"/>'
  + '<path d="M56 61L88 29" fill="none" stroke="#808080" stroke-width="3" stroke-linecap="round"/></svg>'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'themes', description: 'Pick a wallpaper for the Claude app' })
    const saved = await $.store.get('current').catch(() => undefined)
    const savedVeil = await $.store.get('veil').catch(() => undefined)
    const id = saved === 'off' || THEMES.some(t => t.id === saved) ? String(saved) : FIRST

    await update($, current, () => id)

    if (typeof savedVeil === 'number' && VEILS.includes(savedVeil)) {
      await update($, veil, () => savedVeil)
    }

    if ((await $.store.get('isDressed').catch(() => undefined)) === false) {
      await update($, isDressed, () => false)
    }

    if ((await $.store.get('isSeeThrough').catch(() => undefined)) === true) {
      await update($, isSeeThrough, () => true)
    }

    if ((await $.store.get('isReactive').catch(() => undefined)) === false) {
      await update($, isReactive, () => false)
    }

    if (id !== 'off') {
      await wear($, id)
    }

    return next(e)
  })

  on('command.run', { command: 'themes' }, async $ => {
    const isOpen = await update($, isStripOpen, was => !was)

    return { text: isOpen ? 'Wallpaper picker opened above the prompt.' : 'Wallpaper picker closed.' }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    if (e.props.plugin !== 'ascii-wallpapers') {
      return next(e)
    }
    const t = THEMES.find(one => one.id === e.props.scene)

    if (t === undefined) {
      return next(e)
    }
    const strength = await read($, veil)
    const reactive = await read($, isReactive)
    const { Svg } = $.ui.resolve(e)
    const intro = lastDrawn !== e.props.scene

    lastDrawn = e.props.scene
    const flash = flashPending

    flashPending = false
    const source = liveScene(t.scene, strength, intro, reactive && pace === 'busy', reactive && flash)

    return <Svg source={source} alt={t.tagline} />
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && (await read($, isReactive)) && (await read($, current)) !== 'off') {
      pace = 'busy'
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && pace !== 'idle') {
      pace = 'idle'
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const result = await next(e)

    if (result.isError && (await read($, isReactive)) && (await read($, current)) !== 'off') {
      flashPending = true
      $.ui.invalidate('ui.render')
    }

    return result
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, isStripOpen))) {
      return next(e)
    }
    const els = $.ui.resolve(e)
    const { Box, Button, Select, Text } = els
    const Svg = 'Svg' in els ? els.Svg : undefined
    const now = await read($, current)
    const strength = await read($, veil)
    const dressed = await read($, isDressed)
    const clear = await read($, isSeeThrough)
    const worn = THEMES.find(t => t.id === now)
    // a tile is one button around its picture and its name, so a press anywhere on it picks the wallpaper
    const card = (id: string, name: string, picture: string) => (
      <Button key={`use-${id}`} label={name} plain onPress={() => pick($, id)}>
        <Box flexDirection="column" alignItems="center" gap="xs">
          {Svg === undefined ? null : <Svg source={picture} alt={`Preview of ${name}`} width={92} />}
          <Text weight={id === now ? 'semibold' : undefined} dimColor={id !== now}>{id === now ? `✓ ${name}` : name}</Text>
        </Box>
      </Button>
    )

    // (kept low, with the settings in the top row: a strip taller than its window scrolls, and scrolled badly)
    return (
      <Box flexDirection="column" gap={1} paddingX={1} paddingY={1}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          {/* what is worn, and under the pointer the wallpaper it rests on */}
          <Box flexDirection="row" flexShrink={1} gap={1} alignItems="center">
            <Text weight="semibold">Wallpapers</Text>
            <Text dimColor>·</Text>
            <Text weight="semibold">{worn === undefined ? 'None' : worn.name}</Text>
            {THEMES.map(t => (
              <Box key={`tip-${t.id}`} display="none" hover={{ scope: `tip-${t.id}`, display: 'flex' }} flexShrink={1}>
                <Text dimColor italic wrap="truncate-end">{`—  ${t.name}: ${t.tagline}`}</Text>
              </Box>
            ))}
          </Box>
          <Box flexDirection="row" gap={1} alignItems="center">
            <Select
              key="veil"
              label="Dimming"
              value={String(strength)}
              options={VEILS.map(v => ({ value: String(v), label: v === 0 ? 'Off' : `${Math.round(v * 100)}%` }))}
              onSelect={v => shade($, Number(v))}
            />
            <Select
              key="dress"
              label="Messages"
              value={dressed ? 'cards' : 'plain'}
              options={[{ value: 'cards', label: 'Themed cards' }, { value: 'plain', label: 'Plain' }]}
              onSelect={v => dress($, v === 'cards')}
            />
            <Select
              key="react"
              label="Live"
              value={(await read($, isReactive)) ? 'on' : 'off'}
              options={[{ value: 'on', label: 'Reacts to Claude' }, { value: 'off', label: 'Calm' }]}
              onSelect={v => react($, v === 'on')}
            />
            <Select
              key="panels"
              label="Sidebar"
              value={clear ? 'clear' : 'solid'}
              options={[{ value: 'solid', label: 'Solid' }, { value: 'clear', label: 'See-through (test)' }]}
              onSelect={v => seeThrough($, v === 'clear')}
            />
            <Button key="close" role="dismiss" label="Close" onPress={() => update($, isStripOpen, () => false)} />
          </Box>
        </Box>
        <Box key="tiles" flexDirection="row" flexWrap="wrap" gap={1}>
          {THEMES.map(t => (
            <Box key={`tile-${t.id}`} hover={{ scope: `tip-${t.id}` }}>{card(t.id, t.name, tileOf(t, t.id === now))}</Box>
          ))}
          <Box key="tile-off">{card('off', 'No wallpaper', BARE.replace('RING', now === 'off' ? '3' : '1.5'))}</Box>
        </Box>
      </Box>
    )
  })
}
