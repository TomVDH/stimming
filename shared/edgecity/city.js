// @ts-check
// Edge City: a finished city of white slabs and monoliths on a street grid.
// It keeps the Megacity's methods: the street grid, the land test, merged boxes, the city shader.
// It is less mega: no giants, and the tallest tower stands about 1.3 km.
import { Group, Mesh, Matrix4, Quaternion, Vector3, Vector2 } from 'three';
import { makeGrid, drawRoads, GRID_YAW, AHEAD, RIGHT } from '../megacity/roads.js';
import { builder, cityMaterial, LAMP } from '../megacity/protos.js';
import { FACING, KINDS, MEGAS, MEGA_KINDS, pickKind } from './models.js';
import { makeWeb } from './web.js';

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
 * `count` (buildings), `tris`, and `lantern`: the place [x, y, z] of the lattice tower's roof lantern, or null.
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
 * @param {number[][]} [o.streets] A street web from a map, each [width, u0, v0, u1, v1, ...] in metres. With it, buildings line the streets and the grid goes.
 */
export function makeEdgeCity(U, keep, { seed = 2207, land = () => true, cores = [[6400, 1100, 1600, 1000]], shoreH = 30, inlandH = 340, ramp = 3200, plaza = 0.45, megas = 4, megaCone = [-Math.PI, Math.PI], fan = 3, streets = undefined } = {}) {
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
  const xz = (pu, pv) => [pu * AHEAD[0] + pv * RIGHT[0], pu * AHEAD[1] + pv * RIGHT[1]];
  // A box in a frame on the grid: x along u or along v, z across.
  const putter = (pu, pv, alongU, into) => /** @type {import('./models.js').Put} */ ((x, z, y, bw, bh, bd, kind, col) => {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const du = alongU ? x : z, dv = alongU ? z : x, wu = alongU ? bw : bd, wv = alongU ? bd : bw, [X, Z] = grid.xz(pu + du, pv + dv);
    // The grid's turn sends a box's x along v and its z along u.
    M.compose(P.set(X, y + bh / 2, Z), Q, S.set(wv, bh, wu));
    into.box(M, col, kind);
  });
  // A box in a frame at any turn: x runs at angle th from u toward v.
  const UP = new Vector3(0, 1, 0);
  const turned = (pu, pv, th, into) => {
    const c = Math.cos(th), s = Math.sin(th), dx = c * AHEAD[0] + s * RIGHT[0], dz = c * AHEAD[1] + s * RIGHT[1], q = new Quaternion().setFromAxisAngle(UP, Math.atan2(-dz, dx));
    return /** @type {import('./models.js').Put} */ ((x, z, y, bw, bh, bd, kind, col) => {
      if (bw <= 0 || bh <= 0 || bd <= 0) return;
      const [X, Z] = xz(pu + x * c - z * s, pv + x * s + z * c);
      M.compose(P.set(X, y + bh / 2, Z), q, S.set(bw, bh, bd));
      into.box(M, col, kind, { lamp: kind === LAMP });
    });
  };
  // Glass carries its building's tone in the green byte, so a shader can pick out a building.
  const tagged = (put, t) => /** @type {import('./models.js').Put} */ ((x, z, y, bw, bh, bd, kind, col) => put(x, z, y, bw, bh, bd, kind, col[0] < 3 ? [col[0], t, 0] : col));
  const onLand = (pu, pv, a, b, th = 0) => { const c = Math.cos(th), s = Math.sin(th); return [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => land(pu + x * a * c - y * b * s, pv + x * a * s + y * b * c)); };
  let count = 0, ground = null, lantern = /** @type {number[] | null} */ (null);
  const kinds = Object.keys(MEGAS).sort(() => r() - 0.5), placed = [];
  const megaOk = (pu, pv) => {
    const b = Math.atan2(pv, pu);
    return b >= megaCone[0] && b <= megaCone[1] && !placed.some(([u, v]) => Math.hypot(pu - u, pv - v) < 2500) && !cores.some(([u, v, cr]) => Math.hypot(pu - u, pv - v) < cr * 1.2);
  };
  const mega = (pu, pv, span, put) => {
    const id = /** @type {keyof typeof MEGAS} */ (kinds[placed.length]), [lo, hi] = MEGAS[id], lod = lodAt(pu, pv), t = Math.round(225 + 25 * r());
    // A facing kind turns its long side to the camera.
    const lamp = MEGA_KINDS[id](tagged(FACING.has(id) ? turned(pu, pv, Math.atan2(pv, pu) + Math.PI / 2, out[lod]) : put(out[lod]), t), span, span, lo + (hi - lo) * r(), r, lod, [t, t, t]);
    // A facing kind's plus z points at the camera.
    if (lamp) { const k = 1 - lamp[0] / Math.hypot(pu, pv), [X, Z] = xz(pu * k, pv * k); lantern = [X, lamp[1], Z]; }
    placed.push([pu, pv, span * 0.8]);
    count++;
  };

  if (streets) {
    /* ---------- a street web: buildings line the streets ---------- */
    const web = makeWeb(streets, land), SPAN = 380;
    // Megastructures first, on land in the cone; the streets under them go.
    for (let n = 0; n < 6000 && placed.length < Math.min(megas, kinds.length); n++) {
      const pu = r() * 15000, pv = -8000 + r() * 20000;
      if (!megaOk(pu, pv) || !onLand(pu, pv, SPAN / 2, SPAN / 2)) continue;
      const nb = web.nearest(pu, pv, 600), th = Math.atan2(nb.dv, nb.du);
      if (!onLand(pu, pv, SPAN / 2, SPAN / 2, th)) continue;
      mega(pu, pv, SPAN, into => turned(pu, pv, th, into));
      web.clear(pu, pv, SPAN * 0.75);
    }
    // One try for a building every few tens of metres; it turns to face its street.
    const clear = (pu, pv, th, a, b) => {
      const c = Math.cos(th), s = Math.sin(th);
      return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([x, y]) => web.nearest(pu + x * a * c - y * b * s, pv + x * a * s + y * b * c, 60).d > 4);
    };
    for (let pu0 = 0; pu0 < 15000;) {
      const st = pu0 < 4000 ? 90 : pu0 < 7500 ? 115 : 140;
      for (let pv0 = -8000; pv0 < 12000; pv0 += st) {
        const pu = pu0 + (r() - 0.5) * st * 0.5, pv = pv0 + (r() - 0.5) * st * 0.5;
        if (!land(pu, pv) || placed.some(([u, v, R]) => Math.hypot(pu - u, pv - v) < R)) continue;
        const nb = web.nearest(pu, pv, 300), room = nb.d - 6, th = Math.atan2(nb.dv, nb.du);
        // Far from any street is park or water; right on a street is no lot.
        if (nb.d >= 300 || room < 10 || r() < plaza) continue;
        let a = Math.min(st * 0.45, 20 + r() * st * 0.35), b = Math.min(room, st * 0.45, 12 + r() * st * 0.3), ok = false;
        // Shrink the footprint until every corner clears the streets.
        for (let k = 0; k < 3 && !(ok = clear(pu, pv, th, a, b)); k++) { a *= 0.75; b *= 0.75; }
        if (!ok || b < 6 || !onLand(pu, pv, a, b, th)) continue;
        // A tower stands at most seven times as tall as it is deep: no needles.
        const top = Math.min(ceiling(pu, pv), 14 * Math.min(a, b)), h = Math.max(12, top * (0.35 + 0.65 * r() ** 1.6)), lod = lodAt(pu, pv), t = Math.round(205 + 45 * r());
        KINDS[pickKind(h, r)](tagged(turned(pu, pv, a >= b ? th : th + Math.PI / 2, out[lod]), t), 2 * Math.max(a, b), 2 * Math.min(a, b), h, r, lod, [t, t, t]);
        count++;
      }
      pu0 += st;
    }
    ground = web.geometry(xz);
  } else {
    /* ---------- the grid: blocks split into lots ---------- */
    // Megastructures first: each takes a whole big block.
    const megaBlocks = new Set();
    const big = EDGE_DISTRICTS.filter(d => d.cell >= 440).flatMap(d => grid.blocks(d.id).map(c => ({ d, c, o: r() })));
    for (const { d, c } of big.sort((a, b) => a.o - b.o)) {
      if (placed.length >= Math.min(megas, kinds.length)) break;
      const span = c.cell - c.road;
      if (!megaOk(c.u, c.v) || !onLand(c.u, c.v, span / 2, span / 2)) continue;
      const along = r() < 0.5;
      mega(c.u, c.v, span, into => putter(c.u, c.v, along, into));
      megaBlocks.add(`${d.id}:${c.j}:${c.k}`);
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
        if (!onLand(pu, pv, su / 2, sv / 2)) continue;
        if (r() < plaza) continue;
        const top = ceiling(pu, pv), h = Math.max(12, top * (0.35 + 0.65 * r() ** 1.6)), lod = lodAt(pu, pv);
        // The long side runs along u or v, as the lot is.
        const alongU = su > sv || (su === sv && r() < 0.5), w = Math.max(su, sv), dd = Math.min(su, sv);
        const t = Math.round(205 + 45 * r());
        KINDS[pickKind(h, r)](tagged(putter(pu, pv, alongU, out[lod]), t), w, dd, h, r, lod, [t, t, t]);
        count++;
      }
    }
    const roads = builder();
    drawRoads(grid, roads);
    ground = roads.finish(keep);
  }

  /* ---------- the draw calls ---------- */
  let tris = 0;
  for (const g of [ground, ...out.map(b => b.finish(keep))]) {
    const mesh = new Mesh(keep(g.geometry), mat);
    mesh.frustumCulled = false;
    group.add(mesh);
    tris += g.tris;
  }
  // The shader needs the size of a pixel; the draw call knows it.
  /** @type {any} */ (group.children[0]).onBeforeRender = (renderer, scene, camera) => { u.uPx.value = 2 / (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y); };
  return { group, u, count, tris, lantern };
}
