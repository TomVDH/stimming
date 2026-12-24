// Cows: herds that graze in the pastures, bolt from fear, swim, and fly when a blast hits.
import { heightAt } from '../terrain.ts';
import { depthAt, surfaceAt } from '../water.ts';
import { insetPoly, pointInPoly, polyArea } from '../layout.ts';
import { route, walkable } from '../nav.ts';
import { sampleAt, SAMPLE, SAMPLE_LEN } from '../hazards.ts';
import { RESPONSE } from '../responses.ts';
import { push } from '../events.ts';
import { fsin, fcos } from '../fmath.ts';
import { turnTo, clampSlab, moveOnNav, separate, outsideBy } from './steer.ts';
import type { Point } from '../grid.ts';
import type { Rng } from '../rng.ts';
import type { World } from '../world.ts';
import type { Field } from '../layout.ts';
import type { Hasher } from '../hash.ts';

export interface Herd extends Point { field: number; poly: Point[] }

export interface Cows {
  count: number;
  rng: Rng;
  state: Uint8Array;
  stateT: Float32Array;
  flags: Uint8Array;
  herd: Uint8Array;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  prevX: Float32Array;
  prevY: Float32Array;
  prevZ: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  yaw: Float32Array;
  phase: Float32Array;
  calm: Float32Array;
  tx: Float32Array;
  tz: Float32Array;
  fx: Float32Array;
  fz: Float32Array;
  seed: Float32Array;
  homes: Herd[];
  paths: (Float32Array | null)[];
  pathAt: Uint16Array;
  render: Float32Array;
}

export const COW = { GRAZE: 0, WANDER: 1, REST: 2, ALERT: 3, STAMPEDE: 4, SWIM: 5, THROWN: 6, FLAT: 7 };
export const COW_FLAG = { GLOW: 1, SKELETON: 2, VANISHED: 4, SOOT: 8 };
// Render buffer per cow: x, y, z, yaw, phase, speed, state, seed.
export const COW_STRIDE = 8;

const WALK = 1.2, RUN = 7, SWIM = 1.6;
const G = 9.81;
// Seconds a cow stays wary after the last fright.
const CALM = 8;
// Seconds of calm in which a cow still runs.
const COAST = 2;
const FLAT_FOR = 1.5;
// Upward share of a blast impulse, and the fastest launch in m/s.
const LOFT = 0.5, LAUNCH_MAX = 45;
// Shake that makes a cow look up.
const SHAKE_ALERT = 0.25;
// Heat that leaves soot on the coat.
const SOOT_HEAT = 0.3;
// Space between cows, in metres.
const GAP = 3.2;
// The longest stroll along each axis, in metres.
const STROLL = 12;
// A herd keeps within this distance of its centre along each axis, in metres.
const HERD = 17;
// Gap between a herd and its fence.
const FENCE = 3;

// Splits the count into herds of 5 to 10.
function herdSizes(count: number, rng: Rng) {
  const sizes: number[] = [];
  let left = count;
  while (left > 0) {
    let n = Math.min(left, rng.int(5, 11));
    // A remainder of 1 to 4 would leave a herd too small.
    if (left - n > 0 && left - n < 5) n = left - 5 >= 5 ? left - 5 : left;
    sizes.push(n);
    left -= n;
  }
  return sizes;
}

// A free spot near the herd's centre, clear of the first `placed` cows.
// With a cow given, the spot is a short stroll from it.
function spotIn(w: World, c: Cows, home: Herd, rng: Rng, placed: number, near = -1) {
  let x = near < 0 ? home.x : c.px[near], z = near < 0 ? home.z : c.pz[near];
  const ox = x, oz = z;
  for (let k = 0; k < 60; k++) {
    const tx = near < 0 ? home.x + rng.range(-HERD, HERD) : ox + rng.range(-STROLL, STROLL);
    const tz = near < 0 ? home.z + rng.range(-HERD, HERD) : oz + rng.range(-STROLL, STROLL);
    if (Math.abs(tx - home.x) > HERD || Math.abs(tz - home.z) > HERD) continue;
    if (!pointInPoly(home.poly, tx, tz) || !walkable(w.nav, tx, tz)) continue;
    x = tx; z = tz;
    let clear = true;
    for (let j = 0; j < placed && clear; j++) {
      const dx = c.px[j] - x, dz = c.pz[j] - z;
      clear = dx * dx + dz * dz > GAP * GAP;
    }
    if (clear) break;
  }
  return [x, z];
}

