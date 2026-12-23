/* ---------- people ---------- */
// Flat soft shapes, not modelled bodies.
// Stop-motion on twos: each figure jumps 12 times a second at 24 fps,
// sits a few millimetres off true each step, and trails a smear of 12 echoes.
import { reduced } from '../../../shared/stim.js';
import { S } from '../world/measures.ts';
import { HALL } from '../world/farside.ts';
import { BUS_Z, SHELTER } from '../world/busstop.ts';
import { type Vec2 } from '../values.ts';
import { act } from '../util.ts';
import { type ParkSpot, type Person, type RackSlot } from '../types.ts';
import { game } from '../state.ts';
import { sfxCough } from '../sound/sound.ts';
import { wx } from '../sky/weather.ts';
import { rnd } from '../palette.ts';
import { camera, fGait, fPos, fPose, fScale, fVar, QUEUE, RACK, sAttr, sAttr2, staff, traffic, U, wells } from '../main.ts';
import { emit, smooth } from '../fx/steam.ts';
export const ECHO = 12, FIGS = 30, STEP = 12, SHUTTER = 0.16;
// The window light at a point, as the shaders see it.
export function apMaskJS(x: number, y: number, z: number) {
  if (z <= S.apZ) return 0;
  const L = S.lamp, t = (S.apZ - L[2]) / (z - L[2]);
  const qx = L[0] + t * (x - L[0]), qy = L[1] + t * (y - L[1]);
  const sx = 0.55 * (1 - t) + 0.01, sy = 0.12 * (1 - t) + 0.01;
  const st = (a: number, b: number, v: number) => smooth(a, b, v);
  return st(S.ap[0] - sx, S.ap[0] + sx, qx) * (1 - st(S.ap[1] - sx, S.ap[1] + sx, qx)) * st(S.ap[2] - sy, S.ap[2] + sy, qy) * (1 - st(S.ap[3] - sy, S.ap[3] + sy, qy));
}
// When the window is busy, a line forms out across the square.
export const LINE: Vec2[] = [[-2.35, 2.7], [-2.85, 3.35], [-3.3, 4.0], [-3.7, 4.65], [-4.05, 5.3], [-4.35, 5.95]];
export const line: Person[] = [];
// Parking: bikes at the rack, a motorbike by the seating room, a car out on the square.
export const PARK: Record<number, ParkSpot> = { 6: { x: 3.6, z: 4.6, park: 7 }, 8: { x: -11.5, z: 8.1, park: 9 } };
// The road across the front of the square: one lane each way.
export const LANES = [9.3, 10.4];
export const TABLE = { x: 1.9, z: 3.4 };
export const EDGE = 15;
export const people: Person[] = [];
// Time-lapse: everyone moves faster than life.
export const WALK = 1.35 * 1.75, SPEED: Record<number, number> = { 0: WALK, 1: 5.4, 6: 10.5, 8: 9.5 };
export const wetOut = () => wx.rain > 0.2;
// What a figure does with its arms, by what it is doing.
export function poseOf(f: Person) {
  if (f.kind === 3) return f.task === 'fry' ? 8 : f.task === 'serve' ? 9 : 0;
  if (f.kind !== 0 && f.kind !== 10) return 0;
  if (f.state === 'wait' || f.state === 'line' || f.state === 'loiter' || f.state === 'kick') return f.standPose ?? 1;
  if (f.state === 'eat') return 7;
  if (f.state === 'dealFlee' && f.kind === 10 && !f.hold) return 1;
  return f.path.length ? f.walkPose : 0;
}
export const go = (f: Person, pts: Vec2[], state: string) => { f.path = pts.map(([x, z]) => ({ x, z })); f.state = state; };
// Height of each kind's top, for its shadow; half length of vehicles, for their lamps.
export const TALL: Record<number, number> = { 2: 0.9, 5: 0.6, 6: 1.5, 7: 1.1, 8: 1.4, 9: 1.4, 10: 1.85, 11: 3.1, 13: 0.9 };
export const SCALE: Record<number, number> = { 6: 1.1, 7: 1.1, 8: 2.4, 9: 2.4, 11: 6.2 };
export const NOSE: Record<number, Vec2> = { 1: [0.5, 0.35], 6: [0.82, 1.6], 8: [2.1, 3.2], 11: [5.9, 3.6] };
// Where a figure was at time t, from its history, in between samples.
export function sampleAt(f: Person, t: number) {
  const h = f.hist;
  if (!h.length || t >= h[h.length - 1].t) return { x: f.x, z: f.z, ph: f.ph, face: f.face };
  if (t <= h[0].t) return h[0];
  let i = h.length - 1;
  while (i > 0 && h[i - 1].t > t) i--;
  const a = h[i - 1], b = h[i], u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, ph: a.ph + (b.ph - a.ph) * u, face: u < 0.5 ? a.face : b.face };
}

