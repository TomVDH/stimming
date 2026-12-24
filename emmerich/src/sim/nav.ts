// Walking grid on FLUID cells, octile A*, string pulling, and A* on the road graph.
import { FLUID, HALF } from './grid.ts';
import { slopeDeg } from './terrain.ts';
import { obbOverlap } from './layout.ts';
import { fsin, fcos } from './fmath.ts';
import type { RoadNode } from './layout.ts';
import type { World } from './world.ts';
import type { Structures } from './structures.ts';
import type { Samples } from './grid.ts';

export interface Nav {
  blocked: Uint8Array;
  nodes: RoadNode[];
  // Neighbours of each node: node id and road length.
  adj: [number, number][][];
}

const N = FLUID.n;
const CELL = FLUID.cell;
const SQRT2 = Math.SQRT2;

export function buildNav(world: Pick<World, 'fluid' | 'terrain' | 'layout'> & { structures?: Structures }): Nav {
  const { fluid, terrain, layout } = world;
  const blocked = new Uint8Array(N * N);
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const i = iz * N + ix;
      const x = FLUID.cx(ix), z = FLUID.cz(iz);
      if (fluid.d[i] > 0.3 || slopeDeg(terrain, x, z) > 30) blocked[i] = 1;
    }
  }
  // Every cell a footprint touches is blocked; the door cell then opens.
  for (const b of layout.buildings) {
    const r = Math.max(b.w, b.d);
    for (let iz = FLUID.toIz(b.z - r); iz <= FLUID.toIz(b.z + r); iz++) {
      for (let ix = FLUID.toIx(b.x - r); ix <= FLUID.toIx(b.x + r); ix++) {
        if (obbOverlap(b, { x: FLUID.cx(ix), z: FLUID.cz(iz), w: CELL, d: CELL, yaw: 0 }, 0)) blocked[iz * N + ix] = 1;
      }
    }
  }
  // Each door opens its own cell and the cell just outside it.
  layout.buildings.forEach((b, i) => {
    const s = fsin(b.yaw), c = fcos(b.yaw);
    const doors = world.structures?.doors[i] ?? [{ x: b.x + s * (b.d / 2 + 0.8), z: b.z + c * (b.d / 2 + 0.8) }];
    for (const d of doors) {
      for (const k of [0, 1.7]) {
        const cell = cellOf(d.x + s * k, d.z + c * k);
        if (cell >= 0 && fluid.d[cell] <= 0.3) blocked[cell] = 0;
      }
    }
  });
  // Bridge decks carry walkers over water.
  for (const span of layout.bridges) {
    const len = Math.sqrt((span.b.x - span.a.x) * (span.b.x - span.a.x) + (span.b.z - span.a.z) * (span.b.z - span.a.z));
    for (let s = -4; s <= len + 4; s += 1) {
      const u = len > 0 ? s / len : 0;
      const c0 = cellOf(span.a.x + (span.b.x - span.a.x) * u, span.a.z + (span.b.z - span.a.z) * u);
      if (c0 >= 0) blocked[c0] = 0;
    }
  }
  const { nodes, edges } = layout.roadGraph;
  const adj: [number, number][][] = nodes.map(() => []);
  for (const e of edges) { adj[e.a].push([e.b, e.len]); adj[e.b].push([e.a, e.len]); }
  return { blocked, nodes, adj };
}

const cellOf = (x: number, z: number) => {
  if (Math.abs(x) >= HALF || Math.abs(z) >= HALF) return -1;
  return FLUID.toIz(z) * N + FLUID.toIx(x);
};

export function walkable(nav: Nav, x: number, z: number) {
  const c = cellOf(x, z);
  return c >= 0 && nav.blocked[c] === 0;
}

// Binary min-heap of cell ids keyed by f.
function heap(f: Samples) {
  // Entries hold [key, id]; the key is fixed when pushed.
  const a: [number, number][] = [];
  const up = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } };
  const down = (i: number) => {
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < a.length && a[l][0] < a[m][0]) m = l;
      if (r < a.length && a[r][0] < a[m][0]) m = r;
      if (m === i) return;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  };
  return {
    get size() { return a.length; },
    push(v: number) { a.push([f[v], v]); up(a.length - 1); },
    pop() { const top = a[0], last = a[a.length - 1]; a.length--; if (a.length) { a[0] = last; down(0); } return top[1]; },
  };
}