// The centre of a herd: the field's own centre, or for a second herd a spot far from the first.
function herdCentre(field: Field, poly: Point[], taken: Herd[], rng: Rng) {
  if (!taken.length) return { x: field.cx, z: field.cz };
  const xs = poly.map((p) => p.x), zs = poly.map((p) => p.z);
  let best = { x: field.cx, z: field.cz }, far = -1;
  for (let k = 0; k < 24; k++) {
    const x = rng.range(Math.min(...xs), Math.max(...xs)), z = rng.range(Math.min(...zs), Math.max(...zs));
    if (!pointInPoly(poly, x, z)) continue;
    const d = Math.min(...taken.map((h) => (h.x - x) * (h.x - x) + (h.z - z) * (h.z - z)));
    if (d > far) { far = d; best = { x, z }; }
  }
  return best;
}

export function createCows(w: World, count = 40): Cows {
  const f = () => new Float32Array(count);
  const rng = w.rng.fork('cows');
  // The largest pastures come first, so every herd has room.
  const pastures = w.layout.fields.filter((p) => p.crop === 'pasture')
    .sort((a, b) => Math.abs(polyArea(b.poly)) - Math.abs(polyArea(a.poly)) || a.id - b.id);
  const sizes = herdSizes(count, rng);
  const c: Cows = {
    count, rng,
    state: new Uint8Array(count), stateT: f(), flags: new Uint8Array(count), herd: new Uint8Array(count),
    px: f(), py: f(), pz: f(), prevX: f(), prevY: f(), prevZ: f(), vx: f(), vy: f(), vz: f(),
    yaw: f(), phase: f(), calm: f().fill(CALM), tx: f(), tz: f(), fx: f(), fz: f(), seed: f(),
    homes: sizes.reduce<Herd[]>((homes, _, k) => {
      const field = pastures[k % pastures.length], poly = insetPoly(field.poly, FENCE);
      const taken = homes.filter((h) => h.field === field.id);
      homes.push({ field: field.id, poly, ...herdCentre(field, poly, taken, rng) });
      return homes;
    }, []),
    // The way back to the pasture after a fright: points x, z, and the next index.
    paths: Array.from({ length: count }, (): Float32Array | null => null), pathAt: new Uint16Array(count),
    render: new Float32Array(count * COW_STRIDE),
  };
  let i = 0;
  sizes.forEach((n, h) => {
    for (let k = 0; k < n; k++, i++) {
      c.herd[i] = h;
      [c.px[i], c.pz[i]] = spotIn(w, c, c.homes[h], rng, i);
      c.py[i] = heightAt(w.terrain, c.px[i], c.pz[i]);
      c.yaw[i] = rng.range(-Math.PI, Math.PI);
      c.seed[i] = rng.float();
      idle(c, i);
      // Herds start out of step.
      c.stateT[i] *= rng.float();
      keepPrev(c, i);
    }
  });
  writeRender(c);
  return c;
}

function enter(c: Cows, i: number, state: number, seconds = 0) {
  c.state[i] = state;
  c.stateT[i] = seconds;
}

function keepPrev(c: Cows, i: number) {
  c.prevX[i] = c.px[i]; c.prevY[i] = c.py[i]; c.prevZ[i] = c.pz[i];
}

// Grazing takes most of the day.
function idle(c: Cows, i: number) {
  if (c.rng.float() < 0.7) enter(c, i, COW.GRAZE, c.rng.range(10, 28));
  else enter(c, i, COW.REST, c.rng.range(5, 14));
}

