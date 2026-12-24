// Gas giant dive: the briefing at Orbit. Full-frame shots, 95 s at most: the far planet, three old photographs of its star and the papers on it, the telescope pictures from the star to its planet, a slide show of the storm over the years, the ship, then the star at the rim, the great storm.
// Picture cuts straight to picture. The camera creeps.

import { R, STORM, type Vec3 } from './world.js';
import { LENGTH } from './ship.js';
import type { PageId } from './pages.js';
import { typing } from '../../shared/burnin.js';
import { WORDS } from './words.js';

/** What the light pass needs for one frame. */
export interface BriefLook {
  haze: number; grey: number; pool: number; rim: [number, number]; heat: number;
  // The flare's place in half frames, and the share of the sun that shows. Below 0: no sun in the shot.
  sun: [number, number, number];
  // The planet as a dot beside its star: its place in half frames, and its light. 0: no dot.
  world: [number, number, number];
  words: Said;
  // The picture's year, as its place in YEARS. Below 0: none.
  year: number;
  // How far the picture darkens toward its foot.
  dim: number;
}
/** The ship: its middle in half frames, its length in half widths, its angles in radians, and its rings' clock in seconds. */
export interface BriefShip { x: number; y: number; size: number; turn: [number, number, number]; far: number; spin: number }
/** An old photograph of the star: which one, its exposure, the star's shift now and at the first exposure in 372nds of the frame's height, and its extra light. */
export interface BriefPhoto { kind: 0 | 1 | 2; n: number; shift: number; home: number; glow: number;
  // A paper in place of the photograph, and how far its time has run.
  page?: { id: PageId; k: number };
  // The observatory film in place of the photograph, at this second.
  film?: number }
/** The text for one frame: its place in WORDS, its light, how far the typing is, and how long a letter fades in.
 *  Typing runs from 0, the first letter, to 1, the last. */
