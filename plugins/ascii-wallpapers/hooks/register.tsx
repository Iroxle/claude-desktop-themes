import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { THEMES } from './themes'
import type { Wallpaper } from './themes'

// 'off': the app's own look
const current = atom({ plugin: 'ascii-wallpapers', key: 'current' } as const, 'off')
// how strongly the page color lies over the scene, so the words stay easy to read
const veil = atom({ plugin: 'ascii-wallpapers', key: 'veil' } as const, 0.3)
const VEILS = [0, 0.15, 0.3, 0.45, 0.6]
const isStripOpen = atom({ plugin: 'ascii-wallpapers', key: 'isStripOpen' } as const, false)
// The app's own surfaces, such as the bar that holds the prompt box: 'solid' as the app paints them, or 'clear',
// which asks the app for glass with no tint and no blur, so the scene shows under them. On the Windows app glass
// hid a whole scene, so 'clear' is the person's to try and to take back.
type Panels = 'solid' | 'clear'
const panels = atom({ plugin: 'ascii-wallpapers', key: 'panels' } as const, 'solid' as Panels)
const FIRST = 'clawd'

const mix = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map(i => {
    const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16)

    return Math.round(x + (y - x) * k).toString(16).padStart(2, '0')
  }).join('')

// A wallpaper's palette, from its page, text and accent colors. One that the app would not paint is left out,
// so the scene still shows over the app's own colors.
const paletteOf = (t: Wallpaper) => {
  const [page, text, accent] = t.colors
  const words = { 'text-primary': text, 'text-secondary': mix(text, page, 0.2), 'text-muted': mix(text, page, 0.35) }

  try {
    const { theme, problems } = makeColors(t.isLight
      ? {
          label: t.name, only: 'light', roles: { accent },
          light: { gray: { anchors: { 'surface-0': page, 'surface-1': mix(page, '#ffffff', 0.35), 'surface-2': mix(page, '#ffffff', 0.7), ...words } } },
        }
      : {
          label: t.name, only: 'dark', roles: { accent },
          dark: { gray: { anchors: { 'surface-0': page, 'surface-1': mix(page, text, 0.03), 'surface-2': mix(page, text, 0.06), 'surface-3': mix(page, text, 0.09), ...words } } },
        })

    return problems.some(line => line.startsWith("Desktop won't paint")) ? undefined : theme
  } catch {
    return undefined
  }
}

// The scenes go without glass unless the person asks for clear surfaces: on the Windows app, glass over a scene hid
// the whole scene behind its tint.
const wear = async ($: EngineInterface, id: string) => {
  const t = THEMES.find(one => one.id === id)

  if (t === undefined) {
    return
  }
  const isClear = (await read($, panels)) === 'clear'
  const look: ThemeSetArgs = { backdrop: { scene: t.id, glass: isClear ? { blur: 0, opacity: 0, tint: t.colors[0] } : false } }
  const colors = paletteOf(t)

  if (colors !== undefined) {
    look.colors = colors
  }
  const set = await $.theme.set(look)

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
    $.ui.toast('Hintergrund aus')

    return
  }
  await wear($, id)
  $.ui.toast(`Hintergrund: ${THEMES.find(t => t.id === id)?.name ?? id}`)
}

const shade = async ($: EngineInterface, value: number) => {
  await update($, veil, () => value)
  await $.store.set('veil', value)
}

