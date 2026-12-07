// The ram: hydraulic travel against the load of the thing on the bed.
// Units: scene units (1 is 100 mm). Force is a fraction of the press limit.

// Tuning, edited by the Dev sheet.
// top: the face height at rest. free: approach speed. press: speed under load.
// up: return speed. slack: frame stretch at full force. lurch: fastest give, a second.
export const RAM = { top: 1.7, free: 0.45, press: 0.1, up: 0.4, slack: 0.04, lurch: 1.5 };

// A thing on the bed: its height, its load curve, its spring-back.
// load gets the deepest crush too, for things that change when they break.
// elastic: the thing keeps no dent while this holds.
// back: a spring-back that grows with the crush, in place of spring.
export interface Thing {
  h: number;
  load: (d: number, dmax: number) => number;
  spring: number;
  elastic?: (dmax: number) => boolean;
  back?: (dmax: number) => number;
}
const springOf = (t: Thing, dmax: number) => Math.max(1e-4, t.back ? t.back(dmax) : t.spring);

// p: the piston. face: the ram face, above the piston by the frame stretch.
// dmax: the deepest crush so far. F: the force now. give: the last lurch.
export interface Press { p: number; face: number; dmax: number; F: number; give: number }
export const makePress = (): Press => ({ p: RAM.top, face: RAM.top, dmax: 0, F: 0, give: 0 });

// The force at crush depth d. Under the old crush the thing only springs.
export function forceAt(t: Thing, dmax: number, d: number) {
  if (t.elastic?.(dmax)) return t.load(d, dmax);
  const sp = springOf(t, dmax), free = dmax - sp;
  if (d <= Math.max(0, free)) return 0;
  if (d < dmax) return t.load(dmax, dmax) * (d - free) / sp;
  return t.load(d, dmax);
}

// The crush depth the mesh shows: a lifted ram leaves the spring-back.
export const shown = (s: Press, t: Thing) => t.elastic?.(s.dmax) ? Math.max(0, t.h - s.face) : Math.max(0, s.dmax - springOf(t, s.dmax), t.h - s.face);

const STEP = 0.0005;

// One frame. down: the hand holds the press. Returns true when anything moved.
export function stepPress(s: Press, t: Thing, down: boolean, dt: number) {
  const p0 = s.p, f0 = s.face;
  // Speed falls with the load; at the limit the pump stalls.
  if (down) {
    const v = s.F <= 0 ? RAM.free : RAM.press * Math.sqrt(Math.max(0, 1 - s.F));
    // The piston may run past the bed by the frame stretch, so thin things still reach full force.
    s.p = Math.max(-1.5 * RAM.slack, s.p - v * dt);
  } else {
    s.p = Math.min(RAM.top, s.p + RAM.up * dt);
  }
  // The face finds the nearest balance of frame stretch and thing force.
  const at = (f: number) => forceAt(t, s.dmax, t.h - f);
  let f = s.face;
  const floor = Math.max(s.p, f - RAM.lurch * dt - STEP);
  while (f > floor && f - s.p > RAM.slack * at(f)) f -= STEP;
  for (let i = 0; i < 400 && f < RAM.top && f - s.p < RAM.slack * at(f) - 1e-9; i++) f += STEP;
  s.face = Math.max(0, s.p, Math.min(RAM.top, f));
  const d = t.h - s.face;
  s.F = forceAt(t, s.dmax, d);
  if (d > s.dmax) s.dmax = d;
  // A give: the face drops further than the piston did.
  s.give = Math.max(0, (f0 - s.face) - (p0 - s.p));
  return Math.abs(s.p - p0) + Math.abs(s.face - f0) > 1e-7;
}