export interface Said { n: number; ink: number; typed: number; soft: number }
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
// The telescope pictures' places in scope.ts.
type Lens = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
interface Cut {
  id: string;
  // The mark: the shape the framing holds in place.
  on: 'planet' | 'storm' | 'sun';
  secs: number; tan: number; gain: number;
  // Haze spreads the rim's light. The pool keeps light on the mark and drops the rest.
  haze: number; grey: number; pool: number;
  from: Eye; to: Partial<Eye>;
  // Storm time in map seconds a second, at the cut and at the end.
  spin?: [number, number];
  // The telescope picture's filter.
  scope?: Lens;
  // The storm's heat blinds the telescope: its light at the mark, with four spikes.
  heat?: number;
  // An old photograph takes the live picture's place on WebGPU.
  photo?: { kind: 0 | 1 | 2; shift: number[] };
  // Papers, one after the other.
  pages?: PageId[];
  // The observatory film.
  film?: true;
  // Still pictures that share the shot's time. Each one: half the frame's height in km at the storm,
  // and the storm: 0 open, 1 its eye shut, 2 gone.
  slides?: [number, number][];
  // Pictures from several probes that share the shot's time. Each one has its own year, camera and place.
  probes?: { year: number; scope: Lens; gain: number; from: Partial<Eye> }[];
  // The storm's eye shuts between these two seconds.
  shuts?: [number, number];
  // The year in the picture's corner, and the last slide's.
  year?: number; until?: number;
  // The ship crosses the mark: its length in half widths, and its middle from the mark, at the cut and at the end.
  // Its turn: about its own axis, then toward or away from the lens, then across the picture. The lens stands `far` metres off.
  ship?: { size: number; from: [number, number]; to: [number, number]; turn: [number, number, number]; far: number };
  // A hand holds the camera: how far the frame moves, against the first shot.
  shake?: number;
  // The size of the storms in the cloud bands. Without it, none show.
  storms?: number;
  // The planet's place beside its star, in half frames at zoom 1.
  world?: [number, number];
}
const SIDE: [number, number, number] = [0.35, Math.PI - 0.62, -0.1];
// The ship at `size` slides so that the hull's point at x passes the mark, `rise` units above the axis.
const passing = (size: number, x: number, rise: number, slide = 0.1): Cut['ship'] => {
  const k = size / LENGTH, reach = x * Math.cos(SIDE[1]), at = [-reach * Math.cos(SIDE[2]) * k, (-reach * Math.sin(SIDE[2]) - rise) * k];
  return { size, turn: SIDE, far: 86000, from: [at[0] + slide, at[1]], to: [at[0] - slide, at[1]] };
};
// The planet, the sun and the storm's eye share one place in the frame.
export const CUTS: Cut[] = [
  // A long lens on the planet, very far off and alone. At 2 s the ship's bow comes in from the right.
  { id: 'far', on: 'planet', secs: 5.7, year: 2456, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0, storms: 1, shake: 1,
    ship: { size: 1.5, from: [2.67, -0.02], to: [1.08, -0.02], turn: SIDE, far: 86000 },
    from: { behind: 118, turn: 24, range: 300, x: -0.3, y: 0.2, lit: 150, zoom: 0.3 }, to: { zoom: 0.257 } },
  // The star on old photographs, each a row of dated exposures, a quarter of the planet's orbit apart.
  // The planet pulls it to each side. It stands at home when the planet is in front of it or behind it.
  { id: 'survey', on: 'sun', secs: 5.3, year: 1957, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 3, photo: { kind: 0, shift: [0, -7, 0, 7] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The observer's logbook.
  { id: 'log', on: 'sun', secs: 3.8, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [0],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The front page of a small town's newspaper.
  { id: 'news', on: 'sun', secs: 3.5, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [5],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'print', on: 'sun', secs: 4.9, year: 1979, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 4, photo: { kind: 1, shift: [0, -7, 0, 7] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // A printout of every event, and a circular.
  { id: 'notice', on: 'sun', secs: 3.7, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 8, pages: [1, 2],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // A journal's page: the star's path on the sky.
  { id: 'path', on: 'sun', secs: 3.8, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [6],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The observatory on its mountain, on an old film. The shot stays until it is night, then black.
  { id: 'dome', on: 'sun', secs: 4.5, year: 1987, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 9, film: true,
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'chip', on: 'sun', secs: 5.3, year: 1996, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 5, photo: { kind: 2, shift: [0, -7, 0, 7] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // Two figures from a paper.
  { id: 'paper', on: 'sun', secs: 3.7, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [3, 4],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The star through a telescope. Its planet is a dot, and the next cut lands there.
  { id: 'dot', on: 'sun', secs: 5.8, year: 2031, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 2, world: [-0.55, 0.33],
    from: { behind: 90, turn: 90, range: 50, x: 0.3, y: -0.16, lit: 90, zoom: 1 }, to: { zoom: 1.09 } },
  // One picture from each of four probes, 33 to 62 years apart, from far to near. In the first the planet is a smear.
  { id: 'sent', on: 'planet', secs: 6, tan: 0.1, gain: 2, haze: 0, grey: 0, pool: 0, storms: 1, probes: [
      { year: 2064, scope: 10, gain: 2, from: {} },
      { year: 2097, scope: 11, gain: 2, from: { behind: 75, turn: 72, x: 0.3, y: 0.22, lit: 168, zoom: 0.62 } },
      { year: 2141, scope: 12, gain: 2, from: { behind: 100, turn: 50, x: 0.2, y: 0.16, lit: 138, zoom: 1.3 } },
      { year: 2203, scope: 13, gain: 2.4, from: { behind: 122, turn: 34, x: 0.26, y: 0.2, lit: 158, zoom: 2.1 } }],
    from: { behind: 60, turn: 90, range: 50, x: 0.12, y: 0.14, lit: 150, zoom: 0.2 }, to: {} },
  // The planet's heat, in infrared. One place burns where the storm is.
  { id: 'heat', on: 'storm', secs: 5.2, year: 2239, tan: 0.1, gain: 0.5, haze: 0.002, grey: 1, pool: 0, scope: 6, storms: 1, heat: 1,
    from: { behind: 0, turn: 0, range: 15 * R, x: -0.06, y: 0.24, lit: 196, zoom: 1.25 }, to: { zoom: 1.29 } },
  // The planet through a telescope and a filter, nearer at each cut.
  { id: 'violet', on: 'planet', secs: 4.6, year: 2291, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 0,
    from: { behind: 60, turn: 90, range: 50, x: -0.3, y: 0.2, lit: 150, zoom: 2.4 }, to: { zoom: 2.52 } },
  { id: 'azure', on: 'planet', secs: 5.5, year: 2318, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 1,
    from: { behind: 65, turn: 60, range: 50, x: -0.3, y: 0.2, lit: 160, zoom: 6 }, to: { zoom: 6.35 } },
  // The same spot over the years, in the blue telescope's filter. The great storm goes.
  { id: 'voyage', on: 'storm', secs: 7.5, year: 2318, until: 2437, tan: 0.1, gain: 3.6, haze: 0.004, grey: 0, pool: 0, scope: 1, slides: [
      [2900, 0], [2860, 0], [2820, 0], [2780, 0.15], [2740, 0.35], [2700, 0.55], [2660, 0.75], [2620, 0.95], [2580, 1.25], [2540, 1.55], [2500, 1.8], [2460, 2.3]],
    from: { behind: 0, turn: 0, range: 0, x: -0.2, y: 0.12, lit: 196, zoom: 1 }, to: {} },
  // The same side of the ship, close. The planet shows through its gaps.
  { id: 'near', on: 'planet', secs: 4.4, year: 2456, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0, storms: 1, shake: 1,
    ship: passing(11, 1400, 265),
    from: { behind: 118, turn: 24, range: 50, x: 0.14, y: 0.36, lit: 150, zoom: 0.9 }, to: { zoom: 0.88 } },
  // The sun stands in the planet's place, and the planet's side takes it.
  { id: 'rim', on: 'sun', secs: 5.2, tan: 0.03, gain: 0.65, haze: 0, grey: 0.5, pool: 0, storms: 0.36, shake: 0.5,
    from: { behind: 173.66, turn: 140, range: 10, x: -0.3, y: 0.12, lit: 172, zoom: 1 }, to: { behind: 174.95 } },
  // The great storm turns.
  { id: 'storm', on: 'storm', secs: 6.6, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0.45, pool: 1, spin: [14, 3], shake: 0.5,
    from: { behind: 0, turn: 0, range: 9000, x: -0.3, y: 0.2, lit: 198, zoom: 0.84 }, to: { lit: 201, zoom: 1.2 } },
];
// The splash screen: the azure picture stands still under the toy's name.
const SPLASH: Cut = { ...CUTS.find(c => c.id === 'azure')!, id: 'splash', secs: 6, to: {}, year: undefined };
// After the pod is lost: the storm in its own colour, and its eye shuts. The shot stands until the next dive.
const FINAL: Cut = { id: 'close', on: 'storm', secs: 17, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0, pool: 0.75, spin: [4, 4], shake: 0.5, shuts: [4, 14.5],
  from: { behind: 0, turn: 0, range: 9000, x: -0.12, y: 0.06, lit: 201, zoom: 1.5 }, to: { lit: 204, zoom: 1.2 } };
// Four blocked-out crossings for the first shot. ?ship=1 to 4 shows one.
export const SHIP_TRIALS: Pick<Cut, 'ship' | 'from'>[] = [
  // The whole side, through a very long lens.
  { ship: { size: 1.85, from: [1.1, 0], to: [0.3, 0], turn: [-0.16, Math.PI - 0.06, 0], far: 120000 } },
  // A close pass, longer than the frame.
  { ship: { size: 4.4, from: [1.7, -0.04], to: [0.6, -0.04], turn: [-0.3, Math.PI - 0.6, -0.06], far: 16000 } },
  // From above, with the radiators open to the lens.
  { ship: { size: 2.6, from: [1.05, 0], to: [0.35, 0], turn: [1, Math.PI - 0.45, -0.16], far: 18000 } },
  // Past the bow, with the rings one behind another.
  { ship: { size: 3.4, from: [0.75, 0.02], to: [0.2, 0.02], turn: [-0.3, Math.PI + 1.1, 0.1], far: 12500 } },
].map(({ ship }) => ({ ship: { ...ship, to: ship.to.map((v, n) => ship.from[n] + 0.55 * (v - ship.from[n])) }, from: { behind: 80, turn: 24, range: 300, x: -0.3, y: 0.28, lit: 150, zoom: 0.3 } }) as Pick<Cut, 'ship' | 'from'>);
const yearOf = (c: Cut, n = 0) => c.probes?.[n].year ?? (c.year && Math.round(c.year + ((c.until ?? c.year) - c.year) * n / Math.max(1, (c.slides?.length ?? 1) - 1)));
/** Every year that a picture shows. */
export const YEARS = [...new Set(CUTS.flatMap(c => (c.slides ?? c.probes ?? [0]).map((_, n) => yearOf(c, n) ?? 0)))].filter(Boolean);
const shotAt = (id: string) => CUTS.findIndex(c => c.id === id);
/** The second when a shot starts. */
export const startOf = (id: string) => CUTS.slice(0, shotAt(id)).reduce((a, c) => a + c.secs, 0);
// The star's radius in the sky across its equator, in radians, and its height as a share of that.
export const SUN = 0.0075, TALL = 0.76;
// Star Chart's dip: the last shot darkens, then the live view comes up. In seconds.
const DOWN = 0.4, UP = 1.1;
// From one slide to the next: the storm's clock in map seconds, and the aim's error in half frames.
const LAPSE = 140, AIM = 0.03;

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// p·a + q·b.
const sum = (a: number[], p: number, b: number[], q: number) => a.map((v, i) => v * p + b[i] * q);
const RAD = Math.PI / 180;

// The letters are typed one by one, and each fades in. In seconds.
// A string with one after it fades out whole. The cut or the dip takes the others.
const LEAD = 0.7, FADE = 0.45, OUT = 0.7;
function said({ id, secs }: Cut, at: number, still: boolean): Said {
  let n = WORDS.findIndex(w => w.cut === id);
  while (WORDS[n + 1]?.cut === id && at >= WORDS[n + 1].from) n++;
  // A shot can pass without a line.
  if (n < 0) return { n: 0, ink: 0, typed: 0, soft: 1 };
  if (still) return { n, ink: 1, typed: 9, soft: 1 };
  const next = WORDS[n + 1]?.cut === id ? WORDS[n + 1].from : Infinity;
  // A string with one after it stands whole for a moment before it goes.
  const time = Math.min(typing(WORDS[n].lines).secs, 0.55 * (secs - WORDS[n].from), next - WORDS[n].from - LEAD - OUT - 0.5);
  return { n, ink: Math.min(1, Math.max(0, (next - 0.1 - at) / OUT)), typed: (at - WORDS[n].from - LEAD) / time, soft: FADE / time };
}

function view(sun: number[], s: Eye, on: Cut['on'], tan: number, asp: number, afar: boolean) {
  const across = unit(cross([0, 1, 0], sun)), top = cross(sun, across);
  let uCam: Vec3, look: number[], mark: number[], lean = sun;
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
    // With no rim in view, the frame squares to the star itself.
    if (afar) [look, lean] = [sun, side];
  }
  // The lit rim lies toward the sun.
  const dot = lean.reduce((a, x, i) => a + x * look[i], 0);
  const toward = unit(sum(lean, 1, look, -dot)), third = cross(toward, look);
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
  // The star is oblate, so its half width depends on the rim's side.
  const wide = SUN * Math.hypot(Math.cos(s.lit * RAD), TALL * Math.sin(s.lit * RAD));
  const share = Math.min(1, Math.max(0, 0.5 + gap / (2 * wide))), up = wide * (1 - share) / (tan * Math.max(1, 1 / asp) / s.zoom);
  return [s.x + up * Math.cos(s.lit * RAD) / asp, s.y + up * Math.sin(s.lit * RAD), share];
}

// A held camera: a slow sway and a small tremor, in half frames, and a roll in degrees.
const wave = (t: number, hz: number, seed: number) => Math.sin(6.283 * hz * t + seed);
const sway = (t: number, seed: number) => 0.009 * wave(t, 0.23, seed) + 0.005 * wave(t, 0.61, 2.3 * seed) + 0.0016 * wave(t, 2.9, 3.7 * seed) + 0.0009 * wave(t, 5.3, 5.1 * seed);

// The signal: the star brightens and fades once in each photograph, over about 3 s.
const signal = (at: number, secs: number) => Math.exp(-(((at - 0.55 * secs) / 0.75) ** 2));

export function makeBrief(still: () => boolean) {
  // The cuts that play now: the splash screen, the briefing, or the one after the pod is lost.
  const OPEN = [SPLASH];
  let reel = OPEN;
  let shown = false, t = 0, last = performance.now(), done = false;
  const whole = CUTS.reduce((a, c) => a + c.secs, 0);
  // When the live view starts to come up, in ms.
  let rise = -Infinity;
  const level = () => Math.min(1, Math.max(0, shown && reel !== CUTS ? 1 : shown && !done ? (whole - t) / (DOWN * brief.fade)
    : (performance.now() - rise) / (1000 * UP * brief.fade)));
  function shoot(sun: number[], i: number, at: number, asp: number) {
    const c = (brief.hold ? CUTS : reel)[i], hold = still(), k = hold ? 0.5 : Math.min(1, at / c.secs);
    const eye = { ...c.from };
    for (const key of Object.keys(c.to) as (keyof Eye)[]) eye[key] += (c.to[key]! - eye[key]) * k;
    const count = c.slides?.length ?? c.probes?.length ?? c.photo?.shift.length ?? c.pages?.length ?? 1, n = Math.min(count - 1, Math.floor(k * count)), slide = c.slides?.[n], probe = c.probes?.[n];
    if (probe) Object.assign(eye, probe.from);
    if (slide) {
      eye.range = slide[0] / c.tan;
      eye.x += AIM * Math.sin(n * 2.4);
      eye.y += AIM * Math.sin(n * 4.1);
      eye.lit += Math.sin(n * 1.7);
    }
    if (c.shake && !hold) {
      const k = c.shake * brief.shake;
      eye.x += k * sway(at, 1.3);
      eye.y += k * sway(at, 4.1);
      eye.lit += k * (0.35 * wave(at, 0.19, 2) + 0.12 * wave(at, 0.73, 5));
    }
    // Reduced motion shows the eye open, then shut.
    const lid = c.shuts ? Math.min(1, Math.max(0, (at - c.shuts[0]) / (c.shuts[1] - c.shuts[0]))) : 0, shut = hold ? Math.round(lid) : lid * lid * (3 - 2 * lid);
    const off = c.ship && c.ship.from.map((v, n) => v + (c.ship!.to[n] - v) * k);
    const ship: BriefShip | null = off ? { x: eye.x + off[0] * Math.min(1, 1.6 / asp), y: eye.y + off[1] * Math.min(asp, 1.6), size: c.ship!.size,
      turn: c.ship!.turn, far: c.ship!.far, spin: hold ? 0 : at } : null;
    const words = said(c, at, hold), year = YEARS.indexOf(yearOf(c, n) ?? 0);
    const look: BriefLook = { words, year, haze: c.haze, grey: c.grey, pool: c.pool, dim: slide ? 0.6 : 0, rim: [eye.x, eye.y], heat: (c.heat ?? 0) * (hold ? 1 : 1 + 0.6 * signal(at, c.secs)), world: c.world ? [eye.x + c.world[0] * eye.zoom, eye.y + c.world[1] * eye.zoom, 1] : [0, 0, 0],
      sun: c.on === 'sun' ? sunSeen(eye, c.tan, asp) : [0, 0, -1] };
    return { look, sun, ship, eye: view(sun, eye, c.on, c.tan, asp, !!(c.world ?? c.photo ?? c.pages ?? c.film)), spin: slide ? n * LAPSE : c.spin && !hold ? at * (c.spin[0] + (c.spin[1] - c.spin[0]) * k / 2) : 0, gain: probe?.gain ?? c.gain, scope: probe?.scope ?? c.scope, storms: c.storms, shut: slide?.[1] ?? shut,
      // Each slide is a cut of its own.
      cut: (reel === CUTS ? 0 : CUTS.length) + i + n / 100,
      photo: c.pages || c.film ? { kind: 0 as const, n: 0, shift: 0, home: 0, glow: 0,
        ...(c.pages ? { page: { id: c.pages[n], k: hold ? 0.5 : k * count - n } } : { film: k * c.secs }) } : c.photo && { kind: c.photo.kind, n, shift: c.photo.shift[n], home: c.photo.shift[0], glow: hold ? 0 : signal(at, c.secs) } };
  }
  const brief = {
    /** ?qa: holds a shot at the second given. */
    hold: null as [number, number] | null,
    // The dip's length: 1 is Star Chart's.
    fade: 1,
    // The camera shake's strength.
    shake: 1,
    /** True under the title: the first shot stands still. */
    wait: true,
    playing: () => (shown && !done && !brief.over() && !(brief.splash() && t > SPLASH.secs)) || level() < 1,
    /** True on the splash screen. The picture stands until `play` or the dive. */
    splash: () => shown && reel === OPEN && !brief.hold,
    /** Starts the briefing from the splash screen. */
    play() { if (reel === OPEN) { reel = CUTS; t = 0; last = performance.now(); } },
    /** The next time the view returns to Orbit, the storm shuts in place of the briefing. */
    lose() { reel = [FINAL]; },
    /** True once the storm has shut. The shot stands. */
    over: () => shown && reel[0] === FINAL && t >= FINAL.secs,
    /** The frame's light: 1, or less in the dip. */
    light() {
      const k = level();
      return k * k * (3 - 2 * k);
    },
    /** The briefing's second, or below 0 when none plays. */
    at: () => shown && !done && !brief.hold && !brief.over() ? t : -1,
    // The splash screen stands again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      // A press in the dip lifts the light from where it stands.
      if (!on && !done) rise = performance.now() - level() * 1000 * UP * brief.fade;
      if (!on) reel = OPEN;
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
      else if (reel === CUTS) while (i < CUTS.length && at >= CUTS[i].secs) at -= CUTS[i++].secs;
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
