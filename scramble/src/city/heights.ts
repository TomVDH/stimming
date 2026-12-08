// Building heights, shared by the city mesh and the sign placer.

// A small seeded random, so a building keeps its height and colour.
export const rand = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Building i's height in metres: its tag, else a guess between hMin and hMax.
export const heightOf = (b: number[], i: number, unit: number, hMin: number, hMax: number) =>
  b[0] ? b[0] * unit : hMin + (hMax - hMin) * rand(i) ** 1.6;
