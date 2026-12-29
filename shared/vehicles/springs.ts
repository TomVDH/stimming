// Elementary suspension: a stiff body on four corner springs with dampers.
// Pure maths; car.ts draws the result. Units are metres, seconds and radians.
// The body feels the acceleration of the ground or the pallet under it.

/** The feel of the springs. A toy can pass its own copy. */
export const SPRINGS = {
  /** The body's own bounce, in cycles a second. */
  rate: 1.2,
  /** The damper: 1 stops the body with no swing. */
  damp: 0.28,
  /** The height of the centre of mass over the road. */
  high: 0.6,
};
/** A bus: heavy and high, on slow air springs. */
export const BUS_SPRINGS: Springs = { rate: 0.85, damp: 0.3, high: 1 };
/** A body turns about a line this high over the road. */
export const ROLL_Y = 0.3;
// A corner that moves this far meets its rubber stop.
const STOP = 0.055, HARD = 8;
// One step of the sum; short steps keep the stops stable.
const STEP = 1 / 240;
// Below these a body counts as still.
const STILL = 2e-4, CALM = 2e-3;
// No machine in a toy pushes harder than this, in m/s2.
const MOST = 12;

/** One car's body: height, pitch (nose up) and roll (the +z side up), then their speeds. */
export interface Sway { y: number; pitch: number; roll: number; vy: number; vp: number; vr: number }
/** The wheelbase and the track. */
export interface Size { wb: number; track: number }
/** The feel of the springs: rate, damper, and height of the centre of mass. */
export type Springs = typeof SPRINGS;
/** A body at rest. */
export const makeSway = (): Sway => ({ y: 0, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0 });
/** Puts a body at rest. */
export function stillSway(s: Sway): void { s.y = s.pitch = s.roll = s.vy = s.vp = s.vr = 0; }

/**
 * Hangs a trailer's front end on the body before it, so the two meet at the joint. The rear end keeps its own springs.
 * @param half Half the way from the joint to the trailer's axle.
 * @param lead The body before it.
 * @param joint The joint, along that body from its middle.
 */
export function hangSway(out: Pick<Sway, 'y' | 'pitch' | 'roll'>, own: Sway, half: number, lead: Sway, joint: number): void {
  const front = lead.y + lead.pitch * joint, rear = own.y - own.pitch * half;
  out.y = (front + rear) / 2;
  out.pitch = (front - rear) / (2 * half);
  out.roll = own.roll;
}

const cap = (v: number) => Math.max(-MOST, Math.min(MOST, v));

/**
 * Moves a body on by dt seconds. Returns true while it still moves.
 * @param ahead The car's acceleration along its nose.
 * @param up Its acceleration upwards.
 * @param side Its acceleration towards its own +z side.
 * @param road The bump under each wheel: front -z, front +z, rear -z, rear +z.
 */
export function stepSway(s: Sway, size: Size, dt: number, ahead: number, up: number, side: number, road: number[] | null = null, feel: Springs = SPRINGS): boolean {
  const a = cap(ahead), u = cap(up), l = cap(side), w = 2 * Math.PI * feel.rate;
  const k = w * w / 4, c = 2 * feel.damp * w / 4, X = size.wb / 2, Z = size.track / 2;
  // The radii of gyration, squared, for a body of this size.
  const ip = 0.8 * X * X, ir = 0.8 * Z * Z;
  const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n;
  for (let i = 0; i < n; i++) {
    let fy = 0, mp = 0, mr = 0;
    for (let j = 0; j < 4; j++) {
      const x = j < 2 ? X : -X, z = j % 2 ? Z : -Z;
      const lift = s.y + x * s.pitch + z * s.roll - (road ? road[j] : 0);
      const past = Math.max(0, Math.abs(lift) - STOP) * Math.sign(lift);
      const f = -k * (lift + HARD * past) - c * (s.vy + x * s.vp + z * s.vr);
      fy += f; mp += f * x; mr += f * z;
    }
    s.vy += (fy - u) * h;
    s.vp += (mp + feel.high * a) / ip * h;
    s.vr += (mr + feel.high * l) / ir * h;
    s.y += s.vy * h;
    s.pitch += s.vp * h;
    s.roll += s.vr * h;
  }
  const off = Math.abs(s.y) + X * Math.abs(s.pitch) + Z * Math.abs(s.roll);
  const speed = Math.abs(s.vy) + X * Math.abs(s.vp) + Z * Math.abs(s.vr);
  if (off > STILL || speed > CALM || Math.abs(a) + Math.abs(u) + Math.abs(l) > 0.05) return true;
  stillSway(s);
  return false;
}

