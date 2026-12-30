// The traffic on the streets that cross the alley.
// The drivers are shared/trafficsim.js. The cars and the trolleybus are shared/vehicles.
// Metres and seconds. A lane's s runs from its start; a car's s is its front bumper.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chance, comeIn, follow } from '../shared/trafficsim.js';
import { FLOW } from './view-dev.js';
import { CAR, COACH } from '../shared/vehicles/sizes.js';
import { makeCar } from '../shared/vehicles/car.js';
import { coach, trolleyPoles } from '../shared/vehicles/coach.js';
import { makeKit } from '../shared/vehicles/kit.js';

export const KINDS = ['sedan', 'hatch', 'suv', 'van', 'pickup', 'small', 'evhatch'];
// Most cars here are white, grey or black.
const COATS = [0xc9cac8, 0xb9bbbb, 0x8b8f92, 0x54585c, 0x24272a, 0x17191b, 0x1f3049, 0x5e1a18, 0x2d4036, 0x9a8f7a];
// Each street by its distance: cars an hour in one lane at the evening peak, the speed most drive, and the cars in a group.
// Commercial Diversion is a main road at 50 km/h, and its traffic lights send cars in groups.
// The other three are local streets at 30. Vancouver aims for under 50 cars an hour on a bike street, both ways.
const STREETS = { 184: [430, 13.6, 7], 249: [28, 9, 1], 415: [22, 8.5, 1], 519: [24, 8.5, 1] };
// How busy the streets are at an hour, against the evening peak.
const HOURS = [[0, 0.14], [2, 0.05], [4.5, 0.05], [6, 0.3], [8, 0.92], [10, 0.68], [13, 0.76], [15.5, 0.92], [17, 1], [19, 0.76], [21, 0.46], [23, 0.24], [24, 0.14]];
export function busyAt(hour) {
  const h = ((hour % 24) + 24) % 24, i = HOURS.findIndex(([at]) => at > h), [a, p] = HOURS[i - 1], [b, q] = HOURS[i];
  return p + (q - p) * (h - a) / (b - a);
}
const MOVES = { top: 15.5, a: 1.4, b: 2.2, side: 2 }, BUS = { top: 12.5, a: 0.9, b: 1.6, side: 1.4 };
// The trolleybus's middle axle point lies this far behind its front bumper.
const NOSE = (COACH.first + COACH.solo.second) / 2;
/** How many cars of one kind can show at once. */
export const POOL = 6;
/** The drivers on all lanes. Pure: the same seed gives the same traffic. */
export function makeFlow(streets, seed = 94) {
  const rnd = chance(seed), pick = list => list[Math.floor(rnd() * list.length)];
  const lanes = streets.flatMap(({ far, drive, step, lanes: both }) => both.map((points, way) => {
    const [hourly, top, group] = STREETS[far] ?? [30, 9, 1], every = 3600 / hourly;
    return { far, way, drive, step, points, every, top, group, left: 0, long: (points.length - 1) * step, cars: [], due: every * group * 0.5 * rnd() };
  }));
  let time = 0, bus = null, busDue = 50, busy = 1;
  /** The seconds to the next car: a short gap in a group, or the wait for the next group. */
  function wait(lane) {
    if (lane.left > 0) { lane.left--; return 1.8 + 2.4 * rnd(); }
    const cars = 1 + Math.floor(rnd() * lane.group);
    lane.left = cars - 1;
    return lane.every * cars * (0.4 + 1.2 * rnd()) / (busy * FLOW.cars);
  }
  const slots = Object.fromEntries(KINDS.map(k => [k, new Set()]));
  function enter(lane) {
    const last = lane.cars.at(-1), ahead = last ? { gap: last.s - last.long, v: last.v } : { gap: 1e3, v: lane.top };
    if (ahead.gap < 6) return false;
    const isBus = lane.drive && !bus && time > busDue, kind = isBus ? 'coach' : pick(KINDS);
    let slot = 0;
    if (!isBus) {
      while (slots[kind].has(slot)) slot++;
      if (slot >= POOL) return false;
      slots[kind].add(slot);
    }
    const moves = isBus ? BUS : MOVES, keen = 0.9 + 0.2 * rnd(), top = Math.min(lane.top * keen, moves.top);
    const car = { kind, slot, moves, keen, top, paint: pick(COATS), long: isBus ? COACH.solo.long : CAR[kind].L, s: 0, v: comeIn(ahead, moves, top), a: 0, think: 0 };
    if (isBus) bus = car;
    lane.cars.push(car);
    return true;
  }
  function step(dt) {
    time += dt;
    for (const lane of lanes) {
      lane.cars.forEach((car, i) => {
        const next = lane.cars[i - 1], top = car.top * FLOW.speed;
        follow(car, next ? { gap: next.s - next.long - car.s, v: next.v } : { gap: 1e3, v: top }, car.moves, top, dt, rnd);
      });
      const first = lane.cars[0];
      if (first && first.s - first.long > lane.long) {
        lane.cars.shift();
        if (first === bus) { bus = null; busDue = time + (170 + 130 * rnd()) / Math.max(busy, 0.4); } else slots[first.kind].delete(first.slot);
      }
      if (time >= lane.due && FLOW.cars > 0) lane.due = enter(lane) ? time + wait(lane) : time + 0.5;
    }
  }
  /** Runs dt seconds on, in short steps. */
  const run = dt => { for (let left = dt; left > 1e-6; left -= 0.05) step(Math.min(left, 0.05)); };
  // The picture opens with a car in the alley's view of the first street.
  run(40);
  const near = lanes.filter(l => l.far === lanes[0].far), seen = () => near.some(l => l.cars.some(c => Math.abs(c.s - c.long / 2 - l.long / 2) < 1.2));
  for (let i = 0; i < 8000 && near.length && !seen(); i++) step(0.05);
  return { lanes, run, /** How busy the streets are, 0 to 1. */ set busy(v) { busy = v; } };
}

