// The live wallpapers, as hooks/themes.ts of the original lists them: id, name, tagline, [page, text, accent],
// the sky behind the scene as CSS, and how strong the two bands of light over it are. `custom` marks the one
// scene that is drawn by its own script, not baked from the original's code.
const live = (id, name, tagline, colors, sky, bands = 0, more = {}) => ({ id, name, tagline, colors, sky, bands, ...more })

const mix = (a, b, k) => '#' + [1, 3, 5].map(i => {
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16)
  return Math.round(x + (y - x) * k).toString(16).padStart(2, '0')
}).join('')
// The color of the app's surfaces under this wallpaper, the bar that holds the prompt box among them. The app
// paints that bar over the scene, so the scene ends in this same color and the two read as one foot.
export const dockOf = t => (t.light ? mix(t.colors[0], '#ffffff', 0.35) : mix(t.colors[0], t.colors[1], 0.03))

export const THEMES = [
  live('clawd', 'Clawd', 'A turning orange spark, drifting embers, Clawd on patrol',
    ['#1f1714', '#f2e6df', '#d97757'], 'radial-gradient(90% 80% at 70% 30%, #3a2219, #1f1714 55%, #150f0d)', 0.04, { custom: true }),
  live('moonlit', 'Moonlit', 'A crescent moon, drifting clouds, twinkling stars',
    ['#0d1530', '#dbe2f5', '#d9c98f'], 'radial-gradient(120% 90% at 75% 10%, #1a2a5e, #0d1530 60%, #090f24)'),
  live('cloud-drift', 'Cloud Drift', 'White clouds over a bright sky, birds gliding by',
    ['#d8ecfa', '#1d3447', '#2f78bd'], 'linear-gradient(#4fa3e8, #86c3f0 55%, #b6dbf6)', 0.22, { light: true }),
  live('honu-lagoon', 'Honu Lagoon', 'A sea turtle swimming across a lagoon, light rays and bubbles',
    ['#0f3a44', '#e3f6f2', '#5fd0b8'], 'linear-gradient(#35a6f0, #1d7ad8 45%, #1650b2)', 0.14),
  live('koi-pond', 'Koi Pond', 'Koi circling a pond between lily pads, rings on the water',
    ['#11332d', '#e4f2ea', '#ef8a4a'], 'linear-gradient(175deg, #4aa08c, #2f8070 50%, #1f6156)', 0.12),
  live('jellyfish', 'Jellyfish', 'Jellyfish rising through deep water, bells pulsing',
    ['#0a1830', '#dfe7fb', '#a58cf0'], 'linear-gradient(#174784, #0c2b58 50%, #071a3a)', 0.07),
  live('lantern-night', 'Lantern Night', 'Paper lanterns drifting down a river at night',
    ['#0b1424', '#efe6d2', '#f2a541'], 'linear-gradient(#070c1c, #24305e 29%, #0e1a30 30%, #08111f 60%, #050a14)'),
  live('fireflies', 'Fireflies', 'Fireflies wandering and blinking over tall grass',
    ['#0b130e', '#e3eedc', '#d8e86a'], 'radial-gradient(120% 80% at 50% 110%, #1b3522, #0c1710 60%, #070c09)', 0.03),
  live('neon-rain', 'Neon Rain', 'Rain over a city at night, neon signs buzzing, umbrellas passing by',
    ['#0c1020', '#e3e8f6', '#ff5fa2'], 'linear-gradient(#05070f, #0b1024 40%, #1e1838 75%, #34203f)'),
  live('sakura-dusk', 'Sakura Dusk', 'Cherry branches at the corners, petals drifting through a violet evening',
    ['#231a2e', '#f6e9f0', '#f29bb8'], 'linear-gradient(#17112b, #2a1c44 40%, #523058 72%, #8c4a5e)'),
  live('snow-cabin', 'Snow Cabin', 'A log cabin under snowy peaks, a warm window, smoke curling into falling snow',
    ['#0e1628', '#e6edf8', '#ffb85c'], 'linear-gradient(#060b18, #101c38 55%, #1c2a4a)'),
  live('star-voyage', 'Star Voyage', 'A little rocket passing a ringed planet, shooting stars overhead',
    ['#0d0a1f', '#e6ecff', '#ff6fb5'], 'radial-gradient(110% 90% at 85% 20%, #2a1a52, #120d2e 50%, #08061a)'),
]
