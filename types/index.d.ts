// What the picker holds for the session: the wallpaper worn ('off' for none), how strongly the page color lies
// over its scene, and whether the strip above the prompt is open.
export type WallpaperState = { current: string; veil: number; isStripOpen: boolean }

declare module 'claude-code' {
  interface PluginState {
    'ascii-wallpapers': { current: string; veil: number; isStripOpen: boolean }
  }
}
