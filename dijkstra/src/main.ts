// Dijkstra: the toy's module, loaded by index.html.
// npm run check type-checks this file.
import { initPage, whenVisible, fitCanvas, onQuality, linFit, reduced, stage as mark, pageReady } from '../../shared/stim.js';
mark('libs');
import { intro as playIntro } from '../../shared/intro.js';
import { TRI_VS, program, linked, target, free, bind, to, tri, onContextLoss } from '../../shared/gl.js';
import type { Prog, Target as GLTarget } from '../../shared/gl.js';
import { OUTPUT } from '../../shared/output.js';
import { decodeGrab } from './grabbin.ts';

const stage = document.getElementById('stage')!;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

// The handlers bind once the GL exists.
interface Actions {
  algo: (v: string) => void;
  web: (v: string) => void;
  shuffle: () => void;
  remap: () => void;
  clear: () => void;
  reset: () => void;
  still: () => void;
  tree: (v: boolean) => void;
}
const act: Actions = { algo() {}, web() {}, shuffle() {}, remap() {}, clear() {}, reset() {}, still() {}, tree() {} };
// The flood runs slowly, so the eye can follow the search.
const speedK = 0.11;
let glow = 0.5, treeOn = true;
const KINDS = ['cells', 'streets', 'circuit', 'roots'];
// Seven searches; the top-left choice picks one and persists by hand.
// Districts floods from several sources; each claims the streets it reaches first.
const ALGOS = [
  { value: 'dijkstra', label: 'Dijkstra' }, { value: 'districts', label: 'Districts' }, { value: 'astar', label: 'A*' },
  { value: 'greedy', label: 'Greedy' }, { value: 'bfs', label: 'BFS' }, { value: 'dfs', label: 'DFS' }, { value: 'bidi', label: 'Two-way' },
];
const ALGO_KEY = 'stimming.dijkstra.algo';
let algo = 'dijkstra', kind = 'streets';
try { const a = localStorage.getItem(ALGO_KEY); if (a && ALGOS.some(o => o.value === a)) algo = a; } catch { /* Storage can be blocked. */ }
const ui = initPage({ id: 'dijkstra', bar: {
  choice: { label: 'Search', value: algo, options: ALGOS, onPick: v => act.algo(v) },
  actions: [
    { verb: 'shuffle', key: 'S', onPress: () => act.shuffle() },
    { verb: 'remap', key: 'M', onPress: () => act.remap() },
    { verb: 'clear', key: 'C', onPress: () => act.clear() },
  ],
  settings: [
    { type: 'choice', id: 'web', label: 'Map', value: 'streets', persist: true, options: [
      { value: 'streets', label: 'Streets' }, { value: 'cells', label: 'Cells' },
      { value: 'circuit', label: 'Circuit' }, { value: 'roots', label: 'Roots' },
    ], onPick: v => act.web(v) },
    { type: 'toggle', id: 'tree', label: 'Tree', value: true, persist: true, onToggle: v => act.tree(v) },
    { type: 'slider', id: 'glow', label: 'Glow', min: 0, max: 1.5, step: 0.01, value: 0.5, persist: true, onInput: v => { glow = v; act.still(); } },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['click', 'set the source'], ['hold', 'set the destination'], ['drag', 'jam the streets'], ['double-click', 'black out a spot']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Set the source'], ['hold', 'Set the destination'], ['drag', 'Move a pin'], ['drag', 'Jam the streets'],
    ['double-click', 'Black out a spot'], ['S', 'Shuffle the pins'], ['M', 'Build a new map'], ['C', 'Clear the streets'],
    ['T', 'Show and hide the tree'], ['space', 'Play the search again']],
} });
glow = ui.setting('glow')?.value ?? glow;
treeOn = ui.setting('tree')?.value ?? treeOn;
kind = ui.setting('web')?.value ?? kind;
if (!KINDS.includes(kind)) kind = 'streets';
// Clear has nothing to wipe until a wall exists.
const clearBtn = ui.action('clear');
if (clearBtn) clearBtn.disabled = true;
const COARSE = matchMedia('(pointer: coarse)');

playIntro({ ready: pageReady(9000) });
mark('build');
// The flood holds still until the intro leaves.
const introGone = new Promise<void>(r => {
  if (!document.querySelector('.intro')) return r();
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); r(); } });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(r, 12000);
});

