import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { dayKey, grid, total } from './grid'
import type { Activity } from './grid'

// 'auto': shown in a chat until its next prompt is sent, so a new chat opens with it
const shown = atom({ plugin: 'activity-grid', key: 'shown' } as const, 'auto' as 'auto' | 'open' | 'closed')
const DAY = 86400000

const parent = (path: string) => path.slice(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')))
const join = (base: string, name: string) => `${base}${base.includes('\\') ? '\\' : '/'}${name}`

// What this computer holds of the last year's use. Claude Code keeps every prompt's time in history.jsonl beside
// its projects folder: where that file is, a day counts its prompts. Where it is not, a day counts the chats last
// written to on it, by the dates of their transcript files. Only times and dates are read, never a prompt's text.
const scan = async ($: EngineInterface, now: number): Promise<Activity> => {
  const { transcriptPath } = await $.session.info()
  const projects = parent(parent(transcriptPath))
  const home = parent(projects)
  const since = now - 372 * DAY
  const days = new Map<string, number>()
  const add = (at: number) => {
    if (at >= since && at <= now + DAY) {
      const key = dayKey(new Date(at))

      days.set(key, (days.get(key) ?? 0) + 1)
    }
  }
  const history = (await $.fs.list(home).catch(() => [])).find(f => f.kind === 'file' && f.name === 'history.jsonl')

  if (history !== undefined && history.size > 0) {
    // (the newest eight megabytes, a megabyte at a time: years of prompts fit in less)
    const CHUNK = 1048576

    for (let end = history.size, read = 0; end > 0 && read < 8; end -= CHUNK, read++) {
      const offset = Math.max(0, end - CHUNK)
      const text = await $.fs.read(join(home, 'history.jsonl'), { offset, length: end - offset }).catch(() => '')

      for (const found of String(text).matchAll(/"timestamp":\s*(\d{12,14})/g)) add(Number(found[1]))
    }

    if (days.size > 0) {
      return { unit: 'prompts', days }
    }
  }

  for (const project of await $.fs.list(projects).catch(() => [])) {
    if (project.kind !== 'dir') continue

    for (const file of await $.fs.list(join(projects, project.name)).catch(() => [])) {
      if (file.kind === 'file' && file.name.endsWith('.jsonl')) add(file.mtimeMs)
    }
  }

  return { unit: 'sessions', days }
}

// (read once and kept five minutes: a band is drawn often, and a year of files is not read for each drawing)
let kept: { at: number; activity: Activity } | undefined
const activityAt = async ($: EngineInterface, now: number) => {
  if (kept === undefined || now - kept.at > 300000) {
    kept = { at: now, activity: await scan($, now).catch((): Activity => ({ unit: 'sessions', days: new Map() })) }
  }

  return kept.activity
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'activity', description: 'Die Claude-Nutzung des letzten Jahres als Raster zeigen oder ausblenden' })

    return next(e)
  })

  on('command.run', { command: 'activity' }, async $ => {
    const now = await update($, shown, was => (was === 'closed' ? 'open' : 'closed'))

    kept = undefined

    return { text: now === 'open' ? 'Das Nutzungsraster steht über dem Eingabefeld.' : 'Nutzungsraster ausgeblendet.' }
  })

  // a chat's next prompt puts the grid away, unless the person opened it themselves
  on('prompt.submit', async ($, e, next) => {
    if ((await read($, shown)) === 'auto') {
      await update($, shown, () => 'closed')
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, shown)) === 'closed') {
      return next(e)
    }
    const els = $.ui.resolve(e)
    const { Box, Button, Text } = els
    const Svg = 'Svg' in els ? els.Svg : undefined

    if (Svg === undefined) {
      return next(e)
    }
    const now = await $.clock.now()
    const activity = await activityAt($, now)
    const sum = total(activity, now)
    const today = activity.days.get(dayKey(new Date(now))) ?? 0
    const what = activity.unit === 'prompts' ? (sum === 1 ? 'Prompt' : 'Prompts') : sum === 1 ? 'Chat' : 'Chats'
    const { isHosted } = await $.session.info()

    return (
      <Box flexDirection="column" gap="xs" paddingX={1} paddingY={1}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Box flexDirection="row" flexShrink={1} gap={1} alignItems="center">
            <Text weight="semibold">{`${sum} ${what} im letzten Jahr`}</Text>
            <Text dimColor>{`·  heute ${today}`}</Text>
            {isHosted === true ? <Text dimColor italic wrap="truncate-end">·  Cloud-Sitzung: zählt nur, was auf diesem Rechner liegt</Text> : null}
          </Box>
          <Button key="close" role="dismiss" label="Ausblenden" onPress={() => update($, shown, () => 'closed')} />
        </Box>
        <Svg source={grid(activity, now)} alt={`${sum} ${what} im letzten Jahr, als Raster der Tage`} width={715} />
      </Box>
    )
  })
}