/** The point and the way ahead at s metres on a lane. */
export function poseAt({ points, step }, s, at, ahead) {
  const t = s / step, i = Math.min(points.length - 2, Math.max(0, Math.floor(t))), [a, b] = [points[i], points[i + 1]];
  at.set(...a.map((v, k) => v + (b[k] - v) * (t - i)));
  return ahead.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
}

/** Gives a geometry one colour and one finish: rough, metal, share of the car's own paint, its own light. */
function coat(g, rgb, fin) {
  const p = g.index ? g.toNonIndexed() : g.clone(), n = p.attributes.position.count, Attr = p.attributes.position.constructor;
  for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k);
  p.setAttribute('color', new Attr(new Float32Array(n * 3).map((_, i) => rgb[i % 3]), 3));
  p.setAttribute('fin', new Attr(new Float32Array(n * 4).map((_, i) => fin[i % 4]), 4));
  return p;
}

/** One far car as one geometry, and the soft dark under it. */
function oneCar(kind) {
  const { group, body, length } = makeCar(o => o, { kind, paint: 0xffffff, seed: 58, far: true }), parts = [];
  let pad = null;
  for (const m of group.children) {
    m.updateMatrix();
    const g = m.geometry.clone().applyMatrix4(m.matrix), { color, roughness, metalness } = m.material;
    if (m.material.isMeshBasicMaterial) { pad = { geometry: g, material: m.material }; continue; }
    const red = color.r > 3 * color.g && m.material !== body, p = coat(g, color.toArray(), [roughness, metalness * 0.7, m.material === body ? 1 : 0, red ? 5 : 0]);
    if (color.getHex() === 0x969a9f) {
      // The bright parts at the front are the headlamps.
      const { position, color: c, fin } = p.attributes;
      for (let i = 0; i < position.count; i++) if (position.getX(i) > length / 2 - 0.45 && position.getY(i) > 0.45) { c.setXYZ(i, 0.95, 0.88, 0.74); fin.setXYZW(i, 0.2, 0, 0, 9); }
    }
    parts.push(p);
  }
  return { body: mergeGeometries(parts), pad };
}

/** The trolleybus with its poles up, as one geometry. */
function oneBus() {
  const look = Object.fromEntries(['mirror', 'inside', 'lamps', 'glass', 'tint'].map(k => [k, { value: 0 }])), got = [], keep = o => o;
  const kit = makeKit(look, { keep, add: m => got.push(m), room: null });
  kit(1, coach);
  const poles = got.length;
  kit(1, () => trolleyPoles());
  return mergeGeometries(got.map((m, i) => {
    const g = m.geometry, fin = g.attributes.aFin;
    if (i >= poles) g.translate(NOSE - COACH.solo.pole, 0, 0);
    // The windows close the body, and the lamps inside light them at night.
    if (!fin) return coat(g, [0.055, 0.050, 0.042], [0.1, 0, 0, 8]);
    const p = coat(g, [0, 0, 0], [0, 0, 0, 0]);
    p.attributes.color.array.set(g.attributes.color.array);
    for (let k = 0; k < fin.count; k++) p.attributes.fin.setXYZW(k, fin.getX(k), fin.getY(k), 0, fin.getW(k) * 4);
    return p;
  }));
}

