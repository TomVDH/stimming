// Gas giant dive: the Scryer briefing. A flat panel over the view at Orbit.

import { R, STORM, type Vec3 } from './world.js';

// The pod's own display speaks. The fourth mark is this pod.
const MARKS = ['I', 'II', 'III', 'IV'];
const LINES = ['The sentence is descent.', 'Find the substance.', 'Speak until the signal dies.', 'No return is provided.'];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};

const unit = (v: number[]) => { const d = Math.hypot(...v); return v.map(x => x / d); };
const cross = (a: number[], b: number[]) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
// A square view from cam to a point. tan is the half field.
function view(cam: number[], at: number[], tan: number) {
  const fwd = unit(at.map((x, i) => x - cam[i]));
  const right = unit(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  return { uCam: cam as Vec3, uFwd: fwd, uRight: right.map(x => x * tan), uUp: up.map(x => x * tan) };
}
/** The two briefing views: the whole disc with its rings, then the great storm. */
export function briefViews(sun: number[]) {
  const centre = [0, -R, 0];
  const wide = unit([0.8 * sun[0], 0.45, 0.8 * sun[2]]);
  const storm = [STORM.c[0], 0, STORM.c[1]];
  const over = unit([0.5 * sun[0], 1, 0.5 * sun[2]]);
  return [
    view(centre.map((x, i) => x + wide[i] * 5.2 * R), centre, 0.34),
    view(storm.map((x, i) => x + over[i] * 9000), storm, 0.4),
  ];
}
export const BRIEF_PX = 512;

export function makeBrief(stage: HTMLElement) {
  const root = el('aside', 'gg-brief');
  root.setAttribute('aria-label', 'Descent order');
  const marks = el('ol', 'gg-brief-marks');
  MARKS.forEach((mark, i) => marks.append(el('li', i === 3 ? 'is-own' : '', mark)));
  const lines = el('div', 'gg-brief-lines');
  for (const line of LINES) lines.append(el('p', '', line));
  const text = el('div', 'gg-brief-text');
  text.append(el('p', 'gg-brief-order', 'Descent order 4 / 4'), el('h2', 'gg-brief-name', 'Scryer 4'), marks, lines);
  root.append(text);
  // The images stay out of the layout until a camera fills them.
  const shots = el('div', 'gg-brief-shots');
  shots.hidden = true;
  const frames = [0, 1].map(() => {
    const figure = el('figure', '');
    const canvas = el('canvas', '');
    canvas.width = canvas.height = BRIEF_PX;
    const caption = el('figcaption', '');
    figure.append(canvas, caption);
    shots.append(figure);
    return { canvas, caption };
  });
  root.append(shots);
  stage.append(root);
  let shown = false;
  return {
    root,
    paint(slot: number, pixels: Uint8Array, caption: string) {
      const { canvas, caption: line } = frames[slot];
      const image = new ImageData(BRIEF_PX, BRIEF_PX);
      image.data.set(pixels.subarray(0, image.data.length));
      canvas.getContext('2d')?.putImageData(image, 0, 0);
      canvas.setAttribute('aria-label', caption);
      line.textContent = caption;
      shots.hidden = false;
    },
    // The class change costs nothing while the state holds.
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      root.classList.toggle('on', on);
    },
  };
}
