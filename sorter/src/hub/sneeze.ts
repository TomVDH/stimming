// Now and then one box on a loop sneezes, and each box in its row hops.
// This file has the timing, the hop, the pose and the camera, with no drawing code.
import { CARRIERS, INDUCT, LAP, LOOP, LOOPS, PITCH, SPEEDS, TURNS, hash, life, parcel, type Parcel } from './flow.ts';
import { KINDS, boxOf } from './goods.ts';
import { smooth } from './fall.ts';

// Seconds from the burst: the box is its own from `own` to `back`.
export const SNEEZE = { own: -4.4, back: 6, from: -6.5, stay: 7.5, bits: 26, first: 80, every: 190 };
// The hop beside the sneezer in metres, the wave in metres a second, its reach, and the bounce.
export const HOP = { high: 0.36, wave: 11, reach: 30, far: 0.34, bounce: 0.3 };
export const G = 9.8;
// The box bursts here, with a full row before and behind it.
export const SPOT = 75;
// A box needs this much loop after the burst, at each pace.
const NEED = SPOT + SPEEDS.rush * (SNEEZE.stay + 1);
// Carriers in the reach of the hop, on one side.
const ROW = Math.ceil(HOP.reach / PITCH);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

// --- The hop: parcels.ts repeats it in its vertex shader ---
/** The metres from one point of a loop to another, the short way. */
export const between = (d: number, from: number) => mod(d - from + LAP / 2, LAP) - LAP / 2;
/** The height of the first hop, k metres from the sneezer. */
export const hopHigh = (k: number) => {
  const far = Math.abs(k) / HOP.reach;
  return HOP.high * (1 - (1 - HOP.far) * far) * clamp((1 - far) * 8);
};
const airOf = (h: number) => Math.sqrt(8 * h / G);
export interface Hop { y: number, tip: number }
/** How high a box is, t seconds after the burst. left and since are its metres on the loop. */
export function hopAt(k: number, t: number, speed: number, since: number, left: number, out: Hop): Hop {
  out.y = out.tip = 0;
  const h = hopHigh(k), air = airOf(h), s = t - Math.abs(k) / HOP.wave, all = air * (1 + HOP.bounce);
  if (h <= 0 || s <= 0 || s >= all) return out;
  // A box that gets on or off in the hop stays down.
  if (since - s * speed < 0 || left + s * speed < all * speed) return out;
  const u = s < air ? s / air : (s - air) / (air * HOP.bounce), top = s < air ? h : h * HOP.bounce ** 2;
  out.y = 4 * top * u * (1 - u);
  out.tip = Math.sin(Math.PI * u) * top / HOP.high;
  return out;
}

