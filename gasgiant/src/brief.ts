// S 4417 b: the briefing at Orbit. Full-frame shots, 95 s at most: the far planet, three old photographs of its star and the papers on it, the telescope pictures from the star to its planet, a slide show of the storm over the years, the ship, then the star at the rim, the great storm.
// Picture cuts straight to picture. The camera creeps.

import { R, STORM, type Vec3 } from './world.js';
import { LENGTH } from './ship.js';
import type { PageId } from './pages.js';
import type { BriefPods, PodsWay } from './pods.js';
import { typing } from '../../shared/burnin.js';
import { WORDS, FRAME } from './words.js';
import { bandPlace } from './bolts.js';

/** What the light pass needs for one frame. */
export interface BriefLook {
  /** True: the camera's picture is too coarse or too broken for letters. */
  over?: boolean;
  haze: number; grey: number; pool: number; rim: [number, number]; heat: number;
  // The heat picture's colour: 0 black and white, 1 red. The light of the star against its own.
  warm: number; lamp: number;
  // The flare's place in half frames, and the share of the sun that shows. Below 0: no sun in the shot.
  sun: [number, number, number];
  // The planet as a dot beside its star: its place in half frames, and its light. 0: no dot.
  world: [number, number, number];
  speck?: number[];
  // One faint star alone: its place in half frames, and its light.
  mote?: [number, number, number];
  words: Said;
  // The picture's year, as its place in YEARS. Below 0: none.
  year: number;
  // How far the picture darkens toward its foot.
  dim: number;
  // A camera that turned in its exposure: how far, in half frames, and the share of the time it stood.
  drag?: [number, number, number];
  // The height where the received picture stops, in half frames.
  ends?: number;
  // A bad link between two pictures: the share of blocks that is black, and the strength of the compression.
  gate?: [number, number];
}
/** The ship: its middle in half frames, its length in half widths, its angles in radians, and its rings' clock in seconds. */
export interface BriefShip { x: number; y: number; size: number; turn: [number, number, number]; far: number; spin: number; soft: number; burn: number; day: number;
  // Its shadow on the clouds: the middle in half frames, the length in half widths, the blur, and the depth from 0 to 1.
  shade?: Shade }
interface Shade { at: [number, number]; size: number; soft: number; dark: number }
/** An old photograph of the star: which one, its exposure, the star's shift now and at the first exposure in 372nds of the frame's height, and its extra light. */
export interface BriefPhoto { kind: 0 | 1 | 2; n: number; shift: number; home: number; glow: number;
  // A paper in place of the photograph, and how far its time has run.
  page?: { id: PageId; k: number; how: number };
  // The observatory film in place of the photograph: its second, and its speed.
  film?: number; pace?: number }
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
type Lens = number;
// A picture from one probe: its year, its camera, its light and its place.
interface Probe {
  year: number; scope: Lens; gain: number; from: Partial<Eye>;
  // The star's own light, against the usual.
  lamp?: number;
  // The star's angle from the lens, then its side in the picture: 0 right, 90 up. In degrees.
  day?: [number, number];
  // How long it stays, against the others. Without it, all stay the same time.
  secs?: number;
  // The smallest cloud it shows, in km.
  detail?: number;
  // Lightning that the exposure caught: its place in half frames, its radius in km, its light.
  flash?: [number, number, number, number][];
  // As in BriefLook.
  drag?: [number, number, number];
  ends?: number;
  // A ship in this picture alone.
  ship?: Cut['ship'];
}
interface Cut {
  id: string;
  // The mark: the shape the framing holds in place.
  on: 'planet' | 'storm' | 'sun';
  secs: number; tan: number; gain: number;
  // Haze spreads the rim's light. The pool keeps light on the mark and drops the rest.
  haze: number; grey: number; pool: number;
  from: Eye; to: Partial<Eye>;
  // Storm time in map seconds a second, at the cut and at the end.
  // With `true`, the clock runs up to 0 at the cut's end.
  spin?: [number, number, true?];
  // The telescope picture's filter.
  scope?: Lens;
  // The storm's heat blinds the telescope: its light at the mark, with four spikes.
  heat?: number;
  // The heat picture has no colour.
  white?: true;
  // An old photograph takes the live picture's place on WebGPU.
  // `first`: the first exposure's number in its row.
  photo?: { kind: 0 | 1 | 2; shift: number[]; first?: number };
  // Papers, one after the other.
  pages?: PageId[];
  // The observatory film's length in seconds. A longer or shorter cut changes its speed.
  film?: number;
  // Still pictures that share the shot's time. Each one: half the frame's height in km at the storm,
  // and the storm: 0 open, 1 its eye shut, 2 gone.
  slides?: [number, number][];
  // The pictures come over a bad link. Each one breaks up, goes black, and the next one builds up.
  buffer?: true;
  // Pictures from several probes that share the shot's time.
  probes?: Probe[];
  // The storm's eye shuts between these two seconds.
  shuts?: [number, number];
  // The year in the picture's corner, and the last slide's.
  year?: number; until?: number;
  // The year of each paper.
  years?: number[];
  // The ship crosses the mark: its length in half widths, and its middle from the mark, at the cut and at the end.
  // Its turn: about its own axis, then toward or away from the lens, then across the picture. The lens stands `far` metres off.
  ship?: { size: number; from: [number, number]; to: [number, number]; turn: [number, number, number]; far: number; soft?: number; burn?: true;
    // The point it crosses when the mark is out of the picture, in half frames.
    by?: [number, number];
    // The daylight on the hull: 1 near the star, almost none on the way.
    day?: number;
    shade?: Shade };
  // The star's angle from the lens, then its side in the picture, at the cut. In degrees.
  day?: [number, number];
  // A hand holds the camera: how far the frame moves, against the first shot.
  shake?: number;
  // The move starts slowly: the power of its path.
  ease?: number;
  // How far the picture darkens toward its foot.
  dim?: number;
  // The planet's shadow on the star, in star radii, at the cut and at the end.
  speck?: [number, number][];
  // The size of the storms in the cloud bands. Without it, none show.
  storms?: number;
  // The planet's own look in this cut.
  globe?: {
    // The rings throw no shadow on the clouds.
    clear?: true;
    // The weather map has no white ovals.
    plain?: true;
    // Close to the planet, each flash follows its band.
    streak?: true;
    // One storm in the belts has a clear eye. The belts stand at this second.
    eye?: number;
  };
  // Six pods: they leave the ship, or they fall to the storm.
  pods?: PodsWay;
  // One faint star alone.
  mote?: [number, number, number];
  // How its papers stand in the picture: FRAME in words.ts.
  how?: number;
  // The planet's place beside its star, in half frames at zoom 1.
  world?: [number, number];
}
const SIDE: [number, number, number] = [0.35, Math.PI - 0.62, -0.1];
// The ship at `size` slides so that the hull's point at x passes the mark, `rise` units above the axis.
const passing = (size: number, x: number, rise: number, slide = 0.1): Cut['ship'] => {
  const k = size / LENGTH, reach = x * Math.cos(SIDE[1]), at = [-reach * Math.cos(SIDE[2]) * k, (-reach * Math.sin(SIDE[2]) - rise) * k];
  return { size, turn: SIDE, far: 86000, from: [at[0] + slide, at[1]], to: [at[0] - slide, at[1]] };
};
// The four probe pictures that Tom approved.
const FOUR: Probe[] = [
  { year: 2064, scope: 10, gain: 4, from: { behind: 62, turn: 70, x: 0.24, y: 0.1, lit: 150, zoom: 0.42 } },
  { year: 2097, scope: 11, gain: 3.2, from: { behind: 75, turn: 72, x: 0.3, y: 0.16, lit: 168, zoom: 1.05 } },
  { year: 2141, scope: 12, gain: 3, from: { behind: 100, turn: 50, x: 0.3, y: 0.2, lit: 138, zoom: 2.2 } },
  { year: 2203, scope: 13, gain: 3, from: { behind: 122, turn: 34, x: 0.36, y: 0.24, lit: 158, zoom: 4.2 } }];
