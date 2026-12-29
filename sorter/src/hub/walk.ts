// Now and then one box gets legs, steps off its loop and walks to a chute that no box takes.
// This file has the timing, the gait and the pose, with no drawing code.
import { CARRIERS, CHUTE, CHUTES, DROP, INDUCT, LOOP, LOOPS, SPEEDS, TURNS, life, parcel, type Parcel } from './flow.ts';
import { KINDS, PILE, boxOf, pile, skew } from './goods.ts';
import { CAGE_OFF, IDLE, LANE, STATIONS, bodyAge, bodyAt, stockAt, tugAt, type Place, type Station } from './yard.ts';
import { curve, smooth } from './fall.ts';

// Seconds: it stands up on its carrier, one step takes this long, then the event rests.
export const WALK = { stand: 3.2, step: 0.9, pace: 1.9, first: 140, every: 220, stay: 3 };
// The bottom of the box while it walks: over the track, the cages and the boards.
export const HIGH = LOOP.y + 0.55;
// The box steps off here, past the last chute of the right straight.
const OFF_Z = -286, OFF_D = LOOP.near - OFF_Z;
// From the loop's middle: the track, the strip between lane and cages, the seat on the chute.
const TRACK = LOOP.r, STRIP = 1.74, SEAT = TRACK - 1.8;
// The height of a boot's ankle, and half the straddle over a chute.
export const ANKLE = 0.2;
const WIDE = 1.2, NARROW = 0.16;
const SLOPE = Math.atan2(LOOP.y - CHUTE.low, CHUTE.run), PULL = 1.7, G = 9.8;
/** The slide's surface, by the distance from the track. */
export const slideY = (off: number) => LOOP.y - (LOOP.y - CHUTE.low) * (off - CHUTE.edge) / CHUTE.run;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export type V = [number, number, number];
// One footfall: the foot lifts at t0 and lands at t1.
interface Mark { t0: number, t1: number, x: number, z: number, yaw: number }
export interface Plan {
  cx: number, z0: number, half: V, skew: number, speed: number,
  // The place in the cage: from the cage's middle, and its height.
  slot: V,
  // The end of the bend, the brake, the halt, the first step to the chute, the seat, the slide, the drop, the rest.
  bend: number, brake: number, halt: number, go: number, sit: number, slide: number, drop: number, rest: number, end: number,
  // The footfalls of the right and the left foot, and the landing times of the walk.
  marks: [Mark[], Mark[]], falls: { t: number, side: 1 | -1 }[],
}
/** The box: the middle of its bottom, then its turn about y, x and z. */
export interface Stance { x: number, y: number, z: number, yaw: number, lean: number, tilt: number }
export interface Leg { hip: V, knee: V, ankle: V, yaw: number, toe: number, size: number, ground: number }
export interface Body { box: Stance, legs: [Leg, Leg] }
const leg = (): Leg => ({ hip: [0, 0, 0], knee: [0, 0, 0], ankle: [0, 0, 0], yaw: 0, toe: 0, size: 0, ground: 0 });
export const body = (): Body => ({ box: { x: 0, y: 0, z: 0, yaw: 0, lean: 0, tilt: 0 }, legs: [leg(), leg()] });

// The way over the floor, with no gait on it.
export function wayAt(p: Plan, t: number, out: { x: number, z: number }) {
  const X = p.cx + TRACK, S = p.cx + STRIP;
  // The belt's speed carries it on past its step.
  const z1 = OFF_Z - 0.75 * p.speed - 0.5, z2 = z1 + 1.3, mid = 2.4;
  if (t <= 0) { out.x = X; out.z = OFF_Z - p.speed * t; }
  else if (t < mid) { out.x = curve(t, mid, X, 0, X - 3.3, -1.2); out.z = curve(t, mid, OFF_Z, -p.speed, z1, 0); }
  else if (t < p.bend) { out.x = curve(t - mid, p.bend - mid, X - 3.3, -1.2, S, 0); out.z = curve(t - mid, p.bend - mid, z1, 0, z2, WALK.pace); }
  else if (t < p.brake) { out.x = S; out.z = z2 + WALK.pace * (t - p.bend); }
  else if (t < p.go) { out.x = S; out.z = curve(t - p.brake, p.halt - p.brake, p.z0 - WALK.pace * (p.halt - p.brake) / 2, WALK.pace, p.z0, 0); }
  else { out.x = curve(t - p.go, p.sit - p.go, S, 0, p.cx + SEAT, 0); out.z = p.z0; }
  return out;
}
// Zero faces the aisle, a quarter turn faces the near end, a half turn faces the chute.
const yawAt = (p: Plan, t: number) => Math.PI / 2 * (smooth((t - 0.8) / 3.6) + smooth((t - p.halt - 0.1) / 1.1));
const way = { x: 0, z: 0 };