// --- The pose of the sneezer ---
export interface Body {
  // How full of air it is: one is full, minus one is flat.
  swell: number,
  // The lean about its bottom, forward is plus; the lift; the way back along the belt.
  lean: number, lift: number, back: number,
  // The angle of the two lid flaps.
  lid: number,
}
export const body = (): Body => ({ swell: 0, lean: 0, lift: 0, back: 0, lid: 0 });
// Three breaths in, each deeper: start, top, end, depth, what stays.
const BREATHS = [[-3.9, -3.2, -2.75, 0.4, 0.1], [-2.65, -1.95, -1.5, 0.66, 0.22], [-1.4, -0.55, 0, 1, 1]];
// How far a full breath leans it back.
const BACK = 0.25;
const ring = (t: number, fast: number, dies: number) => Math.exp(-t / dies) * Math.cos(2 * Math.PI * fast * t);
/** The pose t seconds after the burst. */
export function bodyAt(t: number, out: Body): Body {
  out.swell = out.lean = out.lift = out.back = out.lid = 0;
  if (t < 0) {
    let rest = 0;
    for (const [from, top, end, deep, stays] of BREATHS) {
      if (t >= from) out.swell = t < top ? rest + (deep - rest) * smooth((t - from) / (top - from)) : deep + (stays - deep) * smooth((t - top) / (end - top));
      rest = stays;
    }
    if (t < BREATHS[0][0]) out.swell = 0;
    out.lean = -BACK * out.swell;
    // It shakes just before the burst.
    const shake = smooth((t + 0.75) / 0.3) * (1 - smooth((t + 0.08) / 0.08));
    out.lean += 0.012 * shake * Math.sin(t * 74);
    out.swell += 0.03 * shake * Math.sin(t * 61);
    return out;
  }
  // The burst takes one twentieth of a second, then the box rings and settles.
  const hit = smooth(t / 0.05);
  const after = Math.max(0, t - 0.05);
  out.swell = 1 - hit * (1 + ring(after, 2.6, 0.24));
  out.lean = -BACK + hit * (BACK + 0.33 * ring(after, 1.7, 0.3));
  // The push throws the box back a little; it hops with its row.
  out.back = 0.09 * smooth(t / 0.12) * (1 - smooth((t - 1.4) / 1.4));
  const air = airOf(HOP.high), u = clamp((t - 0.04) / air), v = clamp((t - 0.04 - air) / (air * HOP.bounce));
  out.lift = 4 * HOP.high * (u * (1 - u) + HOP.bounce ** 2 * v * (1 - v));
  // The flaps fly open, fall shut, and bounce twice.
  const shut = 0.62, open = 2;
  if (t < 0.07) out.lid = open * smooth(t / 0.07);
  else if (t < shut) out.lid = open * (1 - ((t - 0.07) / (shut - 0.07)) ** 2.4);
  else for (const [from, long, high] of [[shut, 0.34, 0.42], [shut + 0.34, 0.2, 0.13]]) {
    const w = (t - from) / long;
    if (w > 0 && w < 1) out.lid = 4 * high * w * (1 - w);
  }
  // One small sniff after it.
  const sniff = (t - 2.9) / 0.5;
  if (sniff > 0 && sniff < 1) { out.swell += 0.24 * Math.sin(Math.PI * sniff); out.lean -= 0.05 * Math.sin(Math.PI * sniff); }
  return out;
}
/** The size of the box beside its usual size: across, up, along. */
export const sizeAt = (swell: number, out: V): V => {
  out[0] = 1 + (swell > 0 ? 0.03 : -0.09) * swell;
  out[1] = 1 + (swell > 0 ? 0.17 : 0.22) * swell;
  out[2] = 1 + (swell > 0 ? 0.03 : -0.12) * swell;
  return out;
};

// --- The bits of packing foam that fly out ---
export const BITS = { fly: 64, lie: 26 };
// The end speed of a falling bit, and the seconds in which air stops it.
const SINK = 2.1, STOP = SINK / G;
export type V = [number, number, number];
export interface Bit { at: V, spin: number, go: number, long: number }
/** Bit i, t seconds after the burst, from the box's place on the belt. Minus z is forward. */
export function bitAt(i: number, t: number, half: V, out: Bit): Bit {
  const r = (n: number) => hash(i, n, 3);
  const x0 = (r(1) - 0.5) * 1.3 * half[0], z0 = (r(2) - 0.5) * 1.3 * half[2], y0 = 2 * half[1] * (i < BITS.fly ? 0.86 : 0.8);
  out.spin = 0; out.go = 0;
  // Where it lies in the box, and in how many seconds it lands.
  const go = 0.012 + 0.1 * r(3) ** 2, long = 0.62 + 0.75 * r(4);
  out.long = go + long;
  const s = i < BITS.fly ? Math.min(long, t - go) : 0;
  if (s <= 0) { out.at[0] = x0; out.at[1] = y0; out.at[2] = z0; return out; }
  // It lands on the empty carrier in front.
  const x1 = (r(5) - 0.5) * 0.72, z1 = -0.64 - 0.7 * r(6), y1 = 0.026;
  // Air stops each bit, so it flies fast and then sinks.
  const e = (1 - Math.exp(-s / STOP)) / (1 - Math.exp(-long / STOP));
  out.at[0] = x0 + (x1 - x0) * e;
  out.at[2] = z0 + (z1 - z0) * e;
  out.at[1] = y0 + (y1 - y0 + SINK * long) * e - SINK * s;
  out.go = s / long;
  out.spin = (6 + 14 * r(7)) * (1 - Math.exp(-s / 0.5)) * (r(8) < 0.5 ? -1 : 1);
  return out;
}

