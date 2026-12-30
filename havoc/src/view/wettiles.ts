// Wet tiles: the part of the water grid that holds water, as an index list.
// Pure: no three.js, so Node tests run it.

// Grid cells along one tile side.
const SIDE = 8;

// n: vertices per side. full: the whole grid's index, six entries per cell, row by row.
// dry: the depth at which water starts to show.
export function createWetTiles(n: number, full: ArrayLike<number>, dry: number) {
  const cells = n - 1, across = Math.ceil(cells / SIDE);
  const wet = new Uint8Array(across * across);
  // A texture read blends neighbour texels, so a tile looks one vertex past its edge.
  function holdsWater(data: Float32Array, tx: number, tz: number) {
    const x0 = Math.max(0, tx * SIDE - 1), x1 = Math.min(n - 1, (tx + 1) * SIDE + 1);
    const z0 = Math.max(0, tz * SIDE - 1), z1 = Math.min(n - 1, (tz + 1) * SIDE + 1);
    for (let z = z0; z <= z1; z++) for (let i = (z * n + x0) * 4 + 1, e = (z * n + x1) * 4 + 1; i <= e; i += 4) if (data[i] > dry) return 1;
    return 0;
  }
  return {
    across, wet,
    // Reads the depths of rows z0 to z1; true when a tile turned wet or dry.
    // data holds four values per vertex; the second is the depth.
    update(data: Float32Array, z0: number, z1: number) {
      const a = Math.max(0, Math.floor((z0 - 1) / SIDE) - 1), b = Math.min(across - 1, Math.ceil((z1 + 1) / SIDE));
      let changed = false;
      for (let tz = a; tz <= b; tz++) for (let tx = 0; tx < across; tx++) {
        const k = tz * across + tx, now = holdsWater(data, tx, tz);
        if (now !== wet[k]) { wet[k] = now; changed = true; }
      }
      return changed;
    },
    // Copies the wet tiles' triangles to the front of out; returns the entry count.
    write(out: { [i: number]: number }) {
      let at = 0;
      for (let z = 0; z < cells; z++) {
        const row = Math.floor(z / SIDE) * across;
        for (let tx = 0; tx < across; tx++) {
          if (!wet[row + tx]) continue;
          const from = (z * cells + tx * SIDE) * 6, to = (z * cells + Math.min(cells, (tx + 1) * SIDE)) * 6;
          for (let i = from; i < to; i++) out[at++] = full[i];
        }
      }
      return at;
    },
  };
}