/** Plans one walk to the idle chute at z0, for a box of this size and a belt of this speed. */
export function planWalk(cx: number, z0: number, half: V, turn: number, speed: number, slot: V): Plan {
  const bend = 4.6, z2 = OFF_Z - 0.75 * speed + 0.8, stop = 1.6;
  const brake = bend + (z0 - WALK.pace * stop / 2 - z2) / WALK.pace, halt = brake + stop, go = halt + 1.5, sit = go + 3.3;
  const p: Plan = { cx, z0, half, skew: turn, speed, slot, bend, brake, halt, go, sit, slide: sit + 2.7, drop: 0, rest: 0, end: 0, marks: [[], []], falls: [] };
  const off = CHUTE.edge + CHUTE.run - (TRACK - SEAT);
  p.drop = p.slide + Math.sqrt(2 * off / Math.cos(SLOPE) / PULL);
  const down = Math.sqrt(2 * PULL * off / Math.cos(SLOPE)) * Math.sin(SLOPE);
  p.rest = p.drop + (Math.sqrt(down * down + 2 * G * (CHUTE.low - slot[1])) - down) / G;
  p.end = p.rest + WALK.stay;
  // The last two walking steps are one long stride, half on each side of the chute.
  const from = 1.9, last = halt - 1.75, count = Math.max(1, Math.round((last - from) / WALK.step)), step = (last - from) / count;
  const times = [0.5, ...Array.from({ length: count + 1 }, (_, i) => from + i * step), halt - 0.25];
  const at = (i: number): { x: number, z: number, yaw: number } => {
    const n = times.length - 1;
    if (i >= n - 1) return { x: cx + STRIP, z: z0 + (i === n ? WIDE : -WIDE), yaw: Math.PI / 2 };
    const side = (n - i) % 2 ? -1 : 1, t = times[i] + (i ? 0.5 * step : 0.4), yaw = yawAt(p, t);
    wayAt(p, t, way);
    // The first foot lands clear of the track.
    return { x: (i ? way.x : cx + TRACK - 1.35) - side * NARROW * Math.sin(yaw), z: way.z - side * NARROW * Math.cos(yaw), yaw };
  };
  times.forEach((t1, i) => {
    const right = (times.length - 1 - i) % 2 === 0, t0 = i === 0 ? -0.9 : times[i - 1] + 0.1;
    p.marks[right ? 0 : 1].push({ t0, t1, ...at(i) });
    p.falls.push({ t: t1, side: right ? 1 : -1 });
  });
  // Three steps to the chute, one foot on each side of the cage.
  const more: [number, number, number, number][] = [[1, 0.1, 1, 3.4], [0, 1.1, 2.1, 5.1], [1, 2.2, 3.1, 5.1]];
  for (const [foot, t0, t1, x] of more) {
    p.marks[foot].push({ t0: go + t0, t1: go + t1, x: cx + x, z: z0 + (foot ? -WIDE : WIDE), yaw: Math.PI });
    p.falls.push({ t: go + t1, side: foot ? -1 : 1 });
  }
  return p;
}

