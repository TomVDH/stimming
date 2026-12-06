// @ts-check
// Edge City: a finished city of white slabs and monoliths on a street grid.
// It keeps the Megacity's methods: the street grid, the land test, merged boxes, the city shader.
// It is less mega: no giants, and the tallest tower stands about 1.3 km.
import { Group, Mesh, Matrix4, Quaternion, Vector3, Vector2 } from 'three';
import { makeGrid, drawRoads, GRID_YAW } from '../megacity/roads.js';
import { builder, cityMaterial } from '../megacity/protos.js';
import { KINDS, MEGAS, MEGA_KINDS, pickKind } from './models.js';

/**
 * Districts, near to far. A block holds a square of lots; far blocks hold more,
 * so a far building is no bigger than a near one. Lamps are 1 km apart: Edge City is a day city.
 */
export const EDGE_DISTRICTS = [
  { id: 'e1', u0: 330, u1: 1980, cell: 110, road: 14, lamp: 1000, lot: 100 },
  { id: 'e2', u0: 1980, u1: 3960, cell: 220, road: 18, lamp: 1000, lot: 120 },
  { id: 'e3', u0: 3960, u1: 7480, cell: 440, road: 24, lamp: 1000, lot: 160 },
  { id: 'e4', u0: 7480, u1: 14520, cell: 440, road: 24, lamp: 1000, lot: 170 },
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Builds Edge City, all at once.
 * It returns `group` (add it to the scene), `u` (the city's uniforms, as the Megacity's),
 * `count` (buildings) and `tris`.
 * @param {Record<string, { value: any }>} U The scene's uniforms: `uFogC`, `uSky`, `uCam`, and `uKeyD`, `uKeyC` when the scene has a key light.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {object} [o]
 * @param {number} [o.seed] The city is the same for the same seed.
 * @param {(u: number, v: number) => boolean} [o.land] Says if a point is on land. All land when left out.
 * @param {number[][]} [o.cores] The tall clusters, each [u, v, radius, extra height], in metres.
 * @param {number} [o.shoreH] The tallest building on the shore, in metres.
 * @param {number} [o.inlandH] The tallest building inland, outside the core, in metres.
 * @param {number} [o.ramp] How far inland the heights rise, in metres.
 * @param {number} [o.plaza] The share of lots left open.
 * @param {number} [o.megas] How many megastructures stand in the far big blocks, each kind once.
 * @param {number[]} [o.megaCone] The bearings they may stand at, [from, to] in radians; 0 is straight ahead, plus is right.
 * @param {number} [o.fan] The grid's half-width per metre ahead; 3 covers 71 degrees each side.
 */
export function makeEdgeCity(U, keep, { seed = 2207, land = () => true, cores = [[6400, 1100, 1600, 1000]], shoreH = 30, inlandH = 340, ramp = 3200, plaza = 0.45, megas = 4, megaCone = [-Math.PI, Math.PI], fan = 3 } = {}) {
  const r = rng(seed), group = new Group(), grid = makeGrid({ districts: EDGE_DISTRICTS, land, fan });
  const u = {
    uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam, uKeyD: U.uKeyD ?? { value: new Vector3(0, 1, 0) }, uKeyC: U.uKeyC ?? { value: new Vector3() },
    uCityFog: { value: 0.0011 }, uLampK: { value: 1 }, uWinK: { value: 1 }, uWrapK: { value: 1 }, uCloud: { value: 1e5 }, uPx: { value: 0.001 }, uT: { value: 0 },
  };
  const mat = cityMaterial(u, keep);
  const M = new Matrix4(), Q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), GRID_YAW), P = new Vector3(), S = new Vector3(), size = new Vector2();

  /* ---------- heights ---------- */
  // The shore: for each 50 m of v, the nearest u on land.
  const shore = new Map();
  const shoreAt = v => {
    const key = Math.round(v / 50);
    if (!shore.has(key)) { let s = 0; while (s < 16000 && !land(s, key * 50)) s += 25; shore.set(key, s); }
    return shore.get(key);
  };
  // Low on the shore, rising inland, highest at the cores; the far side falls a little.
  const ceiling = (pu, pv) => {
    const inland = Math.max(0, pu - shoreAt(pv));
    let top = shoreH + (inlandH - shoreH) * ease(0, ramp, inland) ** 1.3 * (1 - 0.3 * ease(6000, 10000, inland));
    for (const [cu, cv, cr, ch] of cores) top += ch * Math.exp(-((pu - cu) ** 2 + (pv - cv) ** 2) / (cr * cr)) * ease(0, ramp * 0.6, inland);
    return top;
  };

  /* ---------- the buildings ---------- */
  // Three builders, by LOD: full, middle and far.
  const out = [builder(), builder(), builder()];
  const lodAt = (pu, pv) => { const dist = Math.hypot(pu, pv); return dist < 3200 ? 0 : dist < 6500 ? 1 : 2; };
  // A box in a frame on the grid: x along u or along v, z across.
  const putter = (pu, pv, alongU, into) => /** @type {import('./models.js').Put} */ ((x, z, y, bw, bh, bd, kind, col) => {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const du = alongU ? x : z, dv = alongU ? z : x, wu = alongU ? bw : bd, wv = alongU ? bd : bw, [X, Z] = grid.xz(pu + du, pv + dv);
    // The grid's turn sends a box's x along v and its z along u.
    M.compose(P.set(X, y + bh / 2, Z), Q, S.set(wv, bh, wu));
    into.box(M, col, kind);
  });
  let count = 0;

  // Megastructures first: each takes a whole big block, at least 2.5 km from the next.
  // They stand clear of the cores, so they rise above their neighbours.
  const megaBlocks = new Set(), placed = [], kinds = Object.keys(MEGAS).sort(() => r() - 0.5);
  const big = EDGE_DISTRICTS.filter(d => d.cell >= 440).flatMap(d => grid.blocks(d.id).map(c => ({ d, c, o: r() })));
  for (const { d, c } of big.sort((a, b) => a.o - b.o)) {
    if (placed.length >= Math.min(megas, kinds.length)) break;
    const span = c.cell - c.road, b = Math.atan2(c.v, c.u);
    if (b < megaCone[0] || b > megaCone[1] || placed.some(([u, v]) => Math.hypot(c.u - u, c.v - v) < 2500)) continue;
    if (cores.some(([u, v, cr]) => Math.hypot(c.u - u, c.v - v) < cr * 1.2)) continue;
    if (![[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => land(c.u + x * span / 2, c.v + y * span / 2))) continue;
    const id = /** @type {keyof typeof MEGAS} */ (kinds[placed.length]), [lo, hi] = MEGAS[id], lod = lodAt(c.u, c.v), t = Math.round(225 + 25 * r());
    MEGA_KINDS[id](putter(c.u, c.v, r() < 0.5, out[lod]), span, span, lo + (hi - lo) * r(), r, lod, [t, t, t]);
    megaBlocks.add(`${d.id}:${c.j}:${c.k}`);
    placed.push([c.u, c.v]);
    count++;
  }

  for (const d of EDGE_DISTRICTS) for (const c of grid.blocks(d.id)) {
    if (megaBlocks.has(`${d.id}:${c.j}:${c.k}`)) continue;
    const span = c.cell - c.road, n = Math.max(1, Math.min(6, Math.round(span / d.lot))), gap = n > 1 ? Math.max(16, span * 0.09) : 0, ps = (span - gap * (n - 1)) / n;
    const taken = new Uint8Array(n * n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      if (taken[a * n + b]) continue;
      // A building may take two lots, or a square of four.
      const big = r(), na = big < 0.12 && a + 1 < n && !taken[(a + 1) * n + b] ? 2 : 1, nb = big < 0.3 && b + 1 < n && !taken[a * n + b + 1] && (na === 1 || !taken[(a + 1) * n + b + 1]) ? 2 : 1;
      for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) taken[(a + i) * n + b + j] = 1;
      const su = ps * na + gap * (na - 1), sv = ps * nb + gap * (nb - 1);
      const pu = c.u - span / 2 + a * (ps + gap) + su / 2, pv = c.v - span / 2 + b * (ps + gap) + sv / 2;
      // The whole footprint stands on land, or the lot stays open.
      if (![[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => land(pu + x * su / 2, pv + y * sv / 2))) continue;
      if (r() < plaza) continue;
      const top = ceiling(pu, pv), h = Math.max(12, top * (0.35 + 0.65 * r() ** 1.6)), lod = lodAt(pu, pv);
      // The long side runs along u or v, as the lot is.
      const alongU = su > sv || (su === sv && r() < 0.5), w = Math.max(su, sv), dd = Math.min(su, sv);
      const t = Math.round(205 + 45 * r());
      KINDS[pickKind(h, r)](putter(pu, pv, alongU, out[lod]), w, dd, h, r, lod, [t, t, t]);
      count++;
    }
  }

  /* ---------- the streets, then the draw calls ---------- */
  const ground = builder();
  drawRoads(grid, ground);
  let tris = 0;
  for (const b of [ground, ...out]) {
    const g = b.finish(keep), mesh = new Mesh(g.geometry, mat);
    mesh.frustumCulled = false;
    group.add(mesh);
    tris += g.tris;
  }
  // The shader needs the size of a pixel; the draw call knows it.
  /** @type {any} */ (group.children[0]).onBeforeRender = (renderer, scene, camera) => { u.uPx.value = 2 / (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y); };
  return { group, u, count, tris };
}
