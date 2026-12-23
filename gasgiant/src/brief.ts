// Gas giant dive: the briefing at Orbit. Held views through a long lens, 30 s at most.
// Every change is a cut. Nothing eases, drifts or fades.

import { R, STORM, type Vec3 } from './world.js';

/** What the light pass needs: the text now, the haze, the grey, the light pool and the mark's place. */
export interface BriefLook { text: string; haze: number; grey: number; pool: number; rim: [number, number] }
interface Shot {
  // Degrees behind the planet: 90 sees half of it lit, 180 none of it.
  behind: number;
  // The camera's turn round the line to the sun, in degrees. It sets the rings' lie.
  turn: number;
  // Above the great storm at this height in km, in place of behind and range.
  over?: number;
  // Range in planet radii, the half field, the exposure's gain.
  range: number; tan: number; gain: number; haze: number; grey: number;
  // A pool of light on the mark: the frame falls dark round it, and the shade deepens.
  pool: number;
  // Where the lit rim, or the storm, sits in half frames; the way the rim faces: 0 right, 90 up.
  rim: [number, number]; lit: number;
  // Each step: a zoom on that point and its seconds.
  steps: [number, number][];
  // The slot's text, the step that brings it, and its centre in half frames.
  text?: string; on?: number; at?: [number, number];
}
// Seven shots, five text slots. Tom writes them.
export const SHOTS: Shot[] = [
  { behind: 169.6, turn: 20, range: 5, tan: 0.13, gain: 1.6, haze: 0.04, grey: 0.6, pool: 0, rim: [0.25, 0.15], lit: 55, steps: [[1, 2.8], [2.4, 2]] },
  { behind: 0, turn: 0, over: 24000, range: 0, tan: 0.17, gain: 2, haze: 0.004, grey: 0.8, pool: 1, rim: [0.3, 0.1], lit: 24, steps: [[1, 1.8], [1.6, 0.6], [2.5, 2.6]], text: 'Text 1', on: 2, at: [0.12, -0.34] },
  { behind: 140, turn: 200, range: 7, tan: 0.1, gain: 1.4, haze: 0.03, grey: 0.6, pool: 0.35, rim: [-0.35, 0.1], lit: 8, steps: [[1, 2], [1.8, 2.2]], text: 'Text 2', on: 1, at: [0.4, -0.5] },
  { behind: 0, turn: 0, over: 9000, range: 0, tan: 0.2, gain: 2, haze: 0.004, grey: 0.85, pool: 1, rim: [0, 0], lit: 200, steps: [[1, 0.6], [1.8, 0.6], [3.2, 2.8]], text: 'Text 3', on: 2, at: [0, -0.55] },
  { behind: 122, turn: 80, range: 6, tan: 0.11, gain: 1, haze: 0.025, grey: 0.65, pool: 0.5, rim: [-0.6, 0.4], lit: 145, steps: [[1, 1.8], [1.7, 2.4]], text: 'Text 4', on: 1, at: [-0.35, -0.35] },
  { behind: 130, turn: 60, range: 26, tan: 0.24, gain: 1.4, haze: 0.01, grey: 0.6, pool: 0, rim: [0.1, 0.1], lit: 170, steps: [[1, 2.2]] },
  { behind: 168.6, turn: 140, range: 5, tan: 0.2, gain: 1, haze: 0.03, grey: 0.4, pool: 0, rim: [0, 0.2], lit: 100, steps: [[1, 0.6], [1.7, 0.6], [2.8, 2.8]], text: 'Text 5', on: 2, at: [0, -0.45] },
];
// Black before each shot, in seconds. It keeps the cuts under three a second.
const GAP = 0.2;

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// p·a + q·b.
const sum = (a: number[], p: number, b: number[], q: number) => a.map((v, i) => v * p + b[i] * q);
const RAD = Math.PI / 180;

