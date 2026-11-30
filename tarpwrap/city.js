// Tarp wrap: the far city, as real 3D buildings on a street grid.
// The grid (roads.js) gives lots and roads. Each lot takes a bench model,
// folded to one lean geometry (protos.js) and drawn by instance.
import { Group, Mesh, InstancedMesh, Matrix4, Quaternion, Vector3, Vector2 } from 'three';
import { makeTower, TOWERS } from './models.js';
import { makeMidrise, MIDRISES } from './midrises.js';
import { makeGiant, GIANTS } from './giants.js';
import { makeLowrise, LOWRISES } from './lowrises.js';
import { makeWorks, WORKS } from './works.js';
import { builder, cityMaterial, WALL } from './protos.js';
import { makeGrid, drawRoads, GRID_YAW } from './roads.js';

// A prototype: its district, its maker, and the parts too small to keep.
const proto = (d, make, set, ids, lod) => ids.map(id => ({ d, id, make, opt: set[id], lod, lots: [] }));
const PROTOS = [
  ...proto('near', makeLowrise, LOWRISES, ['lifted', 'tarped', 'stick', 'laneway', 'walkup', 'basement', 'reroof', 'church', 'burnt', 'yard'], { rMin: 0.02, sMin: 0.12 }),
  ...proto('mid', makeMidrise, MIDRISES, ['scaffold', 'steel', 'carpark', 'precast', 'balcony', 'timber', 'slipform', 'gutted', 'topdown', 'mastclimb', 'modular', 'brick', 'roofext'], { rMin: 0.03, sMin: 0.3 }),
  ...proto('mid', makeWorks, WORKS, ['chimney', 'silo', 'watertower'], { rMin: 0.03, sMin: 0.3 }),
  ...proto('tower', makeTower, TOWERS, ['slab', 'stepped', 'needle', 'early', 'tapered', 'core', 'megatall', 'diagrid', 'overhang', 'stalled'], { rMin: 0.035, sMin: 0.5 }),
  ...proto('giant', makeGiant, GIANTS, ['legged', 'ziggurat', 'helix', 'stack', 'wall', 'ring', 'gate', 'cube', 'tripod', 'spire', 'mastfarm', 'bundle'], { rMin: 0.12, sMin: 1.6 }),
];
// How tall each giant stands in the city, in metres.
const GIANT_TALL = { legged: 4900, ziggurat: 3300, helix: 3900, stack: 1900, wall: 1600, ring: 2900, gate: 3800, cube: 2700, tripod: 4300, spire: 5500, mastfarm: 4600, bundle: 3600 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Builds the city.
 * The buildings arrive over the first frames: `update` adds one kind a call.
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

  /* ---------- who gets which lot ---------- */
  // The city leans to the right: it is tallest there, and thin on the left.
  const lean = b => 0.4 + 0.8 * Math.exp(-(((b - 0.22) / 0.34) ** 2)), share = b => (lean(b) - 0.4) / 0.8;
  const of = d => PROTOS.filter(p => p.d === d), pick = d => { const list = of(d); return list[Math.floor(r() * list.length)]; };
  for (const p of PROTOS) p.lots = [];
  const ground = builder(), fill = [];
  let count = 0;
  for (const lot of grid.lots) {
    const b = lot.bearing;
    // The wrapped tower in main.js stands here: its lots stay clear.
    if (Math.hypot(lot.u - 322, lot.v + 72) < 95) continue;
    if (lot.d === 'near') { if (r() < 0.7) pick('near').lots.push({ ...lot, tall: 0 }); }
    else if (lot.d === 'mid') { if (r() < 0.3) pick('mid').lots.push({ ...lot, tall: -(1 + r() * 0.6) }); else if (r() < 0.45) fill.push([lot, 12 + r() * 40]); }
    else if (lot.d === 'tower') { if (r() < 0.1 + 0.34 * share(b)) pick('tower').lots.push({ ...lot, tall: (380 + r() * 380) * lean(b) }); else if (r() < 0.35) fill.push([lot, 30 + r() * 80]); }
    else if (lot.d === 'down') { if (r() < 0.16 + 0.55 * share(b)) pick('tower').lots.push({ ...lot, tall: (r() < 0.2 ? 1100 + r() * 500 : 520 + r() * r() * 700) * lean(b) }); else if (r() < 0.3) fill.push([lot, 70 + r() * 200]); }
  }
  // The giants take the far lots: the best-placed first, one kind each.
  const far = grid.lots.filter(l => l.d === 'giant').map(l => [l, share(l.bearing) + r() * 0.7]).sort((a, b) => b[1] - a[1]);
  of('giant').forEach((p, i) => { if (far[i]) p.lots.push({ ...far[i][0], tall: GIANT_TALL[p.id] }); });

  /* ---------- the ground: roads, lamps, plain blocks ---------- */
  drawRoads(grid, ground);
  // A lot with no model may hold a plain block with lit windows.
  for (const [lot, tall] of fill) {
    const [x, z] = grid.xz(lot.u, lot.v), w = lot.size * (0.5 + r() * 0.35), d = lot.size * (0.5 + r() * 0.35);
    M.compose(P.set(x, tall / 2, z), Q.setFromAxisAngle(UP, GRID_YAW), S.set(w, tall, d));
    ground.box(M, [20, Math.floor(r() * 255), 0], WALL);
  }
  const base = ground.finish(keep), streets = new Mesh(base.geometry, mat);
  streets.frustumCulled = false;
  // The shader needs the size of a pixel; the draw call knows it.
  streets.onBeforeRender = (renderer, scene, camera) => { u.uPx.value = 2 / (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y); };
  group.add(streets);
  count += fill.length + grid.roads.length;
  let tris = base.tris;

  /* ---------- the buildings, one kind a frame ---------- */
  const queue = PROTOS.filter(p => p.lots.length);
  function next() {
    const p = queue.shift(), trash = [], local = o => { trash.push(o); return o; };
    const m = p.make(local, { ...p.opt }), b = builder();
    m.top.rotation.y = 0.7;
    b.model(m.group, p.lod);
    trash.forEach(o => o.dispose());
    const g = b.finish(keep), [x0, x1, z0, z1] = g.foot, plan = Math.max(x1 - x0, z1 - z0, 1), mesh = new InstancedMesh(g.geometry, mat, p.lots.length);
    p.lots.forEach((lot, i) => {
      // A model grows to its height, but never past its lot.
      const fit = lot.size * 0.94 / plan, k = lot.tall > 0 ? Math.min(lot.tall / g.top, fit) : Math.min(lot.tall < 0 ? -lot.tall : 1, fit);
      const yaw = GRID_YAW + Math.floor(r() * 4) * Math.PI / 2, [x, z] = grid.xz(lot.u, lot.v), c = Math.cos(yaw), s = Math.sin(yaw), cx = (x0 + x1) / 2 * k, cz = (z0 + z1) / 2 * k;
      // The plan's own centre goes to the lot's centre.
      M.compose(P.set(x - (cx * c + cz * s), 0.2, z - (-cx * s + cz * c)), Q.setFromAxisAngle(UP, yaw), S.set(k, k, k));
      mesh.setMatrixAt(i, M);
    });
    mesh.frustumCulled = false;
    group.add(mesh);
    count += p.lots.length;
    tris += g.tris * p.lots.length;
  }
  return { group, u, update() { if (queue.length) next(); }, get count() { return count; }, get tris() { return tris; }, get waiting() { return queue.length; } };
}
