// Grids over the 1,536 m slab. Index i = iz * n + ix; values sit at cell centres.

export const HALF = 768;

export function makeGridSpec(n, cell) {
  const clampI = (i) => (i < 0 ? 0 : i > n - 1 ? n - 1 : i);
  return {
    n,
    cell,
    toIx: (x) => clampI(Math.floor((x + HALF) / cell)),
    toIz: (z) => clampI(Math.floor((z + HALF) / cell)),
    cx: (ix) => -HALF + (ix + 0.5) * cell,
    cz: (iz) => -HALF + (iz + 0.5) * cell,
    idx: (ix, iz) => iz * n + ix,
  };
}

export const FINE = makeGridSpec(768, 2);
export const FLUID = makeGridSpec(384, 4);
export const COARSE = makeGridSpec(96, 16);

export function bilinear(spec, arr, x, z) {
  const { n, cell } = spec;
  const fx = Math.min(Math.max((x + HALF) / cell - 0.5, 0), n - 1);
  const fz = Math.min(Math.max((z + HALF) / cell - 0.5, 0), n - 1);
  const ix = Math.min(Math.floor(fx), n - 2);
  const iz = Math.min(Math.floor(fz), n - 2);
  const tx = fx - ix, tz = fz - iz;
  const i = iz * n + ix;
  const a = arr[i] + (arr[i + 1] - arr[i]) * tx;
  const b = arr[i + n] + (arr[i + n + 1] - arr[i + n]) * tx;
  return a + (b - a) * tz;
}

export function gradient(spec, arr, x, z, out) {
  const h = spec.cell;
  out[0] = (bilinear(spec, arr, x + h, z) - bilinear(spec, arr, x - h, z)) / (2 * h);
  out[1] = (bilinear(spec, arr, x, z + h) - bilinear(spec, arr, x, z - h)) / (2 * h);
  return out;
}

const OPS = {
  max: (a, v) => (a > v ? a : v),
  min: (a, v) => (a < v ? a : v),
  add: (a, v) => a + v,
  set: (_a, v) => v,
};

// Returns the dirty rect in cells, or null when nothing changed.
export function stampDisc(spec, arr, x, z, r, value, mode) {
  const op = OPS[mode];
  if (!op) throw new Error(`unknown stamp mode ${mode}`);
  const { n, cell } = spec;
  const x0 = Math.max(0, Math.floor((x - r + HALF) / cell));
  const x1 = Math.min(n - 1, Math.floor((x + r + HALF) / cell));
  const z0 = Math.max(0, Math.floor((z - r + HALF) / cell));
  const z1 = Math.min(n - 1, Math.floor((z + r + HALF) / cell));
  let touched = false;
  for (let iz = z0; iz <= z1; iz++) {
    const dz = spec.cz(iz) - z;
    for (let ix = x0; ix <= x1; ix++) {
      const dx = spec.cx(ix) - x;
      if (dx * dx + dz * dz > r * r) continue;
      const i = iz * n + ix;
      arr[i] = op(arr[i], value);
      touched = true;
    }
  }
  return touched ? { x0, z0, x1, z1 } : null;
}
