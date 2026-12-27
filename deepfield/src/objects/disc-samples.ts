// Still blue noise for the Milky Way's ray starts.
// Rank the emptiest pixel next.
// Wrap the Gaussian footprint so opposite edges share neighbours.
export const TILE = 64;

export function discSamples() {
  const n = TILE * TILE, mask = TILE - 1;
  const ranks = new Uint8Array(n), crowd = new Float32Array(n);
  const kernel = [];
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    kernel.push({ x, y, weight: Math.exp(-(x * x + y * y) / 4.5) });
  }
  // Break ties in the sparse first ranks without a preferred direction.
  let seed = 627;
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    crowd[i] = seed / 2 ** 32 * 0.001;
  }
  for (let rank = 0; rank < n; rank++) {
    let best = 0;
    for (let i = 1; i < n; i++) if (crowd[i] < crowd[best]) best = i;
    ranks[best] = Math.floor(256 * rank / n);
    crowd[best] = Infinity;
    const row = Math.floor(best / TILE);
    for (const { x, y, weight } of kernel) {
      crowd[((row + y) & mask) * TILE + ((best + x) & mask)] += weight;
    }
  }
  return ranks;
}
