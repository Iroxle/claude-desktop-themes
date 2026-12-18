import { expect, test } from 'claude-code/testing'

import { liveScene } from '../hooks/register'
import { THEMES } from '../hooks/themes'

test('every scene and every small picture is one the app takes', async $ => {
  expect(THEMES.length).toBe(12)
  for (const t of THEMES) {
    for (const surface of ['desktop', 'mobile'] as const) {
      const ui = await $.ui.mount({ plugin: 'ascii-wallpapers', component: 'Backdrop', surface, props: { scene: t.id, plugin: 'ascii-wallpapers', glass: false } })

      expect(await ui.find({ type: 'Svg' })).toBeDefined()
      await ui.unmount()
    }
    expect(t.scene.length < 131072).toBe(true)
    expect(t.thumb.length < 131072).toBe(true)
  }
})

test('the strip opens with /themes, wears the wallpaper picked and keeps the choice', async ($, on) => {
  const looks: unknown[] = []
  const kept = new Map<string, unknown>()
  on('command.register', () => ({ value: { command: 'themes' } }))
  on('theme.set', ($, e) => { looks.push(e); return { value: { isDrawn: true, requestId: 'backdrop' } } })
  on('theme.clear', () => ({ value: { isDrawn: false, reason: 'cleared' } }))
  on('store.get', ($, e) => ({ value: kept.get(e.key) }))
  on('store.set', ($, e) => { kept.set(e.key, e.value); return { value: undefined } })
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => $.ui.resolve(e).Box({}))
  const props = { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 40, bodyColumns: 100, scroll: { offset: 0, bodyRows: 40 }, view: {} }

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(JSON.stringify(looks.at(-1))).toContain('"scene":"clawd","glass":false')
  const shut = await $.ui.mount({ plugin: 'ascii-wallpapers', surface: 'desktop', component: 'AbovePrompt', props })
  expect(await shut.find({ key: 'close' })).toBeUndefined()
  await shut.unmount()
  await $.command.run({ command: 'themes', args: '', origin: 'user', presentation: { isFullscreen: false, columns: 100, isColorless: false } } as never)
  const ui = await $.ui.mount({ plugin: 'ascii-wallpapers', surface: 'desktop', component: 'AbovePrompt', props })
  expect(await ui.find({ key: 'use-koi-pond' })).toBeDefined()
  await ui.press({ key: 'use-moonlit' })
  expect(JSON.stringify(looks.at(-1))).toContain('"scene":"moonlit","glass":false')
  expect(kept.get('current')).toBe('moonlit')
  await ui.select({ key: 'veil', value: '0.45' })
  expect(kept.get('veil')).toBe(0.45)
  // the conversation is dressed to the wallpaper, until the person asks for plain messages
  expect(JSON.stringify(looks.at(-1))).toContain('"AssistantMessage":{"color":"#dbe2f5","backgroundColor":"#0d1530e0"')
  await ui.select({ key: 'dress', value: 'plain' })
  expect(JSON.stringify(looks.at(-1))).not.toContain('"style"')
  expect(kept.get('isDressed')).toBe(false)
  // see-through makes the panel grays carry an alpha; solid takes it back
  await ui.select({ key: 'panels', value: 'clear' })
  expect(JSON.stringify(looks.at(-1))).toMatch(/"gray-50":"#[0-9a-f]{6}c0"/)
  expect(kept.get('isSeeThrough')).toBe(true)
  await ui.select({ key: 'panels', value: 'solid' })
  expect(JSON.stringify(looks.at(-1))).not.toMatch(/"gray-50":"#[0-9a-f]{6}c0"/)
  await ui.press({ key: 'use-off' })
  expect(kept.get('current')).toBe('off')
  await ui.press({ key: 'close' })
  await ui.unmount()
})

test('liveScene fades in only fresh, quickens when busy, and flashes on error', () => {
  const scene = THEMES.find(t => t.id === 'clawd')!.scene
  // fresh: the intro veil fade stays, the veil opacity is set
  const intro = liveScene(scene, 0.3, true, false, false)
  expect(intro).toMatch(/animation:veil/)
  expect(intro).toMatch(/id="veil"[^>]*opacity="0.3"/)
  // live update: no replayed fade
  expect(liveScene(scene, 0.3, false, false, false)).not.toMatch(/animation:veil/)
  // busy: durations are scaled down (quicker). Take a reference duration from the live (veil-stripped) scene.
  const live = liveScene(scene, 0.3, false, false, false)
  const calmDur = (live.match(/(\d+(?:\.\d+)?)s\b/) ?? ['', '0'])[1]
  const busy = liveScene(scene, 0.3, false, true, false)
  expect(busy).toContain(`${(Number(calmDur) * 0.55).toFixed(3)}s`)
  expect(busy).not.toBe(live)
  // flash: the error overlay is added once
  const flash = liveScene(scene, 0.3, false, true, true)
  expect(flash).toContain('id="err-g"')
  expect((flash.match(/<style>/g) ?? []).length).toBe(1)
})