const surface = async ($: EngineInterface, value: Panels) => {
  await update($, panels, () => value)
  await $.store.set('panels', value)
  const id = await read($, current)

  if (id !== 'off') {
    await wear($, id)
  }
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
    await $.command.register({ name: 'themes', description: 'Einen Hintergrund für die Claude-App auswählen' })
    const saved = await $.store.get('current').catch(() => undefined)
    const savedVeil = await $.store.get('veil').catch(() => undefined)
    const id = saved === 'off' || THEMES.some(t => t.id === saved) ? String(saved) : FIRST

    await update($, current, () => id)

    if (typeof savedVeil === 'number' && VEILS.includes(savedVeil)) {
      await update($, veil, () => savedVeil)
    }

    if ((await $.store.get('panels').catch(() => undefined)) === 'clear') {
      await update($, panels, () => 'clear')
    }

    if (id !== 'off') {
      await wear($, id)
    }

    return next(e)
  })

  on('command.run', { command: 'themes' }, async $ => {
    const isOpen = await update($, isStripOpen, was => !was)

    return { text: isOpen ? 'Die Auswahl der Hintergründe ist über dem Eingabefeld geöffnet.' : 'Auswahl geschlossen.' }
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
    const { Svg } = $.ui.resolve(e)
    // (the scene ends in a sheet of the page color, unseen until it is given a strength)
    const source = t.scene.replace(/(<rect id="veil"[^>]*opacity=")0(")/, `$1${strength}$2`)

    return <Svg source={source} alt={t.tagline} />
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, isStripOpen))) {
      return next(e)
    }
    const els = $.ui.resolve(e)
    const { Box, Button, Select, Text } = els
    const Svg = 'Svg' in els ? els.Svg : undefined
    const now = await read($, current)
    const strength = await read($, veil)
    const surfaces = await read($, panels)
    const worn = THEMES.find(t => t.id === now)

    return (
      <Box flexDirection="column" gap={1} paddingX={1} paddingY={1}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          {/* what is worn, and under the pointer the wallpaper it rests on */}
          <Box flexDirection="row" flexShrink={1} gap={1} alignItems="center">
            <Text weight="semibold">Hintergründe</Text>
            <Text dimColor>·</Text>
            <Text weight="semibold">{worn === undefined ? 'Keiner' : worn.name}</Text>
            {THEMES.map(t => (
              <Box key={`tip-${t.id}`} display="none" hover={{ scope: `tip-${t.id}`, display: 'flex' }} flexShrink={1}>
                <Text dimColor italic wrap="truncate-end">{`—  ${t.name}: ${t.tagline}`}</Text>
              </Box>
            ))}
          </Box>
          <Button key="close" role="dismiss" label="Schließen" onPress={() => update($, isStripOpen, () => false)} />
        </Box>
        <Box key="tiles" flexDirection="row" flexWrap="wrap" gap={1}>
          {THEMES.map(t => (
            <Box key={`tile-${t.id}`} hover={{ scope: `tip-${t.id}` }} flexDirection="column" alignItems="center" gap="xs">
              {Svg === undefined ? null : <Svg source={tileOf(t, t.id === now)} alt={`Vorschau von ${t.name}`} width={128} />}
              <Button
                key={`use-${t.id}`}
                label={t.id === now ? `✓ ${t.name}` : t.name}
                variant={t.id === now ? 'primary' : undefined}
                dimColor={t.id !== now}
                hover={{ dimColor: false }}
                onPress={() => pick($, t.id)}
              />
            </Box>
          ))}
          <Box key="tile-off" flexDirection="column" alignItems="center" gap="xs">
            {Svg === undefined ? null : <Svg source={BARE.replace('RING', now === 'off' ? '3' : '1.5')} alt="Kein Hintergrund" width={128} />}
            <Button
              key="off"
              label={now === 'off' ? '✓ Kein Hintergrund' : 'Kein Hintergrund'}
              variant={now === 'off' ? 'primary' : undefined}
              dimColor={now !== 'off'}
              hover={{ dimColor: false }}
              onPress={() => pick($, 'off')}
            />
          </Box>
        </Box>
        <Box key="settings" flexDirection="row" flexWrap="wrap" gap={2} alignItems="center">
          <Select
            key="veil"
            label="Abdunklung"
            value={String(strength)}
            options={VEILS.map(v => ({ value: String(v), label: v === 0 ? 'Aus' : `${Math.round(v * 100)} %` }))}
            onSelect={v => shade($, Number(v))}
          />
          <Select
            key="panels"
            label="Flächen der App"
            value={surfaces}
            options={[{ value: 'solid', label: 'Normal' }, { value: 'clear', label: 'Durchsichtig (Test)' }]}
            onSelect={v => surface($, v === 'clear' ? 'clear' : 'solid')}
          />
          {surfaces === 'clear' ? <Text dimColor>Hintergrund weg? Dann zurück auf „Normal“.</Text> : null}
        </Box>
      </Box>
    )
  })
}