/* ---------- random ---------- */
// Seeded random keeps the first web the same on every load.
type Rnd = () => number;
function mulberry(a: number): Rnd {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Value noise on a seeded lattice sets the cell size.
function noise2(rnd: Rnd) {
  const N = 64, v = new Float32Array(N * N).map(() => rnd());
  const at = (x: number, y: number) => v[((y & (N - 1)) * N) + (x & (N - 1))];
  return (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx;
    const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/* ---------- web: Poisson sites, Delaunay, Voronoi ---------- */
interface Areas {
  s: number;
  b: Float32Array[];
  w: Float32Array[][];
  g: Float32Array[][];
  r: { wide: number; p: Float32Array }[];
}
interface CityGrab {
  id?: string;
  name: string;
  half: number;
  q: number;
  bq: number;
  v: number[];
  e: number[];
  b: number[][];
  w: number[][][];
  g: number[][][];
  r: number[][];
}
interface RawWeb {
  X: number[];
  Y: number[];
  ea: number[];
  eb: number[];
  wmul?: number[];
  width?: number[];
  kind?: Float32Array;
  areas?: Areas;
}
type Heap = ReturnType<typeof mkHeap>;
interface Web {
  W: number; H: number; N: number; E: number;
  X: number[]; Y: number[]; ea: number[]; eb: number[];
  len: Float32Array; w: Float32Array; row: Int32Array; nb: Int32Array; ne: Int32Array;
  kind: Float32Array; unit: number; minM: number; areas: Areas;
  cut: Uint8Array; w0: Float32Array; jam: Uint8Array; jamStroke: Int32Array;
  own: Int8Array; flow: Float32Array; reached: number;
  dark: Float32Array; darkN: Uint8Array; hA: Heap; hB: Heap;
  pathList: number[] | null; lockAt: number; width: Float32Array;
  dist: Float32Array; par: Int32Array; tEnter: Float32Array;
  tent0: Float32Array; tImp: Float32Array; maxD: number;
  onPath?: Uint8Array; onNode?: Uint8Array;
}
// The web: node positions, edges, and fan faces for the heat map.
let web!: Web;
// Dart throwing with a cell size that varies by noise.
function sites(W: number, H: number, rnd: Rnd, rMin: number, rMax: number) {
  const n2 = noise2(rnd);
  const M = rMax * 1.4;
  const x0 = -M, y0 = -M, x1 = W + M, y1 = H + M;
  const cell = rMin / Math.SQRT2, gw = Math.ceil((x1 - x0) / cell) + 1, gh = Math.ceil((y1 - y0) / cell) + 1;
  const grid = new Int32Array(gw * gh).fill(-1);
  const px: number[] = [], py: number[] = [], pr: number[] = [];
  const reach = Math.ceil(rMax / cell);
  // Guard sites ring the margin box, so hull cells stay well shaped.
  const put = (x: number, y: number, r: number) => { const gx = Math.floor((x - x0) / cell), gy = Math.floor((y - y0) / cell); grid[gy * gw + gx] = px.length; px.push(x); py.push(y); pr.push(r); };
  const nx = Math.ceil((x1 - x0) / (rMax * 0.8)), ny = Math.ceil((y1 - y0) / (rMax * 0.8));
  for (let i = 0; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; put(x, y0, rMax); put(x + (x1 - x0) / nx / 2, y1, rMax); }
  for (let j = 0; j < ny; j++) { const y = y0 + ((y1 - y0) * (j + 0.5)) / ny; put(x0, y, rMax); put(x1, y, rMax); }
  let fails = 0;
  while (fails < 4000) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    const k = n2(x / 230 + 11, y / 230 + 7);
    const r = rMin + (rMax - rMin) * clamp((k - 0.2) / 0.6);
    const gx = Math.floor((x - x0) / cell), gy = Math.floor((y - y0) / cell);
    let ok = grid[gy * gw + gx] < 0;
    for (let dy = -reach; ok && dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const cx = gx + dx, cy = gy + dy;
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) continue;
      const j = grid[cy * gw + cx];
      if (j < 0) continue;
      const ex = px[j] - x, ey = py[j] - y, rr = (r + pr[j]) * 0.5;
      if (ex * ex + ey * ey < rr * rr) { ok = false; break; }
    }
    if (!ok) { fails++; continue; }
    fails = 0;
    grid[gy * gw + gx] = px.length;
    px.push(x); py.push(y); pr.push(r);
  }
  return { px, py, M };
}
// Bowyer-Watson: insert each site, re-fan the cavity it opens.
function delaunay(px: number[], py: number[]) {
  const n = px.length;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    minX = Math.min(minX, px[i]); maxX = Math.max(maxX, px[i]);
    minY = Math.min(minY, py[i]); maxY = Math.max(maxY, py[i]);
  }
  const d = Math.max(maxX - minX, maxY - minY) * 20, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  const X = [...px, mx - d, mx, mx + d], Y = [...py, my - d, my + d, my - d];
  const circ = (a: number, b: number, c: number) => {
    const ax = X[a], ay = Y[a], bx = X[b], by = Y[b], cx = X[c], cy = Y[c];
    const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D;
    return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2];
  };
  let tris = [[n, n + 1, n + 2, ...circ(n, n + 1, n + 2)]];
  for (let i = 0; i < n; i++) {
    const x = X[i], y = Y[i], keep: number[][] = [], edges = new Map<number, [number, number] | null>();
    for (const t of tris) {
      if ((x - t[3]) ** 2 + (y - t[4]) ** 2 < t[5]) {
        for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
          const key = u < v ? u * 100003 + v : v * 100003 + u;
          edges.set(key, edges.has(key) ? null : [u, v]);
        }
      } else keep.push(t);
    }
    for (const e of edges.values()) if (e) keep.push([e[0], e[1], i, ...circ(e[0], e[1], i)]);
    tris = keep;
  }
  return tris.filter(t => t[0] < n && t[1] < n && t[2] < n);
}
// Cells: a Voronoi web; circumcentres become nodes, shared sides edges.
function cellsWeb(W: number, H: number, rnd: Rnd): RawWeb {
  const phone = Math.min(W, H) < 640;
  const { px, py, M } = sites(W, H, rnd, phone ? 18 : 22, phone ? 36 : 46);
  const tris = delaunay(px, py);
  const lim = M * 2;
  const inBox = (x: number, y: number) => x > -lim && y > -lim && x < W + lim && y < H + lim;
  // Short edges merge their two nodes, so no node pair clumps.
  const parent = tris.map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const side = new Map<number, number[]>();
  tris.forEach((t, k) => {
    for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
      const key = u < v ? u * 100003 + v : v * 100003 + u;
      const s = side.get(key);
      if (s) s.push(k); else side.set(key, [k]);
    }
  });
  for (const pair of side.values()) {
    if (pair.length !== 2) continue;
    const [a, b] = pair;
    if (Math.hypot(tris[a][3] - tris[b][3], tris[a][4] - tris[b][4]) < 6) parent[find(a)] = find(b);
  }
  // One node per merged group, at the mean of its circumcentres.
  const nodeOf = new Int32Array(tris.length).fill(-1), sx: number[] = [], sy: number[] = [], cnt: number[] = [];
  const groupNode = new Map<number, number>();
  tris.forEach((t, k) => {
    const g = find(k);
    let id = groupNode.get(g);
    if (id === undefined) { id = sx.length; groupNode.set(g, id); sx.push(0); sy.push(0); cnt.push(0); }
    sx[id] += t[3]; sy[id] += t[4]; cnt[id]++;
    nodeOf[k] = id;
  });
  const nx = sx.map((v, i) => v / cnt[i]), ny = sy.map((v, i) => v / cnt[i]);
  const keepN = nx.map((x, i) => inBox(x, ny[i]));
  // Renumber the kept nodes densely.
  const remap = new Int32Array(nx.length).fill(-1), X: number[] = [], Y: number[] = [];
  keepN.forEach((k, i) => { if (k) { remap[i] = X.length; X.push(nx[i]); Y.push(ny[i]); } });
  const ea: number[] = [], eb: number[] = [], seen = new Set<number>();
  for (const pair of side.values()) {
    if (pair.length !== 2) continue;
    const a = remap[nodeOf[pair[0]]], b = remap[nodeOf[pair[1]]];
    if (a < 0 || b < 0 || a === b) continue;
    const key = a < b ? a * 100003 + b : b * 100003 + a;
    if (seen.has(key)) continue;
    seen.add(key);
    ea.push(a); eb.push(b);
  }
  // Faces: each site's cell, as a ring of node ids in angle order.
  const ring = px.map((): number[] => []);
  const hull = new Uint8Array(px.length);
  for (const [key, pair] of side) if (pair.length !== 2) { const u = Math.floor(key / 100003); hull[u] = 1; hull[key - u * 100003] = 1; }
  tris.forEach((t, k) => { for (let j = 0; j < 3; j++) ring[t[j]].push(k); });
  const faces: { cx: number; cy: number; ids: number[] }[] = [];
  ring.forEach((ks, s) => {
    if (hull[s] || ks.length < 3) return;
    const cx = px[s], cy = py[s];
    if (cx < -M || cy < -M || cx > W + M || cy > H + M) return;
    ks.sort((p, q) => Math.atan2(tris[p][4] - cy, tris[p][3] - cx) - Math.atan2(tris[q][4] - cy, tris[q][3] - cx));
    const ids: number[] = [];
    for (const k of ks) { const id = remap[nodeOf[k]]; if (id < 0) return; if (ids[ids.length - 1] !== id) ids.push(id); }
    if (ids[0] === ids[ids.length - 1]) ids.pop();
    if (ids.length >= 3) faces.push({ cx, cy, ids });
  });
  // Each cell becomes a raised tile, inset so grout runs along the web.
  const tiles = faces.map(f => inset(f.ids.map(i => [X[i], Y[i]]), f.cx, f.cy, 2.4));
  return { X, Y, ea, eb, areas: { s: 1, b: tiles, w: [], g: [], r: [] } };
}
// A closed ring pulled toward its centre by a few pixels.
function inset(pts: [number, number][], cx: number, cy: number, by: number) {
  const r = new Float32Array(2 * pts.length + 2);
  pts.forEach(([x, y], k) => {
    const dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - by / L);
    r[2 * k] = cx + dx * f; r[2 * k + 1] = cy + dy * f;
  });
  r[2 * pts.length] = r[0]; r[2 * pts.length + 1] = r[1];
  return r;
}
// Union-find joins components; join reports a merge.
function joiner(n: number) {
  const p = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  return { join(a: number, b: number) { a = find(a); b = find(b); if (a === b) return false; p[a] = b; return true; } };
}
// An edge list with a weight factor and a width per edge.
function edges() {
  const ea: number[] = [], eb: number[] = [], wmul: number[] = [], width: number[] = [];
  return { ea, eb, wmul, width, add(a: number, b: number, wm = 1, wd = 1) { ea.push(a); eb.push(b); wmul.push(wm); width.push(wd); } };
}
// Streets from a city grab: the square map covers the stage.
// Big roads are wide and fast; crossings are lamps; bends hide.
const ROAD_W = [2.6, 2.1, 1.8, 1.5, 1.0, 0.7], ROAD_M = [0.5, 0.62, 0.72, 0.82, 1, 1.15];
function cityWeb(W: number, H: number, d: CityGrab): RawWeb {
  const s = Math.max(W, H) / (2 * d.half), cx = W / 2, cy = H / 2;
  // Coordinates arrive as integer deltas at 1 / q metres.
  const dec = (arr: number[], q: number) => {
    const out = new Float32Array(arr.length);
    let x = 0, y = 0;
    for (let i = 0; i < arr.length; i += 2) { x += arr[i]; y += arr[i + 1]; out[i] = cx + (x / q) * s; out[i + 1] = cy + (y / q) * s; }
    return out;
  };
  const v = dec(d.v, d.q), X: number[] = [], Y: number[] = [];
  for (let i = 0; i < v.length; i += 2) { X.push(v[i]); Y.push(v[i + 1]); }
  const e = edges(), deg = new Int32Array(X.length);
  for (let i = 0; i < d.e.length; i += 3) {
    const a = d.e[i], b = d.e[i + 1], c = d.e[i + 2];
    e.add(a, b, ROAD_M[c], ROAD_W[c]);
    deg[a]++; deg[b]++;
  }
  const kind = Float32Array.from(deg, n => (n >= 3 ? 3 : 0));
  const areas = {
    s,
    b: d.b.map(r => dec(r, d.bq)),
    w: d.w.map(poly => poly.map(r => dec(r, d.q))),
    g: d.g.map(poly => poly.map(r => dec(r, d.q))),
    r: d.r.map(([k, ...pts]) => ({ wide: k ? 24 : 11, p: dec(pts, d.q) })),
  };
  return { X, Y, ...e, kind, areas };
}
// Streets without a grab: a warped grid; every fifth line is an avenue.
function streetsWeb(W: number, H: number, rnd: Rnd): RawWeb {
  const phone = Math.min(W, H) < 640, s = phone ? 22 : 28, M = s * 2;
  const na = noise2(rnd), nb = noise2(rnd);
  const cols = Math.ceil((W + 2 * M) / s) + 1, rows = Math.ceil((H + 2 * M) / s) + 1;
  const id = (i: number, j: number) => j * cols + i, X: number[] = [], Y: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const bx = -M + i * s, by = -M + j * s;
    X.push(bx + (na(bx / 380 + 3, by / 380) - 0.5) * s * 1.8);
    Y.push(by + (nb(bx / 380, by / 380 + 5) - 0.5) * s * 1.8);
  }
  const AV = 5, oi = Math.floor(rnd() * AV), oj = Math.floor(rnd() * AV);
  const cand: [number, number, boolean][] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (i + 1 < cols) cand.push([id(i, j), id(i + 1, j), (j - oj) % AV === 0]);
    if (j + 1 < rows) cand.push([id(i, j), id(i, j + 1), (i - oi) % AV === 0]);
  }
  // Some side streets close; closed ones that join two parts reopen.
  const J = joiner(X.length), e = edges(), shut: [number, number, boolean][] = [];
  const add = (c: [number, number, boolean]) => { J.join(c[0], c[1]); e.add(c[0], c[1], c[2] ? 0.55 : 1, c[2] ? 2.2 : 1); };
  for (const c of cand) if (c[2] || rnd() > 0.16) add(c); else shut.push(c);
  for (const c of shut) if (J.join(c[0], c[1])) e.add(c[0], c[1], 1, 1);
  const blocks: Float32Array[] = [];
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
    const ids = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
    blocks.push(inset(ids.map(k => [X[k], Y[k]]), ids.reduce((v, k) => v + X[k], 0) / 4, ids.reduce((v, k) => v + Y[k], 0) / 4, 4));
  }
  // Every crossing is a street lamp.
  return { X, Y, ...e, areas: { s: 1, b: blocks, w: [], g: [], r: [] }, kind: new Float32Array(X.length).fill(3) };
}
// Circuit: traces on a lattice at 0 and 45 degrees, chips and power rails.
function circuitWeb(W: number, H: number, rnd: Rnd): RawWeb {
  const phone = Math.min(W, H) < 640, s = phone ? 18 : 22, M = s * 2;
  const cols = Math.ceil((W + 2 * M) / s) + 1, rows = Math.ceil((H + 2 * M) / s) + 1;
  const id = (i: number, j: number) => j * cols + i, X: number[] = [], Y: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { X.push(-M + i * s); Y.push(-M + j * s); }
  // Chips: lattice rectangles; inner points go, border points are pins.
  const inner = new Int32Array(cols * rows).fill(-1), pin = new Int32Array(cols * rows).fill(-1), chips: [number, number, number, number][] = [];
  const m = Math.ceil(M / s) + 1;
  for (let t = 0; t < 120 && chips.length < (phone ? 3 : 6); t++) {
    const w = 3 + Math.floor(rnd() * 4), h = 2 + Math.floor(rnd() * 3);
    const i0 = m + Math.floor(rnd() * (cols - 2 * m - w)), j0 = m + Math.floor(rnd() * (rows - 2 * m - h));
    let free = true;
    for (let j = j0 - 2; free && j <= j0 + h + 2; j++) for (let i = i0 - 2; i <= i0 + w + 2; i++) if (inner[id(i, j)] >= 0 || pin[id(i, j)] >= 0) { free = false; break; }
    if (!free) continue;
    const k = chips.length;
    for (let j = j0; j <= j0 + h; j++) for (let i = i0; i <= i0 + w; i++) {
      if (i > i0 && i < i0 + w && j > j0 && j < j0 + h) inner[id(i, j)] = k; else pin[id(i, j)] = k;
    }
    chips.push([i0, j0, w, h]);
  }
  // An edge never enters a chip and never runs along its own border.
  const ok = (a: number, b: number) => inner[a] < 0 && inner[b] < 0 && !(pin[a] >= 0 && pin[a] === pin[b]);
  const RAIL = 7, rj = Math.floor(rnd() * RAIL), cand: [number, number, number, boolean][] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const rail = (j - rj) % RAIL === 0;
    if (i + 1 < cols) cand.push([id(i, j), id(i + 1, j), rail ? 1 : 0.5, rail]);
    if (j + 1 < rows) cand.push([id(i, j), id(i, j + 1), 0.45, false]);
    if (i + 1 < cols && j + 1 < rows) cand.push(rnd() < 0.5 ? [id(i, j), id(i + 1, j + 1), 0.2, false] : [id(i + 1, j), id(i, j + 1), 0.2, false]);
  }
  const J = joiner(X.length), e = edges(), spare: [number, number, number, boolean][] = [];
  for (const c of cand) {
    if (!ok(c[0], c[1])) continue;
    if (rnd() < c[2]) { J.join(c[0], c[1]); e.add(c[0], c[1], c[3] ? 0.7 : 1, c[3] ? 2.2 : 1); } else spare.push(c);
  }
  for (const c of spare) if (J.join(c[0], c[1])) e.add(c[0], c[1], 1, 1);
  const packs = chips.map(([i0, j0, w, h]) => {
    const ids: number[] = [];
    for (let i = i0; i < i0 + w; i++) ids.push(id(i, j0));
    for (let j = j0; j < j0 + h; j++) ids.push(id(i0 + w, j));
    for (let i = i0 + w; i > i0; i--) ids.push(id(i, j0 + h));
    for (let j = j0 + h; j > j0; j--) ids.push(id(i0, j));
    return inset(ids.map(k => [X[k], Y[k]]), X[id(i0, j0)] + (w * s) / 2, Y[id(i0, j0)] + (h * s) / 2, 3);
  });
  // Vias sit on junctions and trace ends; pins show as pads.
  const deg = new Int32Array(X.length);
  e.ea.forEach((a, k) => { deg[a]++; deg[e.eb[k]]++; });
  const kind = Float32Array.from(deg, (d, i) => (pin[i] >= 0 ? 2 : d === 1 || d >= 3 ? 2 : 0));
  return { X, Y, ...e, areas: { s: 1, b: packs, w: [], g: [], r: [] }, kind };
}
// Roots: a relative neighbourhood graph, curved, thick along its trunks.
function rootsWeb(W: number, H: number, rnd: Rnd): RawWeb {
  const phone = Math.min(W, H) < 640;
  const { px, py } = sites(W, H, rnd, phone ? 22 : 28, phone ? 42 : 52);
  const n = px.length, nbr = px.map(() => new Set<number>());
  for (const t of delaunay(px, py)) for (let j = 0; j < 3; j++) { nbr[t[j]].add(t[(j + 1) % 3]); nbr[t[(j + 1) % 3]].add(t[j]); }
  const d = (a: number, b: number) => Math.hypot(px[a] - px[b], py[a] - py[b]);
  // A pair links when no third site sits closer to both; a few extra links make loops.
  const links: [number, number][] = [];
  for (let a = 0; a < n; a++) for (const b of nbr[a]) {
    if (b < a) continue;
    const L = d(a, b);
    let rng = true;
    for (const c of [...nbr[a], ...nbr[b]]) if (c !== a && c !== b && Math.max(d(a, c), d(b, c)) < L) { rng = false; break; }
    if (rng || rnd() < 0.08) links.push([a, b]);
  }
  // A tree from the centre counts the tips each link feeds; trunks grow thick.
  const adj = px.map((): [number, number][] => []);
  links.forEach(([a, b], k) => { adj[a].push([b, k]); adj[b].push([a, k]); });
  let hub = 0;
  for (let i = 1; i < n; i++) if (Math.hypot(px[i] - W / 2, py[i] - H / 2) < Math.hypot(px[hub] - W / 2, py[hub] - H / 2)) hub = i;
  const par = new Int32Array(n).fill(-2), viaLink = new Int32Array(n).fill(-1), order = [hub];
  par[hub] = -1;
  for (let q = 0; q < order.length; q++) for (const [v, k] of adj[order[q]]) if (par[v] === -2) { par[v] = order[q]; viaLink[v] = k; order.push(v); }
  const tips = new Float32Array(n).fill(1), lw = new Float32Array(links.length).fill(0.55);
  for (let q = order.length - 1; q > 0; q--) { const v = order[q]; tips[par[v]] += tips[v]; lw[viaLink[v]] = Math.min(3.2, 0.55 + 0.42 * Math.log2(tips[v])); }
  // Each link bends as a quadratic curve through hidden joints.
  const X = [...px], Y = [...py], e = edges(), deg = new Int32Array(n);
  const kind: number[] = [];
  links.forEach(([a, b], k) => {
    deg[a]++; deg[b]++;
    const L = d(a, b), bend = (rnd() - 0.5) * 0.5 * L;
    const cx = (px[a] + px[b]) / 2 - ((py[b] - py[a]) / L) * bend, cy = (py[a] + py[b]) / 2 + ((px[b] - px[a]) / L) * bend;
    const K = Math.max(2, Math.round(L / 14)), wd = lw[k], wm = 1 / (0.6 + 0.4 * wd);
    let prev = a;
    for (let j = 1; j < K; j++) {
      const t = j / K, u = 1 - t;
      X.push(u * u * px[a] + 2 * u * t * cx + t * t * px[b]);
      Y.push(u * u * py[a] + 2 * u * t * cy + t * t * py[b]);
      kind[X.length - 1] = 0;
      e.add(prev, X.length - 1, wm, wd);
      prev = X.length - 1;
    }
    e.add(prev, b, wm, wd);
  });
  for (let i = 0; i < n; i++) kind[i] = deg[i] === 1 ? 2 : deg[i] >= 3 ? 1 : 0;
  return { X, Y, ...e, kind: Float32Array.from(kind) };
}
// Adjacency in compressed rows: neighbour and edge per slot.
function finish(g: RawWeb, W: number, H: number): Web {
  const { X, Y, ea, eb } = g;
  const N = X.length, E = ea.length, deg = new Int32Array(N + 1);
  for (let e = 0; e < E; e++) { deg[ea[e] + 1]++; deg[eb[e] + 1]++; }
  // A node with no edge never shows.
  const kind = g.kind ? Float32Array.from(g.kind) : new Float32Array(N).fill(1);
  for (let i = 0; i < N; i++) if (!deg[i + 1]) kind[i] = 0;
  for (let i = 0; i < N; i++) deg[i + 1] += deg[i];
  const fill = deg.slice(0, N), nb = new Int32Array(2 * E), ne = new Int32Array(2 * E);
  for (let e = 0; e < E; e++) {
    nb[fill[ea[e]]] = eb[e]; ne[fill[ea[e]]++] = e;
    nb[fill[eb[e]]] = ea[e]; ne[fill[eb[e]]++] = e;
  }
  const len = new Float32Array(E), w = new Float32Array(E);
  // The unit is the mean edge cost; minM is the cheapest cost per pixel, for A*.
  let unit = 0, minM = Infinity;
  for (let e = 0; e < E; e++) {
    len[e] = Math.hypot(X[ea[e]] - X[eb[e]], Y[ea[e]] - Y[eb[e]]);
    w[e] = len[e] * (g.wmul ? g.wmul[e] : 1);
    unit += w[e] / E;
    if (len[e] > 0.5) minM = Math.min(minM, w[e] / len[e]);
  }
  return {
    W, H, N, E, X, Y, ea, eb, len, w, row: deg, nb, ne, kind, unit, minM: Number.isFinite(minM) ? minM : 1,
    areas: g.areas || { s: 1, b: [], w: [], g: [], r: [] }, cut: new Uint8Array(E),
    w0: Float32Array.from(w), jam: new Uint8Array(E), jamStroke: new Int32Array(E).fill(-1),
    own: new Int8Array(N).fill(-1), flow: new Float32Array(N), reached: 1,
    dark: new Float32Array(E).fill(-1), darkN: new Uint8Array(N),
    hA: mkHeap(2 * E + 16), hB: mkHeap(2 * E + 16), pathList: null, lockAt: Infinity,
    width: g.width ? Float32Array.from(g.width) : new Float32Array(E).fill(1),
    dist: new Float32Array(N), par: new Int32Array(N), tEnter: new Float32Array(N),
    tent0: new Float32Array(N), tImp: new Float32Array(N), maxD: 1,
  };
}
// Each web kind has its own generator and seed stream.
function buildWeb(W: number, H: number, seed: number, k: string, grab: CityGrab | null): Web {
  if (k === 'streets' && grab) return finish(cityWeb(W, H, grab), W, H);
  const rnd = mulberry(seed + KINDS.indexOf(k) * 7919);
  const makers: Record<string, (w: number, h: number, rnd: Rnd) => RawWeb> = { cells: cellsWeb, streets: streetsWeb, circuit: circuitWeb, roots: rootsWeb };
  const make = makers[k];
  return finish(make(W, H, rnd), W, H);
}

