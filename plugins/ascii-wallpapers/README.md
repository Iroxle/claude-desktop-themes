# ASCII wallpapers

Live wallpapers of character tiles behind the conversation in the Claude desktop and mobile apps: Clawd and its
turning spark, a moonlit sky, drifting clouds, a sea turtle's lagoon, a koi pond, jellyfish, paper lanterns,
fireflies, neon rain, sakura at dusk, a snow cabin and a rocket's voyage. Type `/themes` and a strip above the
prompt shows them all: press one to wear it. The strip also sets how strongly the page color lies over the scene
(so the words stay easy to read) and turns the wallpaper off. The choice is kept for later sessions.

The bar that holds the prompt box is the app's own surface, painted over the bottom of the scene, and the app
has no working way to make it clear on Windows: its glass hid the whole scene there. So each scene ends in a foot
of that surface's exact color, with the scene fading into it, and the picture is pinned to the bottom of the
window. The bar and the foot then read as one calm ground under the scene, not as a band cut across it.

It needs no extension, no `REACT_PROFILE` and no restart: each wallpaper is a look the app draws itself, set when a
session starts.

## Install

If `themes-for-claude` is installed, uninstall it first: both answer `/themes`.

```
/plugin install ascii-wallpapers --marketplace Iroxle/claude-desktop-themes
```

## How the scenes are made

The original scenes are code that the extension ran on a canvas, thirty times a second. The app's own backdrop
takes no code, only an SVG. `tools/bake.mjs` therefore runs each scene of `extension/src/scenes` for two minutes of
its time, measures how every thing in it moves (a drift that wraps, a swing, a blink, a change of frame), and writes
an SVG whose shapes CSS moves the same way. `tools/clawd.mjs` draws the Clawd scene by hand: its eleven rays share
one length and swell one after the other, so the picture repeats after an eleventh of a turn, and each cell of the
spark needs only its on and off times within those fourteen seconds.

```bash
node tools/bake.mjs
```

```bash
node tools/clawd.mjs
```

Both write `hooks/scenes/<id>.ts`; the first also writes `hooks/themes.ts`.

## What differs from the original

- The glyphs on the tiles stand still, where the original changed them about once a second.
- A thing with many drawings, such as a koi that turns as it swims, shows eight of them.
- What comes and goes at chance moments, such as a shooting star, repeats in a loop of under a minute.
- The cells are one size, the pace is the original's own, and the scene does not answer to tool calls.
- Clawd's spark has rays of one length that swell in turn, where the original's have eleven lengths of their own.
- The scenes go without the app's glass, which hid a whole scene on the Windows app; the strip's own setting
  dims the scene instead, everywhere and not only behind the conversation.

## Credit

The scenes are those of [claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes) by 0toshigami,
MIT License, Copyright (c) 2026 0toshigami, read from this repository's copy of them. This is a community look, not
made or endorsed by Anthropic; Claude and Clawd belong to Anthropic.