function startle(w: World, c: Cows, i: number) {
  c.calm[i] = 0;
  c.paths[i] = null;
  // Each cow looks up first, then bolts.
  if (c.state[i] < COW.ALERT) enter(c, i, COW.ALERT, c.rng.range(0.15, 0.7));
}

// Picks a stroll inside the pasture, or a way back to it.
function stroll(w: World, c: Cows, i: number, budget: { routes: number }) {
  const home = c.homes[c.herd[i]];
  const out = !pointInPoly(home.poly, c.px[i], c.pz[i]);
  // Cows over the budget wait their turn.
  if (out && budget.routes <= 0) { enter(c, i, COW.REST, 0.2); return; }
  const [x, z] = spotIn(w, c, home, c.rng, c.count, out ? -1 : i);
  c.tx[i] = x; c.tz[i] = z;
  c.paths[i] = null;
  c.pathAt[i] = 2;
  if (out) {
    budget.routes--;
    c.paths[i] = route(w.nav, c.px[i], c.pz[i], x, z);
  }
  enter(c, i, COW.WANDER, 0);
}

const probe = new Float32Array(SAMPLE_LEN), away = [0, 0];

function steerTo(w: World, c: Cows, i: number, dx: number, dz: number, speed: number, turn: number, dt: number) {
  const d = Math.sqrt(dx * dx + dz * dz) || 1;
  separate(c, i, GAP, away);
  const vx = dx / d + 0.8 * away[0], vz = dz / d + 0.8 * away[1], l = Math.sqrt(vx * vx + vz * vz) || 1;
  const moved = moveOnNav(w.nav, c, i, vx / l * speed, vz / l * speed, dt);
  if (moved) c.yaw[i] = turnTo(c.yaw[i], c.vx[i], c.vz[i], turn * dt);
  return moved;
}

function walk(w: World, c: Cows, i: number, dt: number) {
  const path = c.paths[i];
  let gx = c.tx[i], gz = c.tz[i];
  if (path && c.pathAt[i] < path.length) { gx = path[c.pathAt[i]]; gz = path[c.pathAt[i] + 1]; }
  const dx = gx - c.px[i], dz = gz - c.pz[i];
  if (dx * dx + dz * dz < 1) {
    if (path && c.pathAt[i] + 2 < path.length) { c.pathAt[i] += 2; return; }
    c.paths[i] = null;
    idle(c, i);
    return;
  }
  c.stateT[i] += dt;
  const x = c.px[i], z = c.pz[i];
  const moved = steerTo(w, c, i, dx, dz, WALK, 2.5, dt);
  // Jostling never pushes a calm cow over its fence.
  const poly = c.homes[c.herd[i]].poly;
  if (!path && pointInPoly(poly, x, z) && !pointInPoly(poly, c.px[i], c.pz[i])) {
    c.px[i] = x; c.pz[i] = z;
    idle(c, i);
  } else if (!moved || c.stateT[i] > (path ? 900 : 90)) {
    // A cow that is stuck or lost thinks again later.
    c.paths[i] = null;
    enter(c, i, COW.REST, 3);
  }
}

// Runs with the fear gradient, and with the herd's own heading.
function bolt(w: World, c: Cows, i: number, fear: number, speed: number, dt: number) {
  if (fear > 0) { c.fx[i] = probe[SAMPLE.FGX]; c.fz[i] = probe[SAMPLE.FGZ]; }
  let hx = 0, hz = 0;
  for (let j = 0; j < c.count; j++) {
    if (c.herd[j] !== c.herd[i] || c.state[j] !== COW.STAMPEDE) continue;
    hx += c.fx[j]; hz += c.fz[j];
  }
  const l = Math.sqrt(hx * hx + hz * hz) || 1;
  if (c.fx[i] === 0 && c.fz[i] === 0) { c.fx[i] = fsin(c.yaw[i]); c.fz[i] = fcos(c.yaw[i]); }
  steerTo(w, c, i, c.fx[i] + 0.35 * hx / l, c.fz[i] + 0.35 * hz / l, speed, 7, dt);
}

