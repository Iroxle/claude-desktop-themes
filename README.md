# Claude Desktop Themes

Themes for Claude Desktop, applied live. Pick one from a strip above the prompt with `/themes`.

> **A fork.** This is [0toshigami/claude-desktop-themes](https://github.com/0toshigami/claude-desktop-themes)
> 0.8.0 (MIT, Copyright (c) 2026 0toshigami) with changes for Windows; see [What this fork changes](#what-this-fork-changes).

> **Does not work on current Claude Desktop for Windows.** Checked on the Windows package `Claude_19.28495.1.0`:
> that version no longer reads `REACT_PROFILE` and no longer loads an extension from the React DevTools slot, so
> the extension is never loaded and no theme shows. The only extensions it loads are ones from its own allowlist,
> verified against the Chrome Web Store, for its built-in browser. Nothing in this mod can change that;
> `/themes-doctor` reports the same. On such a version, press **Remove extension** in `/themes` to take the files and
> the `REACT_PROFILE` variable off the computer again.

> **What does work there: `ascii-wallpapers`.** This repository holds a second plugin,
> [plugins/ascii-wallpapers](plugins/ascii-wallpapers), which draws all twelve live wallpapers through the app's own
> looks, with no extension, no `REACT_PROFILE` and no restart, and picks them from a strip with `/themes`. Install
> it with `/plugin install ascii-wallpapers --marketplace Iroxle/claude-desktop-themes`, after uninstalling
> `themes-for-claude`. It holds the live wallpapers, not the five color themes or the make-theme skill.

> **Also here: `activity-grid`**, [plugins/activity-grid](plugins/activity-grid): a year of your Claude Code use as
> a grid of days, like a contribution graph, shown above the prompt in a new chat and with `/activity`.

## Live ASCII wallpapers

An animated scene, drawn in characters, moves behind the chat. You can set its motion (smooth or cell by cell), its
speed, its cell size and a backdrop behind the chat that keeps the text easy to read.

| | | |
|:-:|:-:|:-:|
| <img src="docs/moonlit.gif" alt="Moonlit"><br>**Moonlit** | <img src="docs/clawd.gif" alt="Clawd"><br>**Clawd** | <img src="docs/cloud-drift.gif" alt="Cloud Drift"><br>**Cloud Drift** |
| <img src="docs/honu-lagoon.gif" alt="Honu Lagoon"><br>**Honu Lagoon** | <img src="docs/koi-pond.gif" alt="Koi Pond"><br>**Koi Pond** | <img src="docs/jellyfish.gif" alt="Jellyfish"><br>**Jellyfish** |
| <img src="docs/lantern-night.gif" alt="Lantern Night"><br>**Lantern Night** | <img src="docs/fireflies.gif" alt="Fireflies"><br>**Fireflies** | <img src="docs/neon-rain.gif" alt="Neon Rain"><br>**Neon Rain** |
| <img src="docs/sakura-dusk.gif" alt="Sakura Dusk"><br>**Sakura Dusk** | <img src="docs/snow-cabin.gif" alt="Snow Cabin"><br>**Snow Cabin** | <img src="docs/star-voyage.gif" alt="Star Voyage"><br>**Star Voyage** |

## Color themes

Each theme changes colors, fonts, corner shapes and shadows. Some react to tool calls: a glow while a tool runs, a
shake on an error.

| | | | | |
|:-:|:-:|:-:|:-:|:-:|
| <img src="docs/sunset-cloud.svg" width="160" alt="Sunset Cloud"><br>**Sunset Cloud** | <img src="docs/sakura.svg" width="160" alt="Sakura"><br>**Sakura** | <img src="docs/terminal.svg" width="160" alt="Terminal"><br>**Terminal** | <img src="docs/night-sea.svg" width="160" alt="Night Sea"><br>**Night Sea** | <img src="docs/old-paper.svg" width="160" alt="Old Paper"><br>**Old Paper** |

## Make your own

Ask Claude to "make me a theme", with a text idea, a picture, or both. The `make-theme` skill asks which kind you
want, drafts it as an Artifact for you to approve, and then builds it.

[![Claude making a new theme with the make-theme skill](https://github.com/user-attachments/assets/668ee6a8-9e08-4b3f-a2a5-7bc93b44cedc)](https://github.com/user-attachments/assets/668ee6a8-9e08-4b3f-a2a5-7bc93b44cedc)

## Before you install

The mod works in the Claude Desktop app's Code tab.

> **Unofficial.** This mod is built on the mods, extensions and other parts that Claude Desktop already has. It is
> not a supported theming feature, so a future update of Claude Desktop can break it.
>
> **Windows and macOS.** Linux is not done yet. Help from the community is welcome: issues and pull requests for it.

This is a community mod. It is not made or endorsed by Anthropic. Claude, Claude Desktop, Claude Code and Clawd
belong to Anthropic.

## Install

If the original plugin is installed, uninstall it first (see [Uninstall](#uninstall)): both answer `/themes`.

In Claude Desktop: open **Settings → Plugins**, press **Add → Add marketplace**, enter
`https://github.com/Iroxle/claude-desktop-themes.git`, then install **themes-for-claude** from it.

Or, at the prompt of a Claude Code terminal session:

```
/plugin install themes-for-claude --marketplace Iroxle/claude-desktop-themes
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```bash
claude plugin install themes-for-claude --marketplace Iroxle/claude-desktop-themes
```

While this repository is private, the computer has to be signed in to GitHub for git (for example with
`gh auth login`), or the marketplace cannot be fetched.

## First use

1. If `/themes` does not show in the command list (often only `/make-theme` shows just after the install), type
   `/reload-plugins` and then `/reload-skills`.
2. In a Claude Code session in Claude Desktop, type `/themes`. The theme strip opens above the prompt.
   `/themes` works only inside a session. On the start page of **+ New**, typing `/themes` only starts a new
   session; type `/themes` again in that session to open the strip.
3. The first time, the strip shows only an **Install extension** button. Press it. It copies the extension that
   paints the themes into Claude Desktop's `extensions` folder and sets `REACT_PROFILE=1`, which makes Claude Desktop
   load it:
   - Windows: the folder is `%APPDATA%\Claude\extensions`, or `%LOCALAPPDATA%\Claude-Data\<id>\extensions` on
     newer installs. The variable is set for your Windows account.
   - macOS: the folder is `~/Library/Application Support/Claude/extensions`. The variable is set with
     `launchctl setenv`, and a LaunchAgent (`~/Library/LaunchAgents/com.github.0toshigami.themes-for-claude.plist`)
     sets it again at each login.
4. Quit Claude Desktop fully (Windows: also from the system tray; macOS: Cmd+Q) and open it again.
5. Type `/themes` again and press a theme's name to put it on. Press **Claude** to go back to Claude's own colors.

## No theme showing?

Type `/themes-doctor`. It changes nothing and lists what it finds on this computer: each folder Claude Desktop may
keep its data in, whether the extension is in it, which theme was written there, whether `REACT_PROFILE=1` is set
for your account and reached this session, and where Claude is running from. Its last line says what to do.

## What this fork changes

- **Every data folder on Windows.** Claude Desktop keeps its data in `%APPDATA%\Claude`, in
  `%LOCALAPPDATA%\Claude-Data\<id>`, or, for a Store or MSIX install, under
  `%LOCALAPPDATA%\Packages\<package>\LocalCache`. The original picked one of the first two and could pick a folder
  Claude Desktop does not read, which leaves `/themes` looking ready while nothing is painted. The fork installs the
  extension into every folder Claude Desktop has used, writes the chosen theme to each, and removes it from each.
- **A folder that comes later.** If an update moves Claude Desktop's data, `/themes` copies the extension into the
  new folder.
- **`/themes-doctor`**, above.
- **Tests that run on any system**, with the Windows ones no longer needing Windows.

Not changed: how the themes are painted. The extension still sits in the React DevTools slot, which Claude Desktop
loads when `REACT_PROFILE=1`. If a version of Claude Desktop stops loading that slot, no theme shows, and
`/themes-doctor` says so.

## Your own themes

- **Simple themes** go into `%USERPROFILE%\.claude\themes-for-claude\` (macOS: `~/.claude/themes-for-claude/`) as
  `<id>.json`, with an optional `<id>.css`.
  They show in the strip's "Yours" tab, and an update of the mod does not remove them.
- **Live wallpapers** go into the same folder: `<id>.json` with `"wallpaper": "<id>"`, and the scene as `<id>.js`.
  Pick it in `/themes` and it shows at once, with no restart.

## Uninstall

Uninstalling the plugin removes only its commands. The extension in Claude Desktop's `extensions` folder stays, so
remove it first:

1. Type `/themes` and press **Remove extension** at the bottom of the strip, then **Remove**. It takes the mod's files and entries out of
   `fmkadmapgofadopljbjfkapdkoienihi` in the `extensions` folder of each of Claude Desktop's data folders. If no other mod uses that folder, it
   also removes the folder and the `REACT_PROFILE` variable (on macOS, the LaunchAgent too). If another mod uses the
   folder, it keeps both.
2. Restart Claude Desktop.
3. Uninstall the plugin: in **Settings → Plugins**, or with `claude plugin uninstall themes-for-claude`.
4. Optional: remove the marketplace too, which deletes its copy in `%USERPROFILE%\.claude\plugins\marketplaces`. Use
   **Settings → Plugins → Add → Manage marketplaces**, or `claude plugin marketplace remove iroxle-desktop-themes`
   (`claude-desktop-themes` for the original's).

Your own themes in `%USERPROFILE%\.claude\themes-for-claude\` (macOS: `~/.claude/themes-for-claude/`) stay. Delete
that folder if you do not want them.

If you uninstalled the plugin first, remove the extension by hand in PowerShell. The folder can hold other mods
too, so this deletes the folder and the variable only when the folder holds this mod alone:

```powershell
$app = (Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\Local State" -ErrorAction SilentlyContinue | Select-Object -First 1).DirectoryName
if (-not $app) { $app = "$env:APPDATA\Claude" }
$d = "$app\extensions\fmkadmapgofadopljbjfkapdkoienihi"
if (((Get-Content "$d\manifest.json" -Raw | ConvertFrom-Json).content_scripts.js -join ',') -eq 'theme.js') {
  Remove-Item -Recurse $d; [Environment]::SetEnvironmentVariable('REACT_PROFILE', $null, 'User')
} else { "Another mod shares $d. Delete only theme.js, theme.json and event.json, and their manifest entries." }
```

On macOS, in Terminal:

```bash
d="$HOME/Library/Application Support/Claude/extensions/fmkadmapgofadopljbjfkapdkoienihi"
js() { plutil -extract "$1" raw -o - "$d/manifest.json" 2>/dev/null; }
if [ "$(js content_scripts)/$(js content_scripts.0.js)/$(js content_scripts.0.js.0)" = "1/1/theme.js" ]; then
  rm -rf "$d"; launchctl unsetenv REACT_PROFILE
  rm -f ~/Library/LaunchAgents/com.github.0toshigami.themes-for-claude.plist
else echo "Another mod shares $d. Delete only theme.js, theme.json and event.json, and their manifest entries."; fi
```

## Safety

A theme's stylesheet goes on your logged-in Claude page, so the extension refuses any stylesheet that loads something
from outside it: no `@import`, and no `url()` except `data:`. A theme's `.json` and `.css` are data only.

A live wallpaper's scene (`<id>.js`) is code, and it runs on your logged-in Claude page. Keep only scene files that
you made or that you trust, the same as any other code you run.

## Thanks

Thanks to [@handsher_NGU](https://x.com/handsher_NGU/status/2115618341675319417/video/1), whose post gave the idea
for this mod.

## License

MIT. Copyright (c) 2026 0toshigami; the fork's changes are under the same license.