/* ---------- search ---------- */
// A binary heap of node ids, keyed by priority; pop leaves the key in h.key.
function mkHeap(cap: number) {
  const id = new Int32Array(cap), k = new Float32Array(cap);
  const h = {
    n: 0, key: 0,
    top: () => k[0],
    push(v: number, key: number) {
      let i = h.n++;
      while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; id[i] = id[p]; k[i] = k[p]; i = p; }
      id[i] = v; k[i] = key;
    },
    pop() {
      const top = id[0], v = id[--h.n], kv = k[h.n];
      h.key = k[0];
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= h.n) break;
        if (c + 1 < h.n && k[c + 1] < k[c]) c++;
        if (k[c] >= kv) break;
        id[i] = id[c]; k[i] = k[c]; i = c;
      }
      id[i] = v; k[i] = kv;
      return top;
    },
  };
  return h;
}
// Each search records when light reaches a node, and its tree parent.
// Times are distance units, so one wave clock serves every search.
function search(alg: string, s: number, t: number) {
  const g = web, N = g.N, { dist, par, tEnter, tent0, tImp } = g;
  dist.fill(Infinity); tEnter.fill(Infinity); tent0.fill(Infinity); tImp.fill(-1); par.fill(-1); g.own.fill(-1);
  g.pathList = null;
  g.lockAt = Infinity;
  const many = alg === 'districts';
  if (many ? !srcs.length : s < 0) { g.maxD = 1; treeFlow(g); return; }
  const done = new Uint8Array(N);
  if (many) bestFirst(g, 'dijkstra', srcs, -1, done);
  else if (alg === 'bidi' && t >= 0 && t !== s) bidi(g, s, t, done);
  else if (alg === 'bfs' || alg === 'dfs') walk(g, alg, s, t, done);
  else bestFirst(g, alg === 'bidi' ? 'dijkstra' : alg, s, t, done);
  let maxD = 1;
  for (let i = 0; i < N; i++) if (dist[i] < Infinity && dist[i] > maxD) maxD = dist[i];
  // Long walks squeeze into the time a flood of the whole map takes.
  const cap = 2.2 * Math.hypot(g.W, g.H);
  if (alg !== 'dijkstra' && !many && maxD > cap) {
    const f = cap / maxD;
    for (let i = 0; i < N; i++) { dist[i] *= f; tEnter[i] *= f; tent0[i] *= f; if (tImp[i] > 0) tImp[i] *= f; }
    g.lockAt *= f;
    maxD = cap;
  }
  g.maxD = maxD;
  if (!g.pathList) pathFor(many ? -1 : t);
  treeFlow(g);
}
// Tree: each node's flow counts the nodes whose route runs through it.
// Far nodes hand their count to their parent, so trunks carry the most.
function treeFlow(g: Web) {
  const { dist, par, flow, N } = g, ids: number[] = [];
  flow.fill(0);
  for (let i = 0; i < N; i++) if (dist[i] < Infinity) { flow[i] = 1; ids.push(i); }
  ids.sort((a, b) => dist[b] - dist[a]);
  for (const v of ids) if (par[v] >= 0) flow[par[v]] += flow[v];
  g.reached = Math.max(ids.length, 2);
}
// The path walks tree parents back from the target.
function pathFor(t: number) {
  const g = web;
  if (t < 0 || g.dist[t] === Infinity) { g.pathList = null; g.lockAt = Infinity; return; }
  g.pathList = [];
  for (let v = t; v >= 0; v = g.par[v]) g.pathList.unshift(v);
  g.lockAt = g.dist[t];
}
// Dijkstra floods the whole map; A* and Greedy stop at the target.
// Districts passes a list of sources; each node takes its first claimant.
function bestFirst(g: Web, alg: string, s: number | number[], t: number, done: Uint8Array) {
  const { dist, par, tEnter, tent0, tImp, cut, own } = g, H = g.hA, gc = new Float32Array(g.N).fill(Infinity);
  const multi = Array.isArray(s), seeds: number[] = Array.isArray(s) ? s : [s];
  if (Array.isArray(s)) s = s[0];
  const h = (v: number) => (t < 0 ? 0 : Math.hypot(g.X[v] - g.X[t], g.Y[v] - g.Y[t]) * g.minM);
  const key: (c: number, v: number) => number = alg === 'dijkstra' ? c => c : alg === 'astar' ? (c, v) => c + h(v) : (c, v) => h(v);
  // A* starts its clock at zero, not at the source's estimate.
  const k0 = alg === 'astar' ? h(s) : 0;
  let clock = 0;
  H.n = 0;
  seeds.forEach((q, k) => {
    gc[q] = 0; tEnter[q] = 0; tent0[q] = 0;
    if (multi) own[q] = k;
    H.push(q, key(0, q));
  });
  while (H.n) {
    const u = H.pop(), ku = H.key;
    if (done[u]) continue;
    done[u] = 1;
    // Greedy keys do not grow, so its light steps at an even pace.
    const tu = alg === 'greedy' ? (clock += g.unit * 0.5) : ku - k0;
    dist[u] = tu;
    if (u === t && alg !== 'dijkstra') break;
    for (let k = g.row[u]; k < g.row[u + 1]; k++) {
      const v = g.nb[k], e = g.ne[k];
      if (done[v] || cut[e]) continue;
      const c = gc[u] + g.w[e];
      if (tEnter[v] === Infinity) { tEnter[v] = tu; tent0[v] = alg === 'greedy' ? tu + g.unit : key(c, v) - k0; }
      if (c < gc[v]) {
        if (gc[v] !== Infinity && alg !== 'greedy') tImp[v] = tu;
        gc[v] = c; par[v] = u; own[v] = own[u];
        H.push(v, key(c, v));
      }
    }
  }
}
// BFS lights the map hop by hop; DFS dives down one random branch.
function walk(g: Web, alg: string, s: number, t: number, done: Uint8Array) {
  const { dist, par, tEnter, tent0, cut } = g, L = g.unit;
  done[s] = 1; dist[s] = 0; tEnter[s] = 0; tent0[s] = 0;
  if (alg === 'bfs') {
    const q = new Int32Array(g.N);
    let a = 0, b = 0;
    q[b++] = s;
    while (a < b) {
      const u = q[a++];
      if (u === t) break;
      for (let k = g.row[u]; k < g.row[u + 1]; k++) {
        const v = g.nb[k];
        if (done[v] || cut[g.ne[k]]) continue;
        done[v] = 1; par[v] = u;
        dist[v] = dist[u] + L; tEnter[v] = dist[u]; tent0[v] = dist[v];
        q[b++] = v;
      }
    }
    return;
  }
  const rnd = mulberry(s * 7919 + t * 31 + 1);
  const left = new Map<number, number[]>(), stack = [s];
  let clock = 0;
  while (stack.length) {
    const u = stack[stack.length - 1];
    if (u === t) break;
    let slots = left.get(u);
    if (!slots) {
      slots = [];
      for (let k = g.row[u]; k < g.row[u + 1]; k++) slots.push(k);
      for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
      left.set(u, slots);
    }
    let next = -1;
    while (slots.length) { const k = slots[slots.length - 1]; slots.pop(); if (!done[g.nb[k]] && !cut[g.ne[k]]) { next = g.nb[k]; break; } }
    if (next < 0) { stack.pop(); continue; }
    done[next] = 1; par[next] = u;
    clock += L * 0.5;
    dist[next] = clock; tEnter[next] = dist[u]; tent0[next] = clock;
    stack.push(next);
  }
}
// Two Dijkstra fronts, one from each end, stop where they meet.
function bidi(g: Web, s: number, t: number, dnS: Uint8Array) {
  const { dist, par, tEnter, tent0, cut } = g, N = g.N;
  const dS = new Float32Array(N).fill(Infinity), dT = new Float32Array(N).fill(Infinity);
  const pS = new Int32Array(N).fill(-1), pT = new Int32Array(N).fill(-1), dnT = new Uint8Array(N);
  const A = g.hA, B = g.hB;
  A.n = 0; B.n = 0;
  dS[s] = 0; dT[t] = 0;
  A.push(s, 0); B.push(t, 0);
  tEnter[s] = tEnter[t] = 0; tent0[s] = tent0[t] = 0;
  let mu = Infinity, ms = -1, mt = -1;
  while (A.n && B.n && A.top() + B.top() < mu) {
    const fromS = A.top() <= B.top();
    const H = fromS ? A : B, d = fromS ? dS : dT, o = fromS ? dT : dS, p = fromS ? pS : pT, dn = fromS ? dnS : dnT;
    const u = H.pop();
    if (dn[u]) continue;
    dn[u] = 1;
    dist[u] = Math.min(dist[u], d[u]);
    for (let k = g.row[u]; k < g.row[u + 1]; k++) {
      const v = g.nb[k], e = g.ne[k];
      if (cut[e]) continue;
      const c = d[u] + g.w[e];
      if (c < d[v]) { d[v] = c; p[v] = u; H.push(v, c); if (tEnter[v] === Infinity) { tEnter[v] = d[u]; tent0[v] = c; } }
      if (o[v] < Infinity && c + o[v] < mu) { mu = c + o[v]; ms = fromS ? u : v; mt = fromS ? v : u; }
    }
  }
  for (let i = 0; i < N; i++) par[i] = dnS[i] ? pS[i] : dnT[i] ? pT[i] : -1;
  if (ms < 0) return;
  // The two half trees join through the meeting edge.
  const a: number[] = [];
  for (let v = ms; v >= 0; v = pS[v]) a.unshift(v);
  for (let v = mt; v >= 0; v = pT[v]) a.push(v);
  g.pathList = a;
  g.lockAt = Math.max(dS[ms], dT[mt]);
}

