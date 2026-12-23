// Gas giant dive: the briefing at Orbit. A full-screen slide show without words, 30 s at most.
// Stills flash onto a board one by one. Each board narrows the search to the great storm.
// The newest still creeps; the older stills hold.

import { R, STORM, type Vec3 } from './world.js';

/** What the board needs for one frame. */
export interface BriefLook {
  // The still's place: left, bottom, width and height, from the frame's bottom left, 0 to 1.
  cell: [number, number, number, number];
  // The first still of a board wipes the board.
  fresh: boolean;
  haze: number; grey: number; pool: number; rim: [number, number];
  // The filter's band id, or none. The tear is 0 or 1.
  band: string; tear: number; tick: number;
  // The storm's ring: its radius in half heights of the still, or 0.
  ring: number;
  // The brightness trace under the still, 0 or 1. The strength of all the marks.
  trace: number; marks: number;
}
interface Eye {
  // Degrees behind the planet: 90 sees half of it lit, 180 none of it.
  behind: number;
  // The camera's turn round the line to the sun, in degrees. It sweeps the rings.
  turn: number;
  // Range in planet radii, or height over the great storm in km when over is set.
  range: number;
  // Where the lit rim, or the storm, sits in half frames; the way the rim faces: 0 right, 90 up.
  x: number; y: number; lit: number;
  zoom: number;
}
interface Still {
  // Seconds until the next still, or until the board goes.
  secs: number;
  // Left, top, width and height on a wide stage. A tall stage swaps the axes.
  cell: [number, number, number, number];
  over?: boolean; tan: number; gain: number; haze: number; grey: number; pool: number;
  from: Eye; to: Partial<Eye>;
  band?: string;
  // The ring's second. It stays.
  ring?: number;
  // A curve plots the brightness of the picture row through the mark.
  trace?: boolean;
  // The tear's second and length.
  tear?: [number, number];
  // Storm time, in map seconds a second.
  spin?: number;
}
const planet = { gain: 1.6, haze: 0.03, grey: 0.5, pool: 0 };
const above = { over: true, gain: 2, haze: 0.004, grey: 0.25, pool: 0.5 };
const storm = (range: number, lit: number, x = 0, y = 0): Eye => ({ behind: 0, turn: 0, range, x, y, lit, zoom: 1 });
const third = 1 / 3;
export const BOARDS: Still[][] = [
  // The planet, in three stills.
  [{ ...planet, secs: 1.9, cell: [0, 0, 0.62, 1], tan: 0.1,
    from: { behind: 169.6, turn: 14, range: 5, x: 0.1, y: 0.2, lit: 66, zoom: 1 }, to: { turn: 17, x: 0.04 } },
  { ...planet, secs: 1.3, cell: [0.62, 0, 0.38, 0.5], tan: 0.11, grey: 0.3,
    from: { behind: 128, turn: 60, range: 24, x: -0.3, y: 0.1, lit: 170, zoom: 1 }, to: { x: -0.34 } },
  { ...planet, secs: 2.2, cell: [0.62, 0.5, 0.38, 0.5], tan: 0.05,
    from: { behind: 124, turn: 188, range: 7, x: -0.9, y: 0, lit: 14, zoom: 1 }, to: { x: -0.98 } }],
  // The azure side.
  [{ ...planet, secs: 3.4, cell: [0, 0, 1, 1], tan: 0.12, grey: 0, pool: 0.2, trace: true,
    from: { behind: 112, turn: 192, range: 7, x: 0.35, y: 0, lit: 20, zoom: 1 }, to: { x: 0.27, y: 0.06, turn: 196, zoom: 1.05 } }],
  // The search: four stills, each closer to the storm.
  [{ ...above, secs: 1.4, cell: [0, 0, 0.5, 0.5], tan: 0.085, ring: 0.5, from: storm(1.2e6, 24, -0.28, -0.12), to: { lit: 26 } },
  { ...above, secs: 1.2, cell: [0.5, 0, 0.5, 0.5], tan: 0.09, ring: 0.4, from: storm(3e5, 24, 0.15, 0.1), to: { lit: 26 } },
  { ...above, secs: 1.2, cell: [0, 0.5, 0.5, 0.5], tan: 0.12, ring: 0.4, from: storm(7e4, 24, 0.1, -0.1), to: { lit: 26 } },
  { ...above, secs: 2, cell: [0.5, 0.5, 0.5, 0.5], tan: 0.15, ring: 0.4, from: storm(2.2e4, 24), to: { lit: 26 }, spin: 60 }],
  // The storm through six filters.
  ...[(['clear', 'violet', 'orange', 'nir', 'ch4rgb', 'uvfalse']).map((band, i): Still => ({ ...above, secs: i < 5 ? 0.55 : 1.8,
    cell: [(i % 3) * third, i < 3 ? 0 : 0.5, third, 0.5], tan: 0.13, gain: 2.1, grey: 0, pool: 0.85, band,
    from: storm(1.1e4, 24 + i * 14), to: {}, spin: 60 }))],
  // The storm, whole frame. It turns, and the ring finds the eye.
  [{ ...above, secs: 5.4, cell: [0, 0, 1, 1], tan: 0.15, gain: 1.9, pool: 0.9, trace: true, ring: 1.6, tear: [0, 0.17], spin: 90,
    from: storm(1.2e4, 24, 0.05, 0.04), to: { x: 0, y: 0, lit: 30, zoom: 1.16 } }],
  // The sun goes behind the rim.
  [{ ...planet, secs: 3.4, cell: [0, 0, 1, 1], tan: 0.1, gain: 1, haze: 0.05,
    from: { behind: 167.6, turn: 140, range: 5, x: -0.05, y: 0.12, lit: 96, zoom: 1 }, to: { behind: 168.8, y: 0.06 } }],
];
// Black before each board, and a still's flash, in seconds.
const GAP = 0.35, FLASH = 0.09;

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// p·a + q·b.
const sum = (a: number[], p: number, b: number[], q: number) => a.map((v, i) => v * p + b[i] * q);
const RAD = Math.PI / 180;

