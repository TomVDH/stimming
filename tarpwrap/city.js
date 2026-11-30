// Tarp wrap: the far city, as real 3D buildings on a street grid.
// The grid (roads.js) gives lots and roads. Each lot takes a bench model,
// folded to one lean geometry (protos.js) and drawn by instance.
import { Group, Mesh, InstancedMesh, Matrix4, Quaternion, Vector3, Vector2 } from 'three';
import { makeTower, TOWERS } from './models.js';
import { makeMidrise, MIDRISES } from './midrises.js';
import { makeGiant, GIANTS } from './giants.js';
import { makeLowrise, LOWRISES } from './lowrises.js';
import { makeWorks, WORKS } from './works.js';
import { builder, cityMaterial, lodOf, WALL } from './protos.js';
import { makeGrid, drawRoads, GRID_YAW } from './roads.js';

// A prototype: its district, its maker, and its class of scale for the LODs.
const proto = (d, make, set, ids, cls) => ids.map(id => ({ d, id, make, opt: set[id], cls }));
const PROTOS = [
  ...proto('near', makeLowrise, LOWRISES, ['lifted', 'tarped', 'stick', 'laneway', 'walkup', 'basement', 'reroof', 'church', 'burnt', 'yard'], 'near'),
  ...proto('mid', makeMidrise, MIDRISES, ['scaffold', 'steel', 'carpark', 'precast', 'balcony', 'timber', 'slipform', 'gutted', 'topdown', 'mastclimb', 'modular', 'brick', 'roofext'], 'mid'),
  ...proto('mid', makeWorks, WORKS, ['chimney', 'silo', 'watertower'], 'mid'),
  ...proto('tower', makeTower, TOWERS, ['slab', 'stepped', 'needle', 'early', 'tapered', 'core', 'megatall', 'diagrid', 'overhang', 'stalled'], 'tower'),
  ...proto('giant', makeGiant, GIANTS, ['legged', 'ziggurat', 'helix', 'stack', 'wall', 'ring', 'gate', 'cube', 'tripod', 'spire', 'mastfarm', 'bundle'], 'giant'),
];
// How tall each giant stands in the city, in metres.
const GIANT_TALL = { legged: 4900, ziggurat: 3300, helix: 3900, stack: 1900, wall: 1600, ring: 2900, gate: 3800, cube: 2700, tripod: 4300, spire: 5500, mastfarm: 4600, bundle: 3600 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Builds the city, all at once: about a fifth of a second.
 * `update` is kept for the page; nothing in the far city moves.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 */
export function makeCity(U, keep) {
  const r = rng(90210), group = new Group(), grid = makeGrid();
  const u = {
    uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam, uKeyD: U.uKeyD ?? { value: new Vector3(0, 1, 0) }, uKeyC: U.uKeyC ?? { value: new Vector3() },
    uCityFog: { value: 0.0011 }, uLampK: { value: 1 }, uWinK: { value: 1 }, uWrapK: { value: 1 }, uCloud: { value: 1300 }, uPx: { value: 0.001 },
  };
  const mat = cityMaterial(u, keep);
  const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), UP = new Vector3(0, 1, 0), size = new Vector2();

  /* ---------- the models, each folded to a geometry a LOD ---------- */
  // A model stays alive until its placements are known; then it folds again
  // at each level a placement needs.
  const fold = (p, level) => { const b = builder(); b.model(p.m.group, lodOf(p.cls, level)); return b.finish(keep); };
  for (const p of PROTOS) {
    p.trash = [];
    p.m = p.make(o => { p.trash.push(o); return o; }, { ...p.opt });
    p.m.top.rotation.y = 0.7;
    p.lods = [null, fold(p, 1), null];
    p.g = p.lods[1];
    p.plan = Math.max(p.g.foot[1] - p.g.foot[0], p.g.foot[3] - p.g.foot[2], 1);
    p.at = [];
  }

  /* ---------- who gets which blocks ---------- */
  // The city leans to the right: it is tallest there, and thin on the left.
  const lean = b => 0.4 + 0.8 * Math.exp(-(((b - 0.22) / 0.34) ** 2)), share = b => (lean(b) - 0.4) / 0.8;
  const of = d => PROTOS.filter(p => p.d === d), pick = d => { const list = of(d); return list[Math.floor(r() * list.length)]; };
  // A model grows to the size it wants, but never past its lot.
  const put = (p, lot, k) => p.at.push([lot, Math.min(k, lot.size * 0.94 / p.plan)]);
  // A tall model takes a square of blocks when one block is too small.
  const stand = (d, c, p, k, most) => {
    const n = Math.max(1, Math.min(most, Math.ceil((p.plan * k + c.road) / c.cell))), half = Math.floor((n - 1) / 2);
    const lot = grid.claim(d, c.j - half, c.k - half, n) ?? (most < 3 ? grid.claim(d, c.j, c.k, 1) : null);
    if (lot) put(p, lot, k);
    return lot;
  };
  // The giants go first: the best-placed blocks, one kind each.
  const far = grid.blocks('giant').map(c => [c, share(c.bearing) + r() * 0.7]).sort((a, b) => b[1] - a[1]);
  for (const p of of('giant')) for (const [c] of far) if (c.free && stand('giant', c, p, GIANT_TALL[p.id] / p.g.top, 3)) break;
  for (const c of grid.blocks('down')) if (r() < 0.1 + 0.3 * share(c.bearing)) { const p = pick('tower'); stand('down', c, p, (r() < 0.2 ? 1100 + r() * 500 : 520 + r() * r() * 700) * lean(c.bearing) / p.g.top, 2); }
  for (const c of grid.blocks('tower')) if (r() < 0.06 + 0.2 * share(c.bearing)) { const p = pick('tower'); stand('tower', c, p, (380 + r() * 380) * lean(c.bearing) / p.g.top, 2); }
  for (const c of grid.blocks('mid')) if (r() < 0.3) stand('mid', c, pick('mid'), 1 + r() * 0.6, 1);
  // The wrapped tower in main.js stands at (322, -72): its blocks stay clear.
  for (const c of grid.blocks('near')) if (Math.hypot(c.u - 322, c.v + 72) > 95 && r() < 0.7) stand('near', c, pick('near'), 1, 1);

  /* ---------- the ground: streets, lamps, plain blocks ---------- */
  const ground = builder();
  let count = drawRoads(grid, ground);
  // A free block may hold a plain building with lit windows.
  for (const [d, chance, low, high] of [['mid', 0.45, 12, 52], ['tower', 0.55, 20, 90], ['down', 0.55, 30, 170], ['giant', 0.3, 40, 260]]) for (const c of grid.blocks(d)) {
    if (!c.free || r() > chance) continue;
    const [x, z] = grid.xz(c.u, c.v), lot = c.cell - c.road, w = lot * (0.45 + r() * 0.4), dp = lot * (0.45 + r() * 0.4), tall = low + r() * r() * (high - low);
    M.compose(P.set(x, tall / 2, z), Q.setFromAxisAngle(UP, GRID_YAW), S.set(w, tall, dp));
    ground.box(M, [20, Math.floor(r() * 255), 0], WALL);
    count++;
  }
  const base = ground.finish(keep), streets = new Mesh(base.geometry, mat);
  streets.frustumCulled = false;
  // The shader needs the size of a pixel; the draw call knows it.
  streets.onBeforeRender = (renderer, scene, camera) => { u.uPx.value = 2 / (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y); };
  group.add(streets);
  let tris = base.tris;

  /* ---------- the buildings, one draw call a kind and LOD ---------- */
  // A building's LOD comes from how many metres of it one pixel covers.
  // The camera stays near the block, so the choice is made once.
  const PIXEL = 0.00085, level = (lot, k) => { const q = Math.hypot(lot.u, lot.v) * PIXEL / k; return q < 0.3 ? 0 : q < 0.9 ? 1 : 2; };
  const lods = [0, 0, 0];
  for (const p of PROTOS) {
    const [x0, x1, z0, z1] = p.g.foot;
    for (let l = 0; l < 3; l++) {
      const here = p.at.filter(([lot, k]) => level(lot, k) === l);
      if (!here.length) continue;
      const g = p.lods[l] ?? (p.lods[l] = fold(p, l)), mesh = new InstancedMesh(g.geometry, mat, here.length);
      here.forEach(([lot, k], i) => {
        const yaw = GRID_YAW + Math.floor(r() * 4) * Math.PI / 2, [x, z] = grid.xz(lot.u, lot.v), c = Math.cos(yaw), s = Math.sin(yaw), cx = (x0 + x1) / 2 * k, cz = (z0 + z1) / 2 * k;
        // The plan's own centre goes to the lot's centre.
        M.compose(P.set(x - (cx * c + cz * s), 0.2, z - (-cx * s + cz * c)), Q.setFromAxisAngle(UP, yaw), S.set(k, k, k));
        mesh.setMatrixAt(i, M);
      });
      mesh.frustumCulled = false;
      group.add(mesh);
      count += here.length;
      tris += g.tris * here.length;
      lods[l] += here.length;
    }
    // A level that no placement needs is never drawn: free it.
    if (!p.at.some(([lot, k]) => level(lot, k) === 1)) p.lods[1].geometry.dispose();
    p.trash.forEach(o => o.dispose());
    p.m = p.trash = null;
  }
  return { group, u, update() {}, get count() { return count; }, get tris() { return tris; }, lods };
}