function view(sun: number[], s: Shot, zoom: number, asp: number) {
  const across = unit(cross([0, 1, 0], sun)), top = cross(sun, across);
  let uCam: Vec3, look: number[], mark: number[];
  if (s.over) {
    const storm = [STORM.c[0], 0, STORM.c[1]];
    uCam = sum(storm, 1, unit([0.5 * sun[0], 1, 0.5 * sun[2]]), s.over) as Vec3;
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
  if (!s.over) {
    const edge = Math.asin(1 / s.range);
    mark = sum(look, Math.cos(edge), toward, Math.sin(edge));
  }
  const c = Math.cos(s.lit * RAD), d = Math.sin(s.lit * RAD);
  const right = sum(toward, c, third, -d), up = sum(toward, d, third, c);
  // A narrow stage opens the field. A zoom holds its mark in place.
  const t = s.tan * Math.max(1, 1.1 / asp) / zoom;
  const fwd = unit(sum(sum(mark, 1, right, -s.rim[0] * t * asp), 1, up, -s.rim[1] * t));
  const r = unit(cross(fwd, up)), u = cross(r, fwd);
  return { gain: s.gain, uCam, uFwd: fwd, uRight: r.map(x => x * t * asp), uUp: u.map(x => x * t) };
}

// Canvas text takes the face by name.
const FACE = '400 100px B612';

export function makeBrief(stage: HTMLElement, live: () => boolean) {
  // Screen readers read this copy. On WebGL2 it shows, for no pass draws the text there.
  const root = document.createElement('p');
  root.className = 'gg-brief';
  root.setAttribute('role', 'status');
  stage.append(root);
  let face = false;
  document.fonts.load(FACE).finally(() => { face = true; });

  let shown = false, t = 0, done = false, said = '';
  const say = (text: string) => {
    if (text === said) return;
    said = text;
    root.textContent = text;
    root.classList.toggle('is-plain', !live());
  };
  const shoot = (sun: number[], i: number, k: number, asp: number) => {
    const shot = SHOTS[i], text = shot.text && k >= (shot.on ?? 0) ? shot.text : '';
    say(text);
    const look: BriefLook = { text, haze: shot.haze, grey: shot.grey, pool: shot.pool, rim: shot.rim };
    return { look, gain: shot.gain, eye: view(sun, shot, shot.steps[k][0], asp),
      write: (canvas: HTMLCanvasElement) => write(canvas, text, shot.at ?? [0, 0]) };
  };
  function write(canvas: HTMLCanvasElement, text: string, at: [number, number]) {
    const g = canvas.getContext('2d')!, { width: w, height: h } = canvas, lines = text.split('\n');
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.font = FACE;
    const wide = Math.max(1, ...lines.map(l => g.measureText(l).width)) / 100;
    const px = Math.min(h * 0.066, w * 0.8 / wide);
    g.font = FACE.replace('100px', `${px}px`);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // The block stays inside the frame.
    const half = wide * px / 2 + w * 0.05;
    const x = Math.min(Math.max((0.5 + 0.5 * at[0]) * w, half), Math.max(w / 2, w - half));
    lines.forEach((line, i) => g.fillText(line, x, (0.5 - 0.5 * at[1]) * h + (i - (lines.length - 1) / 2) * px * 1.4));
  }
  return {
    /** ?qa: holds the shot and the step given. */
    hold: null as [number, number] | null,
    playing: () => shown && !done,
    // The sequence starts again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      t = 0;
      done = false;
      say('');
    },
    /** The shot now, 'black' between shots, or null for the live view. */
    frame(dt: number, sun: number[], asp: number) {
      if (!shown || done) return null;
      if (!face) return 'black';
      if (this.hold) return shoot(sun, ...this.hold, asp);
      t += dt;
      let at = 0;
      for (const [i, shot] of SHOTS.entries()) {
        at += GAP;
        if (t < at) { say(''); return 'black'; }
        for (const [k, step] of shot.steps.entries()) {
          at += step[1];
          if (t < at) return shoot(sun, i, k, asp);
        }
      }
      done = true;
      say('');
      return null;
    },
  };
}
export type BriefShot = Exclude<ReturnType<ReturnType<typeof makeBrief>['frame']>, null | 'black'>;