// Turns v with the box: about y, then x, then z.
function turned(b: Stance, x: number, y: number, z: number, out: V): V {
  const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), cl = Math.cos(b.lean), sl = Math.sin(b.lean), ct = Math.cos(b.tilt), st = Math.sin(b.tilt);
  const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y2 = y * cl - z1 * sl, z2 = y * sl + z1 * cl;
  out[0] = b.x + x1 * ct - y2 * st; out[1] = b.y + x1 * st + y2 * ct; out[2] = b.z + z2;
  return out;
}
/** One of the eight corners of the box. */
export const cornerAt = (p: Plan, b: Stance, i: number, out: V) => turned(b, (i & 1 ? 1 : -1) * p.half[0], (i & 2 ? 2 : 0) * p.half[1], (i & 4 ? 1 : -1) * p.half[2], out);

function boxAt(p: Plan, t: number, b: Stance) {
  wayAt(p, t, way);
  b.x = way.x; b.z = way.z; b.lean = b.tilt = 0;
  b.yaw = p.skew * (1 - smooth((t + WALK.stand) / 0.9)) + yawAt(p, t);
  // It rises a little too far, then settles.
  const up = clamp((t + WALK.stand) / 1.4);
  b.y = LOOP.y + (HIGH - LOOP.y) * (smooth(up) + 0.35 * Math.sin(Math.PI * up) * up * up * (1 - up) * 4);
  // It looks both ways, and at the empty board.
  const look = clamp((t + 1.8) / 1.4), read = clamp((t - p.halt - 0.9) / 0.9);
  b.yaw += 0.42 * Math.sin(2 * Math.PI * look) * Math.sin(Math.PI * look);
  let pitch = 0.16 * Math.sin(Math.PI * read) ** 2, roll = 0, sway = 0;
  // The gait: up over each planted foot, and a little to its side.
  let i = p.falls.findIndex(f => f.t > t) - 1;
  if (i === -2) i = p.falls.length - 1;
  if (i >= 0 && t < p.sit) {
    const here = p.falls[i], next = p.falls[i + 1]?.t ?? p.sit, rest = next - here.t > 1.6 && next > p.go && here.t < p.go;
    if (!rest) {
      const u = clamp((t - here.t) / (next - here.t));
      b.y += 0.035 * (1 - Math.cos(2 * Math.PI * u));
      sway = here.side * 0.09 * Math.sin(Math.PI * u); roll = here.side * 0.055 * Math.sin(Math.PI * u); pitch -= 0.02 * Math.sin(2 * Math.PI * u);
    }
  }
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  // Forward is (-c, s) and right is (-s, -c), in x and z.
  b.x -= s * sway; b.z -= c * sway;
  b.lean = -c * roll - s * pitch; b.tilt = s * roll - c * pitch;
  if (t <= p.sit) return;
  // It sits down on the slide and lies along it.
  const seat = smooth((t - p.sit) / 1.9), off = TRACK - SEAT, lift = 0.03 / Math.cos(SLOPE);
  b.tilt = SLOPE * seat; b.y = mix(HIGH, slideY(off) + lift, seat);
  if (t <= p.slide) return;
  const u = Math.min(t, p.drop) - p.slide, run = off + 0.5 * PULL * u * u * Math.cos(SLOPE);
  b.x = p.cx + TRACK - run; b.y = slideY(run) + lift;
  if (t <= p.drop) return;
  // It flies off the foot of the slide into the cage, then hops once.
  const long = p.rest - p.drop, w = Math.min(long, t - p.drop), v = PULL * (p.drop - p.slide), k = w / long;
  b.x = curve(w, long, b.x, -v * Math.cos(SLOPE), p.cx + TRACK - CHUTE.edge - CHUTE.run - CAGE_OFF + p.slot[0], -0.4);
  b.y += -v * Math.sin(SLOPE) * w - G / 2 * w * w - lift * k;
  b.z += p.slot[2] * smooth(k); b.tilt = SLOPE * (1 - smooth(k));
  b.yaw += p.skew * 0.4 * smooth(k);
  const hop = clamp((t - p.rest) / 0.28);
  b.y = Math.max(p.slot[1], b.y) + 0.06 * Math.sin(Math.PI * hop);
}

