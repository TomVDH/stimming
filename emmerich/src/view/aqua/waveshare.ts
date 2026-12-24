// The Aqua swell share by water depth, for the sea shader and the CPU.
// Swell grows from the shallows to open water and never runs onto land.
// Depths in metres: no swell at the first, full swell at the second.
export const SWELL_DEPTH = [1.5, 12];

// The share at a depth, as smoothstep(SWELL_DEPTH) in the shader.
export function waveShare(depth: number) {
  const t = Math.min(1, Math.max(0, (depth - SWELL_DEPTH[0]) / (SWELL_DEPTH[1] - SWELL_DEPTH[0])));
  return t * t * (3 - 2 * t);
}
