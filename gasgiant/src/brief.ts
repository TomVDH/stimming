// Gas giant dive: the briefing at Orbit. Five full-frame shots through a long lens, 35.5 s: the far planet, two telescope pictures, the sun, the great storm.
// Picture cuts straight to picture. The camera creeps.

import { R, STORM, type Vec3 } from './world.js';
import { WORDS } from './words.js';

/** What the light pass needs for one frame. */
export interface BriefLook {
  haze: number; grey: number; pool: number; rim: [number, number];
  // The flare's place in half frames, and the share of the sun that shows. Below 0: no sun in the shot.
  sun: [number, number, number];
  words: Said;
}
/** The text for one frame: its place in WORDS, its light and its flash. */
export interface Said {
  n: number;
  // The letters' light, the heat the flash leaves in them, and 1 when the box cuts them out.
  ink: number; heat: number; cut: number;
  // The box's light; its width, 0 the text, 1 the whole frame, -1 nothing; its height; the share its middle has opened, below 0 when shut.
  box: number; wide: number; tall: number; split: number;
}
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
  on: 'planet' | 'storm' | 'sun';
  secs: number; tan: number; gain: number;
  // Haze spreads the rim's light. The pool keeps light on the mark and drops the rest.
  haze: number; grey: number; pool: number;
  from: Eye; to: Partial<Eye>;
  // Storm time in map seconds a second, at the cut and at the end.
  spin?: [number, number];
  // The telescope picture's filter: the first or the second.
  scope?: 0 | 1;
}
// The planet, the sun and the storm's eye share one place in the frame.
export const CUTS: Cut[] = [
  // The planet, far off and small.
  { on: 'planet', secs: 11, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0,
    from: { behind: 118, turn: 24, range: 50, x: -0.3, y: 0.2, lit: 150, zoom: 0.74 }, to: { zoom: 0.88 } },
  // The planet through a telescope and a filter, nearer at each cut.
  { on: 'planet', secs: 4.5, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 0,
    from: { behind: 60, turn: 90, range: 50, x: -0.3, y: 0.2, lit: 150, zoom: 2.4 }, to: { zoom: 2.52 } },
  { on: 'planet', secs: 5, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 1,
    from: { behind: 65, turn: 60, range: 50, x: -0.3, y: 0.2, lit: 160, zoom: 6 }, to: { zoom: 6.35 } },
  // The sun stands in the planet's place, and the rim takes it.
  { on: 'sun', secs: 8, tan: 0.045, gain: 0.65, haze: 0, grey: 0.5, pool: 0,
    from: { behind: 167.9, turn: 140, range: 5, x: -0.3, y: 0.2, lit: 110, zoom: 1 }, to: { behind: 169.15 } },
  // The great storm turns.
  { on: 'storm', secs: 7, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0.45, pool: 1, spin: [14, 3],
    from: { behind: 0, turn: 0, range: 9000, x: -0.3, y: 0.2, lit: 198, zoom: 0.84 }, to: { lit: 201, zoom: 1.2 } },
];
// The sun's radius in the sky, in radians.
export const SUN = 0.0055;
// Star Chart's dip: the last shot darkens, then the live view comes up. In seconds.
const DOWN = 0.4, UP = 1.1;

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// p·a + q·b.
const sum = (a: number[], p: number, b: number[], q: number) => a.map((v, i) => v * p + b[i] * q);
const RAD = Math.PI / 180;

