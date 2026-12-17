// Whether the grid shows: 'auto' in a chat until its next prompt is sent, then as the person opened or closed it.
export type ActivityShown = 'auto' | 'open' | 'closed'

declare module 'claude-code' {
  interface PluginState {
    'activity-grid': { shown: 'auto' | 'open' | 'closed' }
  }
}
