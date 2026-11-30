// Tarp wrap: the far city, as real 3D buildings on a street grid.
// The grid (roads.js) gives lots and roads. Each lot takes a bench model,
// folded to one lean geometry (protos.js) and drawn by instance.
import { Group, Mesh, InstancedMesh, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, Vector2, ShaderChunk } from 'three';
import { makeTower, TOWERS } from './models.js';
import { makeMidrise, MIDRISES } from './midrises.js';
import { makeGiant, GIANTS } from './giants.js';
import { makeLowrise, LOWRISES } from './lowrises.js';
import { makeWorks, WORKS } from './works.js';
import { makeVehicle, STREET, TRUCKS } from './vehicles.js';
import { makeAtmos } from './atmos.js';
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
// The front row: full bench models beside the hero block, in the scene's own
// units. Each stands short of the grid, which starts 110 m ahead.
const FRONT = [
  { make: makeTower, opt: TOWERS.slab, x: 18.5, z: -41.5, yaw: 0 },
  { make: makeMidrise, opt: MIDRISES.roofext, x: -23.9, z: -83.3, yaw: 0 },
  { make: makeMidrise, opt: MIDRISES.steel, x: 74, z: -4, yaw: 0 },
];
// The scene's fog is thick; the front row sees this share of it.
const FRONT_HAZE = 0.4;
// How tall each giant stands in the city, in metres.
const GIANT_TALL = { legged: 4900, ziggurat: 3300, helix: 3900, stack: 1900, wall: 1600, ring: 2900, gate: 3800, cube: 2700, tripod: 4300, spire: 5500, mastfarm: 4600, bundle: 3600 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Builds the city, all at once: about a fifth of a second.
 * `update(t)` passes the page's clock on: it drives the traffic.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 */
export function makeCity(U, keep) {
  const r = rng(90210), group = new Group(), grid = makeGrid();
  const u = {
    uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam, uKeyD: U.uKeyD ?? { value: new Vector3(0, 1, 0) }, uKeyC: U.uKeyC ?? { value: new Vector3() },
    uCityFog: { value: 0.0011 }, uLampK: { value: 1 }, uWinK: { value: 1 }, uWrapK: { value: 1 }, uCloud: { value: 1300 }, uPx: { value: 0.001 }, uT: { value: 0 },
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
  const ground = builder(), bare = [], roofs = [];
  let count = drawRoads(grid, ground);
  // A free block may hold a plain building with lit windows.
  for (const [d, chance, low, high] of [['mid', 0.45, 12, 52], ['tower', 0.55, 20, 90], ['down', 0.55, 30, 170], ['giant', 0.3, 40, 260]]) for (const c of grid.blocks(d)) {
    if (!c.free) continue;
    // A block that stays bare may take a prop that stands on the ground.
    if (r() > chance) { bare.push([c, d]); continue; }
    const [x, z] = grid.xz(c.u, c.v), lot = c.cell - c.road, w = lot * (0.45 + r() * 0.4), dp = lot * (0.45 + r() * 0.4), tall = low + r() * r() * (high - low);
    M.compose(P.set(x, tall / 2, z), Q.setFromAxisAngle(UP, GRID_YAW), S.set(w, tall, dp));
    ground.box(M, [20, Math.floor(r() * 255), 0], WALL);
    roofs.push([x, tall, z, d]);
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

  /* ---------- the traffic ---------- */
  // Each street run carries vehicles in both lanes; the shader drives them.
  // A vehicle keeps to the right, loops its run, and never stops at a crossing.
  const KINDS = [...Object.keys(STREET), ...Object.keys(STREET), ...Object.keys(TRUCKS), 'dumper', 'loader', 'roller'];
  // Metres of street to each vehicle, by district; the giants' streets stay empty.
  const GAP = { near: 55, mid: 95, tower: 150, down: 240 }, fleet = new Map();
  let cars = 0;
  for (const road of grid.roads()) {
    const gap = GAP[road.d.id];
    if (!gap) continue;
    const [ax, az] = grid.xz(road.u0, road.v0), [bx, bz] = grid.xz(road.u1, road.v1), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, k = road.d.road / 12;
    for (let i = 0, n = Math.floor(len / gap * (0.5 + r())); i < n; i++) {
      const fwd = r() < 0.5, parked = r() < (road.d.id === 'near' ? 0.5 : 0.12), s = fwd ? 1 : -1, id = KINDS[Math.floor(r() * KINDS.length)], near = road.d.id === 'near';
      // A parked one stands at the kerb; a moving one keeps to its lane.
      const off = (parked ? road.width / 2 - 1.3 * k : road.width / 4) * s, key = id + (near ? 1 : 2);
      M.compose(P.set((fwd ? ax : bx) - dz * off, 0.34, (fwd ? az : bz) + dx * off), Q.setFromAxisAngle(UP, Math.atan2(-dz * s, dx * s)), S.set(k, k, k));
      if (!fleet.has(key)) fleet.set(key, { id, level: near ? 1 : 2, mats: [], runs: [] });
      const f = fleet.get(key);
      f.mats.push(...M.elements);
      // Big things move slowly: 6 to 14 m/s, a truck slower than a car.
      f.runs.push(parked ? 0 : (id in STREET ? 9 + r() * 5 : 6 + r() * 4), len, r() * len, 0);
      cars++;
    }
  }
  for (const f of fleet.values()) {
    const trash = [], b = builder(), m = makeVehicle(o => { trash.push(o); return o; }, { kind: f.id });
    b.model(m.group, lodOf('near', f.level));
    trash.forEach(o => o.dispose());
    const g = b.finish(keep), mesh = new InstancedMesh(g.geometry, mat, f.mats.length / 16);
    mesh.instanceMatrix.array.set(f.mats);
    g.geometry.setAttribute('aRun', new InstancedBufferAttribute(new Float32Array(f.runs), 4));
    mesh.frustumCulled = false;
    group.add(mesh);
    tris += g.tris * mesh.count;
  }
  count += cars;

  /* ---------- the props for the air ---------- */
  // Beams, strobes, flames and steam: on bare blocks and on plain roofs.
  // A far prop is built bigger, so its light still reads.
  const SIZE = { mid: 1.6, tower: 3, down: 5, giant: 8 }, props = [];
  const prop = (kind, x, y, z, d) => {
    const a = makeAtmos(keep, { kind, seed: props.length + 3 }, u), b = builder(), g = new Group();
    // The still body folds into the city's own shader; the live part stays whole.
    b.model(a.body, lodOf('mid', 1));
    const body = new Mesh(b.finish(keep).geometry, mat);
    body.frustumCulled = false;
    a.live.traverse(o => { if (o.material) o.material.fog = false; });
    g.add(body, a.live);
    g.position.set(x, y, z);
    g.rotation.y = GRID_YAW + r() * 6.283;
    g.scale.setScalar(SIZE[d]);
    group.add(g);
    props.push(a);
    count++;
  };
  const take = (list, ok) => { for (let n = 0; n < 60; n++) { const i = Math.floor(r() * list.length); if (list[i] && ok(list[i])) return list.splice(i, 1)[0]; } return null; };
  // On the ground, three of each; the big beams stand in the middle distance.
  for (const kind of ['searchlights', 'beacon', 'flare', 'floodtower', 'steam', 'welders', 'balloon', 'runway']) for (let n = 0; n < 3; n++) {
    const far = kind === 'welders' || kind === 'runway' || kind === 'floodtower' ? 'mid' : n ? 'tower' : 'mid', hit = take(bare, ([, d]) => d === far);
    if (hit) { const [x, z] = grid.xz(hit[0].u, hit[0].v); prop(kind, x, 0.2, z, hit[1]); }
  }
  // On plain roofs, three of each.
  for (const kind of ['skylaser', 'strobes', 'helipad', 'screen']) for (let n = 0; n < 3; n++) {
    const hit = take(roofs, ([, , , d]) => d === (n ? 'tower' : 'down'));
    if (hit) prop(kind, hit[0], hit[1], hit[2], hit[3]);
  }

  /* ---------- the front row ---------- */
  // Full models in their own materials, lit by the scene like the hero block.
  const front = new Group(), slew = [];
  const thin = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', ShaderChunk.fog_fragment.replace('fogDensity * fogDensity', `fogDensity * fogDensity * ${(FRONT_HAZE * FRONT_HAZE).toFixed(3)}`)); };
  for (const f of FRONT) {
    const m = f.make(keep, { ...f.opt });
    m.group.position.set(f.x, 0, f.z);
    m.group.rotation.y = f.yaw;
    m.group.traverse(o => { if (o.material && !o.material.userData.front) { o.material.userData.front = true; o.material.onBeforeCompile = thin; o.material.customProgramCacheKey = () => 'front'; } });
    front.add(m.group);
    slew.push(m.top);
    count++;
  }
  group.add(front);
  // The page scales and turns the city group; the front row must not follow.
  // The scale is the same on x and z, so the turn and the scale undo in turn.
  const hold = () => { front.scale.set(1 / group.scale.x, 1 / group.scale.y, 1 / group.scale.z); front.rotation.y = -group.rotation.y; };
  // A parked crane slews free: slow, wide, with a small second sway.
  const swing = t => slew.forEach((top, i) => { top.rotation.y = 0.95 * Math.sin(t * 0.09 + i * 2.1) + 0.14 * Math.sin(t * 0.23 + 1 + i); });
  swing(0);
  // The page's clock drives the traffic, the props and the front cranes.
  return { group, u, update(t) { u.uT.value = t; hold(); swing(t); for (const a of props) a.update(t); }, get count() { return count; }, get tris() { return tris; }, lods, cars };
}