/** The place of a car: its position, and its turn about y. */
export interface Pose { x: number; y: number; z: number; h: number }
/** The height of a bump in the road at x and z. */
export type Bump = (x: number, z: number) => number;

/** A body that follows a moving car: its lean, and the last place and speed. */
export const makeRide = () => ({ sway: makeSway(), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, gap: 0, fresh: true });
export type Ride = ReturnType<typeof makeRide>;
const road4 = [0, 0, 0, 0];

/**
 * Live physics: feels the push from a car's new place, dt seconds after the last one.
 * Returns true while the body still moves. A jump of more than 1 m starts the body at rest.
 */
export function stepRide(r: Ride, size: Size, dt: number, to: Pose, bump: Bump | null = null, feel: Springs = SPRINGS): boolean {
  const { x, y, z, h } = to, dx = x - r.x, dy = y - r.y, dz = z - r.z;
  r.x = x; r.y = y; r.z = z;
  if (r.fresh || dx * dx + dy * dy + dz * dz > 1) {
    r.fresh = false;
    r.vx = r.vy = r.vz = r.gap = 0;
    stillSway(r.sway);
    return false;
  }
  const vx = dx / dt, vy = dy / dt, vz = dz / dt, mid = (dt + (r.gap || dt)) / 2;
  const ax = (vx - r.vx) / mid, ay = (vy - r.vy) / mid, az = (vz - r.vz) / mid;
  r.vx = vx; r.vy = vy; r.vz = vz; r.gap = dt;
  const c = Math.cos(h), s = Math.sin(h);
  if (bump) for (let j = 0; j < 4; j++) {
    const a = (j < 2 ? 1 : -1) * size.wb / 2, b = (j % 2 ? 1 : -1) * size.track / 2;
    road4[j] = bump(x + a * c + b * s, z - a * s + b * c);
  }
  return stepSway(r.sway, size, dt, ax * c - az * s, ay, ax * s + az * c, bump ? road4 : null, feel);
}

// A baked track holds height, pitch and roll at this rate.
const RATE = 60;
// The longest swing after a move, in seconds.
const TAIL = 6;
/** One baked lean. */
export interface Track { time: number; data: Float32Array }
/**
 * Bakes the lean of one known move: the same springs, run once and kept.
 * @param time The length of the move.
 * @param pose The car's place at each time.
 */
export function bakeRide(size: Size, time: number, pose: (t: number) => Pose, bump: Bump | null = null, feel: Springs = SPRINGS): Track {
  const r = makeRide(), out = [0, 0, 0], most = (time + TAIL) * RATE;
  stepRide(r, size, 1 / RATE, pose(0), bump, feel);
  for (let i = 1; i <= most; i++) {
    const t = i / RATE, busy = stepRide(r, size, 1 / RATE, pose(Math.min(t, time)), bump, feel);
    if (!busy && t > time + 2 / RATE) break;
    out.push(r.sway.y, r.sway.pitch, r.sway.roll);
  }
  // The last frame is a body at rest.
  out.push(0, 0, 0);
  return { time: (out.length / 3 - 1) / RATE, data: Float32Array.from(out) };
}
/** Adds a track's lean at time t to a body. Tracks that overlap add up. */
export function addTrack(s: Sway, k: Track, t: number): void {
  if (t < 0 || t >= k.time) return;
  const i = Math.floor(t * RATE), u = t * RATE - i, d = k.data, j = 3 * i;
  s.y += d[j] + (d[j + 3] - d[j]) * u;
  s.pitch += d[j + 1] + (d[j + 4] - d[j + 1]) * u;
  s.roll += d[j + 2] + (d[j + 5] - d[j + 2]) * u;
}
