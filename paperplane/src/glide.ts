// The phugoid glider and the flick, free of three.js.
// x runs down the atrium, y is up, z comes toward the viewer.

export const G = 9.8;
export type FoldId = 'dart' | 'glider' | 'looper';
export interface Fold {
  id: FoldId;
  label: string;
  // Trim speed: the lift holds the weight at this speed.
  V0: number;
  // Metres forward for each metre down.
  ratio: number;
  // How strongly a hooked flick turns the fold.
  turns: number;
}
export const FOLDS: Record<FoldId, Fold> = {
  dart: { id: 'dart', label: 'Dart', V0: 6.8, ratio: 6, turns: 0.5 },
  glider: { id: 'glider', label: 'Glider', V0: 5, ratio: 7, turns: 1 },
  looper: { id: 'looper', label: 'Looper', V0: 3.7, ratio: 5, turns: 1.3 },
};

// The air the plane may use; x0 is the back wall behind the thrower.
export const ROOM = { x0: -4, x1: 46, z: 6.5, top: 18 };
// The thrower's gallery: its front edge and its top.
export const DECK = { x: -0.6, top: 3.6 };
// The hand, where each throw starts.
export const HAND = { x: 0, y: 5, z: 0 };

export type Phase = 'fly' | 'fall' | 'slide' | 'rest';
export interface Flight {
  fold: Fold;
  phase: Phase;
  x: number; y: number; z: number;
  // Speed, path angle, heading and turn rate.
  V: number; gamma: number; psi: number; turn: number;
  // Metres down the atrium from the hand to the first floor touch.
  dist: number;
}

export function launch(fold: Fold, V: number, gamma: number, turn: number): Flight {
  return { fold, phase: 'fly', ...HAND, V, gamma, psi: 0, turn, dist: 0 };
}

const wrap = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

// A wall stops the plane dead, and it drops.
function walls(p: Flight) {
  const x = Math.max(p.y < DECK.top && p.x < DECK.x ? DECK.x : ROOM.x0, Math.min(ROOM.x1, p.x));
  const z = Math.max(-ROOM.z, Math.min(ROOM.z, p.z));
  const y = Math.min(ROOM.top, p.y);
  if (x === p.x && y === p.y && z === p.z) return;
  p.x = x; p.y = y; p.z = z;
  p.phase = 'fall';
  p.V = 0;
}

// The floor: a flat arrival slides, a nose dive stops short.
function floor(p: Flight) {
  if (p.y > 0) return;
  p.y = 0;
  // The slide does not count, and a throw backward scores zero.
  p.dist = Math.max(0, p.x - HAND.x);
  p.V = Math.sin(p.gamma) < -0.85 || p.phase === 'fall' ? 0 : p.V * Math.cos(p.gamma);
  p.gamma = 0;
  p.phase = 'slide';
}

export function step(p: Flight, dt: number) {
  if (p.phase === 'rest') return;
  if (p.phase === 'slide') {
    const slow = 4 * dt;
    p.V = Math.abs(p.V) <= slow ? 0 : p.V - Math.sign(p.V) * slow;
    p.x += p.V * Math.cos(p.psi) * dt;
    p.z -= p.V * Math.sin(p.psi) * dt;
    p.x = Math.max(ROOM.x0, Math.min(ROOM.x1, p.x));
    p.z = Math.max(-ROOM.z, Math.min(ROOM.z, p.z));
    if (p.V === 0) p.phase = 'rest';
    return;
  }
  if (p.phase === 'fall') {
    // In the fall, V is the sink speed.
    p.V = Math.min(3, p.V + G * dt);
    p.y -= p.V * dt;
    p.gamma += (-1.2 - p.gamma) * Math.min(1, dt * 4);
    floor(p);
    return;
  }
  const { V0, ratio } = p.fold;
  const drag = G / (ratio * V0 * V0);
  const V = Math.max(0.4, p.V);
  const dV = -G * Math.sin(p.gamma) - drag * V * V;
  const dGamma = (G * V * V / (V0 * V0) - G * Math.cos(p.gamma)) / V;
  p.V = Math.max(0.4, V + dV * dt);
  p.gamma = wrap(p.gamma + dGamma * dt);
  p.psi += p.turn * dt;
  const flat = p.V * Math.cos(p.gamma);
  p.x += flat * Math.cos(p.psi) * dt;
  p.z -= flat * Math.sin(p.psi) * dt;
  p.y += p.V * Math.sin(p.gamma) * dt;
  walls(p);
  floor(p);
}

export interface Sample { t: number; x: number; y: number }
export interface Flick {
  // Pixels a second over the last 80 ms.
  speed: number;
  // Radians above level, toward screen right.
  angle: number;
  // The bend of the stroke; positive curls upward on a rightward throw.
  hook: number;
}
const WINDOW = 80;

// The pointer place at time t, between the samples.
function at(s: Sample[], t: number): Sample {
  let i = s.length - 1;
  while (i > 0 && s[i].t > t) i--;
  const a = s[i], b = s[i + 1];
  if (!b || t <= a.t) return { t, x: a.x, y: a.y };
  const k = (t - a.t) / (b.t - a.t);
  return { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

export function flick(s: Sample[], now: number): Flick {
  const none = { speed: 0, angle: 0, hook: 0 };
  if (s.length < 2) return none;
  const t0 = Math.max(s[0].t, now - WINDOW);
  const a = at(s, t0), b = at(s, now);
  const dt = (now - t0) / 1000;
  if (dt <= 0) return none;
  const dx = b.x - a.x, up = a.y - b.y;
  const speed = Math.hypot(dx, up) / dt;
  if (speed === 0) return none;
  const angle = Math.atan2(up, dx);
  // The stroke before the window shows which way the hand curves.
  const c = at(s, Math.max(s[0].t, t0 - WINDOW));
  const px = a.x - c.x, pup = c.y - a.y;
  const hook = Math.hypot(px, pup) < 8 ? 0 : wrap(angle - Math.atan2(pup, px));
  return { speed, angle, hook };
}

export interface Throw { V: number; gamma: number; turn: number }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// unit is the pixel length that counts as one stage.
// null means the flick points backward, so the hand keeps the plane.
export function throwFrom(f: Flick, unit: number, fold: Fold, power: number): Throw | null {
  if (Math.abs(f.angle) > 1.9) return null;
  const V = Math.min(15, 1.5 + power * f.speed / unit);
  const gamma = clamp(f.angle, -1.1, 1.35);
  // A small bend is hand noise.
  const bend = Math.sign(f.hook) * Math.max(0, Math.abs(f.hook) - 0.15);
  return { V, gamma, turn: clamp(bend * 0.4, -0.35, 0.35) * fold.turns };
}
