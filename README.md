# ASCII Wallpapers for Claude

Live wallpapers made of character tiles for the Claude app: a turning spark with Clawd, a moonlit sky, a koi pond,
lanterns on a river and eight more. You pick them from a strip right above the prompt box.

The plugin needs no browser extension, no environment variable and no restart. Each wallpaper is a look the app
draws itself.

| | | |
|:-:|:-:|:-:|
| <img src="docs/wallpapers/clawd.gif" alt="Clawd"><br>**Clawd** | <img src="docs/wallpapers/moonlit.gif" alt="Moonlit"><br>**Moonlit** | <img src="docs/wallpapers/cloud-drift.gif" alt="Cloud Drift"><br>**Cloud Drift** |
| <img src="docs/wallpapers/honu-lagoon.gif" alt="Honu Lagoon"><br>**Honu Lagoon** | <img src="docs/wallpapers/koi-pond.gif" alt="Koi Pond"><br>**Koi Pond** | <img src="docs/wallpapers/jellyfish.gif" alt="Jellyfish"><br>**Jellyfish** |
| <img src="docs/wallpapers/lantern-night.gif" alt="Lantern Night"><br>**Lantern Night** | <img src="docs/wallpapers/fireflies.gif" alt="Fireflies"><br>**Fireflies** | <img src="docs/wallpapers/neon-rain.gif" alt="Neon Rain"><br>**Neon Rain** |
| <img src="docs/wallpapers/sakura-dusk.gif" alt="Sakura Dusk"><br>**Sakura Dusk** | <img src="docs/wallpapers/snow-cabin.gif" alt="Snow Cabin"><br>**Snow Cabin** | <img src="docs/wallpapers/star-voyage.gif" alt="Star Voyage"><br>**Star Voyage** |

The previews are recorded in a browser from this plugin's own scenes.

## Install

In Claude Desktop: **Settings → Plugins → Add → Add marketplace**, enter
`https://github.com/Iroxle/claude-desktop-themes.git`, then install **ascii-wallpapers**.

Or from a terminal:

```bash
claude plugin install ascii-wallpapers --marketplace Iroxle/claude-desktop-themes
```

If you installed `themes-for-claude` from the project this one builds on, uninstall it first: both answer `/themes`.

While this repository is private, the computer has to be signed in to GitHub for git, for example with
`gh auth login`.

## Use

- **`/themes`** opens the picker above the prompt box. Press a picture or a name to switch wallpapers; the new one
  fades in over about a second.
- **Dimming** lays the page color over the scene so the text stays easy to read. It goes from off to 60% and
  starts at 30%.
- **Messages** dresses the conversation to the wallpaper: what you write in a bubble tinted with its accent color,
  replies on a card of its page color, headings in its accent. Set it to "Plain" for the app's own messages.
- **No wallpaper** brings back the app's own look.
- **Sidebar** makes the left sidebar and the app's other raised panels see-through, so the scene shows under them.
  It is marked as a test: it asks the app to honor a half-transparent panel color, which some builds ignore, and if
  it hides the scene or makes text hard to read, set it back to "Solid".
- **Live** makes the scene quicken while Claude works and flash a red vignette on an error; set it to "Calm" to
  hold the scene at one pace.
- Your choice is saved and applies to later sessions too.

Each wallpaper brings a matching color palette for the app, so the sidebar, buttons and menus follow it too.

## How it works

The app takes no program as a backdrop, only an SVG picture. The scenes, though, are programs that work out every
tile again thirty times a second. The translator in [`tools/bake.mjs`](tools/bake.mjs) closes that gap:

1. It runs a scene for two minutes of its time.
2. It measures how every part of it moves: a cloud that drifts across and comes round again, a firefly that swings
   to and fro, a star that blinks, a fish that changes shape.
3. It writes an SVG in which CSS plays exactly those movements.

The Clawd scene is built by hand ([`tools/clawd.mjs`](tools/clawd.mjs)). Its eleven rays swell one after the other,
so the picture repeats after an eleventh of a turn, and each tile needs only its on and off times within fourteen
seconds.

To generate the scenes again:

```bash
node tools/bake.mjs
```

```bash
node tools/clawd.mjs
```

## Limits

- **The bar that holds the prompt box** belongs to the app and cannot be made see-through on Windows. Each scene
  therefore fades into exactly that bar's color at the bottom, so bar and picture read as one surface.
- **The characters on the tiles** stand still.
- **Chance events** such as shooting stars repeat in a loop of under a minute.
- **Figures with many drawings**, such as a koi that turns as it swims, show eight of them.
- The plugin runs in the desktop and mobile apps, not in the terminal.

## Layout

- `hooks/` is the plugin: the picker, the palettes and, under `hooks/scenes/`, the finished scenes.
- `tools/` generates the scenes.
- `original/` holds the scene programs the translator reads from. None of it runs in the app.
- `tests/` checks that the app accepts every scene and that the picker works.

## Origin and license

The twelve scenes, their names and their colors come from
[claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes) by 0toshigami (MIT License,
Copyright (c) 2026 0toshigami). Their programs are in [`original/`](original), unchanged. That project draws them
through a browser extension, which current versions of Claude Desktop for Windows no longer load.

New in this repository are the translator that prepares the scenes for the app's own backdrop, the picker, the
rebuilt Clawd scene and the previews above.

Everything is under the MIT License, see [LICENSE](LICENSE). This is a community project, not made or endorsed by
Anthropic. Claude and Clawd belong to Anthropic.
