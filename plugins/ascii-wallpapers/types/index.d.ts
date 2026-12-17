// What the picker holds for the session: the wallpaper worn ('off' for none), how strongly the page color lies
// over its scene, whether the strip above the prompt is open, and whether the app's own surfaces are asked to
// be clear.
export type WallpaperState = { current: string; veil: number; isStripOpen: boolean; panels: 'solid' | 'clear' }

declare module 'claude-code' {
  interface PluginState {
    'ascii-wallpapers': { current: string; veil: number; isStripOpen: boolean; panels: 'solid' | 'clear' }
  }
}
