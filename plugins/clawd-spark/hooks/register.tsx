import type { Register, ThemeSetArgs } from 'claude-code'

import { PATTERN } from './ground'
import { makeColors } from './make-colors.js'
import { SCENE as CLAWD_STILL } from './scene-text'
import { SCENE as CLAWD_TURNING } from './scene-turning'

// The warm dark palette of the Clawd wallpaper: the scene is made for dark, so the look is dark only.
const { theme, problems } = makeColors({
  label: 'Clawd',
  only: 'dark',
  roles: { accent: '#d97757', danger: '#e5484d', success: '#7fb069', warning: '#e0a84a', pro: '#b48ead' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1f1714',
        'surface-1': '#251d1a',
        'surface-2': '#2c2320',
        'surface-3': '#322a26',
        'text-primary': '#f2e6df',
        'text-secondary': '#d3c4bb',
        'text-muted': '#b3a299',
      },
    },
  },
})

// The scenes go without glass: on the Windows app, glass over a scene hid the whole scene behind its tint.
const VARIANTS: readonly { name: string; look: ThemeSetArgs }[] = [
  { name: 'Clawd-Szene, der Funke dreht sich', look: { colors: theme, backdrop: { scene: 'turning', glass: false } } },
  { name: 'Clawd-Szene, der Funke steht still', look: { colors: theme, backdrop: { scene: 'still', glass: false } } },
  { name: 'Ruhiges Muster aus kleinen Funken, unbewegt', look: { colors: theme, backdrop: { vector: PATTERN } } },
]
let variant = 0

const ALT = 'A spark made of orange character tiles over a dark grid, and a small pixel crab walking below it'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    const set = await $.theme.set(VARIANTS[variant]?.look ?? { colors: theme })

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    await $.command.register({
      name: 'clawd-next',
      description: 'Zur nächsten Variante des Clawd-Hintergrunds wechseln',
    })

    return next(e)
  })

  on('command.run', { command: 'clawd-next' }, async $ => {
    variant = (variant + 1) % VARIANTS.length
    const now = VARIANTS[variant]

    if (now === undefined) {
      return { text: 'Keine Variante.' }
    }
    await $.theme.set(now.look)
    $.ui.invalidate('ui.render')
    const text = `Clawd-Hintergrund, Variante ${variant + 1} von ${VARIANTS.length}: ${now.name}`

    $.ui.toast(text)

    return { text }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    if (e.props.plugin !== 'clawd-spark') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    switch (e.props.scene) {
      case 'turning':
        return <Svg source={CLAWD_TURNING} alt={ALT} />
      case 'still':
        return <Svg source={CLAWD_STILL} alt={ALT} />
      default:
        return next(e)
    }
  })
}