function view(sun: number[], s: Eye, over: boolean, tan: number, asp: number) {
  const across = unit(cross([0, 1, 0], sun)), top = cross(sun, across);
  let uCam: Vec3, look: number[], mark: number[];
  if (over) {
    const storm = [STORM.c[0], 0, STORM.c[1]];
    uCam = sum(storm, 1, unit([0.5 * sun[0], 1, 0.5 * sun[2]]), s.range) as Vec3;
    look = mark = unit(sum(storm, 1, uCam, -1));
  } else {
    const side = sum(across, Math.cos(s.turn * RAD), top, Math.sin(s.turn * RAD));
    const from = sum(sun, Math.cos(s.behind * RAD), side, Math.sin(s.behind * RAD));
    uCam = from.map(x => x * s.range * R) as Vec3;
    uCam[1] -= R;
    look = from.map(x => -x);
    mark = [];
  }
  // The lit rim lies from the planet's centre toward the sun.
  const dot = sun.reduce((a, x, i) => a + x * look[i], 0);
  const toward = unit(sum(sun, 1, look, -dot)), third = cross(toward, look);
  if (!over) {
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

export function makeBrief(live: () => boolean, still: () => boolean) {
  let shown = false, t = 0, last = performance.now(), done = false;
  // The still on the board now: its board and its place.
  let page = -1, laid = -1;
  function shoot(sun: number[], b: number, i: number, at: number, asp: number) {
    const s = BOARDS[b][i], hold = still(), k = hold ? 0.5 : Math.min(1, at / s.secs);
    const eye = { ...s.from };
    for (const key of Object.keys(s.to) as (keyof Eye)[]) eye[key] += (s.to[key]! - eye[key]) * k;
    // WebGL2 has no board: each still takes the whole frame.
    const [x, y, w, h] = live() ? s.cell : [0, 0, 1, 1];
    const cell: BriefLook['cell'] = asp < 0.9 ? [y, 1 - x - w, h, w] : [x, 1 - y - h, w, h];
    const own = asp * cell[2] / cell[3], open = s.tan * Math.max(1, 1 / own) / eye.zoom;
    const ring = s.ring !== undefined && (hold || at >= s.ring) ? Math.max(0.11, 950 / s.from.range / open) : 0;
    const look: BriefLook = { cell, fresh: i === 0, haze: s.haze, grey: s.grey, pool: s.pool, rim: [eye.x, eye.y],
      band: s.band ?? '', tear: !hold && s.tear && at >= s.tear[0] && at < s.tear[0] + s.tear[1] ? 1 : 0, tick: Math.floor(t * 12), ring,
      trace: s.trace ? 1 : 0, marks: 1 };
    return { look, eye: view(sun, eye, !!s.over, s.tan, own), spin: s.spin && !hold ? at * s.spin : 0,
      gain: s.gain * (!hold && at < FLASH ? 2.6 : 1) };
  }
  return {
    /** ?qa: holds a board at the second given. */
    hold: null as [number, number] | null,
    playing: () => shown && !done,
    // The show starts again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      t = 0;
      done = false;
      page = -1;
    },
    /** The still now, 'black' between boards, or null for the live view. */
    frame(sun: number[], asp: number) {
      // Wall time keeps the cuts on their marks when frames drop.
      const now = performance.now(), dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      if (!shown || done) return null;
      t += dt;
      let b = 0, at = t - GAP;
      const long = (n: number) => BOARDS[n].reduce((a, s) => a + s.secs, 0);
      if (this.hold) [b, at] = this.hold;
      else while (b < BOARDS.length && at >= long(b)) at -= long(b++) + GAP;
      if (b === BOARDS.length) {
        done = true;
        return null;
      }
      if (at < 0) return 'black';
      let i = 0;
      while (i < BOARDS[b].length - 1 && at >= BOARDS[b][i].secs) at -= BOARDS[b][i++].secs;
      if (b !== page) [page, laid] = [b, -1];
      // One frame draws one still, so a slow frame leaves no hole.
      if (i > laid + 1) return shoot(sun, b, ++laid, BOARDS[b][laid].secs, asp);
      laid = i;
      return shoot(sun, b, i, at, asp);
    },
  };
}
export type BriefShot = Exclude<ReturnType<ReturnType<typeof makeBrief>['frame']>, null | 'black'>;
