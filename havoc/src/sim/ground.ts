// Ground state atlas on the FINE grid: two RGBA8 layers of damage marks.
import { FINE } from './grid.ts';
import type { Hasher } from './hash.ts';

export interface Ground {
  a: Uint8Array;
  b: Uint8Array;
  dirty: boolean;
  version: number;
}

export type GroundMode = 'max' | 'set' | 'add';

// Layer a: scorch, wet, flatten, stripped. Layer b: coat, coat colour, blight, ash.
export const GC = { SCORCH: 0, WET: 1, FLATTEN: 2, STRIPPED: 3, COAT: 4, COATCOL: 5, BLIGHT: 6, ASH: 7 };
const NAMES = ['scorch', 'wet', 'flatten', 'stripped', 'coat', 'coatCol', 'blight', 'ash'];
const N = FINE.n;

export function createGround(): Ground {
  // version counts stamps, so each view can tell when to look again.
  return { a: new Uint8Array(N * N * 4), b: new Uint8Array(N * N * 4), dirty: false, version: 0 };
}

const layer = (g: Ground, ch: number): [Uint8Array, number] => (ch < 4 ? [g.a, ch] : [g.b, ch - 4]);

// soft is the share of the radius over which the value fades to zero.
export function stamp(g: Ground, ch: number, x: number, z: number, r: number, v: number, mode: GroundMode = 'max', soft = 0) {
  const [arr, c] = layer(g, ch);
  const x0 = FINE.toIx(x - r), x1 = FINE.toIx(x + r), z0 = FINE.toIz(z - r), z1 = FINE.toIz(z + r);
  for (let iz = z0; iz <= z1; iz++) {
    for (let ix = x0; ix <= x1; ix++) {
      const dx = FINE.cx(ix) - x, dz = FINE.cz(iz) - z;
      const d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      const k = soft > 0 ? Math.min(1, (r - Math.sqrt(d2)) / (soft * r)) : 1;
      const val = Math.round(v * k);
      const i = (iz * N + ix) * 4 + c;
      if (mode === 'set') arr[i] = val;
      else if (mode === 'add') arr[i] = Math.min(255, arr[i] + val);
      else arr[i] = Math.max(arr[i], val);
    }
  }
  g.dirty = true;
  g.version++;
}

export function read(g: Ground, ch: number, x: number, z: number) {
  const [arr, c] = layer(g, ch);
  return arr[(FINE.toIz(z) * N + FINE.toIx(x)) * 4 + c];
}

export function fractions(g: Ground) {
  const out: Record<string, number> = {};
  NAMES.forEach((name, ch) => {
    const [arr, c] = layer(g, ch);
    let n = 0;
    for (let i = c; i < arr.length; i += 4) if (arr[i]) n++;
    out[name] = +(n / (N * N)).toFixed(6);
  });
  return out;
}

export function hashGround(g: Ground, h: Hasher) {
  h.array(g.a);
  h.array(g.b);
}
