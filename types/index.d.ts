// What the picker holds for the session: the wallpaper worn ('off' for none), how strongly the page color lies
// over its scene, whether the strip above the prompt is open, and whether the conversation's rows are dressed to
// the wallpaper.
export type WallpaperState = { current: string; veil: number; isStripOpen: boolean; isDressed: boolean; isSeeThrough: boolean; isReactive: boolean }

declare module 'claude-code' {
  interface PluginState {
    'ascii-wallpapers': { current: string; veil: number; isStripOpen: boolean; isDressed: boolean; isSeeThrough: boolean; isReactive: boolean }
  }
}