// Where a foot stands or swings. ground is the height under it.
function footAt(p: Plan, foot: 0 | 1, t: number, l: Leg) {
  const list = p.marks[foot], side = foot ? -1 : 1;
  let i = list.length - 1;
  while (i >= 0 && list[i].t0 > t) i--;
  // Before its first step a foot rides on the carrier.
  const from = (at: number, out: V) => {
    const m = list[i - 1];
    if (m) { out[0] = m.x; out[1] = 0; out[2] = m.z; } else { out[0] = p.cx + TRACK; out[1] = LOOP.y; out[2] = OFF_Z - p.speed * at - side * 0.12; }
    return out;
  };
  l.toe = 0;
  if (i < 0) { i = 0; from(t, l.ankle); l.ground = LOOP.y; l.yaw = 0; return; }
  const m = list[i], k = clamp((t - m.t0) / (m.t1 - m.t0)), a = from(m.t0, l.ankle);
  // From the carrier, a foot goes out past the track, then down.
  const e = smooth(a[1] ? 1.5 * k : k), low = a[1] ? 1 - smooth((k - 0.3) / 0.7) : 0, high = a[1] ? 0.35 : 0.42;
  l.ground = a[1] * low;
  l.yaw = mix(list[i - 1]?.yaw ?? 0, m.yaw, e);
  l.toe = k < 1 ? 0.55 * Math.sin(2 * Math.PI * k) * Math.sin(Math.PI * k) : 0;
  a[0] = mix(a[0], m.x, e); a[1] = l.ground + high * Math.sin(Math.PI * k) ** 1.5; a[2] = mix(a[2], m.z, e);
}
/** The box and its two legs, t seconds after it steps off. It stands up before zero. */
export function walkAt(p: Plan, t: number, out: Body): Body {
  const b = out.box;
  boxAt(p, t, b);
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), wide = smooth((t - p.halt - 0.3) / 1.2), gone = smooth((t - p.sit - 1.5) / 1.1);
  out.legs.forEach((l, foot) => {
    const side = foot ? -1 : 1, { hip, knee, ankle } = l;
    footAt(p, foot as 0 | 1, t, l);
    turned(b, 0, 0.03, -side * mix(0.11, p.half[2] - 0.02, wide), hip);
    // A leg has no length while its box still sits.
    l.size = clamp((hip[1] - l.ground - 0.03) / 0.45) * (gone < 1 ? 1 : 0);
    ankle[1] += ANKLE * l.size;
    const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], dz = ankle[2] - hip[2], far = Math.hypot(dx, dy, dz) || 1e-6;
    // Each leg grows as the ground under it falls away.
    const long = Math.max(1.008 * far, 1.03 * (hip[1] - l.ground - ANKLE * l.size)), bow = Math.sqrt(long * long - far * far) / 2;
    // The knee bends forward, square to the line from hip to ankle.
    let kx = -c, ky = 0.05, kz = s;
    const d = (kx * dx + ky * dy + kz * dz) / (far * far);
    kx -= d * dx; ky -= d * dy; kz -= d * dz;
    const n = Math.hypot(kx, ky, kz) || 1;
    knee[0] = hip[0] + dx / 2 + kx / n * bow; knee[1] = hip[1] + dy / 2 + ky / n * bow; knee[2] = hip[2] + dz / 2 + kz / n * bow;
    // Over the chute, each knee goes out past the side of the slide.
    knee[0] = mix(knee[0], mix(hip[0], ankle[0], 0.55), wide);
    knee[1] = mix(knee[1], Math.max(hip[1] - 0.75, 3.05), wide);
    knee[2] = mix(knee[2], p.z0 + side * 1.12, wide);
    if (!gone) return;
    // The leg goes back into the box along its own line.
    const thigh = Math.hypot(knee[0] - hip[0], knee[1] - hip[1], knee[2] - hip[2]), shin = Math.hypot(ankle[0] - knee[0], ankle[1] - knee[1], ankle[2] - knee[2]);
    const left = (1 - gone) * (thigh + shin), a = clamp((left - thigh) / shin), h = clamp(left / thigh);
    for (let i = 0; i < 3; i++) { knee[i] = mix(hip[i], knee[i], h); ankle[i] = left > thigh ? mix(knee[i], ankle[i], a) : knee[i]; }
    l.size *= clamp(left / 0.5);
  });
  return out;
}

