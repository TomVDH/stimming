// Gas giant dive: the briefing at Orbit. Five full-frame shots through a long lens, under 20 s.
// Picture cuts straight to picture. The camera creeps.

import { R, STORM, type Vec3 } from './world.js';

/** What the light pass needs for one frame. */
export interface BriefLook { haze: number; grey: number; pool: number; rim: [number, number] }
interface Eye {
  // Degrees behind the planet: 90 sees half of it lit, 180 none of it.
  behind: number;
  // The camera's turn round the line to the sun, in degrees. It sweeps the rings.
  turn: number;
  // Range in planet radii, or height over the great storm in km when the storm is the mark.
  range: number;
  // Where the mark sits in half frames; the way the lit rim faces: 0 right, 90 up.
  x: number; y: number; lit: number;
  zoom: number;
}
interface Cut {
  // The mark: the shape the framing holds in place.
  on: 'rim' | 'storm' | 'sun';
  secs: number; tan: number; gain: number;
  // Haze spreads the rim's light. The pool keeps light on the mark and drops the rest.
  haze: number; grey: number; pool: number;
  from: Eye; to: Partial<Eye>;
  // Storm time, in map seconds a second.
  spin?: number;
}
// Each cut keeps a shape in place. The rim holds its line through three cuts.
// The storm's eye then gives its place and size to the sun.
export const CUTS: Cut[] = [
  // A thin crescent, alone.
  { on: 'rim', secs: 4.4, tan: 0.045, gain: 1.5, haze: 0.04, grey: 0.6, pool: 0.3,
    from: { behind: 156, turn: 270, range: 5, x: 0.56, y: 0.1, lit: 20, zoom: 1 }, to: { x: 0.44, lit: 21 } },
  // The rings stand behind the same rim.
  { on: 'rim', secs: 3.4, tan: 0.045, gain: 1.5, haze: 0.04, grey: 0.5, pool: 0.3,
    from: { behind: 170, turn: 14, range: 5, x: 0.44, y: 0.1, lit: 21, zoom: 1 }, to: { x: 0.35, lit: 22 } },
  // Light rakes the cloud under the same rim.
  { on: 'rim', secs: 3.4, tan: 0.045, gain: 1.7, haze: 0.03, grey: 0.4, pool: 0.6,
    from: { behind: 127, turn: 192, range: 5, x: 0.35, y: 0.1, lit: 22, zoom: 1 }, to: { x: 0.26, lit: 23 } },
  // The great storm turns.
  { on: 'storm', secs: 4, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0.45, pool: 1, spin: 60,
    from: { behind: 0, turn: 0, range: 9000, x: -0.3, y: 0.2, lit: 200, zoom: 0.94 }, to: { lit: 205, zoom: 1.1 } },
  // The sun stands in the eye's place, and the rim takes it.
  { on: 'sun', secs: 4.2, tan: 0.045, gain: 0.65, haze: 0.04, grey: 0.5, pool: 0,
    from: { behind: 167.8, turn: 140, range: 5, x: -0.3, y: 0.2, lit: 110, zoom: 1 }, to: { behind: 169.4 } },
];

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// p·a + q·b.
const sum = (a: number[], p: number, b: number[], q: number) => a.map((v, i) => v * p + b[i] * q);
const RAD = Math.PI / 180;

function view(sun: number[], s: Eye, on: Cut['on'], tan: number, asp: number) {
  const across = unit(cross([0, 1, 0], sun)), top = cross(sun, across);
  let uCam: Vec3, look: number[], mark: number[];
  if (on === 'storm') {
    const storm = [STORM.c[0], 0, STORM.c[1]];
    uCam = sum(storm, 1, unit([0.5 * sun[0], 1, 0.5 * sun[2]]), s.range) as Vec3;
    look = mark = unit(sum(storm, 1, uCam, -1));
  } else {
    const side = sum(across, Math.cos(s.turn * RAD), top, Math.sin(s.turn * RAD));
    const from = sum(sun, Math.cos(s.behind * RAD), side, Math.sin(s.behind * RAD));
    uCam = from.map(x => x * s.range * R) as Vec3;
    uCam[1] -= R;
    look = from.map(x => -x);
    mark = sun;
  }
  // The lit rim lies from the planet's centre toward the sun.
  const dot = sun.reduce((a, x, i) => a + x * look[i], 0);
  const toward = unit(sum(sun, 1, look, -dot)), third = cross(toward, look);
  if (on === 'rim') {
    const edge = Math.asin(1 / s.range);
    mark = sum(look, Math.cos(edge), toward, Math.sin(edge));
  }
  const c = Math.cos(s.lit * RAD), d = Math.sin(s.lit * RAD);
  const right = sum(toward, c, third, -d), up = sum(toward, d, third, c);
  // A narrow picture opens the field. A zoom holds its mark in place.
  const t = tan * Math.max(1, 1 / asp) / s.zoom;
  const fwd = unit(sum(sum(mark, 1, right, -s.x * t * asp), 1, up, -s.y * t));
  const r = unit(cross(fwd, up)), u = cross(r, fwd);
  return { uCam, uFwd: fwd, uRight: r.map(x => x * t * asp), uUp: u.map(x => x * t) };
}

export function makeBrief(still: () => boolean) {
  let shown = false, t = 0, last = performance.now(), done = false;
  function shoot(sun: number[], i: number, at: number, asp: number) {
    const c = CUTS[i], hold = still(), k = hold ? 0.5 : at / c.secs;
    const eye = { ...c.from };
    for (const key of Object.keys(c.to) as (keyof Eye)[]) eye[key] += (c.to[key]! - eye[key]) * k;
    const look: BriefLook = { haze: c.haze, grey: c.grey, pool: c.pool, rim: [eye.x, eye.y] };
    return { look, eye: view(sun, eye, c.on, c.tan, asp), spin: c.spin && !hold ? at * c.spin : 0, gain: c.gain };
  }
  return {
    /** ?qa: holds a shot at the second given. */
    hold: null as [number, number] | null,
    playing: () => shown && !done,
    // The briefing starts again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      t = 0;
      done = false;
    },
    /** The shot now, or null for the live view. */
    frame(sun: number[], asp: number) {
      // Wall time keeps the cuts on their marks when frames drop.
      const now = performance.now(), dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      if (!shown || done) return null;
      t += dt;
      let i = 0, at = t;
      if (this.hold) [i, at] = this.hold;
      else while (i < CUTS.length && at >= CUTS[i].secs) at -= CUTS[i++].secs;
      if (i === CUTS.length) {
        done = true;
        return null;
      }
      return shoot(sun, i, at, asp);
    },
  };
}
export type BriefShot = Exclude<ReturnType<ReturnType<typeof makeBrief>['frame']>, null>;