function launch(w: World, c: Cows, i: number, imp: number) {
  const v = Math.min(LAUNCH_MAX, imp);
  const flying = c.state[i] === COW.THROWN;
  c.vx[i] = (flying ? c.vx[i] : 0) + probe[SAMPLE.IX] * v;
  c.vz[i] = (flying ? c.vz[i] : 0) + probe[SAMPLE.IZ] * v;
  c.vy[i] = (flying ? c.vy[i] : 0) + LOFT * v;
  c.fx[i] = probe[SAMPLE.IX]; c.fz[i] = probe[SAMPLE.IZ];
  c.calm[i] = 0;
  c.paths[i] = null;
  if (!flying) push(w, 'cow.thrown', imp, c.px[i], c.pz[i]);
  enter(c, i, COW.THROWN);
}

function fly(w: World, c: Cows, i: number, dt: number) {
  const g = G * probe[SAMPLE.GRAV], drag = 1 / (1 + 0.12 * dt);
  c.vy[i] = (c.vy[i] - g * dt) * drag;
  c.vx[i] *= drag; c.vz[i] *= drag;
  c.px[i] = clampSlab(c.px[i] + c.vx[i] * dt);
  c.pz[i] = clampSlab(c.pz[i] + c.vz[i] * dt);
  c.py[i] += c.vy[i] * dt;
  // The phase is the tumble angle in the air.
  c.phase[i] += 5 * dt;
  const ground = heightAt(w.terrain, c.px[i], c.pz[i]);
  const deep = depthAt(w.fluid, c.px[i], c.pz[i]) > RESPONSE.cow.swimDepth;
  const floor = deep ? surfaceAt(w.fluid, c.px[i], c.pz[i]) : ground;
  if (c.vy[i] > 0 || c.py[i] > floor) return;
  c.py[i] = floor;
  c.vx[i] = c.vy[i] = c.vz[i] = 0;
  c.phase[i] = 0;
  if (deep) enter(c, i, COW.SWIM);
  else enter(c, i, COW.FLAT, FLAT_FOR);
}

// Paddles for the pasture while the water carries it.
function swim(w: World, c: Cows, i: number, dt: number) {
  const home = c.homes[c.herd[i]];
  const dx = home.x - c.px[i], dz = home.z - c.pz[i], d = Math.sqrt(dx * dx + dz * dz) || 1;
  c.vx[i] = dx / d * SWIM + probe[SAMPLE.U]; c.vz[i] = dz / d * SWIM + probe[SAMPLE.V];
  c.px[i] = clampSlab(c.px[i] + c.vx[i] * dt);
  c.pz[i] = clampSlab(c.pz[i] + c.vz[i] * dt);
  c.yaw[i] = turnTo(c.yaw[i], dx, dz, 1.5 * dt);
  c.calm[i] = 0;
}