/* ---------- colour ---------- */
// Each web has a look: heat ramp stops near to far, and OKLCH ground colours.
// The style index picks the shader branch; cold is the unlit line colour and its level.
interface Style {
  i: number;
  spill: number;
  soil: number[];
  roof: number[];
  amb: number[];
  cold: number[];
  lut: number[][];
}
const STYLES: Record<string, Style> = {
  cells: {
    i: 0, spill: 0.8, soil: [0.2, 0.01, 260], roof: [0.5, 0.016, 245], amb: [0.62, 0.02, 250, 1.0], cold: [0.5, 0.03, 255, 0.3],
    lut: [[0, 0.96, 0.02, 90], [0.18, 0.84, 0.06, 195], [0.45, 0.66, 0.08, 235], [0.75, 0.48, 0.08, 275], [1, 0.36, 0.06, 300]],
  },
  streets: {
    i: 1, spill: 1.4, soil: [0.355, 0.005, 70], roof: [0.39, 0.005, 70], amb: [0.62, 0.035, 255, 1.1], cold: [0.5, 0.02, 70, 0.22],
    lut: [[0, 0.96, 0.03, 85], [0.2, 0.86, 0.07, 75], [0.45, 0.72, 0.1, 60], [0.75, 0.56, 0.1, 45], [1, 0.42, 0.07, 30]],
  },
  circuit: {
    i: 2, spill: 0.3, soil: [0.26, 0.045, 162], roof: [0.3, 0.004, 260], amb: [0.6, 0.02, 200, 0.9], cold: [0.55, 0.06, 70, 0.26],
    lut: [[0, 0.95, 0.03, 95], [0.2, 0.85, 0.08, 88], [0.45, 0.72, 0.08, 125], [0.75, 0.6, 0.07, 165], [1, 0.46, 0.05, 190]],
  },
  roots: {
    i: 3, spill: 0.8, soil: [0.3, 0.025, 60], roof: [0.3, 0.025, 60], amb: [0.6, 0.02, 220, 0.8], cold: [0.5, 0.03, 190, 0.22],
    lut: [[0, 0.96, 0.02, 120], [0.2, 0.86, 0.06, 150], [0.45, 0.72, 0.08, 175], [0.75, 0.56, 0.07, 205], [1, 0.42, 0.06, 240]],
  },
};
function lutData(stops: number[][]) {
  const out = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [ta, La, Ca, ha] = stops[k], [tb, Lb, Cb, hb] = stops[k + 1];
    const f = clamp((t - ta) / (tb - ta));
    let dh = hb - ha;
    if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
    const c = linFit(La + (Lb - La) * f, Ca + (Cb - Ca) * f, (ha + dh * f + 360) % 360);
    out.set([c[0], c[1], c[2], 1], i * 4);
  }
  return out;
}

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
// The heat ramp and the shared clock uniforms.
const LUT = `
uniform sampler2D uLut;
uniform float uW, uMax, uBand, uPx, uTime, uFlick, uStyle;
uniform vec3 uCold;
float hash2(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 lut(float t) { return texture(uLut, vec2(clamp(t / uMax, 0.0, 1.0) * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).rgb; }
// Districts: the owner's hue at the ramp's own brightness.
uniform vec3 uOwn[5];
vec3 ownCol(float own) { int k = int(own + 0.5); return k == 0 ? uOwn[0] : k == 1 ? uOwn[1] : k == 2 ? uOwn[2] : k == 3 ? uOwn[3] : uOwn[4]; }
vec3 heat(float t, float own) {
  vec3 h = lut(t);
  if (own < -0.5) return h;
  vec3 oc = ownCol(own);
  const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
  return oc * (dot(h, Y) / max(dot(oc, Y), 1e-3));
}
`;
// Capsule quads for edges and the path, in stage CSS px.
const CAPSULE_VS = `#version 300 es
layout(location = 0) in vec4 aAB;
layout(location = 1) in vec4 aD;
layout(location = 2) in vec4 aX;
uniform vec4 uMap;
uniform float uR;
out vec2 vP;
flat out vec4 vAB;
flat out vec4 vD;
flat out vec4 vX;
void main() {
  vec2 a = aAB.xy, b = aAB.zw, d = b - a;
  float L = length(d);
  vec2 t = L > 1e-4 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  int v = gl_VertexID;
  int k = v == 0 ? 0 : v == 1 || v == 4 ? 1 : v == 2 || v == 3 ? 2 : 3;
  float s = (k & 1) == 0 ? -1.0 : 1.0, q = k < 2 ? -1.0 : 1.0;
  // Wide edges get a wider quad; the path passes no width.
  float R = uR * max(1.0, abs(aD.w));
  vec2 p = (s < 0.0 ? a - t * R : b + t * R) + n * R * q;
  vP = p;
  vAB = aAB;
  vD = aD;
  vX = aX;
  gl_Position = vec4(p * uMap.xy + uMap.zw, 0.0, 1.0);
}`;
// Edges: light runs along each edge at its cost; scouts and meeting sparks ride on it.
const EDGE_FS = HEAD + LUT + `
in vec2 vP;
flat in vec4 vAB;
flat in vec4 vD;
flat in vec4 vX;
out vec4 o;
uniform float uScout, uTreeG, uFlowN, uRecede;
void main() {
  vec2 a = vAB.xy, b = vAB.zw, ab = b - a;
  float L2 = max(dot(ab, ab), 1e-6), L = sqrt(L2);
  float s = clamp(dot(vP - a, ab) / L2, 0.0, 1.0);
  vec2 ap = vP - a;
  float d = length(ap - ab * s);
  float dA = vD.x, dB = vD.y, w = vD.z;
  float tA = dA + s * w, tB = dB + (1.0 - s) * w, t = min(tA, tB);
  float age = uW - t;
  // Each half of the edge belongs to the district whose light came first.
  float own = tA <= tB ? vX.x : vX.y;
  // Hairlines: about one device pixel, wider only for avenues, rails and trunks.
  float fwT = max(fwidth(t), 1e-3);
  float wd = abs(vD.w), cw = max(0.42, uPx * 0.75) * wd;
  // Tree: the far streets settle first, then the tree gathers to the source.
  float tn = clamp(t / uMax, 0.0, 1.0);
  float te = clamp(uTreeG * 2.0 - (1.0 - tn), 0.0, 1.0);
  te = te * te * (3.0 - 2.0 * te);
  float fl = abs(vX.z), trunk = fl > 0.5 ? log2(fl + 1.0) / uFlowN : 0.0;
  cw *= 1.0 + 1.8 * trunk * trunk * te;
  float core = exp(-d * d / (cw * cw));
  // Blackout: a cold flash, then the street goes dark.
  if (vX.w > 99.5) {
    float ag = max(uTime - vX.z, 0.0);
    o = vec4(vec3(0.7, 0.8, 1.0) * core * 2.0 * exp(-ag * 3.0) + uCold * core * 0.12, 1.0);
    return;
  }
  // A wall: a rust dash; light never crosses it.
  if (vD.w < 0.0) {
    float cw2 = cw * 1.8, wc = exp(-d * d / (cw2 * cw2)), dash = step(0.45, fract(s * L / 7.0));
    o = vec4(vec3(0.75, 0.16, 0.08) * wc * (0.15 + 0.55 * dash), 1.0);
    return;
  }
  // Circuit traces have hard edges, as etched copper does.
  if (uStyle > 1.5 && uStyle < 2.5) core = 1.0 - smoothstep(cw * 0.75, cw * 0.75 + uPx, d);
  float halo = exp(-d / (1.4 * sqrt(wd))) * 0.06;
  vec3 h = heat(t, own);
  float lit = clamp(age / fwT + 0.5, 0.0, 1.0);
  float head = exp(-max(age, 0.0) / (uBand * 0.4));
  vec3 on = h * (core * 0.6 + halo) + mix(h, vec3(1.0), 0.25) * head * (core * 0.9 + halo * 2.0);
  // Tree edges brighten by the routes they carry; loop edges fade back.
  if (fl > 0.5) {
    on *= 1.0 + 0.5 * trunk * te;
    // Slow ticks drain down the tree toward the source.
    float ph = fract(t / 46.0 + uTime * 0.55);
    on += mix(h, vec3(1.0), 0.3) * core * pow(ph, 14.0) * 0.5 * te * uFlick;
  } else on *= 1.0 - 0.82 * te;
  // A found path stays; every other street slowly recedes.
  float onP = step(9.5, vX.w);
  on *= 1.0 - 0.86 * uRecede * (1.0 - onP);
  vec3 c = mix(uCold * core, on, lit);
  // Jam: slow brake lights crawl both ways, on two lanes.
  float jam = vX.w - 10.0 * onP;
  if (jam > 0.5) {
    float sd = (ab.x * ap.y - ab.y * ap.x) / L;
    float lane = sd > 0.0 ? 1.0 : -1.0, off = abs(sd) - 1.1;
    float gap = 6.0 + 3.0 / jam, ph = fract(s * L * lane / gap - uTime * 0.18 / jam);
    float car = exp(-pow((ph - 0.5) * gap, 2.0) / 1.4) * exp(-off * off / 0.7);
    // Jammed light turns to brake red; a faint haze marks it before the flood.
    vec3 brake = vec3(0.85, 0.09, 0.03);
    c = mix(c, c * vec3(1.0, 0.32, 0.18), min(0.3 * jam, 0.6)) * (1.0 - 0.15 * jam);
    c += brake * (core * 0.12 * jam + car * (0.45 + 0.3 * jam));
  }
  // Relax scouts: a faint tick from the settled end to the queued end.
  vec3 sc = mix(h, vec3(1.0), 0.3) * core * 0.45 * uFlick * (1.0 - uRecede * (1.0 - onP));
  float pa = (uW - dA) / (uScout * w);
  if (dA < dB && pa > 0.0 && pa < 1.0) { float x = (s - pa) * L; c += sc * exp(-x * x / 3.0) * (1.0 - pa); }
  float pb = (uW - dB) / (uScout * w);
  if (dB < dA && pb > 0.0 && pb < 1.0) { float x = (s - 1.0 + pb) * L; c += sc * exp(-x * x / 3.0) * (1.0 - pb); }
  // Two fronts meet inside a non-tree edge: a small point marks the meeting.
  float sm = (dB - dA + w) / (2.0 * w);
  if (sm > 0.06 && sm < 0.94) {
    float am = uW - (dA + dB + w) * 0.5;
    vec2 m = a + ab * sm - vP;
    if (am > 0.0) c += mix(h, vec3(1.0), 0.4) * exp(-am / (uBand * 0.6)) * exp(-dot(m, m) / 1.5) * 0.6;
    // A border between two districts keeps a small lit seam.
    if (am > 0.0 && vX.x > -0.5 && abs(vX.x - vX.y) > 0.5) {
      vec3 mc = mix(ownCol(vX.x), ownCol(vX.y), 0.5);
      c += mix(mc, vec3(1.0), 0.35) * exp(-dot(m, m) / 3.0) * 0.55 * min(am / uBand, 1.0);
    }
  }
  o = vec4(c, 1.0);
}`;
// Nodes: dim points; queued nodes shimmer; popped nodes ignite.
const NODE_VS = `#version 300 es
layout(location = 0) in vec4 aN0;
layout(location = 1) in vec4 aN1;
layout(location = 2) in vec4 aN2;
uniform vec4 uMap;
uniform float uR;
out vec2 vQ;
flat out vec4 vN0;
flat out vec4 vN1;
flat out vec4 vN2;
void main() {
  int v = gl_VertexID;
  int k = v == 0 ? 0 : v == 1 || v == 4 ? 1 : v == 2 || v == 3 ? 2 : 3;
  vec2 q = vec2((k & 1) == 0 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0) * uR;
  vQ = q;
  vN0 = aN0;
  vN1 = aN1;
  vN2 = aN2;
  gl_Position = vec4((aN0.xy + q) * uMap.xy + uMap.zw, 0.0, 1.0);
}`;
const NODE_FS = HEAD + LUT + `
in vec2 vQ;
flat in vec4 vN0;
flat in vec4 vN1;
flat in vec4 vN2;
out vec4 o;
uniform float uRecede;
vec3 lutO(float t) { return heat(t, vN2.x); }
void main() {
  float r = length(vQ);
  float dist = vN0.z, tEnter = vN0.w, tent0 = vN1.x, tImp = vN1.y, id = vN1.z, kind = vN1.w;
  // Kind 0 hides; 1 is a dot; 2 a via or bulb ring; 3 a street lamp.
  if (kind < 0.5) discard;
  float age = uW - dist;
  if (kind > 2.5) {
    float lp = exp(-r * r / 0.8);
    vec3 c = uCold * lp * 0.4;
    if (age >= 0.0) {
      float ig = min(exp(-age / (uBand * 0.6)), 1.0);
      c = mix(lutO(dist), vec3(1.0, 0.9, 0.72), 0.45) * lp * (0.9 + 0.6 * ig);
    }
    o = vec4(c * (1.0 - 0.86 * uRecede * (1.0 - vN2.y)), 1.0);
    return;
  }
  float pt = kind > 1.5 ? exp(-pow(r - 2.2, 2.0) / 0.2) + 0.15 * exp(-r * r / 0.6) : exp(-r * r / 1.1);
  vec3 c = uCold * pt;
  if (age >= 0.0) {
    // Ignition: a soft brightening as the node pops, then its heat colour.
    float ig = min(exp(-age / (uBand * 0.6)), 1.0);
    c = lutO(dist) * pt * 1.1 + mix(lutO(dist), vec3(1.0), 0.4) * ig * exp(-r * r / 3.0) * 1.1;
  } else if (uW >= tEnter) {
    // In the queue: a hairline ring tinted by the tentative distance.
    float tent = uW < tImp ? tent0 : dist;
    float rr = 2.8 + 2.4 * clamp((tent - uW) / (uBand * 4.0), 0.0, 1.0);
    float ring = exp(-pow(r - rr, 2.0) / 0.22);
    float br = mix(1.0, 0.8 + 0.2 * sin(uTime * 4.0 + id * 2.399), uFlick);
    c += lutO(tent) * ring * 0.55 * br;
  }
  o = vec4(c * (1.0 - 0.86 * uRecede * (1.0 - vN2.y)), 1.0);
}`;
// The path: a fine bright line that draws on, with slow pulses toward the target.
const PATH_FS = HEAD + LUT + `
in vec2 vP;
flat in vec4 vAB;
flat in vec4 vD;
out vec4 o;
uniform float uReveal, uNow, uFlash, uPulse;
uniform vec3 uHot;
void main() {
  vec2 a = vAB.xy, b = vAB.zw, ab = b - a;
  float L2 = max(dot(ab, ab), 1e-6);
  float s = clamp(dot(vP - a, ab) / L2, 0.0, 1.0);
  float d = length(vP - a - ab * s);
  float cum = mix(vD.x, vD.y, s);
  if (cum > uReveal) discard;
  float core = exp(-d * d / max(0.8, uPx * uPx * 1.2)), halo = exp(-d / 3.0) * 0.1;
  float ph = fract((cum - uPulse) / 140.0);
  float pulse = pow(ph, 8.0);
  float head = exp(-(uReveal - cum) / 24.0) * step(uReveal, 1e5);
  float seg = exp(-(uNow - vD.z) / 0.3);
  vec3 c = uHot * (core + halo) * (1.0 + 0.5 * pulse);
  c += uHot * (uFlash * 0.5 + seg * 0.35 + head * 0.8) * (core + halo);
  o = vec4(c, 1.0);
}`;
// Markers: the source as a point in a ring, the target as a thin reticle.
const MARK_FS = HEAD + LUT + `
in vec2 vQ;
flat in vec4 vN0;
flat in vec4 vN1;
out vec4 o;
uniform vec3 uHot;
void main() {
  float r = length(vQ);
  float kind = vN0.z, on = vN0.w;
  vec3 c;
  // Pins are larger than nodes, so a finger can find them.
  // A district source takes its district's hue.
  vec3 hot = vN1.x > -0.5 ? mix(ownCol(vN1.x) * 1.6, vec3(1.0), 0.2) : uHot;
  if (kind < 0.5) {
    c = hot * (exp(-r * r / 4.0) * 1.7 + exp(-pow(r - 8.0, 2.0) / 0.35) * 0.75);
  } else {
    float ring = exp(-pow(r - 8.0, 2.0) / 0.35) + exp(-pow(r - 13.0, 2.0) / 0.25) * 0.35;
    c = mix(vec3(0.75, 0.8, 0.9), uHot, on) * ring * (0.6 + 0.4 * on) + uHot * on * exp(-r * r / 2.0) * 1.2;
  }
  o = vec4(c, 1.0);
}`;
// Bloom: a soft threshold, then a 13-tap downsample.
const DOWN_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTex;
uniform float uThr;
vec3 tap(vec2 d) { return texture(uSrc, vUv + d * uTex).rgb; }
void main() {
  vec3 a = tap(vec2(-2, 2)), b = tap(vec2(0, 2)), c = tap(vec2(2, 2));
  vec3 d = tap(vec2(-2, 0)), e = tap(vec2(0, 0)), f = tap(vec2(2, 0));
  vec3 g = tap(vec2(-2, -2)), h = tap(vec2(0, -2)), i = tap(vec2(2, -2));
  vec3 j = tap(vec2(-1, 1)), k = tap(vec2(1, 1)), l = tap(vec2(-1, -1)), m = tap(vec2(1, -1));
  vec3 s = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  if (uThr > 0.0) {
    // A cap stops dense flashes from blowing the bloom out.
    s = min(s, vec3(5.0));
    float br = max(s.r, max(s.g, s.b));
    s *= max(br - uThr, 0.0) / max(br, 1e-4);
  }
  o = vec4(s, 1.0);
}`;
// Bloom: a 9-tap tent upsample, added to the level below.
const UP_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc, uAdd;
uniform vec2 uTex;
vec3 tap(vec2 d) { return texture(uSrc, vUv + d * uTex).rgb; }
void main() {
  vec3 s = tap(vec2(0)) * 4.0 + (tap(vec2(-1, 0)) + tap(vec2(1, 0)) + tap(vec2(0, -1)) + tap(vec2(0, 1))) * 2.0
    + tap(vec2(-1, -1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1)) + tap(vec2(1, 1));
  o = vec4(s / 16.0 + texture(uAdd, vUv).rgb, 1.0);
}`;
// Area masks: polygons fill a channel through the stencil, even-odd.
// Alpha carries a tone per building, so roofs differ.
const MASK_VS = `#version 300 es
layout(location = 0) in vec3 aP;
uniform vec4 uMap;
out float vTone;
void main() { vTone = aP.z; gl_Position = vec4(aP.xy * uMap.xy + uMap.zw, 0.0, 1.0); }`;
const MASK_FS = HEAD + `
in float vTone;
out vec4 o;
void main() { o = vec4(1.0, 1.0, 1.0, vTone); }`;
const FINAL_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene, uBloom, uLight, uMask, uMaskS, uMaskA, uMaskW;
uniform vec2 uRes, uSun;
uniform float uGlow, uTime, uDpr, uStyle, uSpill;
uniform vec3 uAmb, uSoil, uRoof;
float vhash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(vhash(i), vhash(i + vec2(1, 0)), f.x), mix(vhash(i + vec2(0, 1)), vhash(i + vec2(1, 1)), f.x), f.y);
}
// The ground at night: moonlit soil, raised areas and water, lit by the web.
vec3 shade(vec2 uv, vec3 light) {
  vec4 m = texture(uMask, uv), a = texture(uMaskA, uv), wd = texture(uMaskW, uv);
  vec2 p = gl_FragCoord.xy / uDpr;
  float b = m.r, wat = m.g * (1.0 - b), grn = m.b * (1.0 - b) * (1.0 - m.g);
  float land = max(0.0, 1.0 - b - wat - grn);
  // Buildings cast a moon shadow down and to the right: crisp near, soft far.
  float sh = (0.6 * texture(uMaskS, uv + uSun).r + 0.4 * texture(uMaskA, uv + uSun * 2.5).r) * (1.0 - b);
  // Ground between buildings sits in their ambient occlusion.
  float ao = 1.0 - 0.5 * a.r * (1.0 - b) - 0.25 * wd.r * (1.0 - b);
  // Ground grain per map: grout, asphalt, solder mask with holes, or soil.
  float grain;
  if (uStyle < 0.5) grain = 0.75 + 0.5 * vnoise(p / 1.4);
  else if (uStyle < 1.5) grain = 0.92 + 0.16 * vnoise(p / 2.5);
  else if (uStyle < 2.5) { vec2 gq = fract(p / 8.0) - 0.5; grain = 0.9 + 0.14 * vnoise(p / 90.0) - 0.5 * exp(-dot(gq, gq) * 140.0); }
  else grain = 0.55 + 0.6 * vnoise(p / 26.0) * vnoise(p / 7.0 + 3.0) + 0.2 * vnoise(p / 1.8);
  vec3 ground = uSoil * grain * (uAmb * (1.0 - 0.7 * sh) + light * uSpill) * ao;
  // Roofs: a tone each; the moon side of each eave catches light, the far side falls dark.
  float bev = texture(uMaskS, uv - uSun * 0.5).r - texture(uMaskS, uv + uSun * 0.5).r;
  float eave = clamp((m.r - a.r) * 2.2, 0.0, 1.0);
  float tone = 0.55 + 0.45 * m.a;
  // Tiles carry a stone grain; roofs and chips stay smoother.
  float rg = uStyle < 0.5 ? 0.8 + 0.25 * vnoise(p / 2.2) + 0.15 * vnoise(p / 0.8) : 0.9 + 0.2 * vnoise(p / 9.0);
  vec3 roof = uRoof * tone * rg * (uAmb * (1.15 + 0.9 * clamp(bev, -0.6, 1.0)) + light * (0.12 + 0.9 * eave));
  // Water: near black; it mirrors the street light in broken ripples.
  float rip = vnoise(vec2(p.x / 16.0, p.y / 2.6 + uTime * 0.2)) * 0.6 + vnoise(vec2(p.x / 6.0, p.y / 1.4 - uTime * 0.3)) * 0.4;
  rip = smoothstep(0.35, 0.85, rip);
  vec3 water = vec3(0.01, 0.016, 0.026) * uAmb + light * (0.2 + 1.3 * rip) * 0.8;
  // Green: a dark canopy, lit softly at its edges.
  float can = 0.55 * vnoise(p / 4.0) + 0.45 * vnoise(p / 11.0);
  vec3 green = vec3(0.022, 0.036, 0.024) * (0.5 + 0.9 * can) * (uAmb * 1.1 + light * 0.7) * (1.0 - 0.5 * sh);
  return ground * land + roof * b + water * wat + green * grn;
}
${OUTPUT}
void main() {
  vec3 bloom = texture(uBloom, vUv).rgb;
  vec3 light = texture(uLight, vUv).rgb * 6.0 + bloom * 2.0;
  // A thin haze glows with the light below it.
  vec3 col = texture(uScene, vUv).rgb + bloom * uGlow * 0.4 + shade(vUv, light) + light * 0.012;
  vec2 v = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - 0.35 * smoothstep(0.5, 1.3, length(v));
  vec3 c = ouSrgb(ouAces(col * 1.05));
  c += (ouHash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.012;
  o = vec4(c, 1.0);
}`;

/* ---------- WebGL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
let gl!: WebGL2RenderingContext;
let P: Record<string, Prog> | null = null;
let triVao: WebGLVertexArrayObject | null = null, lutT: WebGLTexture;
let scene: GLTarget | null = null, mips: GLTarget[] = [], ups: GLTarget[] = [];
interface Vbo {
  a: WebGLVertexArrayObject | null;
  b: WebGLBuffer | null;
  n: number;
}
const vbo: Record<string, Vbo> = {};
// One vertex array per draw kind; instanced kinds step per instance.
function vao(name: string, sizes: number[], instanced: boolean) {
  const a = gl.createVertexArray(), b = gl.createBuffer();
  gl.bindVertexArray(a);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  const stride = sizes.reduce((s, n) => s + n, 0) * 4;
  let off = 0;
  sizes.forEach((n, l) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off);
    if (instanced) gl.vertexAttribDivisor(l, 1);
    off += n * 4;
  });
  vbo[name] = { a, b, n: 0 };
}
function fillVbo(name: string, data: Float32Array, n: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo[name].b);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  vbo[name].n = n;
}
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('float targets unavailable');
  gl.getExtension('OES_texture_float_linear');
  const sh = (vs: string, fs: string) => program(gl, vs, fs);
  // The driver links in parallel; after 3 s the link check blocks.
  P = await linked(gl, {
    edge: sh(CAPSULE_VS, EDGE_FS), node: sh(NODE_VS, NODE_FS),
    path: sh(CAPSULE_VS, PATH_FS), mark: sh(NODE_VS, MARK_FS),
    down: sh(TRI_VS, DOWN_FS), up: sh(TRI_VS, UP_FS), final: sh(TRI_VS, FINAL_FS), mask: sh(MASK_VS, MASK_FS),
  }, { limit: 3000 });
  triVao = gl.createVertexArray();
  vao('edge', [4, 4, 4], true);
  vao('node', [4, 4, 4], true);
  vao('path', [4, 4], true);
  vao('mark', [4, 4], true);
  vao('area', [3], false);
  lutT = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, lutT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
// Screen targets: the scene at full size, five bloom levels below it.
// The area mask has a stencil, and three blurred levels for shading.
let mask: GLTarget | null = null, maskB: GLTarget[] = [];
function allocScreen() {
  const W = canvas.width, H = canvas.height;
  if (scene && scene.w === W && scene.h === H) return;
  [scene, ...mips, ...ups, mask, ...maskB].forEach(t => free(gl, t));
  scene = target(gl, W, H);
  mask = target(gl, W, H, { format: gl.RGBA8 });
  // free deletes this renderbuffer with the target.
  mask.depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, mask.depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, W, H);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, mask.depth);
  maskB = [];
  for (let i = 1, w = W, h = H; i <= 4; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); maskB.push(target(gl, w, h, { format: gl.RGBA8 })); }
  mips = []; ups = [];
  let w = W, h = H;
  for (let i = 0; i < 5; i++) {
    w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
    mips.push(target(gl, w, h));
    if (i < 4) ups.push(target(gl, w, h));
  }
}

/* ---------- state ---------- */
// The wave clock W runs in distance units; light reaches a point when W passes it.
let W = 0, src = -1, tgt = -1, seed = 4242;
let simT = 0, frameNo = 0, ambT = 0;
// The lock: the time the path snapped on, or -1 while the front is short of it.
let lockT = -1;
let path: number[] = [], pathLen = 0, pathBirth = new Map<number, number>();
const BAND = 26, TAIL = 200;
const speed = () => 170 * speedK * (reduced() ? 0.6 : 1);
let view = { w: 1, h: 1, dpr: 1 };

// Pins are kept as fractions, so a new web keeps them in place.
type Point = [number, number];
let srcAt: Point | null = null, tgtAt: Point | null = null;
// Districts: up to five sources, kept as fractions too.
const MAXD = 5;
let srcs: number[] = [], srcsAt: Point[] = [];
function nearest(x: number, y: number) {
  const g = web;
  let best = -1, bd = Infinity;
  for (let i = 0; i < g.N; i++) {
    if (g.kind[i] < 0.5 || g.X[i] < 4 || g.Y[i] < 4 || g.X[i] > g.W - 4 || g.Y[i] > g.H - 4) continue;
    const d = (g.X[i] - x) ** 2 + (g.Y[i] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
// Two random pins, far apart, away from the stage edges.
function randomPins(): [number, number] {
  const g = web, pool: number[] = [];
  for (let i = 0; i < g.N; i++) {
    if (g.kind[i] < 0.5) continue;
    const fx = g.X[i] / g.W, fy = g.Y[i] / g.H;
    if (fx > 0.08 && fx < 0.92 && fy > 0.12 && fy < 0.88) pool.push(i);
  }
  if (pool.length < 2) return [nearest(g.W * 0.25, g.H * 0.6), nearest(g.W * 0.75, g.H * 0.3)];
  const s = pool[Math.floor(Math.random() * pool.length)], far = 0.45 * Math.hypot(g.W, g.H);
  let t = -1, best = -1;
  for (let k = 0; k < 80; k++) {
    const c = pool[Math.floor(Math.random() * pool.length)], d = Math.hypot(g.X[c] - g.X[s], g.Y[c] - g.Y[s]);
    if (d > best) { best = d; t = c; }
    if (d > far) break;
  }
  return [s, t];
}
// Districts spread out: each new source takes the farthest of a few tries.
function spreadPins(n: number, keep: number[] = []) {
  const g = web, pool: number[] = [];
  for (let i = 0; i < g.N; i++) {
    if (g.kind[i] < 0.5) continue;
    const fx = g.X[i] / g.W, fy = g.Y[i] / g.H;
    if (fx > 0.1 && fx < 0.9 && fy > 0.14 && fy < 0.86) pool.push(i);
  }
  const out = keep.slice();
  while (pool.length && out.length < n) {
    let best = -1, bd = -1;
    for (let k = 0; k < 60; k++) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      const d = out.length ? Math.min(...out.map(q => Math.hypot(g.X[c] - g.X[q], g.Y[c] - g.Y[q]))) : Math.random();
      if (d > bd) { bd = d; best = c; }
    }
    out.push(best);
  }
  return out;
}
function setSrcs(list: number[]) {
  srcs = list.filter(i => i >= 0);
  srcsAt = srcs.map((i): Point => [web.X[i] / web.W, web.Y[i] / web.H]);
}
// Light runs along each edge over its time span.
// Dijkstra and Two-way use true costs; other searches use the gap in their own clock.
function spanOf(e: number, a: number, b: number) {
  const g = web;
  if (algo === 'dijkstra' || algo === 'bidi' || algo === 'districts') return g.w[e];
  const A = g.dist[a], B = g.dist[b];
  if (A === Infinity || B === Infinity) return 1e9;
  if (g.par[b] === a || g.par[a] === b) return Math.max(Math.abs(B - A), 1);
  return Math.abs(B - A) + g.unit * 0.5;
}
// Arrival times change per search, so every buffer refills.
function upload() {
  const g = web, D = (i: number) => (g.dist[i] === Infinity ? 1e9 : g.dist[i]);
  const ed = new Float32Array(g.E * 12);
  for (let e = 0; e < g.E; e++) {
    const a = g.ea[e], b = g.eb[e];
    // A tree edge carries its child's flow; others carry none.
    const fl = g.par[b] === a ? g.flow[b] : g.par[a] === b ? g.flow[a] : 0;
    // A blacked-out edge carries its outage time in place of its flow.
    const dk = g.dark[e] >= 0;
    ed.set([g.X[a], g.Y[a], g.X[b], g.Y[b], D(a), D(b), spanOf(e, a, b), g.cut[e] ? -g.width[e] : g.width[e],
      g.own[a], g.own[b], dk ? g.dark[e] : fl, dk ? 100 : (g.cut[e] ? 0 : g.jam[e]) + (g.onPath?.[e] ? 10 : 0)], e * 12);
  }
  fillVbo('edge', ed, g.E);
  const nd = new Float32Array(g.N * 12);
  for (let i = 0; i < g.N; i++) {
    const te = g.tEnter[i] === Infinity ? 1e9 : g.tEnter[i];
    const t0 = g.tent0[i] === Infinity ? 1e9 : g.tent0[i];
    nd.set([g.X[i], g.Y[i], D(i), te, t0, g.tImp[i], i, g.darkN[i] ? 0 : g.kind[i], g.own[i], g.onNode?.[i] ? 1 : 0, 0, 0], i * 12);
  }
  fillVbo('node', nd, g.N);
}
// The path comes from the search; new segments flash once.
// Path edges and nodes are marked, so the rest can recede.
function route() {
  const g = web, old = pathBirth, next = new Map<number, number>();
  path = g.pathList || [];
  g.onPath = new Uint8Array(g.E);
  g.onNode = new Uint8Array(g.N);
  for (let k = 0; k < path.length; k++) {
    const a = path[k], b = path[k + 1];
    g.onNode[a] = 1;
    if (b === undefined) continue;
    for (let j = g.row[a]; j < g.row[a + 1]; j++) if (g.nb[j] === b) g.onPath[g.ne[j]] = 1;
  }
  upload();
  if (path.length < 2) { pathLen = 0; fillVbo('path', new Float32Array(0), 0); return; }
  const pd = new Float32Array((path.length - 1) * 8);
  let cum = 0;
  for (let k = 0; k + 1 < path.length; k++) {
    const a = path[k], b = path[k + 1], L = Math.hypot(g.X[b] - g.X[a], g.Y[b] - g.Y[a]);
    const key = a * 100003 + b, born = old.get(key) ?? simT;
    next.set(key, born);
    pd.set([g.X[a], g.Y[a], g.X[b], g.Y[b], cum, cum + L, born, 0], k * 8);
    cum += L;
  }
  pathLen = cum;
  pathBirth = next;
  fillVbo('path', pd, path.length - 1);
}
function marks() {
  const g = web, m: number[] = [];
  if (algo === 'districts') srcs.forEach((q, k) => m.push(g.X[q], g.Y[q], 0, 1, k, 0, 0, 0));
  else {
    if (src >= 0) m.push(g.X[src], g.Y[src], 0, 1, -1, 0, 0, 0);
    if (tgt >= 0) m.push(g.X[tgt], g.Y[tgt], 1, lockT >= 0 ? 1 : 0, -1, 0, 0, 0);
  }
  fillVbo('mark', new Float32Array(m), m.length / 8);
}
function pin(which: 'src' | 'tgt', i: number) {
  if (i < 0) return;
  const at: Point = [web.X[i] / web.W, web.Y[i] / web.H];
  if (which === 'src') { src = i; srcAt = at; } else { tgt = i; tgtAt = at; }
}
// Replay runs the search from W = 0; the path waits for the light.
function replay() {
  search(algo, src, tgt);
  W = 0;
  lockT = -1;
  pathBirth = new Map();
  route();
  checkLock();
  marks();
}
// Settle runs the search and shows it finished, for live drags.
function settle() {
  search(algo, src, tgt);
  W = web.maxD + TAIL;
  route();
  checkLock(true);
  marks();
}
// A dragged destination drops its path; the search replays on release.
function carry(i: number) {
  if (i < 0 || i === tgt || i === src) return;
  pin('tgt', i);
  web.pathList = null;
  web.lockAt = Infinity;
  lockT = -1;
  route();
  marks();
}
// The path locks the moment the light reaches it; a quiet lock skips the flash.
function checkLock(quiet = false) {
  const reached = tgt >= 0 && web.lockAt <= W;
  if (reached && lockT < 0) {
    lockT = quiet ? simT - 5 : simT;
    if (!quiet) pathBirth.forEach((_, k) => pathBirth.set(k, simT));
    marks();
  }
  if (!reached && lockT >= 0) { lockT = -1; marks(); }
}
const done = () => !web || W >= web.maxD + TAIL;
// The jam brush slows every street it touches, once per stroke.
// A second stroke jams it harder; a third closes it with a wall.
const JAM = [1, 3, 8];
let strokeNo = 0;
function brush(x: number, y: number) {
  const g = web, r = COARSE.matches ? 14 : 10;
  let hit = false;
  for (let e = 0; e < g.E; e++) {
    if (g.cut[e] || g.jamStroke[e] === strokeNo) continue;
    const ax = g.X[g.ea[e]], ay = g.Y[g.ea[e]], bx = g.X[g.eb[e]], by = g.Y[g.eb[e]];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const f = clamp(((x - ax) * dx + (y - ay) * dy) / L2);
    if (Math.hypot(ax + dx * f - x, ay + dy * f - y) >= r) continue;
    g.jamStroke[e] = strokeNo;
    if (++g.jam[e] >= JAM.length) g.cut[e] = 1;
    else g.w[e] = g.w0[e] * JAM[g.jam[e]];
    hit = true;
  }
  if (!hit) return;
  if (clearBtn) clearBtn.disabled = false;
  settle();
}

/* ---------- blackout ---------- */
// A double tap cuts the power round a point: its streets flash and go dark.
function blackout(x: number, y: number) {
  const g = web, r = COARSE.matches ? 46 : 58;
  let hit = false;
  for (let e = 0; e < g.E; e++) {
    if (g.dark[e] >= 0) continue;
    const ax = g.X[g.ea[e]], ay = g.Y[g.ea[e]], bx = g.X[g.eb[e]], by = g.Y[g.eb[e]];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const f = clamp(((x - ax) * dx + (y - ay) * dy) / L2);
    if (Math.hypot(ax + dx * f - x, ay + dy * f - y) >= r) continue;
    g.dark[e] = ambT; g.cut[e] = 1; hit = true;
  }
  for (let i = 0; i < g.N; i++) if (Math.hypot(g.X[i] - x, g.Y[i] - y) < r) g.darkN[i] = 1;
  if (!hit) return;
  if (clearBtn) clearBtn.disabled = false;
  navigator.vibrate?.([8, 40, 8]);
}

/* ---------- city areas ---------- */
// Fans from each ring's first point; the stencil makes them an even-odd fill.
function areaMasks() {
  // A lost context has no programs; the restore draws the masks.
  if (!P || !mask) return;
  to(gl, mask);
  gl.clearColor(0, 0, 0, 0);
  gl.clearStencil(0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  const A = web.areas;
  if (A) {
    // One vertex list; each draw is a run of rings with its colour channel.
    const v: number[] = [], runs: { first: number; n: number; chan: number; stencil: boolean }[] = [];
    // Each ring takes a tone from its first point, so it never flickers.
    const add = (rings: Float32Array[], chan: number, stencil: boolean) => {
      const first = v.length / 3;
      for (const r of rings) {
        const t = (Math.sin(r[0] * 12.9898 + r[1] * 78.233) * 43758.5453) % 1;
        const tone = Math.abs(t);
        for (let i = 2; i + 3 < r.length; i += 2) v.push(r[0], r[1], tone, r[i], r[i + 1], tone, r[i + 2], r[i + 3], tone);
      }
      if (v.length / 3 > first) runs.push({ first, n: v.length / 3 - first, chan, stencil });
    };
    add(A.b, 0, true);
    A.w.forEach(poly => add(poly, 1, true));
    A.g.forEach(poly => add(poly, 2, true));
    // Rivers and canals: thick strips along their lines.
    const first = v.length / 3;
    for (const { wide, p } of A.r) {
      const hw = (wide * A.s) / 2;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = Math.hypot(bx - ax, by - ay) || 1;
        const nx = (-(by - ay) / L) * hw, ny = ((bx - ax) / L) * hw;
        v.push(ax + nx, ay + ny, 0, bx + nx, by + ny, 0, ax - nx, ay - ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0, bx - nx, by - ny, 0);
      }
    }
    if (v.length / 3 > first) runs.push({ first, n: v.length / 3 - first, chan: 1, stencil: false });
    fillVbo('area', new Float32Array(v), v.length / 3);
    const q = P.mask;
    gl.useProgram(q.p);
    gl.uniform4f(q.u.uMap, 2 / view.w, -2 / view.h, -1, 1);
    gl.bindVertexArray(vbo.area.a);
    for (const r of runs) {
      const ch = [0, 1, 2].map(k => k === r.chan);
      if (r.stencil) {
        gl.enable(gl.STENCIL_TEST);
        gl.colorMask(false, false, false, false);
        gl.stencilFunc(gl.ALWAYS, 0, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
        gl.drawArrays(gl.TRIANGLES, r.first, r.n);
        gl.colorMask(ch[0], ch[1], ch[2], r.chan === 0);
        gl.stencilFunc(gl.NOTEQUAL, 0, 0xff);
        gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO);
        gl.drawArrays(gl.TRIANGLES, r.first, r.n);
        gl.disable(gl.STENCIL_TEST);
      } else {
        gl.colorMask(ch[0], ch[1], ch[2], false);
        gl.drawArrays(gl.TRIANGLES, r.first, r.n);
      }
    }
    gl.colorMask(true, true, true, true);
  }
  // Blurred levels give occlusion, eaves and shadows.
  const d = P.down;
  gl.useProgram(d.p);
  let from = mask;
  for (const t of maskB) {
    bind(gl, d, 'uSrc', 0, from.tex);
    gl.uniform2f(d.u.uTex, 1 / from.w, 1 / from.h);
    gl.uniform1f(d.u.uThr, 0);
    tri(gl, t, triVao);
    from = t;
  }
}

/* ---------- drawing ---------- */
function common(q: Prog) {
  gl.uniform4f(q.u.uMap, 2 / view.w, -2 / view.h, -1, 1);
  if (q.u.uLut) bind(gl, q, 'uLut', 7, lutT);
  gl.uniform1f(q.u.uW, W);
  gl.uniform1f(q.u.uMax, web.maxD);
  gl.uniform1f(q.u.uBand, BAND);
  gl.uniform1f(q.u.uPx, 1 / view.dpr);
  gl.uniform1f(q.u.uTime, ambT);
  gl.uniform1f(q.u.uFlick, reduced() ? 0 : 1);
  gl.uniform1f(q.u.uStyle, look.i);
  if (q.u.uCold) gl.uniform3fv(q.u.uCold, COLD);
  if (q.u.uOwn) gl.uniform3fv(q.u.uOwn, OWN);
  if (q.u.uRecede) gl.uniform1f(q.u.uRecede, recede());
}
// The rest recedes over 3.5 s, from 0.8 s after the path locks.
const RECEDE = 3.5;
function recede() {
  if (lockT < 0 || algo === 'districts') return 0;
  const k = clamp((simT - lockT - 0.8) / RECEDE);
  return k * k * (3 - 2 * k);
}
// Five district hues, muted, spaced round the wheel.
const OWN = new Float32Array([[0.8, 0.09, 75], [0.78, 0.08, 195], [0.74, 0.1, 15], [0.76, 0.08, 290], [0.8, 0.09, 140]]
  .flatMap(c => linFit(c[0], c[1], c[2])));
let COLD: number[], SOIL: number[], ROOF: number[], HOT: number[], AMB: number[], look = STYLES.streets;
// A map kind brings its colours, ground and heat ramp.
function applyLook() {
  look = STYLES[kind];
  const lin = (v: number[]) => linFit(v[0], v[1], v[2]);
  COLD = lin(look.cold).map(v => v * look.cold[3]);
  SOIL = lin(look.soil);
  ROOF = lin(look.roof);
  AMB = lin(look.amb).map(v => v * look.amb[3]);
  gl.bindTexture(gl.TEXTURE_2D, lutT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 1, 0, gl.RGBA, gl.FLOAT, lutData(look.lut));
}
function instanced(name: string, q: Prog, R: number) {
  if (!vbo[name].n) return;
  gl.useProgram(q.p);
  common(q);
  gl.uniform1f(q.u.uR, R);
  gl.bindVertexArray(vbo[name].a);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, vbo[name].n);
}
function render() {
  if (!P || !scene || !mask) return;
  // The scene holds only light; the final pass shades the ground.
  to(gl, scene);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  let q: Prog;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  // MAX blending keeps joints and crossings from beading.
  gl.blendEquation(gl.MAX);
  q = P.edge;
  gl.useProgram(q.p);
  gl.uniform1f(q.u.uScout, 0.35);
  // The tree grows over the tail, once the light has run out.
  gl.uniform1f(q.u.uTreeG, treeOn ? clamp((W - web.maxD) / TAIL) : 0);
  gl.uniform1f(q.u.uFlowN, Math.log2(web.reached + 1));
  instanced('edge', q, 4);
  gl.blendEquation(gl.FUNC_ADD);
  instanced('node', P.node, 8);
  if (lockT >= 0 && path.length > 1) {
    q = P.path;
    gl.useProgram(q.p);
    const t = simT - lockT, rm = reduced();
    // The path sweeps on from the source in 0.22 s.
    gl.uniform1f(q.u.uReveal, rm ? 1e6 : t < 0.22 ? (t / 0.22) * pathLen : 1e6);
    gl.uniform1f(q.u.uNow, simT);
    gl.uniform1f(q.u.uFlash, (rm ? 0.3 : 1) * Math.exp(-t / 0.4));
    gl.uniform1f(q.u.uPulse, ambT * 90 * (rm ? 0.5 : 1));
    gl.uniform3fv(q.u.uHot, HOT);
    // MAX blending keeps the path's joints from beading.
    gl.blendEquation(gl.MAX);
    instanced('path', q, 6);
    gl.blendEquation(gl.FUNC_ADD);
  }
  q = P.mark;
  gl.useProgram(q.p);
  gl.uniform3fv(q.u.uHot, HOT);
  instanced('mark', q, 18);
  gl.disable(gl.BLEND);
  bloomPass();
  q = P.final;
  gl.useProgram(q.p);
  bind(gl, q, 'uScene', 0, scene.tex);
  bind(gl, q, 'uBloom', 1, ups[0].tex);
  bind(gl, q, 'uLight', 2, ups[1].tex);
  bind(gl, q, 'uMask', 3, mask.tex);
  bind(gl, q, 'uMaskS', 6, maskB[0].tex);
  bind(gl, q, 'uMaskA', 4, maskB[1].tex);
  bind(gl, q, 'uMaskW', 5, maskB[3].tex);
  gl.uniform2f(q.u.uRes, canvas.width, canvas.height);
  // The moon sits up and to the left, so shadows fall down and right.
  gl.uniform2f(q.u.uSun, (-3 * view.dpr) / canvas.width, (3 * view.dpr) / canvas.height);
  gl.uniform3fv(q.u.uAmb, AMB);
  gl.uniform3fv(q.u.uSoil, SOIL);
  gl.uniform3fv(q.u.uRoof, ROOF);
  gl.uniform1f(q.u.uStyle, look.i);
  gl.uniform1f(q.u.uSpill, look.spill);
  gl.uniform1f(q.u.uGlow, glow);
  gl.uniform1f(q.u.uTime, simT);
  gl.uniform1f(q.u.uDpr, view.dpr);
  tri(gl, null, triVao);
  frameNo++;
}
function bloomPass() {
  if (!P || !scene) return;
  const d = P.down;
  gl.useProgram(d.p);
  let src = scene;
  for (let i = 0; i < mips.length; i++) {
    bind(gl, d, 'uSrc', 0, src.tex);
    gl.uniform2f(d.u.uTex, 1 / src.w, 1 / src.h);
    // No threshold: every lit line spills light onto the ground.
    gl.uniform1f(d.u.uThr, i === 0 ? 0.02 : 0);
    tri(gl, mips[i], triVao);
    src = mips[i];
  }
  const u = P.up;
  gl.useProgram(u.p);
  for (let i = ups.length - 1; i >= 0; i--) {
    const s = i === ups.length - 1 ? mips[i + 1] : ups[i + 1];
    bind(gl, u, 'uSrc', 0, s.tex);
    bind(gl, u, 'uAdd', 1, mips[i].tex);
    gl.uniform2f(u.u.uTex, 1 / s.w, 1 / s.h);
    tri(gl, ups[i], triVao);
  }
}

/* ---------- city grabs ---------- */
// Grabs are OpenStreetMap squares: fetch.py grabs them, bake.mjs packs them.
interface CityRow { id: string }
let cityIndex: Promise<CityRow[]> | null = null, grab: CityGrab | null = null;
const grabs = new Map<string, Promise<CityGrab>>();
const listGrabs = () => (cityIndex ||= fetch('maps/index.json').then(r => r.json() as Promise<CityRow[]>).catch(() => []));
function loadGrab(id: string): Promise<CityGrab> {
  let pending = grabs.get(id);
  if (!pending) {
    pending = fetch(`maps/${id}.bin`).then(r => (r.ok ? r.arrayBuffer().then(decodeGrab) : Promise.reject(new Error(String(r.status)))));
    grabs.set(id, pending);
  }
  return pending;
}
// The current grab stays; a fresh pick is any other city.
async function pickGrab(fresh: boolean) {
  if (grab && !fresh) return grab;
  const list = await listGrabs();
  if (!list.length) return null;
  let row;
  do row = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && row.id === grab?.id);
  try { grab = await loadGrab(row.id); grab.id = row.id; } catch { grab = null; }
  return grab;
}
const credit = document.createElement('a');
credit.className = 'osm';
credit.href = 'https://www.openstreetmap.org/copyright';
credit.target = '_blank';
credit.rel = 'noopener';
credit.hidden = true;
stage.append(credit);
function showCredit() {
  const on = kind === 'streets' && web?.areas && grab;
  credit.hidden = !on;
  if (on && grab) credit.textContent = `${grab.name} · © OpenStreetMap`;
}

/* ---------- layout ---------- */
// The web takes the stage's size; a new size builds a new web in place.
async function layout() {
  // Hairlines need the screen's own pixels, so the pixel budget is generous.
  const { w, h, dpr } = fitCanvas(canvas, { maxDpr: 2, budget: 4.2e6 });
  const resized = !mask || mask.w !== canvas.width || mask.h !== canvas.height;
  const rebuild = !web || Math.abs(web.W - w) > 1 || Math.abs(web.H - h) > 1;
  view = { w, h, dpr };
  allocScreen();
  if (rebuild) await makeWeb(w, h, true);
  else if (resized) areaMasks();
}
// The first frame: a seeded source and target per orientation.
function defaults(w: number, h: number): { s: Point; t: Point } {
  return h > w ? { s: [0.5, 0.8], t: [0.42, 0.18] } : { s: [0.22, 0.6], t: [0.8, 0.28] };
}
// A build that a newer one overtakes is dropped.
let buildNo = 0;
async function makeWeb(w: number, h: number, finished: boolean, fresh = false) {
  const no = ++buildNo;
  const g = kind === 'streets' ? await pickGrab(fresh) : null;
  if (no !== buildNo) return;
  web = buildWeb(w, h, seed, kind, g);
  if (clearBtn) clearBtn.disabled = true;
  areaMasks();
  showCredit();
  src = -1; tgt = -1;
  // A fresh map gets fresh pins; otherwise the pins keep their place.
  if (fresh) {
    const [s, t] = randomPins();
    pin('src', s); pin('tgt', t);
    if (algo === 'districts') setSrcs(spreadPins(srcs.length || 3));
  } else {
    const d = defaults(w, h), s = srcAt || d.s, t = tgtAt || d.t;
    pin('src', nearest(s[0] * w, s[1] * h));
    pin('tgt', nearest(t[0] * w, t[1] * h));
    setSrcs(srcsAt.map(f => nearest(f[0] * w, f[1] * h)));
    if (algo === 'districts' && !srcs.length) setSrcs(spreadPins(3, [src]));
  }
  if (finished) settle(); else replay();
  still();
}

/* ---------- frame loop ---------- */
let raf = 0, last = 0, lastDraw = 0, visible = true, inputAt = 0, started = false;
const live = () => { inputAt = performance.now(); wake(); };
function wake() {
  if (!raf && visible && P && started) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
// Lively while the front runs or a drag is live; drifting while the path pulses.
const lively = () => !done() || drag || (lockT >= 0 && simT - lockT < 0.8 + RECEDE);
const busy = (now = performance.now()) => visible && (lively() || now - inputAt < 60000);
function frame(now: number) {
  raf = 0;
  try {
    // A lost context leaves no programs; the frame draws nothing.
    if (P && (lively() || now - lastDraw >= 31)) {
      const dt = Math.min(0.05, (now - last) / 1000);
      // Ambient motion eases out over the 2 s before sleep.
      ambT += dt * clamp((60000 - (now - inputAt)) / 2000);
      last = now;
      lastDraw = now;
      simT += dt;
      if (!done()) { W += speed() * dt; checkLock(); }
      render();
    }
  } finally {
    if (P && busy(now)) raf = requestAnimationFrame(frame);
  }
}
function still() { if (P && web) render(); }

/* ---------- pointer ---------- */
// Press a pin to drag it. A tap sets the source; a long press sets the destination.
// A drag from open ground walls off the streets it crosses.
const HOLD = 380;
interface PointerState {
  id: number;
  x0: number;
  y0: number;
  lx: number;
  ly: number;
  mode: string;
  moved: boolean;
  timer?: ReturnType<typeof setTimeout>;
}
interface LastTap {
  t: number;
  x: number;
  y: number;
  src: number;
  srcAt: Point | null;
  srcs: number[];
}
let ptr: PointerState | null = null;
let drag = false, lastTap: LastTap | null = null;
const local = (e: PointerEvent): Point => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function pinAt(x: number, y: number) {
  const g = web, d = (i: number) => (i < 0 ? Infinity : Math.hypot(g.X[i] - x, g.Y[i] - y));
  if (algo === 'districts') {
    let k = -1, bd = COARSE.matches ? 26 : 16;
    srcs.forEach((q, j) => { if (d(q) < bd) { bd = d(q); k = j; } });
    return k < 0 ? null : `d${k}`;
  }
  const ds = d(src), dt = d(tgt);
  if (Math.min(ds, dt) > (COARSE.matches ? 26 : 16)) return null;
  return dt <= ds ? 'tgt' : 'src';
}
function down(e: PointerEvent) {
  if (ptr || e.button > 0 || !web) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  const [x, y] = local(e);
  ptr = { id: e.pointerId, x0: x, y0: y, lx: x, ly: y, mode: pinAt(x, y) || 'press', moved: false };
  drag = ptr.mode !== 'press';
  if (drag) canvas.style.cursor = 'grabbing';
  // A long press sets the destination where the finger rests.
  if (ptr.mode === 'press') {
    ptr.timer = setTimeout(() => {
      if (!ptr || ptr.mode !== 'press' || algo === 'districts') return;
      // The search plays again; the path waits for the light to arrive.
      ptr.mode = 'held';
      const i = nearest(x, y);
      if (i >= 0 && i !== src) { pin('tgt', i); replay(); }
      navigator.vibrate?.(12);
      live();
    }, HOLD);
  }
  live();
}
function move(e: PointerEvent) {
  const [x, y] = local(e);
  if (!ptr) { if (web) canvas.style.cursor = pinAt(x, y) ? 'grab' : ''; return; }
  if (e.pointerId !== ptr.id) return;
  if (ptr.mode === 'press' && Math.hypot(x - ptr.x0, y - ptr.y0) > 8) {
    clearTimeout(ptr.timer);
    ptr.mode = 'wall';
    strokeNo++;
    drag = true;
  }
  if (Math.hypot(x - ptr.x0, y - ptr.y0) > 4) ptr.moved = true;
  // A district pin moves to any free node.
  if (ptr.mode[0] === 'd') {
    const k = +ptr.mode.slice(1), i = nearest(x, y);
    if (i >= 0 && !srcs.includes(i)) { srcs[k] = i; setSrcs(srcs); settle(); }
  } else if (ptr.mode === 'src') { const i = nearest(x, y); if (i >= 0 && i !== src && i !== tgt) { pin('src', i); settle(); } }
  else if (ptr.mode === 'tgt') carry(nearest(x, y));
  else if (ptr.mode === 'wall') {
    // Steps along the stroke, so a fast drag leaves no gaps.
    const n = Math.max(1, Math.ceil(Math.hypot(x - ptr.lx, y - ptr.ly) / 6));
    for (let k = 1; k <= n; k++) brush(ptr.lx + ((x - ptr.lx) * k) / n, ptr.ly + ((y - ptr.ly) * k) / n);
  }
  ptr.lx = x; ptr.ly = y;
  live();
}
function up(e: PointerEvent | null) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  clearTimeout(ptr.timer);
  const m = ptr.mode, tap = m === 'press' && e?.type === 'pointerup', x0 = ptr.x0, y0 = ptr.y0, wasMoved = ptr.moved;
  ptr = null;
  drag = false;
  canvas.style.cursor = '';
  // A second tap close by undoes the first and blacks the spot out.
  const now = performance.now();
  if (tap && lastTap && now - lastTap.t < 320 && Math.hypot(x0 - lastTap.x, y0 - lastTap.y) < 28) {
    src = lastTap.src; srcAt = lastTap.srcAt; setSrcs(lastTap.srcs);
    lastTap = null;
    blackout(x0, y0);
    settle();
    live();
    return;
  }
  if (tap) lastTap = { t: now, x: x0, y: y0, src, srcAt, srcs: srcs.slice() };
  if (algo === 'districts') {
    // A tap on open ground adds a district; the sixth replaces the oldest.
    if (tap) {
      const i = nearest(x0, y0);
      if (i >= 0 && !srcs.includes(i)) { setSrcs([...srcs, i].slice(-MAXD)); replay(); }
    } else if (m[0] === 'd' && !wasMoved) {
      // A tap on a district pin removes it; one always stays.
      if (srcs.length > 1) { srcs.splice(+m.slice(1), 1); setSrcs(srcs); }
      replay();
    } else if (m[0] === 'd') replay();
  }
  // A tap moves the source and plays the search again.
  else if (tap) { const i = nearest(x0, y0); if (i >= 0 && i !== tgt) { pin('src', i); replay(); } }
  // A jam stroke has already settled live.
  else if (m === 'src' || m === 'tgt') replay();
  live();
}
// A long press must not open the context menu.
canvas.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- actions ---------- */
// Shuffle drops both pins somewhere new and plays the search.
act.shuffle = () => {
  if (!web) return;
  const [s, t] = randomPins();
  pin('src', s); pin('tgt', t);
  if (algo === 'districts') setSrcs(spreadPins(Math.max(3, srcs.length)));
  replay();
  live();
};
// Remap builds a new map; on Streets it flies to another city.
act.remap = () => {
  seed = (Math.random() * 1e9) | 0;
  makeWeb(view.w, view.h, false, true).then(live);
};
act.clear = () => {
  if (!web) return;
  web.cut.fill(0);
  web.jam.fill(0);
  web.dark.fill(-1);
  web.darkN.fill(0);
  web.w.set(web.w0);
  if (clearBtn) clearBtn.disabled = true;
  replay();
  live();
};
act.algo = v => {
  algo = v;
  try { localStorage.setItem(ALGO_KEY, v); } catch { /* Storage can be blocked. */ }
  // Districts starts from the source plus two more, spread out.
  if (web && v === 'districts' && srcs.length < 2) setSrcs(spreadPins(3, [src]));
  if (web) { replay(); live(); }
};
act.tree = v => { treeOn = v; still(); live(); };
act.reset = () => {
  seed = 4242;
  srcAt = tgtAt = null;
  srcs = []; srcsAt = [];
  ui.choice?.set('dijkstra');
  act.algo('dijkstra');
  makeWeb(view.w, view.h, false).then(live);
};
act.still = () => still();
// A new map kind keeps the pins in place.
act.web = v => {
  kind = v;
  applyLook();
  makeWeb(view.w, view.h, false).then(live);
};

/* ---------- boot ---------- */
try {
  await initGL();
  applyLook();
  HOT = linFit(0.97, 0.06, 85);
  await layout();
  replay();
  // The first frame shows the light 55 % of the way out.
  W = web.maxD * 0.55;
  checkLock();
  marks();
  render();
  gl.finish();
  canvas.classList.add('on');
} catch (err) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
  mark('first-frame');
  throw err;
}
mark('first-frame');
introGone.then(() => { started = true; live(); });

// A lost context stops the loop; a restored one rebuilds every GL object.
// The web, the pins and the clocks stay as they were.
onContextLoss(canvas, {
  lost() {
    P = null;
    cancelAnimationFrame(raf);
    raf = 0;
  },
  async restored() {
    // The old targets died with the context; free must skip them.
    scene = mask = null;
    mips = []; ups = []; maskB = [];
    await initGL();
    applyLook();
    await layout();
    route();
    marks();
    still();
    wake();
  },
  failed(err) {
    console.error(err);
    (stage.querySelector('.fail') as HTMLElement).hidden = false;
    ui.hideControls?.();
  },
});

canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
// T shows or hides the tree.
document.addEventListener('keydown', e => {
  if (e.code !== 'KeyT' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input, textarea')) return;
  ui.setting('tree')?.set(!treeOn, true);
});
// Space plays the search again.
stage.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  replay();
  live();
});

let resizeT = 0;
new ResizeObserver(() => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (P) layout().then(still); }, 120); }).observe(stage);
onQuality(() => { if (P) layout().then(still); });
// A hidden tab stops the loop and the clocks with it.
whenVisible(stage, (v: boolean) => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; return; }
  if (busy()) wake(); else still();
});