// --- The event ---
// Chutes that no box takes, near the place where a box can step off.
export const GOALS = LOOPS.flatMap((cx, l) => IDLE.filter(s => s.out < 0 && Math.abs(s.x - (cx + TRACK - CHUTE.edge - CHUTE.run - CAGE_OFF)) < 0.01 && s.z > OFF_Z + 12 && s.z < OFF_Z + 34)
  .sort((a, b) => a.z - b.z).slice(0, 1).map(s => ({ l, cx, z: s.z })));
type Goal = typeof GOALS[number];
interface Rider { p: Parcel, kind: number, seed: number }
// Tall boxes that ride past the far end: only these can get legs.
const RIDERS: Rider[][] = LOOPS.map((_, l) => {
  const list: Rider[] = [];
  if (GOALS.some(g => g.l === l)) for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
    const p = parcel(l, c, turn), box = boxOf(l, c, turn);
    if (p.chute >= 0 && CHUTES[l][p.chute].d > OFF_D && (box.kind === 1 || box.kind === 2)) list.push({ p, ...box });
  }
  return list;
});
// Eight boxes fit in an idle cage, in two layers.
export const ROOM = 8;
export interface Kept { box: Stance, tag: Rider, goal: number, slot: number }
export const walk = {
  phase: 'idle' as 'idle' | 'ride' | 'off', t: 0, wait: WALK.first, goal: GOALS.length - 1,
  rider: null as Rider | null, plan: null as Plan | null, body: body(), kept: [] as Kept[],
  // The last box that pick() looked at, in metres from the belt's own zero, and how many so far.
  tested: Infinity, tries: 0,
};
/** Takes a box off its loop, or a box out of a cage's stock. on puts it back. */
export interface Hands { parcel(p: Parcel, on: boolean): void, stock(station: number, j: number, body: number, on: boolean): void }
// What is gone, and the run at which it can come back unseen.
const gone: { until: number, back: (h: Hands) => void }[] = [];
const rideAt = (r: Rider, run: number) => INDUCT.d[r.p.line] + life(r.p, run);

// True when no box of the same cage comes to lie on box j.
const onTop = (s: Station, j: number) => {
  const all = pile(s), a = all[j];
  return !all.some((b, i) => i > j && b.x * a.x > 0 && b.z * a.z > 0);
};
/** The place that a box would have taken in its own cage. */
export function stockOf(p: Parcel, run: number) {
  const rest = run + p.ride + DROP - life(p, run), at = STATIONS.findIndex(s => s.l === p.l && s.k === p.chute), s = STATIONS[at];
  for (let b = 0; s && b < 2; b++) {
    const age = bodyAge(s, b, rest + 0.01);
    if (age < 0 || age >= s.cycle) continue;
    for (let j = 0; j < s.n * s.m; j++) if (Math.abs(stockAt(s, j) - age) < 0.1 && onTop(s, j)) return { at, j, body: b, until: rest + 2 * s.cycle - s.lead - age + 1 };
  }
  return null;
}
const spot = { x: 0, y: 0, z: 0, yaw: 0, shown: true } as Place, probe = body(), from: V = [0, 0, 0], to: V = [0, 0, 0];
/**
 * How bad the traffic is for one walk; run is the carrier metres at t zero.
 * Infinity: a cage or a tugger meets a foot. Else the seconds in which a cage hides the box.
 */
