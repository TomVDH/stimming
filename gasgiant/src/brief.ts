// Gas giant dive: the Scryer briefing. A flat panel over the view at Orbit.

import { R, STORM, type Vec3 } from './world.js';

// A flat panel in the pod. It states facts and leaves the rest unsaid.
const MARKS = ['I', 'II', 'III', 'IV'];
const ROWS: [string, string][] = [
  ['Occupant', 'One'],
  ['Hatch', 'Sealed, outer side'],
  ['Ascent stage', 'Not fitted'],
  ['Objective', 'The substance'],
  ['Signal', 'Until loss'],
];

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
  const head = el('header', 'gg-brief-head');
  head.append(el('span', '', 'Descent 4 of 4'), el('span', 'gg-brief-lamp'));
  const marks = el('ol', 'gg-brief-marks');
  MARKS.forEach((mark, i) => marks.append(el('li', i === 3 ? 'is-own' : '', mark)));
  const rows = el('dl', 'gg-brief-rows');
  for (const [label, value] of ROWS) rows.append(el('dt', '', label), el('dd', '', value));
  root.append(head, el('h2', 'gg-brief-name', 'Scryer IV'), marks, rows);
  // The images stay out of the layout until a camera fills them.
  const shots = el('div', 'gg-brief-shots');
  shots.hidden = true;
  const frames = [0, 1].map(() => {
    const figure = el('figure', '');
    const canvas = el('canvas', '');
    canvas.width = canvas.height = BRIEF_PX;
    const caption = el('figcaption', '');
    const camera = el('span', ''), filter = el('span', '');
    caption.append(camera, filter);
    figure.append(canvas, caption);
    shots.append(figure);
    return { canvas, camera, filter };
  });
  root.append(shots);
  stage.append(root);
  let shown = false;
  return {
    root,
    paint(slot: number, pixels: Uint8Array, cameraName: string, filterName: string) {
      const { canvas, camera, filter } = frames[slot];
      const image = new ImageData(BRIEF_PX, BRIEF_PX);
      image.data.set(pixels.subarray(0, image.data.length));
      canvas.getContext('2d')?.putImageData(image, 0, 0);
      canvas.setAttribute('aria-label', `Plate ${slot + 1}: ${cameraName}, ${filterName}`);
      camera.textContent = `0${slot + 1} ${cameraName}`;
      filter.textContent = filterName;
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