// Footpaths: people cross the square at many depths.
export const footZ = () => 3.6 + rnd() * 4.8;
// Builds, as figures.js reads them: 0 average, 1 tall, 2 broad, 4 old, 6 hood, 7 cap, 8 long hair.
export function anyBuild() { const r = rnd(); return r < 0.38 ? 0 : r < 0.5 ? 1 : r < 0.62 ? 2 : r < 0.68 ? 4 : r < 0.76 ? 6 : r < 0.86 ? 7 : 8; }
export function youthBuild() { return [6, 7, 8, 0, 1, 6, 7][Math.floor(rnd() * 7)]; }
export function person(o: Partial<Person>): Person {
  const f: Person = { kind: 0, x: 0, z: 0, y: 0, face: 1, ph: 0, gait: 0, path: [], speed: WALK, state: 'idle', t: 0, hold: 0, ember: 0, hist: [], alpha: 0, gone: false, umb: false, build: anyBuild(), seed: rnd(), walkPose: rnd() < 0.3 ? 1 : 0, ...o };
  people.push(f);
  return f;
}
// A smoker's habits: how often they draw, for how long, and where they start.
export function lightUp(f: Person, t?: number) {
  f.kind = 4;
  f.smk = { period: 3.5 + rnd() * 5, draw: 0.12 + rnd() * 0.18, ph0: rnd(), clock: 0, exhaleIn: -1 };
  if (t) f.t = t;
}
// In the wet, many walk under an umbrella.
export const dress = () => ({ umb: wetOut() && rnd() < (wx.rain > 0.6 ? 0.75 : 0.4) });
export function freeSpot() { return QUEUE.filter(q => !q.who).sort(() => rnd() - 0.5)[0] ?? null; }
// Go to a free place at the window, or join the end of the line.
export function queueUp(f: Person) {
  const spot = line.length ? null : freeSpot();
  if (spot) { f.spot = spot; spot.who = f; go(f, [[spot.x, spot.z + 1.2], [spot.x, spot.z]], 'order'); return true; }
  if (line.length >= LINE.length) return false;
  line.push(f);
  const [lx, lz] = LINE[line.length - 1];
  go(f, [[lx + 0.4, lz + 1.0], [lx, lz]], 'toLine');
  return true;
}
// The first in line steps up when a place at the window frees; the rest shuffle on.
export function stepLine() {
  if (!line.length || line[0].state !== 'line') return;
  const spot = freeSpot();
  if (!spot) return;
  const f = line.shift();
  if (!f) return;
  f.spot = spot; spot.who = f;
  go(f, [[spot.x - 0.3, spot.z + 0.5], [spot.x, spot.z]], 'order');
  line.forEach((o, i) => { if (o.state === 'line' || o.state === 'toLine') go(o, [LINE[i]], 'toLine'); });
}
export function spawn() {
  const side = rnd() < 0.5 ? -1 : 1, z = footZ(), r = rnd(), sx = side * EDGE - 1;
  // Now and then someone comes back for a bike left at the rack.
  const left = RACK.filter(q => q.bike?.left);
  if (left.length && rnd() < 0.08 + left.length * 0.03) return collect(left[Math.floor(rnd() * left.length)], side);
  if (r < 0.07) return spawnGroup(side);
  if (r < 0.15) return spawnDog(side);
  if (r > 0.84) return spawnNear(side);
  // Walkers 34 %, bikes 26 %, motorbikes 12 %, cars 13 %.
  const vk = r < 0.27 ? 6 : r < 0.4 ? 8 : r < 0.66 ? 1 : 0;
  const lane = side > 0 ? LANES[1] : LANES[0];
  const vz = vk === 8 || vk === 6 ? lane + (rnd() - 0.5) * 0.3 : z;
  // Each vehicle keeps its own pace.
  const pace = 0.75 + rnd() * 0.5;
  const passBy = () => {
    const f = person({ kind: vk, x: sx - side * (vk === 8 ? 3 : 0), z: vz, speed: SPEED[vk] * pace, alpha: 1, build: anyBuild() });
    go(f, [[-side * (EDGE + 4) - 1, vz + (vk === 1 ? (rnd() - 0.5) : 0)]], 'pass');
  };
  // Many only pass, lamps lit; the rest stop for food.
  if (vk && rnd() < (vk === 1 ? 0.5 : 0.6)) return passBy();
  if (!vk) {
    const f = person({ kind: 0, x: sx, z, alpha: 1, speed: WALK * (0.75 + rnd() * 0.5), ...dress() });
    if (rnd() < 0.3 || !queueUp(f)) go(f, [[-side * EDGE - 1, z + (rnd() - 0.5) * 2]], 'out');
    return;
  }
  const spot = freeSpot();
  if (!spot) return passBy();
  // A bike takes a free hoop; a motorbike or a car has one place of its own.
  const slot = vk === 1 ? RACK.find(q => !q.bike) : null;
  if ((vk === 1 && !slot) || (vk !== 1 && people.some(o => o.ride === vk))) return passBy();
  const pk = slot ? { x: slot.x, z: slot.z, park: 2 } : PARK[vk];
  const f = person({ kind: vk, x: sx - side * (vk === 8 ? 3 : 0), z: vz, speed: SPEED[vk] * pace, alpha: 1, spot, ride: vk, slot, pk, ...dress() });
  if (slot) slot.bike = f;
  spot.who = f;
  // Cars and motorbikes come along the road, then turn in to their place.
  go(f, vk === 1 ? [[pk.x + side * 2, pk.z + 1.5], [pk.x, pk.z]] : [[pk.x + side * 3, vz], [pk.x, pk.z]], 'park');
}
// The bus keeps to its lane and does not stop here.
// Coming from the left it keeps the square's lane and stops at the shelter; from the right it passes.
export function spawnBus() {
  const side = rnd() < 0.5 ? -1 : 1, lane = BUS_Z + (side > 0 ? -0.8 : 0.8);
  const f = person({ kind: 11, x: side * 70, z: lane, speed: 7.5, alpha: 1 });
  if (side < 0) go(f, [[SHELTER.x - 3.2, lane]], 'busStop');
  else go(f, [[-side * 72, lane]], 'pass');
}
// Close to the lens: someone walks, cycles or scoots past on the near pavement.
export function spawnNear(side: number) {
  const r = rnd(), vk = r < 0.55 ? 0 : r < 0.85 ? 1 : 6;
  const z = 11.6 + rnd() * 1.4, sx = side * 9 - 1;
  const f = person({ kind: vk, x: sx, z, alpha: 1, speed: (vk ? SPEED[vk] * 0.6 : WALK) * (0.8 + rnd() * 0.4), ...dress() });
  go(f, [[-side * 10 - 1, z + (rnd() - 0.5) * 0.4]], vk ? 'pass' : 'out');
}
// A group of young people: they gather round the standing table, then go on together.
export function spawnGroup(side: number) {
  const n = 3 + Math.floor(rnd() * 3), z = 6 + rnd() * 3, t = 25 + rnd() * 20;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const f = person({ kind: 0, x: side * (EDGE + i * 0.9) - 1, z: z + (rnd() - 0.5) * 1.2, alpha: 1, speed: WALK * (0.9 + rnd() * 0.15), hangT: t + i * 0.4 + rnd() * 6, smokes: rnd() < 0.4, build: youthBuild(), standPose: [4, 3, 1, 2, 5, 4][Math.floor(rnd() * 6)], ...dress() });
    go(f, [[TABLE.x + Math.cos(a) * (0.9 + rnd() * 0.5), TABLE.z + 0.9 + Math.sin(a) * 0.6]], 'hang');
  }
}
// Someone with a dog: some only pass; some stop at the window and the dog waits.
export function spawnDog(side: number) {
  const z = 5 + rnd() * 4;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, speed: WALK * 0.85, ...dress() });
  person({ kind: 5, x: f.x - side * 0.9, z: z + 0.3, alpha: 1, state: 'dog', owner: f, face: -side });
  if (rnd() < 0.5 || !queueUp(f)) go(f, [[-side * EDGE - 1, z + (rnd() - 0.5) * 2]], 'out');
}
// Someone walks back to a bike left at the rack, and rides it away.
export function collect(slot: RackSlot, side: number) {
  const b = slot.bike;
  if (!b) return;
  b.left = false;
  const f = person({ kind: 0, x: side * EDGE - 1, z: 5 + rnd() * 4, alpha: 1, ride: 1, slot, parked: b, ...dress() });
  go(f, [[b.x + 0.6, b.z + 1.2], [b.x + 0.6, b.z]], 'toRide');
}
export function spawnDeal() {
  const d = person({ kind: 10, x: -EDGE - 1, z: 4.5, alpha: 1, speed: WALK * 0.75, role: 'dealer', shiftT: 0.4 });
  go(d, [[-5.0, 3.4], [-3.05, 1.5]], 'dealWait');
  const b = person({ kind: 10, build: 6, x: EDGE + 2, z: 6.5, alpha: 1, speed: WALK * 1.1, role: 'buyer', partner: d });
  d.partner = b;
  b.delay = 4 + rnd() * 3;
}
export function spawnYouth() {
  if (people.some(o => o.youth && !o.gone)) return;
  const r = rnd();
  if (r < 0.24) return spawnGang();
  if (r < 0.42) return spawnBoombox();
  if (r < 0.58) return spawnCanKick();
  if (r < 0.74) return spawnRackSit();
  if (r < 0.88) return spawnTrolley();
  return spawnKiss();
}
// Brommers ride in together, park by the hall, hang about, then ride off.
// One will not start: the rider kicks and kicks, then pulls away on a wheelie.
export function spawnGang() {
  const n = 3 + Math.floor(rnd() * 2), t = 30 + rnd() * 20, dud = Math.floor(rnd() * n);
  for (let i = 0; i < n; i++) {
    const sx = -4.4 - i * 1.4, sz = 6.4 + (i % 2) * 0.5;
    const f = person({ kind: 6, ride: 6, scale: 0.85, vmax: 6, speed: 6, x: -EDGE - 3 - i * 3, z: sz, youth: true, gang: true, hangT: t + rnd() * 4,
      build: youthBuild(), smokes: rnd() < 0.5, standPose: [4, 3, 1, 2][Math.floor(rnd() * 4)], dud: i === dud, wheelie: i === dud, pk: { x: sx, z: sz, park: 7 } });
    go(f, [[sx, sz]], 'park');
  }
}
// A boombox on the standing table; the group dances round it.
export function spawnBoombox() {
  const t = 30 + rnd() * 15, side = rnd() < 0.5 ? -1 : 1;
  const box = person({ kind: 13, thing: 0, x: TABLE.x, y: 1.12, z: TABLE.z, alpha: 0, state: 'boom', youth: true, t: 1e9 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rnd() * 0.4;
    const f = person({ kind: 0, x: side * (EDGE + i) - 1, z: 6 + rnd() * 2, alpha: 1, youth: true, hangT: t, build: youthBuild(), standPose: i ? 10 : 4, box });
    go(f, [[TABLE.x + Math.cos(a) * 1.0, TABLE.z + 0.9 + Math.sin(a) * 0.6]], 'hang');
  }
}
// Someone kicks a can all the way across the square.
export function spawnCanKick() {
  const side = rnd() < 0.5 ? -1 : 1, z = 6 + rnd() * 2;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, youth: true, build: youthBuild(), walkPose: 12, speed: WALK * 0.7 });
  f.can = person({ kind: 13, thing: 1, x: f.x - side * 0.5, z: z + 0.1, alpha: 1, state: 'can', youth: true, kicker: f });
  go(f, [[-side * EDGE - 1, z + (rnd() - 0.5)]], 'out');
}
// Two sit on the bike rack, sharing a cone.
export function spawnRackSit() {
  const t = 25 + rnd() * 15;
  [RACK[1], RACK[4]].forEach((r, i) => {
    const f = person({ kind: 0, x: -EDGE - 1 - i * 1.2, z: 5 + i, alpha: 1, youth: true, hangT: t, build: youthBuild(), standPose: 11, hold: i ? 1 : 0 });
    go(f, [[r.x + 0.26, r.z + 0.45], [r.x + 0.26, r.z - 0.08]], 'hang');
  });
}
// One runs, pushing a friend in a shopping trolley, both arms up.
export function spawnTrolley() {
  const side = rnd() < 0.5 ? -1 : 1, z = 7 + rnd() * 1.5;
  const f = person({ kind: 0, x: side * EDGE - 1, z, alpha: 1, youth: true, build: youthBuild(), walkPose: 15, run: true, speed: WALK * 2.1 });
  f.trolley = person({ kind: 13, thing: 2, x: f.x - side * 0.8, z: z + 0.02, alpha: 1, state: 'trolley', youth: true, kicker: f });
  go(f, [[-side * (EDGE + 3) - 1, z + (rnd() - 0.5)]], 'out');
}
// A couple in the parish hall door, in each other's arms.
export function spawnKiss() {
  const t = 30 + rnd() * 20;
  for (const [dx, face] of [[-0.25, 1], [0.25, -1]]) {
    const f = person({ kind: 0, x: HALL.x1 - 1.4 + dx, z: HALL.z + 0.7, alpha: 1, youth: true, state: 'loiter', t, face, standPose: 14, build: face > 0 ? 0 : 8 });
    f.couple = true;
  }
}
export function stepOrders(dt: number) {
  if ((game.autoIn -= dt) > 0 || game.orderRun) return;
  const waiting = QUEUE.some(q => q.who && q.who.state === 'wait');
  game.autoIn = waiting ? 6 + rnd() * 6 : 18 + rnd() * 20;
  act.order();
}
export function stepPeople(dt: number) {
  stepOrders(dt);
  if (traffic) {
    game.spawnIn -= dt;
    // Arrivals bunch and thin out, never on a beat.
    if (game.spawnIn <= 0) { spawn(); game.spawnIn = (1.2 + rnd() * rnd() * 7) * (1 + wx.rain * 0.6); }
    // The regional bus comes by now and then, on time or nearly.
    if ((game.busIn -= dt) <= 0) { spawnBus(); game.busIn = 70 + rnd() * 60; }
    game.youthIn -= dt;
    if (game.youthIn <= 0) { spawnYouth(); game.youthIn = 18 + rnd() * 22; }
    game.dealIn -= dt;
    if (game.dealIn <= 0 && !people.some(o => o.kind === 10)) { spawnDeal(); game.dealIn = 45 + rnd() * 40; }
  }
  stepLine();
  // Staff targets: the fryer that boils, the first customer waiting.
  const hot = wells.filter(w => w.inOil).sort((a, b) => b.boil - a.boil)[0];
  const waiting = people.find(f => f.state === 'wait');
  if (staff[0].state === 'work') staff[0].tx = hot ? hot.x : -1.0 + 0.4 * Math.sin(game.simT * 0.2);
  if (staff[1].state === 'work') staff[1].tx = waiting ? Math.max(-1.9, Math.min(2.1, waiting.x)) : 0.6 + 0.8 * Math.sin(game.simT * 0.13 + 2);
  // At the boil the cook scoops; at a waiting customer the server hands over.
  staff[0].task = hot && Math.abs(staff[0].x - hot.x) < 0.3 ? 'fry' : '';
  staff[1].task = waiting && Math.abs(staff[1].x - waiting.x) < 0.3 ? 'serve' : '';
  // Now and then the server steps out for a smoke by the side wall.
  game.breakIn -= dt;
  if (game.breakIn <= 0 && staff[1].state === 'work' && !waiting) {
    staff[1].state = 'out';
    game.breakIn = 60 + rnd() * 40;
    lightUp(person({ x: S.x0 - 0.5, z: 1.7, alpha: 1, state: 'smoke', staffer: staff[1], face: 1, build: 9 }), 20 + rnd() * 20);
  }
  for (const f of people) {
    if (f.kind === 3) {
      if (f.state === 'out') { f.alpha = Math.max(0, f.alpha - dt * 3); continue; }
      f.alpha = Math.min(1, f.alpha + dt * 3);
      const dx = (f.tx ?? f.x) - f.x;
      const v = Math.sign(dx) * Math.min(Math.abs(dx) * 3, f.speed);
      f.x += v * dt;
      if (Math.abs(v) > 0.05) { f.face = Math.sign(v); f.ph += Math.abs(v) * dt * 6; }
      f.gait += ((Math.abs(v) > 0.05 ? 1 : 0) - f.gait) * Math.min(1, dt * 5);
      continue;
    }
    if (f.kind === 13) {
      // A can flies ahead at each kick and the kicker catches up; a trolley rolls ahead of its pusher.
      const o = f.kicker;
      if (f.state === 'boom') {
        const on = people.some(q => q.box === f && q.state === 'loiter');
        f.alpha = Math.max(0, Math.min(1, f.alpha + (on ? dt * 2 : -dt)));
        if (!on && f.alpha <= 0 && !people.some(q => q.box === f && !q.gone && q.state === 'hang')) f.gone = true;
        continue;
      }
      if (!o || o.gone) { f.gone = true; continue; }
      if (f.thing === 1) {
        const per = 2 * Math.PI / 3, since = ((game.simT * 3 + o.seed * 5) % (2 * Math.PI)) / 3;
        const lead = 0.35 + 1.3 * Math.max(0, 1 - since / per);
        f.x = o.x + o.face * lead; f.z = o.z + 0.12;
        f.ph += dt * 14 * Math.max(0, 1 - since / per);
      } else { f.x = o.x + o.face * 0.8; f.z = o.z + 0.02; f.face = o.face; }
      continue;
    }
    if (f.kind === 6) f.wh = f.wheelie && f.state === 'out' ? Math.min(1, (f.wh ?? 0) + dt * 1.2) : 0;
    if (f.kind === 5) {
      const o = f.owner;
      if (!o || o.gone) { f.gone = true; continue; }
      // The dog trots at heel, a little behind and on the near side.
      const tx = o.x - o.face * 0.75, tz = o.z + 0.35, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
      const v = Math.min(d * 3, 4);
      if (d > 0.02) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; }
      if (Math.abs(dx) > 0.05) f.face = Math.sign(dx);
      f.ph += v * dt * 9;
      f.gait += ((v > 0.2 ? 1 : 0) - f.gait) * Math.min(1, dt * 6);
      continue;
    }
    if (f.delay && f.delay > 0) { f.delay -= dt; if (f.delay <= 0) go(f, [[-1.6, 3.2], [-2.45, 1.6]], 'dealCome'); continue; }
    if (f.fleeHold && f.fleeHold > 0 && (f.fleeHold -= dt) <= 0) f.hold = 0;
    if (f.path.length) {
      const q = f.path[0], dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz);
      // Vehicles pull away slowly and brake into their place.
      if (f.accel) f.speed = Math.min(f.vmax ?? SPEED[f.kind], f.speed + dt * f.accel);
      // Runners run: the stride opens into a run.
      if (f.run) f.gait = Math.min(2, f.gait + dt * 3);
      const brake = (f.state === 'park' || f.state === 'busStop') && f.kind !== 0 ? Math.max(0.12, Math.min(1, d / (f.kind === 11 ? 14 : 5))) : 1;
      const step = f.speed * brake * dt;
      if (Math.abs(dx) > 0.01) f.face = Math.sign(dx);
      f.ph += step * (f.kind === 1 ? 2.2 : f.kind === 6 || f.kind === 8 || f.kind === 11 ? 0 : 5.8);
      f.gait += (1 - f.gait) * Math.min(1, dt * 6);
      if (d <= step) { f.x = q.x; f.z = q.z; f.path.shift(); }
      else { f.x += dx / d * step; f.z += dz / d * step; }
      if (f.path.length) continue;
      arrive(f);
    } else {
      // Standing: the stride closes and the legs come together.
      f.gait -= f.gait * Math.min(1, dt * 5);
      f.t -= dt;
      if (f.kind === 4) {
        // Each smoker keeps a rhythm: a draw, the hand lowers, a pause, then the exhale.
        const k = f.smk ?? (lightUp(f), f.smk);
        if (!k) continue;
        k.clock += dt;
        const cyc = (k.clock / k.period + k.ph0) % 1, was = f.ember;
        // Stop-motion: the arm jumps between four held poses, six times a second.
        const tick = Math.floor(k.clock * 6);
        if (tick !== k.tick) { k.tick = tick; f.ember = cyc < k.draw ? Math.round(Math.min(1, Math.sin(cyc / k.draw * Math.PI) * 1.4) * 3) / 3 : 0; }
        if (was > 0.3 && f.ember <= 0.3) k.exhaleIn = 0.5 + rnd() * 0.9;
        if (k.exhaleIn > 0 && (k.exhaleIn -= dt) <= 0) {
          k.exhaleIn = -1;
          emit([f.x + 0.18 * f.face, 1.55, f.z], 4 + Math.floor(rnd() * 5), { speed: 0.1 + rnd() * 0.2, spread: 0.08, size: 0.05 + rnd() * 0.04, life: 2.5 + rnd() * 2, kind: 2 });
        }
      }
      // The deal: the dealer glances about; the buyer waits a moment before coming in.
      if (f.state === 'dealWait' && f.shiftT != null) {
        if ((f.shiftT -= dt) <= 0) { f.face = -f.face; f.shiftT = 0.25 + rnd() * 0.45; }
      }
      if (f.state === 'dealSwap' && f.swapT != null) {
        f.swapT -= dt;
        const d = f.role === 'dealer' ? f : f.partner;
        if (f.role === 'dealer') { if (rnd() < dt * 3) f.face = -f.face; f.hold = f.swapT > 1.0 ? 1 : 0; }
        else f.hold = f.swapT <= 1.0 ? 1 : 0;
        if (f.swapT <= 0) {
          const side = f.role === 'dealer' ? -1 : 1;
          f.speed = WALK * 1.7;
          go(f, [[f.x + side * 2, f.z + 2], [side * (EDGE + 2), f.z + 5]], 'dealFlee');
          if (f.role === 'buyer') f.fleeHold = 1.4;
        }
      }
      // Each kick puffs blue smoke out of the exhaust.
      if (f.state === 'kick' && f.parked && rnd() < dt * 2) { emit([f.parked.x - f.parked.face * 0.7, 0.35, f.parked.z], 2, { speed: 0.1, spread: 0.05, size: 0.07, life: 2.2, kind: 2 }); sfxCough(f.parked.x, f.parked.z); }
      if (f.state === 'party' || f.state === 'line' || f.state === 'dealWait' || f.state === 'dealSwap' || f.state === 'dealIdle') f.t = 1e9;
      if (f.t <= 0 && f.state !== 'parked' && f.state !== 'idle') {
        if (f.state === 'wait') served(f);
        else if (f.staffer) { f.staffer.state = 'work'; f.gone = true; }
        else if (f.state === 'kick') { f.started = true; f.state = 'toRide'; arrive(f); }
        else if (f.state === 'busWait') { f.speed = 0.5; f.accel = 2.5; f.vmax = 7.5; go(f, [[72, f.z]], 'pass'); }
        else if (f.gang && f.state === 'loiter' && f.parked) { f.kind = 0; f.smk = null; go(f, [[f.parked.x + 0.6, f.parked.z]], 'toRide'); }
        else if (f.state === 'eat' || f.state === 'smoke' || f.state === 'loiter') leave(f);
      }
    }
  }
  // Drop those who walked off the square.
  for (let i = people.length - 1; i >= 0; i--) if (people[i].gone) people.splice(i, 1);
  // Each figure keeps a short history, for the stepped pose and its smear.
  for (const f of people) {
    f.hist.push({ t: game.simT, x: f.x, z: f.z, ph: f.ph, face: f.face });
    while (f.hist.length > 2 && f.hist[1].t < game.simT - 0.8) f.hist.shift();
  }
}
export function arrive(f: Person) {
  if (f.state === 'pass' || f.state === 'out') { f.gone = true; return; }
  if (f.state === 'park' && f.gang) {
    f.parked = person({ kind: 7, x: f.x, z: f.z, face: f.face, alpha: 1, state: 'parked', scale: 0.85 });
    f.kind = 0; f.speed = WALK;
    go(f, [[f.x + 0.7, f.z + 0.5]], 'hang');
    return;
  }
  if (f.state === 'park') {
    // The vehicle stays; its rider or driver walks up to the window.
    const pk = f.pk;
    if (!pk || !f.spot) return;
    f.parked = person({ kind: pk.park, x: f.x, z: f.z, face: f.face, alpha: 1, state: 'parked' });
    if (f.slot) f.slot.bike = f.parked;
    f.kind = 0; f.speed = WALK;
    f.z += f.ride === 8 ? 0.9 : 0.3;
    go(f, [[f.spot.x, f.spot.z + 1.0], [f.spot.x, f.spot.z]], 'order');
    return;
  }
  if (f.state === 'busStop') {
    // Doors open: one gets off now and then, then the bus pulls away.
    f.state = 'busWait'; f.t = 2.2 + rnd() * 1.3;
    if (rnd() < 0.6) { const w = person({ kind: 0, x: f.x + 4.5, z: SHELTER.z + 0.2, alpha: 1, speed: WALK * 0.8, ...dress() }); go(w, [[SHELTER.x + (rnd() < 0.5 ? -40 : 40), SHELTER.z - 0.2]], 'out'); }
    return;
  }
  if (f.state === 'order') { f.state = 'wait'; f.t = 4 + rnd() * 5; f.face = 1; f.standPose = [6, 3, 1, 2, 1, 6][Math.floor(rnd() * 6)]; return; }
  if (f.state === 'toLine') { f.state = 'line'; f.face = 1; f.standPose ??= [1, 2, 3, 1, 0][Math.floor(rnd() * 5)]; return; }
  if (f.state === 'dealWait') { f.state = 'dealWait'; return; }
  if (f.state === 'dealCome') {
    // The swap: face to face, the packet changes hands.
    const d = f.partner;
    if (!d) return;
    f.face = -1; d.face = 1;
    f.state = d.state = 'dealSwap';
    f.swapT = d.swapT = 2.2;
    return;
  }
  if (f.state === 'dealFlee') { f.gone = true; return; }
  if (f.state === 'hang' && f.hangT != null) { f.state = 'loiter'; f.t = f.hangT; f.face = f.gang ? -1 : (Math.sign(TABLE.x - f.x) || 1); if (f.smokes) lightUp(f); return; }
  if (f.state === 'toTable') { f.state = f.smokes ? 'smoke' : 'eat'; f.t = f.smokes ? 18 + rnd() * 25 : 10 + rnd() * 10; f.hold = f.smokes ? 0 : 1; if (f.smokes) lightUp(f); return; }
  if (f.state === 'toRide' && f.dud && !f.started && f.parked) {
    // It will not start: kick, kick, kick.
    f.state = 'kick'; f.t = 4 + rnd() * 3; f.standPose = 13; f.face = f.parked.face;
    return;
  }
  if (f.state === 'toRide' && f.parked && f.ride) {
    f.parked.gone = true;
    if (f.slot) f.slot.bike = null;
    f.kind = f.ride; f.x = f.parked.x; f.z = f.parked.z;
    f.speed = 0.5; f.accel = f.ride === 1 ? 6 : 3;
    if (f.gang) f.scale = 0.85;
    const side = f.ride === 8 ? f.parked.face : (rnd() < 0.5 ? -1 : 1);
    const lz = f.ride === 1 ? f.z + 3 : (side > 0 ? LANES[1] : LANES[0]);
    go(f, [[f.x + side * 3, lz], [side * (EDGE + 4) - 1, lz]], 'out');
  }
}
export function served(f: Person) {
  f.hold = 1;
  if (f.spot) f.spot.who = null;
  // Some leave the bike at the rack and walk on to the café; the bikes add up.
  if (f.ride === 1 && f.parked && rnd() < 0.35) { f.parked.left = true; f.ride = 0; f.slot = null; }
  if (f.ride && f.parked) { go(f, [[f.x, f.z + 1], [f.parked.x + (f.ride === 8 ? 0 : 0.6), f.parked.z + (f.ride === 8 ? 0.9 : 0)]], 'toRide'); return; }
  const r = rnd();
  if (r < 0.45 && !people.some(o => o.state === 'toTable' || o.state === 'eat' || o.state === 'loiter' || (o.state === 'smoke' && !o.staffer))) {
    f.smokes = r < 0.2;
    go(f, [[f.x, f.z + 1.2], [TABLE.x - 0.45, TABLE.z]], 'toTable');
    return;
  }
  leave(f);
}
export function leave(f: Person) {
  f.kind = 0;
  f.smk = null;
  const side = rnd() < 0.5 ? -1 : 1;
  go(f, [[f.x, f.z + 2.5], [side * EDGE - 1, f.z + 4 + rnd() * 4]], 'out');
}
export function writePeople() {
  const P = fPos.array, Q = fPose.array, G = fGait.array, Z = fScale.array, V = fVar.array, SA = sAttr.array, SB = sAttr2.array;
  P.fill(0); SB.fill(0);
  const L = S.lamp, echoes = reduced() ? 1 : ECHO;
  const ts = Math.floor(game.simT * STEP) / STEP;
  // Far figures draw first, near ones last, so each covers what stands behind it.
  const cp = camera.position, far = (f: Person) => (f.x - cp.x) ** 2 + (f.z - cp.z) ** 2;
  people.slice(0, FIGS).sort((a, b) => far(b) - far(a)).forEach((f, i) => {
    const m0 = { ...sampleAt(f, ts) };
    // A puppet never lands quite where it should.
    const jh = Math.sin((ts * 97.1 + i * 13.7) * 12.9898) * 43758.5453;
    m0.x += ((jh % 1) - 0.5) * 0.02; m0.z += (((jh * 7.3) % 1) - 0.5) * 0.02;
    f.sx = m0.x; f.sz = m0.z;
    const kv = f.kind + (f.umb && f.kind === 0 && wetOut() ? 0.2 : 0);
    for (let k = 0; k < echoes; k++) {
      const e = k === 0 ? m0 : sampleAt(f, ts - k * SHUTTER / ECHO);
      // Echoes fade along the shutter; still figures leave no smear.
      const moved = k === 0 ? 1 : Math.min(1, Math.hypot(e.x - m0.x, e.z - m0.z) * 4);
      // The oldest echo draws first; the figure itself draws last, on top.
      const n = i * ECHO + (ECHO - 1 - k), j = n * 4;
      P.set([e.x, f.y, e.z, f.alpha * (k === 0 ? 1 : 0.5 * (1 - k / ECHO) ** 1.6 * moved)], j);
      Q.set([kv, e.ph, e.face, f.kind === 4 ? f.ember : f.kind === 6 ? (f.wh ?? 0) : f.kind === 13 ? f.thing as number : f.hold], j);
      G[n] = f.gait ?? 0;
      Z[n] = f.scale ?? SCALE[f.kind] ?? 1;
      V.set([f.build ?? 0, poseOf(f), f.seed ?? 0], n * 3);
    }
    // The shadow runs from the feet away from the lamp, as far as the top's.
    const m = f.kind === 3 ? 0 : apMaskJS(m0.x, 1.0, m0.z);
    if (m > 0.01) {
      const hy = TALL[f.kind] ?? 1.75, k = L[1] / (L[1] - hy);
      const gx = L[0] + k * (m0.x - L[0]), gz = L[2] + k * (m0.z - L[2]);
      SA.set([m0.x, m0.z, Math.atan2(gz - m0.z, gx - m0.x), Math.hypot(gx - m0.x, gz - m0.z)], i * 4);
      SB[i * 2] = 0.8 * m * f.alpha;
    }
  });
  // The bus lights the street round it.
  const bus = people.find(f => f.kind === 11 && f.sx != null);
  U.uBus.value.set(bus?.sx ?? 0, bus?.sz ?? 0, 5.4, bus ? 1.6 * bus.alpha : 0);
  // The two strongest lamps on the move light the square.
  const lamps = people.filter((f): f is Person & { sx: number; sz: number } => NOSE[f.kind] && f.sx != null).map(f => ({ x: f.sx + f.face * NOSE[f.kind][0], z: f.sz, dir: f.face, w: NOSE[f.kind][1] })).sort((a, b) => b.w - a.w);
  for (const [n, u] of [[0, U.uVeh0], [1, U.uVeh1]] as const) { const v = lamps[n]; u.value.set(v?.x ?? 0, v?.z ?? 0, v?.dir ?? 1, v?.w ?? 0); }
  fPos.needsUpdate = fPose.needsUpdate = fGait.needsUpdate = fScale.needsUpdate = fVar.needsUpdate = sAttr.needsUpdate = sAttr2.needsUpdate = true;
}
