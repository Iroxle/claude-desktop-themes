// Loads the original scenes as they are: the scene kit in original/kit.js, then each scene file, run in one
// scope. Nothing of the page is needed, since a scene is plain arithmetic over cells and time.
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'original')

export const loadScenes = () => {
  const kit = readFileSync(join(SRC, 'kit.js'), 'utf8')
  const scenes = readdirSync(join(SRC, 'scenes')).filter(f => f.endsWith('.js')).sort()
    .map(f => `{\n${readFileSync(join(SRC, 'scenes', f), 'utf8')}\n}`).join('\n')
  // (SIDE is the engine's: how many cells the app's sidebar covers; root is the page, which a scene may ask what
  // the session is doing: neither is here)
  // `rising` is handed in, so a bake can turn it off and draw its dots as moving marks instead
  const body = `let SIDE = 0; const root = { dataset: {} };\n${kit.replace('const rising = ', 'const risingOwn = ')}\n`
    + `const rising = (...a) => hooks.rising ? hooks.rising(risingOwn, ...a) : risingOwn(...a);\n${scenes}\n`
    + 'return { SCENES, hash, glyph, GLYPHS, LOOSE, haloOf }'
  const hooks = {}
  return { ...new Function('hooks', body)(hooks), hooks }
}