export function stepCows(c: Cows, w: World, dt: number) {
  // A route search is slow, so only one cow plans per tick.
  const R = RESPONSE.cow, budget = { routes: 1 };
  for (let i = 0; i < c.count; i++) {
    keepPrev(c, i);
    sampleAt(w.bus, w, c.px[i], c.py[i], c.pz[i], probe);
    const fear = probe[SAMPLE.FEAR], depth = probe[SAMPLE.D];
    if (probe[SAMPLE.HEAT] > SOOT_HEAT) c.flags[i] |= COW_FLAG.SOOT;
    if (probe[SAMPLE.IMP] > R.thrownAt) launch(w, c, i, probe[SAMPLE.IMP]);
    if (c.state[i] === COW.THROWN) { fly(w, c, i, dt); continue; }

    const flow = probe[SAMPLE.U] * probe[SAMPLE.U] + probe[SAMPLE.V] * probe[SAMPLE.V];
    const swept = depth > R.swimDepth || depth * flow > R.sweptAt;
    if (swept && c.state[i] !== COW.SWIM) { c.paths[i] = null; enter(c, i, COW.SWIM); }
    if (c.state[i] === COW.SWIM) {
      swim(w, c, i, dt);
      // The gap between the two depths stops a flicker at the shore.
      if (!swept && depthAt(w.fluid, c.px[i], c.pz[i]) < 0.6 * R.swimDepth) enter(c, i, COW.ALERT, 1);
    } else if (c.state[i] === COW.FLAT) {
      c.stateT[i] -= dt;
      if (c.stateT[i] <= 0) { c.calm[i] = CALM; enter(c, i, COW.GRAZE, c.rng.range(4, 9)); }
    } else {
      if (fear > R.alertFear) startle(w, c, i);
      else if (probe[SAMPLE.SHAKE] > SHAKE_ALERT && c.state[i] < COW.ALERT) { c.calm[i] = CALM - 2; c.paths[i] = null; enter(c, i, COW.ALERT, 2); }
      else c.calm[i] = Math.min(CALM, c.calm[i] + dt);
      c.vx[i] = 0; c.vz[i] = 0;
      const s = c.state[i];
      if (s === COW.WANDER) walk(w, c, i, dt);
      else if (s === COW.STAMPEDE) {
        bolt(w, c, i, fear, c.calm[i] < COAST ? RUN : RUN * 0.5, dt);
        if (c.calm[i] >= 1.5 * COAST) enter(c, i, COW.ALERT, CALM);
      } else {
        c.stateT[i] -= dt;
        if (s === COW.ALERT) {
          if (c.calm[i] >= CALM) idle(c, i);
          // A first fright waits out the look; a cow already on edge bolts at once.
          else if (fear > R.alertFear && (c.stateT[i] <= 0 || c.stateT[i] > 1)) enter(c, i, COW.STAMPEDE);
        } else if (c.stateT[i] <= 0) {
          // A cow away from its herd heads home; one at home may just carry on.
          if (outsideBy(c.homes[c.herd[i]].poly, c.px[i], c.pz[i]) > 0 || c.rng.float() < 0.5) stroll(w, c, i, budget);
          else idle(c, i);
        }
      }
    }
    // Cows stand on the ground, or float with their backs dry.
    const d = depthAt(w.fluid, c.px[i], c.pz[i]);
    const ground = heightAt(w.terrain, c.px[i], c.pz[i]);
    c.py[i] = c.state[i] === COW.SWIM ? Math.max(ground, surfaceAt(w.fluid, c.px[i], c.pz[i]) - R.swimDepth) : ground;
    const speed = c.state[i] === COW.SWIM ? SWIM : Math.sqrt(c.vx[i] * c.vx[i] + c.vz[i] * c.vz[i]);
    // One stride covers about 1.8 m; a gallop reaches further.
    c.phase[i] = (c.phase[i] + speed * dt * (speed > 3 ? 1.9 : 3.5)) % (2 * Math.PI);
    if (d <= 0 && c.state[i] === COW.SWIM) enter(c, i, COW.ALERT, 1);
  }
  writeRender(c);
}

function writeRender(c: Cows) {
  for (let i = 0; i < c.count; i++) {
    const o = i * COW_STRIDE;
    c.render[o] = c.px[i]; c.render[o + 1] = c.py[i]; c.render[o + 2] = c.pz[i]; c.render[o + 3] = c.yaw[i];
    c.render[o + 4] = c.phase[i];
    c.render[o + 5] = Math.sqrt(c.vx[i] * c.vx[i] + c.vz[i] * c.vz[i]);
    c.render[o + 6] = c.state[i]; c.render[o + 7] = c.seed[i];
  }
}

export function countStates(c: Cows) {
  const byState: Record<string, number> = {};
  for (const [name, id] of Object.entries(COW)) {
    let n = 0;
    for (let i = 0; i < c.count; i++) if (c.state[i] === id) n++;
    if (n) byState[name] = n;
  }
  return { count: c.count, byState };
}

export function hashCows(c: Cows, h: Hasher) {
  h.array(c.state); h.array(c.flags);
  h.array(c.px); h.array(c.py); h.array(c.pz); h.array(c.yaw);
  h.array(c.stateT); h.array(c.calm);
}
