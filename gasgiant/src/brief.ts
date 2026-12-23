// Gas giant dive: the Scryer briefing. An instrument log and flashed plates at Orbit.
// Every change is a hard cut. Nothing fades, types or unrolls.

import { R, STORM, type Vec3 } from './world.js';

export const BRIEF_PX = 768;

// The log holds readings only. It never states the premise.
type Page = [string, string?][];
type Step = { wait: number; page?: Page; lines?: number; plate?: number };
const PAGES: Record<string, Page> = {
  bus: [['unit', '4'], ['bus a', 'ok'], ['bus b', 'ok'], ['downlink', 'open'], ['uplink', 'not fitted']],
  body: [['range', '83 300 km'], ['radius', '70 000 km'], ['0.1 bar', '110 K'], ['1 bar', '165 K'], ['145 bar', '745 K'], ['below', 'no data']],
  lines: [['619 nm', 'ch4'], ['727 nm', 'ch4'], ['889 nm', 'ch4'], ['1 371 nm', 'unassigned'], [''], ['1 371 nm', 'deepens with pressure'], ['source', 'below 300 km']],
  units: [['1', 'loaded', ], ['2', 'loaded'], ['3', 'loaded'], ['4', 'loaded']],
  mass: [['shell', '2 140 kg'], ['shield', '610 kg'], ['instruments', '38 kg'], ['occupant', '71 kg'], ['ascent stage', '0 kg']],
  cabin: [['hatch', 'closed, ext'], ['hatch, int', 'not fitted'], ['pulse', '118'], ['sedation', 'clearing'], ['air', '11 min']],
  fall: [['to 1 bar', '1 min 02 s'], ['to 300 km', '2 min 51 s'], ['to hull limit', '4 min 19 s'], ['after', 'no entry']],
  end: [['1', 'ready'], ['2', 'ready'], ['3', 'ready'], ['4', 'ready'], [''], ['release', 'held']],
};
// Seconds between two lines of a page.
const LINE_S = 0.28;
const page = (name: string, hold: number): Step[] => [
  ...PAGES[name].map((_, i) => ({ wait: i ? LINE_S : 0, page: PAGES[name], lines: i + 1 })), { wait: hold },
];
// Each plate cuts to the next. No hold is under 0.5 s: at most two cuts a second.
const plates = (...shots: [number, number][]): Step[] => [
  ...shots.flatMap(([plate, hold]) => [{ wait: 0, plate }, { wait: hold }]), { wait: 0, plate: -1 }, { wait: 1.6 },
];
const STEPS: Step[] = [
  { wait: 2.5 },
  ...page('bus', 5),
  ...plates([0, 2.4]),
  ...page('body', 6.5),
  ...plates([1, 0.7], [0, 0.5], [4, 2.6]),
  ...page('lines', 8),
  ...plates([2, 0.6], [3, 0.6], [2, 0.6], [3, 3]),
  ...page('units', 5),
  ...page('mass', 7.5),
  ...plates([5, 1.8]),
  ...page('cabin', 8),
  ...plates([4, 0.6], [1, 0.6], [2, 0.6], [5, 0.6], [3, 3.4]),
  ...page('fall', 7.5),
  ...plates([0, 0.5], [4, 4]),
  ...page('end', 0),
];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const add = (a: number[], b: number[], k: number) => a.map((x, i) => x + b[i] * k);
// A square view from cam to a point. tan is the half field.
function view(cam: number[], at: number[], tan: number) {
  const fwd = unit(add(at, cam, -1));
  const right = unit(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  return { uCam: cam as Vec3, uFwd: fwd, uRight: right.map(x => x * tan), uUp: up.map(x => x * tan) };
}
/** The six plates: disc, limb and rings, storm, storm core, night side, entry point. */
export function briefViews(sun: number[]) {
  const centre = [0, -R, 0], entry = [0, 0, 0];
  const day = unit([0.8 * sun[0], 0.45, 0.8 * sun[2]]);
  const side = unit(cross([0, 1, 0], sun));
  const storm = [STORM.c[0], 0, STORM.c[1]];
  const over = unit([0.5 * sun[0], 1, 0.5 * sun[2]]);
  const night = unit([-0.9 * sun[0], 0.3, -0.9 * sun[2]]);
  return [
    view(add(centre, day, 5.2 * R), centre, 0.34),
    view(add(centre, unit(add(day, side, 0.5)), 3.1 * R), add(centre, side, R), 0.3),
    view(add(storm, over, 9000), storm, 0.4),
    view(add(storm, over, 3400), storm, 0.42),
    view(add(centre, night, 4.4 * R), centre, 0.36),
    view(add(entry, over, 5200), entry, 0.5),
  ];
}
// Range to the target, km. The whole-disc plates keep their edges; the rest fill the stage.
const RANGE = ['364 000', '217 000', '9 000', '3 400', '308 000', '5 200'];
const WHOLE = [true, false, false, false, true, false];

export function makeBrief(stage: HTMLElement, reduced: () => boolean) {
  const root = el('aside', 'gg-brief');
  root.setAttribute('aria-label', 'Unit 4 log');
  const shots = el('div', 'gg-brief-plates');
  const log = el('dl', 'gg-brief-log');
  const frames = RANGE.map((_, i) => {
    const canvas = el('canvas', WHOLE[i] ? 'is-whole' : '');
    canvas.width = canvas.height = BRIEF_PX;
    canvas.setAttribute('aria-hidden', 'true');
    shots.append(canvas);
    return { canvas, filter: '' };
  });
  root.append(shots, log);
  stage.append(root);

  function print(rows: Page) {
    log.replaceChildren(...rows.flatMap(([label, value = '']) => [el('dt', '', label || '\u00a0'), el('dd', '', value)]));
  }
  function plate(slot: number) {
    // WebGL2 has no plates: the log goes dark for that time.
    const on = slot >= 0 && frames[slot].filter !== '';
    shots.classList.toggle('on', on);
    frames.forEach((f, i) => f.canvas.classList.toggle('on', on && i === slot));
    print(on ? [['frame', String(4101 + slot * 37)], ['range', `${RANGE[slot]} km`], ['filter', frames[slot].filter]] : []);
  }

  let shown = false, timer = 0, next = 0;
  // Each step waits, then acts. A hidden page holds the sequence at its step.
  function run() {
    clearTimeout(timer);
    if (!shown || document.hidden || next >= STEPS.length) return;
    const step = STEPS[next];
    timer = window.setTimeout(() => {
      next++;
      if (step.page) print(step.page.slice(0, step.lines));
      else if (step.plate != null) plate(step.plate);
      run();
    }, step.wait * 1000);
  }
  document.addEventListener('visibilitychange', run);
  return {
    paint(slot: number, pixels: Uint8Array, filter: string) {
      const image = new ImageData(BRIEF_PX, BRIEF_PX);
      image.data.set(pixels.subarray(0, image.data.length));
      frames[slot].canvas.getContext('2d')?.putImageData(image, 0, 0);
      frames[slot].filter = filter.toLowerCase();
    },
    // The sequence starts again each time the view returns to Orbit.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      root.classList.toggle('on', on);
      plate(-1);
      // Reduced motion shows the last page alone.
      next = reduced() ? STEPS.length : 0;
      if (on && reduced()) print(PAGES.end);
      run();
    },
  };
}
