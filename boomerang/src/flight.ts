// The boomerang flight: pure maths, no three.js.
// Metres and seconds, y up, heading 0 looks down -z, positive turns right.

// radius: the turn circle. drag: speed loss per v². ideal: the best throw speed.
// climb: launch rise per metre of ground speed.
export const FLIGHT = { g: 9.81, radius: 12, drag: 0.001, ideal: 13, climb: 0.115, hand: 1.4 };
// The catch window: distance from the eye, and the top height.
export const CATCH = { reach: 1.5, top: 2.5 };
// The wood lies this high in the grass.
const FLOOR = 0.04;
// Grass stops a skid at this rate.
const SKID = 14;

export interface Body {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  // The ground speed at the throw; lift equals gravity there.
  v0: number;
  // The angle turned since the throw, in radians.
  turned: number;
  // The wind drift over the ground, its gust swing, and the flight time.
  wx: number; wz: number;
  gust: number;
  t: number;
  mode: 'air' | 'skid' | 'rest';
}

export interface Drift { x: number; z: number; gust: number }
const STILL: Drift = { x: 0, z: 0, gust: 0 };

export function launch(heading: number, speed: number, wind: Drift = STILL): Body {
  return {
    x: 0, y: FLIGHT.hand, z: 0,
    vx: Math.sin(heading) * speed, vy: speed * FLIGHT.climb, vz: -Math.cos(heading) * speed,
    v0: speed, turned: 0, mode: 'air',
    wx: wind.x, wz: wind.z, gust: wind.gust, t: 0,
  };
}

// Turns the ground velocity left, as a right-hand boomerang does.
function turn(b: Body, a: number) {
  const c = Math.cos(a), s = Math.sin(a), x = b.vx, z = b.vz;
  b.vx = x * c + z * s;
  b.vz = z * c - x * s;
}

export function step(b: Body, dt: number) {
  const vh = Math.hypot(b.vx, b.vz);
  if (b.mode === 'skid') {
    const left = Math.max(0, vh - SKID * dt);
    const f = vh > 0 ? left / vh : 0;
    b.vx *= f; b.vz *= f;
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (left === 0) b.mode = 'rest';
    return;
  }
  if (b.mode === 'rest') return;
  // The side pull v² / R turns the velocity at v / R.
  const w = vh / FLIGHT.radius;
  turn(b, w * dt / 2);
  b.x += b.vx * dt; b.z += b.vz * dt;
  turn(b, w * dt / 2);
  b.turned += w * dt;
  b.t += dt;
  const swell = 1 + b.gust * Math.sin(b.t * 1.7);
  b.x += b.wx * swell * dt; b.z += b.wz * swell * dt;
  const slow = 1 / (1 + FLIGHT.drag * Math.hypot(vh, b.vy) * dt);
  b.vx *= slow; b.vy *= slow; b.vz *= slow;
  b.vy += FLIGHT.g * ((vh / b.v0) ** 2 - 1) * dt;
  b.y += b.vy * dt;
  if (b.y <= FLOOR) { b.y = FLOOR; b.vy = 0; b.mode = 'skid'; }
}

// True while a tap catches it. The half turn keeps the launch out.
export function catchable(b: Body, eye: number): boolean {
  return b.mode === 'air' && b.turned > Math.PI && b.y < CATCH.top
    && Math.hypot(b.x, b.y - eye, b.z) <= CATCH.reach;
}

// A tap this near the eye counts as the one try of a pass.
export const NEAR = 10;
export type Try = 'catch' | 'far' | 'early' | 'late' | 'high' | 'wide';

// True when the path comes into the window within two seconds.
function willReach(b: Body, eye: number): boolean {
  const c = { ...b };
  for (let i = 0; i < 480 && c.mode === 'air'; i++) {
    step(c, 1 / 240);
    if (catchable(c, eye)) return true;
  }
  return false;
}

// What a tap does now, and why it fails.
export function attempt(b: Body, eye: number): Try {
  if (catchable(b, eye)) return 'catch';
  if (b.mode !== 'air' || b.turned <= Math.PI || Math.hypot(b.x, b.y - eye, b.z) > NEAR) return 'far';
  if (b.y >= CATCH.top && Math.hypot(b.x, b.z) < 3) return 'high';
  if (b.x * b.vx + b.z * b.vz >= 0) return 'late';
  return willReach(b, eye) ? 'early' : 'wide';
}

export type WindKind = 'off' | 'light' | 'gusty';
// side: 1 blows to the right of the view, -1 to the left. level: 0 to 3.
export interface Wind { side: 1 | -1; level: number }
// Drift in m/s for each level.
const BLOW = [0, 0.22, 0.38, 0.54];
// Drift that one radian of aim into the wind takes away.
const HOLD = 0.83;

// The wind for the next throw; r gives numbers from 0 to 1.
export function nextWind(kind: WindKind, last: Wind, r: () => number): Wind {
  if (kind === 'off') return { side: last.side, level: 0 };
  // A light wind holds its side for a few throws.
  if (kind === 'light') return { side: r() < 0.25 ? (-last.side as 1 | -1) : last.side, level: 1 };
  return { side: r() < 0.5 ? -1 : 1, level: 1 + Math.min(2, Math.floor(r() * 3)) };
}

// The ground drift of one throw. aim is the flick angle, positive to the right.
export function drift(wind: Wind, view: number, aim: number, kind: WindKind): Drift {
  if (!wind.level) return STILL;
  const into = Math.max(-0.3, Math.min(0.8, -wind.side * aim));
  const v = wind.side * (BLOW[wind.level] - HOLD * into);
  return { x: Math.cos(view) * v, z: Math.sin(view) * v, gust: kind === 'gusty' ? 0.25 : 0 };
}

export interface Sample { x: number; y: number; t: number }

// The pointer velocity over its last 80 ms, in pixels per second.
export function velocity(samples: Sample[], now: number): { x: number, y: number } {
  const recent = samples.filter(s => now - s.t <= 80);
  const a = recent[0], b = recent[recent.length - 1];
  if (!a || b.t - a.t < 8) return { x: 0, y: 0 };
  const dt = (b.t - a.t) / 1000;
  return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
}

// Flick speed in stage heights per second, against throw speed in m/s.
// The flat middle lets a normal flick come home.
const CURVE: [number, number][] = [[0.6, 10.5], [1.6, 12.5], [4, 13.5], [7, 17]];

// A flick velocity, in stage heights per second, to a throw; y points down.
export function throwFrom(vx: number, vy: number): { heading: number, speed: number } | null {
  const s = Math.hypot(vx, vy);
  // Only a forward flick throws.
  if (vy >= 0 || s < CURVE[0][0]) return null;
  let speed = CURVE[CURVE.length - 1][1];
  for (let i = 1; i < CURVE.length; i++) {
    const [s0, v0] = CURVE[i - 1], [s1, v1] = CURVE[i];
    if (s <= s1) { speed = v0 + (v1 - v0) * (s - s0) / (s1 - s0); break; }
  }
  return { heading: Math.max(-0.8, Math.min(0.8, Math.atan2(vx, -vy))), speed };
}
