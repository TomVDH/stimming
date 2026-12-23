/* ---------- look knobs ---------- */
// Every tunable look value; the Dev sheet (?dev) edits them live.
// Each row: key, label, default, min, max, step.
export const FX_ROWS: [string, [string, string, number, number, number, number][]][] = [
  ['Bloom', [
    ['bloom', 'Strength', 0.9, 0, 3, 0.01], ['bloomRadius', 'Radius', 0.5, 0, 1, 0.01],
    ['bloomThreshold', 'Threshold', 0.9, 0, 4, 0.01], ['bloomScale', 'Resolution', 1, 0.25, 1, 0.05],
    ['orbs', 'Orbs', 1, 0, 3, 0.01],
  ]],
  ['Flare streak', [
    ['flare', 'Streak', 1, 0, 3, 0.01], ['flareLength', 'Length', 0.35, 0.02, 1.5, 0.01],
    ['flareThin', 'Thinness', 160, 20, 600, 1], ['flareWarmth', 'Warmth', 0.2, -1, 1, 0.01],
    ['streakFade', 'Fade (s)', 0.12, 0.02, 1, 0.005], ['streakTail', 'Tail share', 0.15, 0, 1, 0.01],
    ['streakTailFade', 'Tail fade (s)', 0.6, 0.05, 4, 0.01],
  ]],
  ['Flare ghosts', [
    ['ghosts', 'Ghosts', 1, 0, 3, 0.01], ['ghostSpread', 'Spread', 1, 0.3, 2, 0.01],
    ['ghostFade', 'Fade (s)', 0.25, 0.02, 2, 0.005],
  ]],
  ['Clouds', [
    ['cloudCover', 'Cloudy cover', 0.52, 0.3, 0.8, 0.005], ['cloudBase', 'Base (m)', 260, 120, 600, 5],
    ['cloudDepth', 'Depth (m)', 300, 50, 600, 5], ['cloudGlow', 'Glow', 0.38, 0, 1.5, 0.01],
  ]],
  ['Night', [
    ['ambient', 'Ambient', 1, 0, 3, 0.01], ['haze', 'Haze', 0.45, 0, 2, 0.01],
    ['bolt', 'Lightning', 1, 0, 4, 0.01], ['boltRate', 'Lightning rate', 1, 0, 4, 0.01],
  ]],
  ['Grade', [
    ['vignette', 'Vignette', 0.5, 0, 1, 0.01], ['grain', 'Grain', 0.03, 0, 0.12, 0.001], ['lift', 'Lift', 1, 0, 4, 0.01],
  ]],
];
