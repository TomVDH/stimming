// Moons as sub-views, past Earth's Moon: each on its world's true orbit.
// The orbit is the world's point record, so the globe stands on its dot.
// Earth and the Moon keep their own system (system.ts): today's phase.
import { MOONS, WORLDS, type WorldId } from './bodies.ts';
import { SATS, satAt, type Sat } from './satellites.ts';

type V3 = [number, number, number];
export type Placed = { at: V3; scale: number; spin?: number };

// A moon's orbit: its world's point record of the same name.
export function satOf(id: WorldId): Sat | null {
  const w = WORLDS[id];
  return w.parent ? SATS[w.parent]?.find(s => s.name === w.name) ?? null : null;
}

// The angle along the orbit on the world's true clock t, in radians.
// A backward orbit (past 90°) turns the scene's angle the other way, so a locked moon's spin follows it: Triton, Charon.
export const orbitAngle = (s: Sat, t: number) => (s.inc > 90 ? -1 : 1) * (s.at0 + 2 * Math.PI * t / (s.days * 86400));

// A world and its moons with the focus at the origin, in the focus's radii.
// t: the world's true clock, in seconds.
// turn: the world's tilt, from its own frame into the scene.
// A locked moon's spin keeps longitude 0 toward its world.
export function placeMoons(world: WorldId, focus: WorldId, t: number, turn: (v: V3) => V3): Partial<Record<WorldId, Placed>> {
  const wKm = WORLDS[world].rKm, unit = WORLDS[focus].rKm;
  const km: Partial<Record<WorldId, V3>> = { [world]: [0, 0, 0] };
  const out: Partial<Record<WorldId, Placed>> = {};
  for (const id of MOONS[world] ?? []) {
    const s = satOf(id);
    if (!s) continue;
    km[id] = turn(satAt(s, wKm, t)).map(v => v * wKm) as V3;
    out[id] = { at: [0, 0, 0], scale: WORLDS[id].rKm / unit, spin: orbitAngle(s, t) + Math.PI };
  }
  out[world] = { at: [0, 0, 0], scale: wKm / unit };
  const o = km[focus] ?? [0, 0, 0];
  for (const id of Object.keys(out) as WorldId[]) {
    const p = km[id] ?? [0, 0, 0], b = out[id];
    if (b) b.at = [0, 1, 2].map(i => (p[i] - o[i]) / unit) as V3;
  }
  return out;
}

// The card's orbit mark: the world's moons' distances, this moon's lit.
export function orbitsOf(id: WorldId): { km: number[]; lit: number } | null {
  const s = satOf(id), w = WORLDS[id].parent;
  if (!s || !w) return null;
  const km = (SATS[w] ?? []).map(m => m.aKm).sort((a, b) => a - b);
  return { km, lit: km.indexOf(s.aKm) };
}

// The clock's step that turns a locked moon till a spot reaches noon.
// spot: [latitude, east longitude] in degrees, on the globe's map.
// sun: the Sun's direction in the moon's tilted frame, its axis +y.
// t: the world's clock now, in seconds. Returns seconds, under one lap.
export function noonStep(id: WorldId, spot: [number, number], sun: V3, t: number): number {
  const s = satOf(id);
  if (!s) return 0;
  // On the globe a spot's azimuth is atan2(x, z); the spin adds to it.
  const phi = 2 * Math.PI * (0.5 + spot[1] / 360);
  const want = Math.atan2(sun[0], sun[2]) - Math.atan2(-Math.cos(phi), Math.sin(phi));
  const turn = (s.inc > 90 ? -1 : 1) * (want - (orbitAngle(s, t) + Math.PI));
  const lap = 2 * Math.PI;
  return ((turn % lap) + lap) % lap / lap * s.days * 86400;
}

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const less = (a: V3, b: V3, k: number): V3 => [a[0] - b[0] * k, a[1] - b[1] * k, a[2] - b[2] * k];

// The eye's frame on a moon: its world at a screen point, the world's axis up.
// w: the world's direction from the moon; n: the world's axis.
// sx, sy: the point's tangents right and up from the view's centre.
// Returns the camera's x, y and z axes in the scene; the camera looks down -z.
export function rideFrame(w: V3, n: V3, sx: number, sy: number): [V3, V3, V3] {
  const e1 = unit([sx, sy, -1]), e2 = unit(less([0, 1, 0], e1, e1[1])), e3 = cross(e1, e2);
  const g1 = unit(w), g2 = unit(less(n, g1, dot(n, g1))), g3 = cross(g1, g2);
  // Column j of the turn that carries each e onto its g.
  const col = (j: number) => [0, 1, 2].map(i => g1[i] * e1[j] + g2[i] * e2[j] + g3[i] * e3[j]) as V3;
  return [col(0), col(1), col(2)];
}