// The Signal Stim flash, in frames at 30 a second: a line of light shuts to a box, the box lands with the letters cut out, then opens from its middle.
// The way out is three held steps: the box, half of it, a sliver. The dip takes the last string.
const LEAD = 0.7, LINE = 2, SHUT = 5, HOLD = 8, OPEN = 5, OUT = [{ till: 6, wide: 0 }, { till: 3, wide: -0.5 }, { till: 0, wide: -0.94 }], GONE = 12;
function said(i: number, at: number, still: boolean): Said {
  let n = WORDS.findIndex(w => w.cut === i);
  while (WORDS[n + 1]?.cut === i && at >= WORDS[n + 1].from) n++;
  const rest: Said = { n, ink: 1, heat: 0, cut: 1, box: 0, wide: 0, tall: 1, split: -1 };
  if (still) return rest;
  const next = WORDS[n + 1], s = at - WORDS[n].from, end = (next?.cut === i ? next.from : CUTS[i].secs) - WORDS[n].from;
  let k = Math.floor((s - LEAD) * 30 + 1e-6);
  if (k < 0) return { ...rest, ink: 0 };
  if (k < LINE) return { ...rest, ink: 0, cut: 0, box: 1, wide: 1, tall: 0.06 };
  if ((k -= LINE) < SHUT) return { ...rest, ink: 0, cut: 0, box: 1, wide: 1 - ((k + 1) / SHUT) ** 2, tall: 0.18 };
  if ((k -= SHUT) < HOLD) return { ...rest, box: 1 };
  if ((k -= HOLD) < OPEN) return { ...rest, box: 1, heat: 1, split: ((k + 1) / (OPEN + 1)) ** 2 };
  const left = Math.floor((end - 0.1 - s) * 30 + 1e-6);
  if (next && left < GONE) {
    const step = OUT.find(o => left >= o.till);
    return step ? { ...rest, ink: 0, cut: step.till ? 1 : 0, box: 1, wide: step.wide } : { ...rest, ink: 0 };
  }
  // The letters cool.
  return { ...rest, heat: Math.exp(-(k - OPEN) / 12) };
}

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
    mark = on === 'sun' ? sun : look;
  }
  // The lit rim lies toward the sun.
  const dot = sun.reduce((a, x, i) => a + x * look[i], 0);
  const toward = unit(sum(sun, 1, look, -dot)), third = cross(toward, look);
  const c = Math.cos(s.lit * RAD), d = Math.sin(s.lit * RAD);
  const right = sum(toward, c, third, -d), up = sum(toward, d, third, c);
  // A narrow picture opens the field. A zoom holds its mark in place.
  const t = tan * Math.max(1, 1 / asp) / s.zoom;
  const fwd = unit(sum(sum(mark, 1, right, -s.x * t * asp), 1, up, -s.y * t));
  const r = unit(cross(fwd, up)), u = cross(r, fwd);
  return { uCam, uFwd: fwd, uRight: r.map(x => x * t * asp), uUp: u.map(x => x * t) };
}

// The rim covers the sun. The flare moves to the middle of the part that shows.
function sunSeen(s: Eye, tan: number, asp: number): BriefLook['sun'] {
  const gap = (180 - s.behind) * RAD - Math.asin(1 / s.range);
  const share = Math.min(1, Math.max(0, 0.5 + gap / (2 * SUN))), up = SUN * (1 - share) / (tan * Math.max(1, 1 / asp) / s.zoom);
  return [s.x + up * Math.cos(s.lit * RAD) / asp, s.y + up * Math.sin(s.lit * RAD), share];
}

export function makeBrief(still: () => boolean) {
  let shown = false, t = 0, last = performance.now(), done = false;
  const whole = CUTS.reduce((a, c) => a + c.secs, 0);
  // When the live view starts to come up, in ms.
  let rise = -Infinity;
  const level = () => Math.min(1, Math.max(0, shown && !done ? (whole - t) / (DOWN * brief.fade)
    : (performance.now() - rise) / (1000 * UP * brief.fade)));
  function shoot(sun: number[], i: number, at: number, asp: number) {
    const c = CUTS[i], hold = still(), k = hold ? 0.5 : at / c.secs;
    const eye = { ...c.from };
    for (const key of Object.keys(c.to) as (keyof Eye)[]) eye[key] += (c.to[key]! - eye[key]) * k;
    const look: BriefLook = { words: said(i, at, hold), haze: c.haze, grey: c.grey, pool: c.pool, rim: [eye.x, eye.y], sun: c.on === 'sun' ? sunSeen(eye, c.tan, asp) : [0, 0, -1] };
    return { look, sun, eye: view(sun, eye, c.on, c.tan, asp), spin: c.spin && !hold ? at * (c.spin[0] + (c.spin[1] - c.spin[0]) * k / 2) : 0, gain: c.gain, scope: c.scope, cut: i };
  }
  const brief = {
    /** ?qa: holds a shot at the second given. */
    hold: null as [number, number] | null,
    // The dip's length: 1 is Star Chart's.
    fade: 1,
    /** True under the title: the first shot stands still. */
    wait: true,
    playing: () => (shown && !done) || level() < 1,
    /** The frame's light: 1, or less in the dip. */
    light() {
      const k = level();
      return k * k * (3 - 2 * k);
    },
    /** The briefing's second, or below 0 when none plays. */
    at: () => shown && !done && !brief.hold ? t : -1,
    // The briefing starts again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      // A press in the dip lifts the light from where it stands.
      if (!on && !done) rise = performance.now() - level() * 1000 * UP * brief.fade;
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
      if (!this.hold && !this.wait) t += dt;
      let i = 0, at = t;
      if (this.hold) [i, at] = this.hold;
      else while (i < CUTS.length && at >= CUTS[i].secs) at -= CUTS[i++].secs;
      if (i === CUTS.length) {
        done = true;
        rise = now;
        return null;
      }
      return shoot(sun, i, at, asp);
    },
  };
  return brief;
}
export type BriefShot = Exclude<ReturnType<ReturnType<typeof makeBrief>['frame']>, null>;
