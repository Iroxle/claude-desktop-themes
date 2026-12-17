// Loads the original scenes as they are: the scene kit out of extension/src/core.js, then each scene file, run in
// one scope. Nothing of the page is needed, since a scene is plain arithmetic over cells and time.
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'extension', 'src')

export const loadScenes = () => {
  const core = readFileSync(join(SRC, 'core.js'), 'utf8')
  const colors = core.split('\n').filter(l => /^const (rgb|hex|mix|hsl) = /.test(l)).join('\n')
  const hslRest = core.slice(core.indexOf('const hsl = '), core.indexOf('const luma = '))
  const kit = core.slice(core.indexOf('// The scene kit'))
  const scenes = readdirSync(join(SRC, 'scenes')).filter(f => f.endsWith('.js')).sort()
    .map(f => `{\n${readFileSync(join(SRC, 'scenes', f), 'utf8')}\n}`).join('\n')
  // `rising` is handed in, so a bake can turn it off and draw its dots as moving marks instead
  // (SIDE is the engine's: how many cells the app's sidebar covers; root is the page, which a scene may ask what the session is doing: neither is here)
  const body = `let SIDE = 0; const root = { dataset: {} };\n${colors.replace(/^const hsl = .*$/m, '')}\n${hslRest}\n${kit.replace('const rising = ', 'const risingOwn = ')}\n`
    + `const rising = (...a) => hooks.rising ? hooks.rising(risingOwn, ...a) : risingOwn(...a);\n${scenes}\n`
    + 'return { SCENES, hash, glyph, GLYPHS, LOOSE, haloOf }'
  const hooks = {}
  return { ...new Function('hooks', body)(hooks), hooks }
}
