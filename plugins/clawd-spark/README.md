# Clawd spark

A live wallpaper behind the conversation in the Claude desktop and mobile apps: a slowly turning orange spark made
of character tiles, embers that rise, loose characters that glimmer, and Clawd pacing along the foot of the window.
It comes with a warm dark palette to match, so the look is dark only.

The spark turns with no shader: its rays are plain shapes that CSS turns and stretches, and an SVG filter reads
them one grid cell at a time, so tiles light and go out as a ray passes. The scenes go without glass, since glass
over a scene hid the whole scene on the Windows app. `/clawd-next` steps through the three variants: the turning
spark, the same scene with a still spark, and a quiet tiled pattern with no scene.

## Install

```
/plugin install clawd-spark --marketplace Iroxle/claude-desktop-themes
```

It needs no extension and no restart: the look is set when a session starts.

## The generated files

`hooks/scene-turning.ts`, `hooks/scene-text.ts` and `hooks/ground.ts` are written by the scripts in `tools/`, each
given the file to write: `node tools/scene-turning.mjs hooks/scene-turning.ts`,
`node tools/scene-still.mjs hooks/scene-text.ts`, `node tools/ground.mjs hooks/ground.ts`.

## Credit

The scene is a port of the "clawd" wallpaper of
[claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes) by 0toshigami, MIT License,
Copyright (c) 2026 0toshigami. This is a community look, not made or endorsed by Anthropic; Claude and Clawd belong
to Anthropic.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