// --- The event ---
export interface Sneezer { p: Parcel, kind: number, seed: number }
/** The box that carrier c holds on its loop at this run, or null. */
export function onCarrier(l: number, c: number, run: number): Sneezer | null {
  c = mod(c, CARRIERS);
  for (let turn = 0; turn < TURNS; turn++) {
    const p = parcel(l, c, turn), t = life(p, run);
    if (p.chute >= 0 && t >= 0 && t <= p.ride) return { p, ...boxOf(l, c, turn) };
  }
  return null;
}
// The cat sleeps on the middle loop, so nobody sneezes there.
const SIDES = LOOPS.flatMap((_, l) => l === 1 ? [] : [l]);
// Tall cartons that ride far enough: their lids and labels read well.
const RIDERS: Sneezer[][] = LOOPS.map((_, l) => {
  const list: Sneezer[] = [];
  if (SIDES.includes(l)) for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
    const p = parcel(l, c, turn), box = boxOf(l, c, turn);
    if (p.chute >= 0 && INDUCT.d[p.line] + p.ride > NEED && (box.kind === 1 || box.kind === 2)) list.push({ p, ...box });
  }
  return list;
});
export interface Mate extends Sneezer { k: number }
export const sneeze = {
  phase: 'idle' as 'idle' | 'ride' | 'off', t: 0, wait: SNEEZE.first, side: 0,
  box: null as Sneezer | null, half: [0, 0, 0] as V, body: body(), row: [] as Mate[],
  // The sneezer's metre on its loop, and the pace at the burst.
  d: 0, speed: SPEEDS.busy, home: true,
  // The seconds of looking for a good box so far.
  looks: 0,
};
const rideAt = (s: Sneezer, run: number) => INDUCT.d[s.p.line] + life(s.p, run);
/** The boxes that hop, by their metres from the sneezer. */
export function rowOf(s: Sneezer, run: number): Mate[] {
  const row: Mate[] = [];
  for (let k = -ROW; k <= ROW; k++) {
    const mate = k ? onCarrier(s.p.l, s.p.c + k, run) : null;
    if (mate) row.push({ ...mate, k: k * PITCH });
  }
  return row;
}
// True when the carrier in front is empty and the row is well filled.
// After a long look, fewer boxes will do.
function good(s: Sneezer, run: number, late: boolean) {
  if (onCarrier(s.p.l, s.p.c + 1, run - 3) || onCarrier(s.p.l, s.p.c + 1, run)) return false;
  const row = rowOf(s, run), count = (from: number, to: number) => row.filter(m => m.k > from && m.k < to).length;
  // The camera sees the row behind the box best.
  return count(-6.5, 0) >= (late ? 4 : 5) && count(-16.5, 0) >= (late ? 11 : 13);
}
type Show = (p: Parcel, on: boolean) => void;
/** True while a camera that runs by itself shows the sneeze. */
export const sneezing = () => sneeze.phase !== 'idle' && sneeze.t > SNEEZE.from && sneeze.t < SNEEZE.stay;
/** Asks for the next sneeze now. */
export const askSneeze = () => { if (sneeze.phase === 'idle') sneeze.wait = 0; };
/** Keeps the next sneeze some seconds away. */
export const holdSneeze = (s: number) => { sneeze.wait = Math.max(sneeze.wait, s); };
export function resetSneeze(show: Show) {
  if (!sneeze.home) show(sneeze.box!.p, true);
  Object.assign(sneeze, { phase: 'idle', t: 0, wait: SNEEZE.first, side: 0, box: null, row: [], home: true, looks: 0 });
}
// Finds the next good box that still rides for a moment before its first breath.
function pick(belt: number, speed: number, any = false) {
  for (let n = 1; n <= SIDES.length; n++) {
    const side = (sneeze.side + n) % SIDES.length, line = SPOT + speed * (SNEEZE.from - 1);
    let best: Sneezer | null = null, d = 23;
    for (const s of RIDERS[SIDES[side]]) {
      const at = rideAt(s, belt);
      if (at <= line && at > d && (any || good(s, belt + SPOT - at, sneeze.looks > 3))) { d = at; best = s; }
    }
    if (!best) continue;
    const k = KINDS[best.kind];
    Object.assign(sneeze, { phase: 'ride', looks: 0, side, box: best, d, t: (d - SPOT) / speed, speed, half: [k.w / 2, k.h / 2, k.d / 2] });
    return true;
  }
  return false;
}
// The row is the one at the burst; run is the carrier metres then.
function start(run: number, show: Show) {
  sneeze.phase = 'off'; sneeze.home = false;
  sneeze.row = rowOf(sneeze.box!, run);
  show(sneeze.box!.p, false);
}
/** Goes to one second of the sneeze. The Dev sheet uses it. */
export function seekSneeze(t: number, belt: number, speed: number, show: Show) {
  if (sneeze.phase === 'idle' && !pick(belt, speed)) pick(belt, speed, true);
  if (sneeze.phase === 'idle') return;
  start(belt - t * speed, show);
  sneeze.t = t; sneeze.speed = speed;
}
/** Moves the event on by dt seconds. show() takes a box off its belt or puts it back. */
export function stepSneeze(dt: number, belt: number, speed: number, show: Show) {
  if (sneeze.phase === 'idle') {
    sneeze.wait -= dt;
    // With no good box now, it looks again soon.
    if (sneeze.wait > 0) return;
    if (!pick(belt, speed)) { sneeze.wait = 0.5; sneeze.looks += 0.5; return; }
  }
  sneeze.d = rideAt(sneeze.box!, belt);
  if (sneeze.phase === 'ride') {
    sneeze.t = (sneeze.d - SPOT) / speed;
    if (sneeze.t < SNEEZE.own) return;
    start(belt - sneeze.t * speed, show);
  } else sneeze.t += dt;
  // One pace holds for the whole hop.
  if (sneeze.t < 0) sneeze.speed = speed;
  bodyAt(sneeze.t, sneeze.body);
  if (!sneeze.home && sneeze.t > SNEEZE.back) { show(sneeze.box!.p, true); sneeze.home = true; }
  if (sneeze.t > SNEEZE.bits) { sneeze.phase = 'idle'; sneeze.wait = SNEEZE.every; }
}