/** Puts the parked cars and the traffic in the scene. u.lamp is the lamps' level. */
export function makeTraffic(G, T, scene, head, u) {
  const { attribute, mix, vec4 } = T, flow = makeFlow(head.streets);
  // The bus and the parked cars are copies too, with no paint of their own, so all of them share one shader.
  const c = attribute('color', 'vec3'), fin = attribute('fin', 'vec4');
  const paint = Object.assign(new G.MeshStandardNodeMaterial(), { colorNode: vec4(mix(c, attribute('paint', 'vec3'), fin.z), 1), roughnessNode: fin.x, metalnessNode: fin.y, emissiveNode: c.mul(fin.w).mul(u.lamp) });
  const tinted = (g, n) => { const tint = new G.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('paint', tint); return tint; };
  const colour = new G.Color(), at = new G.Vector3(), x = new G.Vector3(), y = new G.Vector3(0, 1, 0), z = new G.Vector3(), up = new G.Vector3(), place = new G.Matrix4();
  // A copy that is off the road waits under the ground.
  const away = new G.Matrix4().makeTranslation(0, -4000, 0);
  const add = (g, m, n) => {
    const mesh = new G.InstancedMesh(g, m, n);
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, away);
    mesh.count = n === 1 ? 1 : 0;
    mesh.instanceMatrix.setUsage(G.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const models = Object.fromEntries(KINDS.map(k => [k, oneCar(k)])), sets = {};
  for (const k of KINDS) {
    const g = models[k].body.clone(), tint = tinted(g, POOL);
    sets[k] = { mesh: add(g, paint, POOL), tint, pad: add(models[k].pad.geometry, models[k].pad.material, POOL) };
    sets[k].mesh.name = `traffic ${k}`;
    sets[k].pad.receiveShadow = false;
  }
  const coachBody = oneBus();
  tinted(coachBody, 1);
  const bus = add(coachBody, paint, 1);
  bus.name = 'traffic coach';

  // The parked cars never move, so they join into one mesh that casts shadows.
  const rnd = chance(12), spots = Object.entries(head.places).filter(([k]) => k.startsWith('parked ')).map(([, p]) => p);
  const still = spots.map((p, i) => {
    const kind = KINDS[(i * 3 + 1) % KINDS.length], own = colour.set(COATS[Math.floor(rnd() * COATS.length)]).toArray(), g = models[kind].body.clone(), { color, fin } = g.attributes;
    x.set(...p.ahead); up.set(...p.up); z.crossVectors(x, up);
    g.applyMatrix4(place.makeBasis(x, up, z).setPosition(...p.at));
    for (let k = 0; k < fin.count; k++) { if (fin.getZ(k)) color.setXYZ(k, ...own); fin.setZ(k, 0); fin.setW(k, 0); }
    return g;
  });
  if (still.length) {
    const g = mergeGeometries(still);
    tinted(g, 1);
    const mesh = new G.InstancedMesh(g, paint, 1);
    mesh.setMatrixAt(0, new G.Matrix4());
    Object.assign(mesh, { name: 'parked', castShadow: true, receiveShadow: true, frustumCulled: false });
    scene.add(mesh);
  }

  // One real light goes with the car that is nearest to the alley on each of the two near streets.
  // It stays out of the scene, so it costs nothing outside the streets.
  const beams = [...new Set(flow.lanes.map(l => l.far))].slice(0, 2).map(far => {
    const lamp = new G.SpotLight(new G.Color(1, 0.86, 0.66), 0, 30, 0.42, 0.9, 2);
    lamp.name = `headlamps ${far}`;
    return { far, lamp };
  });

  /** Moves the copies to their cars. */
  function show() {
    // Keep each driver's slot for motion vectors. Skip the unused tail.
    for (const k of KINDS) {
      const { mesh, pad } = sets[k];
      for (let i = 0; i < mesh.count; i++) { mesh.setMatrixAt(i, away); pad.setMatrixAt(i, away); }
      mesh.count = 0;
    }
    bus.visible = false;
    for (const b of beams) b.best = Infinity;
    for (const lane of flow.lanes) for (const car of lane.cars) {
      const isBus = car.kind === 'coach', mid = car.s - (isBus ? NOSE : car.long / 2);
      poseAt(lane, mid, at, x);
      z.crossVectors(x, y).normalize();
      up.crossVectors(z, x);
      place.makeBasis(x, up, z).setPosition(at);
      if (isBus) { bus.visible = true; bus.setMatrixAt(0, place); }
      else {
        const set = sets[car.kind];
        set.mesh.count = Math.max(set.mesh.count, car.slot + 1);
        set.mesh.setMatrixAt(car.slot, place);
        set.pad.setMatrixAt(car.slot, place);
        colour.set(car.paint).toArray(set.tint.array, car.slot * 3);
      }
      const off = Math.abs(mid - lane.long / 2), b = beams.find(q => q.far === lane.far);
      if (b && off < b.best) {
        b.best = off;
        b.lamp.position.copy(at).addScaledVector(x, car.long / 2).addScaledVector(up, 0.75);
        b.lamp.target.position.copy(at).addScaledVector(x, car.long / 2 + 9);
      }
    }
    // The light fades out behind the houses, so its change of car never shows.
    for (const { lamp, best } of beams) {
      lamp.updateMatrixWorld();
      lamp.target.updateMatrixWorld();
      lamp.intensity = u.lamp.value * 420 * Math.min(1, Math.max(0, (26 - best) / 8));
    }
    for (const k of KINDS) {
      const { mesh, pad, tint } = sets[k];
      pad.count = mesh.count;
      mesh.visible = pad.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = pad.instanceMatrix.needsUpdate = tint.needsUpdate = true;
    }
    if (bus.visible) bus.instanceMatrix.needsUpdate = true;
  }
  show();
  return { flow, show, beams: beams.map(b => b.lamp), materials: [paint], hour(h) { flow.busy = busyAt(h); }, run(dt) { flow.run(dt); show(); } };
}