export function traffic(p: Plan, run: number): number {
  const STEP = 0.25, end = p.sit + 2, last = run + p.speed * end;
  // A cage that rests, waits in the yard or loads all this time is no traffic.
  const moving = STATIONS.filter((s: Station) => Math.abs((s.l1 + s.l2) / 2 - p.cx) < 0.01).flatMap(s => [0, 1, 2].filter(k => {
    if (k === 2) return true;
    const age = bodyAge(s, k, run), then = bodyAge(s, k, last);
    return then < age || age < 0 || (then > s.lift && age < s.lift + s.waitB + s.outLen);
  }).map(k => ({ s, k })));
  let hidden = 0;
  for (let t = 0; t < end; t += STEP) {
    walkAt(p, t, probe);
    viewAt(p, p.cx, p.z0, t, from, to);
    const dx = probe.box.x - from[0], dz = probe.box.z - from[2], long = dx * dx + dz * dz;
    let hides = false;
    for (const { s, k } of moving) {
      if (k < 2) bodyAt(s, k, run + p.speed * t, spot); else tugAt(s, run + p.speed * t, spot);
      if (!spot.shown || Math.abs(spot.x - p.cx) > 3) continue;
      const { x, z } = spot;
      if (t > 0.9 && probe.legs.some(l => l.ankle[1] < 2.2 && Math.abs(l.ankle[0] - x) < 0.66 && Math.abs(l.ankle[2] - z) < 0.76)) return Infinity;
      const u = clamp(((x - from[0]) * dx + (z - from[2]) * dz) / long);
      // A cage in the lanes hides the shins when the line to them passes under its top.
      if (k < 2 && Math.abs(x - p.cx) < STRIP && mix(from[1], 0.8, u) < 1.75 && Math.hypot(from[0] + u * dx - x, from[2] + u * dz - z) < 0.8) hides = true;
    }
    if (hides) hidden += STEP;
  }
  return hidden;
}
function planFor(r: Rider, g: Goal, speed: number): Plan {
  const k = KINDS[r.kind], n = walk.kept.filter(o => o.goal === GOALS.indexOf(g)).length % ROOM, layer = Math.floor(n / 4);
  // The far places fill first.
  return planWalk(g.cx, g.z, [k.w / 2, k.h / 2, k.d / 2], skew(r.seed), speed, [n & 2 ? 0.25 : -0.25, PILE.floor + layer * 0.41, n & 1 ? 0.25 : -0.25]);
}
// Tests one box a call: the next that still rides for a moment before it stands up.
// A box behind much traffic waits for a better one, but not for long.
function pick(belt: number, speed: number, any = false): boolean {
  const goal = (walk.goal + 1) % GOALS.length, g = GOALS[goal], line = OFF_D - speed * (WALK.stand + 1.8);
  let r: Rider | null = null, d = line - 60;
  for (const o of RIDERS[g.l]) {
    const at = rideAt(o, belt);
    if (at <= line && at > d && at - belt < walk.tested - 1e-6) { d = at; r = o; }
  }
  if (!r) return false;
  walk.tested = d - belt; walk.tries++;
  if (!stockOf(r.p, belt)) return false;
  const plan = planFor(r, g, speed), hidden = traffic(plan, belt + OFF_D - d);
  if (hidden > (any ? 1e3 : 0.5 + 0.5 * walk.tries)) return false;
  Object.assign(walk, { goal, rider: r, plan, phase: 'ride', t: (d - OFF_D) / speed, tested: Infinity, tries: 0 });
  return true;
}
// The box stands up: its own body takes over from the loop.
function rise(belt: number, speed: number, hands: Hands) {
  const { p } = walk.rider!, from = stockOf(p, belt)!, goal = walk.goal;
  // A full cage goes away before its next box comes.
  if (walk.kept.filter(o => o.goal === goal).length >= ROOM) walk.kept = walk.kept.filter(o => o.goal !== goal);
  walk.plan = planFor(walk.rider!, GOALS[goal], speed);
  walk.phase = 'off';
  hands.parcel(p, false);
  hands.stock(from.at, from.j, from.body, false);
  gone.push({ until: belt + p.ride + DROP + 2 - life(p, belt), back: h => h.parcel(p, true) });
  gone.push({ until: from.until, back: h => h.stock(from.at, from.j, from.body, true) });
}
/** True while a camera that runs by itself shows the walk. */
export const walking = () => walk.phase === 'off' || (walk.phase === 'ride' && walk.t > -WALK.stand - 2);
/** Asks for the next walk now. */
export const askWalk = () => { if (walk.phase === 'idle') walk.wait = 0; };
/** Keeps the next walk some seconds away. */
export const holdWalk = (s: number) => { walk.wait = Math.max(walk.wait, s); };
export function resetWalk(hands: Hands) {
  for (const o of gone.splice(0)) o.back(hands);
  Object.assign(walk, { phase: 'idle', t: 0, wait: WALK.first, goal: GOALS.length - 1, rider: null, plan: null, kept: [], tested: Infinity, tries: 0 });
}
/** Goes to one second of the walk. The Dev sheet uses it. */
export function seekWalk(t: number, belt: number, speed: number, hands: Hands) {
  for (let i = 0; walk.phase === 'idle' && i < 40; i++) pick(belt, speed, true);
  if (walk.phase === 'idle') return;
  if (walk.phase === 'ride') rise(belt, speed, hands);
  walk.t = t;
}
/** Moves the event on by dt seconds. */
export function stepWalk(dt: number, belt: number, speed: number, hands: Hands) {
  for (let i = gone.length - 1; i >= 0; i--) if (belt >= gone[i].until) gone.splice(i, 1)[0].back(hands);
  if (walk.phase === 'idle') {
    walk.wait -= dt;
    // With no good box now, it looks at the next one soon.
    if (walk.wait > 0) return;
    if (!pick(belt, speed)) { walk.wait = 0.1; return; }
  }
  if (walk.phase === 'ride') {
    walk.t = (rideAt(walk.rider!, belt) - OFF_D) / speed;
    if (walk.t < -WALK.stand) return;
    rise(belt, speed, hands);
  } else walk.t += walk.t < 0 ? dt * speed / walk.plan!.speed : dt;
  const p = walk.plan!;
  walkAt(p, walk.t, walk.body);
  if (walk.t < p.end) return;
  const goal = walk.goal, slot = walk.kept.filter(o => o.goal === goal).length;
  walk.kept.push({ box: { ...walk.body.box }, tag: walk.rider!, goal, slot });
  Object.assign(walk, { phase: 'idle', wait: WALK.every });
}

