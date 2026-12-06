// Pavement runs: walking lines beside the roads, off roads and out of buildings.
import type { Site } from './site.ts';
import type { Surface } from './surface.ts';

// The crossing crowd owns the pavement this near the centre, in metres.
export const KEEP_CLEAR = 40;
// The pavement line sits this far past the kerb.
const OFF = 1.6;
// Roads narrower than this have no pavement.
const MIN_W = 6;
const STEP = 2;
// Shorter runs are left out.
const MIN_RUN = 8;
// A larger gap between two kept samples breaks the run.
// A smaller one bridges an inner bend or a narrow alley.
const GAP = 4.5;
const CELL = 24;

// Building rings in a grid, for point tests.
export class Blocks {
  private cells = new Map<string, number[]>();
  private rings: Float32Array[] = [];
  constructor(site: Pick<Site, 'unit' | 'blds'>) {
    const u = site.unit;
    for (const b of site.blds) {
      const r = new Float32Array(b.length - 1);
      for (let i = 1; i < b.length; i++) r[i - 1] = b[i] * u;
      if (r.length < 6) continue;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < r.length; i += 2) {
        x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]);
        z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]);
      }
      const id = this.rings.push(r) - 1;
      for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) {
        for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) {
          const k = `${x},${z}`, list = this.cells.get(k);
          if (list) list.push(id); else this.cells.set(k, [id]);
        }
      }
    }
  }
  // True when the point lies inside a building.
  has(x: number, z: number) {
    const list = this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    if (!list) return false;
    for (const id of list) {
      const r = this.rings[id];
      let inside = false;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }
}

export interface Run {
  // Flat x, z pairs in metres.
  pts: Float32Array;
  // Distance along the run at each point.
  at: Float32Array;
  len: number;
  // The road's width in metres; wider roads get busier pavements.
  w: number;
}

export function findPavements(site: Site, surface: Surface): Run[] {
  const u = site.unit, R = site.r, blocks = new Blocks(site), out: Run[] = [];
  const ok = (x: number, z: number) =>
    Math.abs(x) < R && Math.abs(z) < R && Math.hypot(x, z) >= KEEP_CLEAR && !surface.has(x, z) && !blocks.has(x, z);
  let cur: number[] = [];
  let w = 0;
  const close = () => {
    if (cur.length >= 4) {
      const at = new Float32Array(cur.length / 2);
      for (let i = 1; i < at.length; i++) at[i] = at[i - 1] + Math.hypot(cur[2 * i] - cur[2 * i - 2], cur[2 * i + 1] - cur[2 * i - 1]);
      const len = at[at.length - 1];
      if (len >= MIN_RUN) out.push({ pts: new Float32Array(cur), at, len, w });
    }
    cur = [];
  };
  for (const r of site.roads) {
    w = r[0] * u;
    if (w < MIN_W) continue;
    for (const side of [1, -1]) {
      for (let i = 1; i + 3 < r.length; i += 2) {
        const ax = r[i] * u, az = r[i + 1] * u, bx = r[i + 2] * u, bz = r[i + 3] * u;
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 1e-3) continue;
        const off = (w / 2 + OFF) * side, nx = -(bz - az) / L * off, nz = (bx - ax) / L * off;
        const n = Math.max(1, Math.round(L / STEP));
        for (let k = 0; k <= n; k++) {
          const x = ax + (bx - ax) * k / n + nx, z = az + (bz - az) * k / n + nz;
          if (!ok(x, z)) continue;
          const m = cur.length;
          if (m && Math.hypot(x - cur[m - 2], z - cur[m - 1]) > GAP) close();
          if (cur.length && Math.hypot(x - cur[cur.length - 2], z - cur[cur.length - 1]) < 0.5) continue;
          cur.push(x, z);
        }
      }
      close();
    }
  }
  return out;
}

// Street lamp spots: x, z, then the unit direction to the road.
// Lamps stand at the kerb, one about every LAMP_GAP metres on each side.
const LAMP_GAP = 22, LAMP_OFF = 0.6;
export function findLamps(site: Site, surface: Surface): Float32Array {
  const u = site.unit, R = site.r, blocks = new Blocks(site), out: number[] = [];
  for (const r of site.roads) {
    const w = r[0] * u;
    if (w < MIN_W) continue;
    for (const side of [1, -1]) {
      // Each side starts at a random place, so lamps do not line up across junctions.
      let run = Math.abs(Math.sin(r[1] * 12.9898 + side) * 43758.5453) % 1 * LAMP_GAP;
      for (let i = 1; i + 3 < r.length; i += 2) {
        const ax = r[i] * u, az = r[i + 1] * u, bx = r[i + 2] * u, bz = r[i + 3] * u;
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 1e-3) continue;
        const nx = -(bz - az) / L * side, nz = (bx - ax) / L * side, off = w / 2 + LAMP_OFF;
        for (; run < L; run += LAMP_GAP) {
          const x = ax + (bx - ax) * run / L + nx * off, z = az + (bz - az) * run / L + nz * off;
          if (Math.abs(x) < R && Math.abs(z) < R && !surface.has(x, z) && !blocks.has(x, z)) out.push(x, z, -nx, -nz);
        }
        run -= L;
      }
    }
  }
  return new Float32Array(out);
}