// 2203: the probe's picture with a ship in it. The ship is a smear, level with the camera's lines.
const SHIP: Probe = { year: 2203, scope: 15, gain: 3, from: { behind: 100, turn: 34, x: 0.42, y: 0.2, lit: 150, zoom: 3.1 }, drag: [0.022, 0.004, 0.6],
  ship: { size: 0.66, from: [0.02, -0.19], to: [0.02, -0.19], turn: [0.35, Math.PI - 0.62, 0], far: 86000, soft: 0.005 } };
// False takes the ship's picture out of the run.
const SHIP_IN_RUN = true;
// One picture from each of many probes, from far to near, over 224 years. No probe looks at the great storm.
// `secs` sets the pace: the first ones stay longest, and none stays less than 0.36 s.
const RUN: Probe[] = [
  { ...FOUR[0], secs: 1.2 },
  { year: 2071, scope: 16, secs: 0.8, gain: 4.4, from: { behind: 48, turn: 115, x: -0.12, y: 0.24, lit: 118, zoom: 0.62 }, drag: [0.07, 0.022, 0.25] },
  { year: 2078, scope: 17, secs: 0.75, gain: 3.8, from: { behind: 112, turn: 62, x: 0.42, y: 0.02, lit: 205, zoom: 0.95 } },
  { year: 2084, scope: 18, secs: 0.7, gain: 3.4, from: { behind: 76, turn: 20, x: -0.28, y: 0.72, lit: 236, zoom: 1.7 } },
  { year: 2091, scope: 19, secs: 0.6, gain: 3.4, from: { behind: 86, turn: 84, x: 0.02, y: 0.2, lit: 172, zoom: 1.25 } },
  { ...FOUR[1], secs: 0.7 },
  { year: 2104, scope: 20, secs: 0.48, gain: 2.9, from: { behind: 58, turn: 78, x: -0.34, y: 0.26, lit: 30, zoom: 1.7 } },
  { year: 2112, scope: 21, secs: 0.48, gain: 4.2, from: { behind: 146, turn: 58, x: 0.22, y: 0.1, lit: 128, zoom: 2.3 }, flash: [[0.29, -0.2, 5200, 0.8]] },
  { year: 2119, scope: 22, secs: 0.48, gain: 3.2, from: { behind: 84, turn: 48, x: 0.56, y: 0.26, lit: 186, zoom: 3 } },
  { year: 2127, scope: 23, secs: 0.48, gain: 3, from: { behind: 70, turn: 96, x: 0.2, y: 0.12, lit: 214, zoom: 1.9 }, drag: [0.16, -0.05, 0.12] },
  { ...FOUR[2], secs: 0.55 },
  { year: 2149, scope: 24, secs: 0.44, gain: 2.8, from: { behind: 58, turn: 30, x: -0.1, y: 0.32, lit: 100, zoom: 2.8 }, ends: -0.04 },
  { year: 2158, scope: 25, secs: 0.44, gain: 3.2, detail: 1500, from: { behind: 96, turn: 236, x: 0.7, y: -0.5, lit: 152, zoom: 5 } },
  { year: 2169, scope: 26, secs: 0.42, gain: 3.4, detail: 1700, from: { behind: 118, turn: 250, x: -0.62, y: 0.5, lit: 20, zoom: 4.6 }, flash: [[-0.56, 0.02, 5200, 0.7]] },
  { year: 2180, scope: 27, secs: 0.42, gain: 2.3, from: { behind: 60, turn: 82, x: 0.16, y: 0.86, lit: 262, zoom: 4.4 } },
  { year: 2191, scope: 28, secs: 0.42, gain: 3, detail: 1300, from: { behind: 88, turn: 220, x: 0.3, y: -0.9, lit: 108, zoom: 6.4 } },
  { ...FOUR[3], secs: 0.5 },
  ...(SHIP_IN_RUN ? [{ ...SHIP, secs: 0.38 }] : []),
  { year: 2214, scope: 29, secs: 0.37, gain: 1.9, detail: 1100, from: { behind: 84, turn: 256, x: 0.95, y: 0.3, lit: 148, zoom: 8 } },
  { year: 2225, scope: 30, secs: 0.37, gain: 2.4, detail: 900, from: { behind: 86, turn: 242, range: 1.7, x: 0.1, y: -0.72, lit: 122, zoom: 0.15 } },
  { year: 2234, scope: 31, secs: 0.37, gain: 1.3, detail: 560, from: { behind: 70, turn: 64, x: 0.9, y: 0.7, lit: 196, zoom: 14 }, drag: [-0.13, 0.03, 0.2] },
  { year: 2246, scope: 32, secs: 0.37, gain: 2.1, detail: 1000, from: { behind: 108, turn: 272, x: 0.5, y: 0.9, lit: 200, zoom: 11 }, flash: [[0.42, 0.1, 3200, 0.6]] },
  { year: 2257, scope: 33, secs: 0.37, gain: 2.6, detail: 600, from: { behind: 76, turn: 320, x: 0.9, y: -1.5, lit: 60, zoom: 18 } },
  { year: 2268, scope: 34, secs: 0.37, gain: 2.3, detail: 900, from: { behind: 74, turn: 262, range: 1.35, x: -0.1, y: -0.66, lit: 98, zoom: 0.12 }, ends: -0.5 },
  { year: 2279, scope: 35, secs: 0.37, gain: 1.25, detail: 400, from: { behind: 66, turn: 124, x: 0.7, y: 1.4, lit: 222, zoom: 30 }, drag: [0.09, 0.09, 0.3] },
  { year: 2288, scope: 36, secs: 0.65, gain: 0.95, detail: 500, from: { behind: 82, turn: 298, x: 1.4, y: -2.2, lit: 128, zoom: 36 } },
];
// The planet, the sun and the storm's eye share one place in the frame.
/** Every cut. INTRO holds the ones that play. */
export const CUTS: Cut[] = [
  // The star alone, with the planet out of frame.
  { id: 'sun', on: 'sun', secs: 3.5, tan: 0.04, gain: 0.65, haze: 0, grey: 0.35, pool: 0, storms: 0.36, shake: 0.3,
    from: { behind: 168.6, turn: 140, range: 10, x: -0.12, y: 0.08, lit: 172, zoom: 1 }, to: {} },
  // The same frame. The planet comes in from the right and covers the star.
  { id: 'eclipse', on: 'sun', secs: 10.5, ease: 1.25, tan: 0.04, gain: 0.65, haze: 0, grey: 0.35, pool: 0, storms: 0.36, shake: 0.3,
    from: { behind: 168.6, turn: 140, range: 10, x: -0.12, y: 0.08, lit: 172, zoom: 1 }, to: { behind: 175 } },
  // A long lens on the planet, very far off and alone. The camera stands still. At 2.4 s the ship's bow comes in from the right.
  // At 30.6 s the hull is out on the left. The exhaust follows it.
  { id: 'far', on: 'planet', secs: 33, year: 2456, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0, storms: 1,
    ship: { size: 1.5, from: [1.86, -0.17], to: [-1.5, -0.17], turn: SIDE, far: 86000, burn: true },
    from: { behind: 118, turn: 24, range: 300, x: -0.3, y: 0.2, lit: 150, zoom: 0.215 }, to: { zoom: 0.187 } },
  // The same shot, and the ship lets go of six pods.
  { id: 'cast', on: 'planet', secs: 33, year: 2456, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0, storms: 1, pods: 'cast',
    ship: { size: 1.5, from: [1.86, -0.17], to: [-1.5, -0.17], turn: SIDE, far: 86000, burn: true },
    from: { behind: 118, turn: 24, range: 300, x: -0.3, y: 0.2, lit: 150, zoom: 0.215 }, to: { zoom: 0.187 } },
  // The star on old photographs, each a row of dated exposures, a quarter of the planet's orbit apart.
  // The planet pulls it to each side. It stands at home when the planet is in front of it or behind it.
  { id: 'survey', on: 'sun', secs: 8.4, year: 1957, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 3, photo: { kind: 0, shift: [7, 0, -7, 0, 7, 0] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The observer's logbook.
  { id: 'log', years: [1957], on: 'sun', secs: 3.8, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [0],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The front page of a small town's newspaper.
  { id: 'news', years: [1958], on: 'sun', secs: 3.8, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [5],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'print', on: 'sun', secs: 4.9, year: 1979, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 4, photo: { kind: 1, shift: [0, -7, 0, 7] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // A printout of every event, and a circular.
  { id: 'notice', years: [1979, 1979], on: 'sun', secs: 3.7, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 8, pages: [1, 2],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // A journal's page: the star's path on the sky.
  { id: 'path', years: [1986], on: 'sun', secs: 3.8, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [6],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The observatory on its mountain, on an old film. The shot stays until it is night, then black.
  { id: 'dome', on: 'sun', secs: 4.5, year: 1987, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 9, film: 4.5,
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // One paper from each of six countries: Japan, the Netherlands, the Soviet Union, India, Iran, China.
  { id: 'abroad', years: [1988, 1989, 1990, 1991, 1992, 1995], secs: 9, scope: 7, pages: [27, 28, 29, 30, 31, 32], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The star on film, too far to show its ring. In the third picture it lights up.
  { id: 'chip', on: 'sun', secs: 5.3, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 2, world: [9, 9], probes: [
      { year: 1996, scope: 2, gain: 0.65, lamp: 0.26, from: {} }, { year: 1996, scope: 2, gain: 0.65, lamp: 0.24, from: { x: 0.268, y: 0.06 } },
      { year: 1996, scope: 2, gain: 0.65, lamp: 3, from: { x: 0.262, y: 0.075 } }, { year: 1996, scope: 2, gain: 0.65, lamp: 0.26, from: { x: 0.275, y: 0.066 } }],
    from: { behind: 90, turn: 90, range: 50, x: 0.27, y: 0.07, lit: 90, zoom: 0.42 }, to: {} },
  // Two figures from a paper.
  { id: 'paper', years: [1996, 1996], on: 'sun', secs: 3.7, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 7, pages: [3, 4],
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // 2004, a magazine.
  { id: 'mag', years: [2004], secs: 4.6, scope: 7, pages: [11], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The star through a telescope. Its planet is a dot, and the next cut lands there.
  { id: 'dot', on: 'sun', secs: 5.8, year: 2031, tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, scope: 2, world: [-0.55, 0.33],
    from: { behind: 90, turn: 90, range: 50, x: 0.3, y: -0.16, lit: 90, zoom: 1 }, to: { zoom: 1.09 } },
  // The signal, its dates, and its counts.
  { id: 'ones', secs: 4.6, scope: 7, pages: [7], year: 2031, on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'dates', years: [2044], secs: 5.9, scope: 7, pages: [8], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'bread', years: [2051], secs: 5.2, scope: 7, pages: [9], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The pictures of RUN. Each one is a still, so no storm flashes in it.
  { id: 'sent', on: 'planet', secs: Math.round(RUN.reduce((a, p) => a + p.secs!, 0) * 100) / 100, tan: 0.1, gain: 2, haze: 0, grey: 0, pool: 0, probes: RUN,
    from: { behind: 60, turn: 90, range: 50, x: 0.12, y: 0.14, lit: 150, zoom: 0.2 }, to: {} },
  // The planet's heat, in infrared. One place burns where the storm is.
  { id: 'heat', on: 'storm', secs: 5.2, year: 2239, tan: 0.1, gain: 0.5, haze: 0.002, grey: 1, pool: 0, scope: 6, storms: 1, heat: 1,
    from: { behind: 0, turn: 0, range: 15 * R, x: -0.06, y: 0.24, lit: 196, zoom: 1.25 }, to: { zoom: 1.29 } },
  // The first infrared picture, in black and white: one light with four spikes where the storm is.
  { id: 'white', on: 'storm', secs: 5, year: 2039, tan: 0.1, gain: 0.5, haze: 0.002, grey: 1, pool: 0, scope: 14, storms: 1, heat: 1, white: true,
    from: { behind: 0, turn: 0, range: 15 * R, x: -0.14, y: 0.25, lit: 196, zoom: 0.76 }, to: { zoom: 0.79 } },
  // The planet through a telescope and a filter, nearer at each cut.
  { id: 'violet', on: 'planet', secs: 4.6, year: 2291, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 0,
    from: { behind: 60, turn: 90, range: 50, x: -0.3, y: 0.2, lit: 150, zoom: 2.4 }, to: { zoom: 2.52 } },
  { id: 'azure', on: 'planet', secs: 5.5, year: 2318, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, scope: 1, globe: { eye: 30 },
    from: { behind: 65, turn: 60, range: 50, x: -0.3, y: 0.2, lit: 160, zoom: 6 }, to: { zoom: 6.35 } },
  // The eye in the archives.
  { id: 'symbol', years: [1934, 1952, 1953, 1961], secs: 6.8, scope: 7, pages: [14, 15, 16, 17], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The same spot over the years, in the blue telescope's filter. The great storm goes.
  { id: 'voyage', on: 'storm', secs: 10.2, year: 2318, until: 2437, tan: 0.1, gain: 3.6, haze: 0.004, grey: 0, pool: 0, scope: 1, buffer: true, slides: [
      [2900, 0], [2860, 0], [2820, 0], [2780, 0.15], [2740, 0.35], [2700, 0.55], [2660, 0.75], [2620, 0.95], [2580, 1.25], [2540, 1.55], [2500, 1.8], [2460, 2.3]],
    from: { behind: 0, turn: 0, range: 0, x: -0.2, y: 0.12, lit: 196, zoom: 1 }, to: {} },
  { id: 'lines', years: [2436], secs: 4.1, scope: 8, pages: [10], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // Six people pass. The eye opens.
  { id: 'crew', on: 'storm', secs: 5.6, year: 2436, until: 2437, tan: 0.1, gain: 3.6, haze: 0.004, grey: 0, pool: 0, scope: 1, slides: [[1720, 2.3], [1690, 1.5], [1660, 0.7], [1630, 0]],
    from: { behind: 0, turn: 0, range: 0, x: -0.04, y: 0.16, lit: 196, zoom: 1 }, to: {} },
  { id: 'list', years: [2443], secs: 4.8, scope: 8, pages: [12], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The same side of the ship, close. The planet shows through its gaps.
  { id: 'near', on: 'planet', secs: 9, year: 2456, tan: 0.1, gain: 2, haze: 0.004, grey: 0.45, pool: 0, storms: 1, shake: 1, dim: 0.6,
    ship: { ...passing(16.5, 1400, 360, 3.3)!, soft: 0.011 },
    from: { behind: 118, turn: 24, range: 50, x: 0.16, y: 0.16, lit: 150, zoom: 2.9 }, to: { zoom: 3.02 } },
  // The star, wide. The planet is a speck on its face.
  { id: 'star', on: 'sun', secs: 20, year: 2456, tan: 0.1, gain: 0.65, haze: 0, grey: 0.2, pool: 0, shake: 0.4, speck: [[-0.86, 0.36], [0.42, 0.12]],
    from: { behind: 90, turn: 90, range: 50, x: 0.24, y: 0.14, lit: 90, zoom: 2.5 }, to: { zoom: 2.06 } },
  // The sun stands in the planet's place, and the planet's side takes it.
  { id: 'rim', on: 'sun', secs: 6.9, tan: 0.03, gain: 0.65, haze: 0, grey: 0.5, pool: 0, storms: 0.45, shake: 0.5, globe: { streak: true },
    from: { behind: 173.66, turn: 140, range: 10, x: -0.3, y: 0.12, lit: 172, zoom: 1 }, to: { behind: 174.95 } },
  // Not in the story yet.
  { id: 'sleep', years: [2058], secs: 4.8, scope: 7, pages: [13], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'field', years: [1958], secs: 4, scope: 7, pages: [18], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  { id: 'port', how: 0, secs: 4.4, scope: 4, pages: [19], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // 2203: a probe's photograph. A ship is in it, 240 years before the ship was built.
  { id: 'early', on: 'planet', secs: 6.8, year: 2203, tan: 0.1, gain: 3, haze: 0, grey: 0, pool: 0, probes: [SHIP],
    from: { behind: 100, turn: 34, range: 50, x: 0.42, y: 0.2, lit: 150, zoom: 3.1 }, to: {} },
  // One hour, four probes, four sides. The eye is square to each lens. Only the daylight differs.
  { id: 'faces', on: 'storm', secs: 7.2, tan: 0.1, gain: 2, haze: 0.004, grey: 0, pool: 0, dim: 0.3, scope: 1, probes: [
      { year: 2441, scope: 1, gain: 2.1, day: [50, 120], from: {} }, { year: 2441, scope: 1, gain: 2.8, day: [66, 184], from: { lit: 118, range: 13000 } },
      { year: 2441, scope: 1, gain: 5, day: [62, 8], from: { lit: 282, range: 17000 } }, { year: 2441, scope: 1, gain: 2.4, day: [70, 270], from: { lit: 40, range: 11500 } }],
    from: { behind: 0, turn: 0, range: 15000, x: 0.2, y: 0.1, lit: 196, zoom: 1 }, to: {} },
  // 2058: an envelope from 1979, and the slip that was in it.
  { id: 'seal', years: [2058], secs: 6.2, scope: 7, pages: [22], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // 2456: the cargo list. Its numbers are the passengers' berths.
  { id: 'cargo', years: [2456], secs: 5.2, scope: 8, pages: [23], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The way out. One star over the hull is the Sun.
  { id: 'home', on: 'planet', secs: 7, year: 2449, tan: 0.1, gain: 200, haze: 0, grey: 0.6, pool: 0, shake: 0.5, dim: 0.2, mote: [0.04, 0.36, 0.55],
    ship: { ...passing(16.5, 1400, 760, 0.12)!, soft: 0.006, by: [1.08, -0.3], day: 0.0028 },
    from: { behind: 118, turn: 24, range: 300, x: -9, y: 5, lit: 150, zoom: 0.5 }, to: { zoom: 0.507 } },
  // The observatory: a person, the desk, then the room at night.
  { id: 'rooms', years: [1957, 1979, 1996], secs: 9, scope: 7, pages: [24, 25, 26], on: 'sun', tan: 0.1, gain: 0.65, haze: 0, grey: 0, pool: 0, from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 }, to: {} },
  // The hull hangs over the lens, and its shadow lies on the clouds far below. The clouds go by under both.
  { id: 'shade', on: 'storm', secs: 8, year: 2456, tan: 0.085, gain: 1.2, haze: 0.004, grey: 0.45, pool: 0, shake: 0.3, day: [48, 60],
    ship: { ...passing(16.5, 1400, 360, 0.08)!, soft: 0.011, day: 0.36, by: [0.62, 1.38], shade: { at: [-0.27, -0.14], size: 0.26, soft: 0.0025, dark: 0.9 } },
    from: { behind: 0, turn: 0, range: 5400, x: 0.46, y: -0.44, lit: 198, zoom: 1 }, to: { x: 0.2, y: -0.26 } },
  // Six pods fall to the great storm. Its last frame is the first frame of `storm`.
  { id: 'fall', on: 'storm', secs: 13, ease: 1.5, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0.45, pool: 1, spin: [14, 14, true], shake: 0.5, globe: { clear: true, plain: true }, pods: 'fall',
    from: { behind: 0, turn: 0, range: 9000, x: -0.3, y: 0.2, lit: 195, zoom: 0.7 }, to: { lit: 198.2, zoom: 0.84 } },
  // The great storm turns.
  { id: 'storm', on: 'storm', secs: 6.6, tan: 0.085, gain: 2.1, haze: 0.004, grey: 0.45, pool: 1, spin: [14, 3], shake: 0.5, globe: { clear: true, plain: true },
    from: { behind: 0, turn: 0, range: 9000, x: -0.3, y: 0.2, lit: 198, zoom: 0.84 }, to: { lit: 201, zoom: 1.2 } },
];
// The intro that plays now: its order, lengths and looks. The rest of CUTS waits for a place in it.
// Each id ends in @now. WORDS has its own lines for these.
const NOW: Record<string, Partial<Cut>> = {
  far: { secs: 5.7, shake: 1, ship: { size: 1.5, from: [2.67, -0.02], to: [1.08, -0.02], turn: SIDE, far: 86000 },
    from: { behind: 118, turn: 24, range: 300, x: -0.3, y: 0.2, lit: 150, zoom: 0.3 }, to: { zoom: 0.257 } },
  survey: { secs: 5.3, photo: { kind: 0, shift: [0, -7, 0, 7], first: 1 } }, log: { how: 0 }, news: { how: 0, secs: 3.5 }, print: {}, notice: { how: 0 }, path: { how: 0 }, dome: {},
  chip: { year: 1996, scope: 5, world: undefined, probes: undefined, photo: { kind: 2, shift: [0, -7, 0, 7] },
    from: { behind: 90, turn: 90, range: 50, x: 0.06, y: 0.08, lit: 90, zoom: 0.4 } },
  paper: { how: 0 }, dot: {}, sent: { secs: 6, storms: 1, probes: FOUR }, heat: {}, violet: {}, azure: {}, voyage: { secs: 7.5, buffer: undefined },
  near: { secs: 4.4, dim: undefined, ship: passing(11, 1400, 265), from: { behind: 118, turn: 24, range: 50, x: 0.14, y: 0.36, lit: 150, zoom: 0.9 }, to: { zoom: 0.88 } },
  rim: { secs: 5.2 }, storm: {},
};
/** The cuts that the intro plays, first to last: 95 s. */
export const INTRO: Cut[] = Object.entries(NOW).map(([id, own]) => ({ ...CUTS.find(c => c.id === id)!, ...own, id: `${id}@now` }));
// The splash screen: the azure picture stands still under the toy's name.
const SPLASH: Cut = { ...CUTS.find(c => c.id === 'azure')!, id: 'splash', secs: 6, to: {}, year: undefined };
CUTS.push(...INTRO, SPLASH);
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
const yearOf = (c: Cut, n = 0) => c.years?.[n] ?? c.probes?.[n].year ?? (c.year && Math.round(c.year + ((c.until ?? c.year) - c.year) * n / Math.max(1, (c.slides?.length ?? 1) - 1)));
/** Every year that a picture shows. */
export const YEARS = [...new Set(CUTS.flatMap(c => (c.years ?? c.slides ?? c.probes ?? [0]).map((_, n) => yearOf(c, n) ?? 0)))].filter(Boolean);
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
function said({ id, secs }: Cut, at: number, still: boolean, trim: [number, number] | null): Said {
  // A line from before a trimmed start begins at that start.
  const [start, end] = trim ?? [0, secs], from = (n: number) => Math.max(WORDS[n].from, start);
  let n = WORDS.findIndex(w => w.cut === id);
  while (WORDS[n + 1]?.cut === id && at >= from(n + 1)) n++;
  // A shot can pass without a line.
  if (n < 0) return { n: 0, ink: 0, typed: 0, soft: 1 };
  if (still) return { n, ink: 1, typed: 9, soft: 1 };
  const next = WORDS[n + 1]?.cut === id ? from(n + 1) : Infinity;
  // A string with one after it stands whole for a moment before it goes.
  const time = Math.min(typing(WORDS[n].lines).secs, 0.55 * (end - from(n)), next - from(n) - LEAD - OUT - 0.5);
  return { n, ink: Math.min(1, Math.max(0, (next - 0.1 - at) / OUT)), typed: (at - from(n) - LEAD) / time, soft: FADE / time };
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

// The star's direction from its angle to the lens and its side in the picture.
function daylight({ uFwd, uRight, uUp }: ReturnType<typeof view>, [away, side]: [number, number]) {
  const flat = sum(unit(uRight), Math.cos(side * RAD), unit(uUp), Math.sin(side * RAD));
  return unit(sum(uFwd, -Math.cos(away * RAD), flat, Math.sin(away * RAD)));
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

// The belts' clock in a probe's still picture, in seconds.
const STILL = 40;
// What a still picture holds: the belts' turn, its lightning, and its finest cloud.
function frozen({ uCam, uFwd, uRight, uUp }: ReturnType<typeof view>, { flash = [], detail }: Probe, range: number) {
  const uBandBolt = new Float32Array(16), eye = [uCam[0], uCam[1] + R, uCam[2]], dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
  flash.forEach(([x, y, km, light], i) => {
    // The cloud under this place in the picture.
    const d = sum(sum(uFwd, 1, uRight, x), 1, uUp, y), a = dot(d, d), b = dot(eye, d), h = b * b - a * (dot(eye, eye) - R * R);
    if (h > 0) uBandBolt.set([...bandPlace(sum(eye, 1 / R, d, (-b - Math.sqrt(h)) / a / R), STILL), km, light], 4 * i);
  });
  return { uT: STILL, uBandBolt, ...(detail ? { uPixA: detail / ((range - 1) * R) } : {}) };
}
// The picture on show at this share of the shot.
function picture(c: Cut, k: number, count: number) {
  const all = c.probes;
  if (!all?.[0].secs) return Math.min(count - 1, Math.floor(k * count));
  let n = 0, left = k * all.reduce((a, p) => a + p.secs!, 0);
  while (n < count - 1 && left >= all[n].secs!) left -= all[n++].secs!;
  return n;
}
// The bad link between two pictures, in seconds. The old picture breaks up, the frame is black, and the next one comes in coarse blocks.
// Each wait has its own length: `black`, and up to `more`.
const LINK = { fail: 0.13, black: 0.12, more: 0.16, mend: 0.3 };

export function makeBrief(still: () => boolean) {
  // The cuts that play now: the splash screen, the briefing, or the one after the pod is lost.
  const OPEN = [SPLASH];
  let reel = OPEN;
  let shown = false, t = 0, last = performance.now(), done = false;
  const whole = INTRO.reduce((a, c) => a + c.secs, 0);
  // When the live view starts to come up, in ms.
  let rise = -Infinity;
  const level = () => Math.min(1, Math.max(0, shown && reel !== INTRO ? 1 : shown && !done ? (whole - t) / (DOWN * brief.fade)
    : (performance.now() - rise) / (1000 * UP * brief.fade)));
  function shoot(sun: number[], i: number, at: number, asp: number) {
    const c = (brief.hold ? CUTS : reel)[i], hold = still(), k = hold ? 0.5 : Math.min(1, at / c.secs) ** (c.ease ?? 1);
    const eye = { ...c.from };
    for (const key of Object.keys(c.to) as (keyof Eye)[]) eye[key] += (c.to[key]! - eye[key]) * k;
    const count = c.slides?.length ?? c.probes?.length ?? c.photo?.shift.length ?? c.pages?.length ?? 1, n = picture(c, k, count), slide = c.slides?.[n], probe = c.probes?.[n], boat = probe?.ship ?? c.ship;
    if (probe) Object.assign(eye, probe.from);
    if (slide) {
      eye.range = slide[0] / c.tan;
      eye.x += AIM * Math.sin(n * 2.4);
      eye.y += AIM * Math.sin(n * 4.1);
      eye.lit += Math.sin(n * 1.7);
    }
    let gate: BriefLook['gate'];
    // Pictures faster than three a second come without a break.
    if (c.buffer && !hold && c.secs > count / 3) {
      const each = c.secs / count, t = at - n * each, wait = n ? LINK.black + LINK.more * (0.5 + 0.5 * Math.sin(n * 2.4)) : 0;
      const fail = n < count - 1 ? Math.max(0, 1 - (each - t) / LINK.fail) : 0, mend = n ? Math.min(1, Math.max(0, 1 - (t - wait) / LINK.mend)) : 0;
      gate = [t < wait ? 1 : Math.max(fail, mend ** 3 * 0.7), Math.max(fail, mend)];
    }
    if (c.shake && !hold) {
      const k = c.shake * brief.shake;
      eye.x += k * sway(at, 1.3);
      eye.y += k * sway(at, 4.1);
      eye.lit += k * (0.35 * wave(at, 0.19, 2) + 0.12 * wave(at, 0.73, 5));
    }
    // Reduced motion shows the eye open, then shut.
    const lid = c.shuts ? Math.min(1, Math.max(0, (at - c.shuts[0]) / (c.shuts[1] - c.shuts[0]))) : 0, shut = hold ? Math.round(lid) : lid * lid * (3 - 2 * lid);
    const off = boat && boat.from.map((v, n) => v + (boat.to[n] - v) * k);
    const ship: BriefShip | null = off ? { x: (boat.by?.[0] ?? eye.x) + off[0] * Math.min(1, 1.6 / asp), y: (boat.by?.[1] ?? eye.y) + off[1] * Math.min(asp, 1.6), size: boat.size,
      turn: boat.turn, far: boat.far, soft: boat.soft ?? 0, burn: boat.burn ? 1 : 0, day: boat.day ?? 1, shade: boat.shade, spin: hold || probe ? 0 : at } : null;
    const pods: BriefPods | null = c.pods ? { way: c.pods, at: hold ? c.secs / 2 : at, home: view(sun, { ...c.from, ...c.to }, c.on, c.tan, asp, false),
      drift: c.ship ? [(c.ship.to[0] - c.ship.from[0]) * Math.min(1, 1.6 / asp) / c.secs, (c.ship.to[1] - c.ship.from[1]) * Math.min(asp, 1.6) / c.secs] : [0, 0] } : null;
    const words = brief.line == null ? said(c, at, hold, brief.trim) : { n: brief.line, ink: 1, typed: 9, soft: 1 }, year = YEARS.indexOf(yearOf(c, n) ?? 0);
    const look: BriefLook = { over: !!(c.heat || c.buffer || probe && c.on === 'planet'), mote: c.mote, speck: c.speck && c.speck[0].map((v, n) => v + (c.speck![1][n] - v) * k), words, year, haze: c.haze, grey: c.grey, pool: c.pool, dim: slide ? 0.6 : c.dim ?? 0, rim: [eye.x, eye.y], heat: (c.heat ?? 0) * (hold ? 1 : 1 + 0.6 * signal(at, c.secs)), world: c.world ? [eye.x + c.world[0] * eye.zoom, eye.y + c.world[1] * eye.zoom, 1] : c.speck ? [9, 9, 1] : [0, 0, 0],
      sun: c.on === 'sun' ? sunSeen(eye, c.tan, asp) : [0, 0, -1], warm: c.heat && !c.white ? 1 : 0, lamp: probe?.lamp ?? 1, drag: probe?.drag, ends: probe?.ends, gate };
    const lens = view(sun, eye, c.on, c.tan, asp, !!(c.world ?? c.speck ?? c.photo ?? c.pages ?? c.film));
    return { look, sun: probe?.day ? daylight(lens, probe.day) : c.day ? daylight(view(sun, c.from, c.on, c.tan, asp, false), c.day) : sun, ship, pods, eye: probe && c.on === 'planet' && !c.storms ? { ...lens, ...frozen(lens, probe, eye.range) } : lens, spin: slide ? n * LAPSE : c.spin && !hold ? at * (c.spin[0] + (c.spin[1] - c.spin[0]) * k / 2) - (c.spin[2] ? c.secs * (c.spin[0] + c.spin[1]) / 2 : 0) : 0, gain: probe?.gain ?? c.gain, scope: probe?.scope ?? c.scope, storms: c.storms, globe: c.globe, shut: slide?.[1] ?? shut,
      // Slides that shut the storm blend its eye into the cloud.
      melt: !!c.slides && c.slides[0][1] < c.slides[c.slides.length - 1][1],
      // Each slide is a cut of its own.
      cut: CUTS.indexOf(c) + n / 100,
      photo: c.pages || c.film ? { kind: 0 as const, n: 0, shift: 0, home: 0, glow: 0,
        ...(c.pages ? { page: { id: c.pages[n], k: hold ? 0.5 : k * count - n, how: c.how ?? FRAME.own[c.id] ?? FRAME.is } } : { film: k * c.film!, pace: c.film! / c.secs }) } : c.photo && { kind: c.photo.kind, n: n + (c.photo.first ?? 0), shift: c.photo.shift[n], home: 0, glow: hold ? 0 : signal(at, c.secs) } };
  }
  const brief = {
    /** ?qa: holds a shot at the second given. */
    hold: null as [number, number] | null,
    /** The cuts page: its own second, for the music. */
    clock: null as number | null,
    /** The cuts page: the line that stands whole, by its place in WORDS. The picture keeps its second. */
    line: null as number | null,
    /** The cuts page: the held shot's first and last second. */
    trim: null as [number, number] | null,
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
    play() { if (reel === OPEN) { reel = INTRO; t = 0; last = performance.now(); } },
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
    at: () => brief.clock ?? (shown && !done && !brief.hold && !brief.over() ? t : -1),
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
      else if (reel === INTRO) while (i < INTRO.length && at >= INTRO[i].secs) at -= INTRO[i++].secs;
      if (reel === INTRO && i === INTRO.length) {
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