// --- The camera ---
// It waits here for a box, and it slows down after the sneeze.
const WAIT = 46, SLOW = { from: 4.5, long: 5 };
/** The loop's middle in the sneeze view. */
export const sneezeAt = () => LOOPS[SIDES[sneeze.side]];
/** Sets the eye and its aim. The eye rides beside the box; a calm one stands at its spot. */
export function sneezeEye(calm: boolean, eye: V, look: V) {
  let d = SPOT;
  if (!calm) {
    const { t, speed } = sneeze, over = Math.min(SLOW.long, Math.max(0, t - SLOW.from)), at = sneeze.phase === 'idle' ? 0 : sneeze.d;
    d = WAIT + 2 * Math.log(1 + Math.exp(Math.min(60, (at - WAIT) / 2)));
    // The box rides out of the picture at the end.
    if (over > 0) d = at - speed * (over * over / (2 * SLOW.long) + Math.max(0, t - SLOW.from - SLOW.long));
  }
  const x = sneezeAt() + LOOP.r, z = LOOP.near - d;
  eye[0] = x - 1.75; eye[1] = LOOP.y + 1.5; eye[2] = z - 2.75;
  look[0] = x - 0.1; look[1] = LOOP.y + 0.2; look[2] = z + 0.9;
}
/** The floor that the shadow map covers. */
export const sneezeArea = (): [number, number, number, number] => {
  const x = sneezeAt() + LOOP.r;
  return [x - 26, x + 26, LOOP.near - SPOT - 46, LOOP.near - WAIT + 40];
};