// --- The camera ---
const seen = { x: 0, z: 0 }, blend = (a: V, b: V, k: number, out: V) => { for (let i = 0; i < 3; i++) out[i] = mix(a[i], b[i], k); };
// The eye and its aim, t seconds after the step. It waits beside the loop, goes with the box, then stands at the chute.
function viewAt(p: Plan | null, cx: number, z0: number, t: number, eye: V, look: V) {
  const wait = OFF_Z + SPEEDS.busy * (WALK.stand + 2);
  if (p) wayAt(p, t, seen); else { seen.x = cx + TRACK; seen.z = wait + 30; }
  const z = t < 0 ? wait - 2 * Math.log(1 + Math.exp(Math.min(40, (wait - seen.z) / 2))) : seen.z;
  const a = smooth((t - 0.2) / 4), b = p ? smooth((t - p.halt) / 3) : 0;
  blend([cx + 3.1, 4.8, z + 3.9], [cx - 1.9, 4.5, z + 6], a, eye);
  blend([cx + TRACK - 0.3, 3.4, z], [seen.x, 3.4, z], a, look);
  // The aim goes down with the first foot.
  look[1] -= 1.15 * smooth((t + 0.9) / 1.8);
  blend(eye, [cx + 0.1, 3.9, z0 + 4.7], b, eye); blend(look, [cx + 4, 2.15, z0], b, look);
}
/** Sets the eye and the point it looks at. A calm camera stands at the chute. */
export function walkEye(calm: boolean, eye: V, look: V) {
  const g = GOALS[walk.goal], p = walk.plan;
  viewAt(p, g.cx, g.z, calm ? 1e3 : p ? walk.t : -99, eye, look);
  if (calm && !p) { eye.splice(0, 3, g.cx + 0.1, 3.9, g.z + 4.7); look.splice(0, 3, g.cx + 4, 2.15, g.z); }
}