// Walks every cell the segment touches (supercover DDA); true when all are free.
function lineClear(nav: Nav, x0: number, z0: number, x1: number, z1: number) {
  let ix = FLUID.toIx(x0), iz = FLUID.toIz(z0);
  const ex = FLUID.toIx(x1), ez = FLUID.toIz(z1);
  const dx = x1 - x0, dz = z1 - z0;
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const edge = (i: number, s: number) => -HALF + (i + (s > 0 ? 1 : 0)) * CELL;
  let tx = dx !== 0 ? (edge(ix, sx) - x0) / dx : Infinity, tz = dz !== 0 ? (edge(iz, sz) - z0) / dz : Infinity;
  const stepX = dx !== 0 ? CELL / Math.abs(dx) : Infinity, stepZ = dz !== 0 ? CELL / Math.abs(dz) : Infinity;
  for (let guard = 0; guard < 4 * N; guard++) {
    if (nav.blocked[iz * N + ix]) return false;
    if (ix === ex && iz === ez) return true;
    // A corner crossing visits both side cells, so no diagonal slips through.
    if (Math.abs(tx - tz) < 1e-9) {
      if (nav.blocked[iz * N + ix + sx] || nav.blocked[(iz + sz) * N + ix]) return false;
      ix += sx; iz += sz; tx += stepX; tz += stepZ;
    } else if (tx < tz) { ix += sx; tx += stepX; } else { iz += sz; tz += stepZ; }
    if (ix < 0 || iz < 0 || ix >= N || iz >= N) return false;
  }
  return false;
}

export function route(nav: Nav, ax: number, az: number, bx: number, bz: number): Float32Array | null {
  const start = cellOf(ax, az), goal = cellOf(bx, bz);
  if (start < 0 || goal < 0 || nav.blocked[start] || nav.blocked[goal]) return null;
  const g = new Float32Array(N * N).fill(Infinity), f = new Float32Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N);
  const gx = goal % N, gz = (goal / N) | 0;
  const h = (c: number) => { const dx = Math.abs(c % N - gx), dz = Math.abs(((c / N) | 0) - gz); return CELL * (Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz)); };
  const open = heap(f);
  g[start] = 0; f[start] = h(start); open.push(start);
  while (open.size) {
    const c = open.pop();
    if (c === goal) break;
    if (closed[c]) continue;
    closed[c] = 1;
    const cx = c % N, cz = (c / N) | 0;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const n = nz * N + nx;
        if (nav.blocked[n] || closed[n]) continue;
        // No corner cutting: both side cells must be free on a diagonal.
        if (dx && dz && (nav.blocked[cz * N + nx] || nav.blocked[nz * N + cx])) continue;
        const cost = g[c] + CELL * (dx && dz ? SQRT2 : 1);
        if (cost < g[n]) { g[n] = cost; f[n] = cost + h(n); from[n] = c; open.push(n); }
      }
    }
  }
  if (from[goal] < 0 && goal !== start) return null;
  const cells: number[] = [];
  for (let c = goal; c !== start; c = from[c]) cells.push(c);
  cells.reverse();
  const pts = [[ax, az], ...cells.slice(0, -1).map((c) => [FLUID.cx(c % N), FLUID.cz((c / N) | 0)]), [bx, bz]];
  // String pulling keeps only the corners a straight walk needs.
  const out = [pts[0]];
  let anchor = 0;
  while (anchor < pts.length - 1) {
    let next = anchor + 1;
    for (let k = pts.length - 1; k > anchor + 1; k--) {
      if (lineClear(nav, pts[anchor][0], pts[anchor][1], pts[k][0], pts[k][1])) { next = k; break; }
    }
    out.push(pts[next]);
    anchor = next;
  }
  return Float32Array.from(out.flat());
}

export function nearestNode(nav: Nav, x: number, z: number) {
  let best = 0, bd = Infinity;
  for (const n of nav.nodes) {
    const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (d < bd) { bd = d; best = n.id; }
  }
  return best;
}

export function roadRoute(nav: Nav, a: number, b: number, blockedEdges: Set<string> | null = null) {
  const n = nav.nodes.length;
  const g = new Float64Array(n).fill(Infinity), f = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1);
  const goal = nav.nodes[b];
  const h = (i: number) => Math.sqrt((nav.nodes[i].x - goal.x) * (nav.nodes[i].x - goal.x) + (nav.nodes[i].z - goal.z) * (nav.nodes[i].z - goal.z));
  const open = heap(f);
  g[a] = 0; f[a] = h(a); open.push(a);
  const closed = new Uint8Array(n);
  while (open.size) {
    const c = open.pop();
    if (c === b) break;
    if (closed[c]) continue;
    closed[c] = 1;
    for (const [m, len] of nav.adj[c]) {
      if (blockedEdges?.has(`${Math.min(c, m)}-${Math.max(c, m)}`)) continue;
      const cost = g[c] + len;
      if (cost < g[m]) { g[m] = cost; f[m] = cost + h(m); from[m] = c; open.push(m); }
    }
  }
  if (a !== b && from[b] < 0) return null;
  const ids = [b];
  while (ids[ids.length - 1] !== a) ids.push(from[ids[ids.length - 1]]);
  return ids.reverse();
}
