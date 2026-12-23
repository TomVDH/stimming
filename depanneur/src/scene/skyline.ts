// Montréal from Mile End, as a paper cutout: downtown, Mont Royal and the near roofs.
// Towers and ground are real, from depanneur/bake/skyline.mjs. The near roofs are drawn.
// Each layer is one flat tone. The sky draws it by direction, so it stands at the horizon.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three/webgpu';
import { CROSS, MAST, RIDGE, TOWERS } from './skyline-data.ts';

/** What the sheet covers, in degrees: 0 looks down the side street, under 0 is left of it. */
export const SHEET = { left: -52, right: 48, foot: -1, top: 11 };
const W = 4096, PX = W / (SHEET.right - SHEET.left), H = Math.round((SHEET.top - SHEET.foot) * PX);

// True angles are small in a wide lens. The sheet draws the city closer together and taller, and turns it.
const SQUEEZE = .62, TURN = -8, TALL = 1.75, HILL = 1.1;
const put = (at: number) => at * SQUEEZE + TURN;

const seeded = (n: number) => () => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };

/** Height of the ridge on the sheet, in degrees. */
export function ridge(at: number): number {
  const k = Math.min(RIDGE.up.length - 1.001, Math.max(0, ((at - TURN) / SQUEEZE - RIDGE.from) / RIDGE.step)), i = Math.floor(k), t = k - i;
  return HILL * (RIDGE.up[i] * (1 - t) + RIDGE.up[i + 1] * t);
}

/** Red: the paper's tone. Green: lamps. Blue: where paper is. Red and green carry the edge's blend. */
export function drawSkyline(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!, rnd = seeded(251);
  const X = (deg: number) => (deg - SHEET.left) * PX, Y = (deg: number) => (SHEET.top - deg) * PX;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  const paper = (tone: number) => { g.fillStyle = `rgb(${Math.round(tone * 255)} 0 255)`; };
  const block = (x0: number, x1: number, y0: number, y1: number) => g.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1));
  const shape = (points: [number, number][]) => {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
    g.fill();
  };
  /** Lit offices: whole floors in runs, as cleaners leave them. */
  const offices = (tone: number, x0: number, x1: number, y1: number, share: number) => {
    for (let y = y1 - .16; y > .2; y -= .13) {
      let on = false;
      for (let x = x0 + .07; x < x1 - .09; x += .085) {
        if (rnd() < .4) on = rnd() < share;
        if (!on) continue;
        g.fillStyle = `rgb(${Math.round(tone * 255)} ${Math.round(90 + 165 * rnd())} 255)`;
        g.fillRect(Math.round(X(x)), Math.round(Y(y)), 2, 2);
      }
    }
  };
  // A near tower is darker than a far one.
  for (const [left, right, high, low, far] of TOWERS) {
    const mid = put((left + right) / 2), x0 = mid - (right - left) / 2, x1 = mid + (right - left) / 2, top = high * TALL, eaves = low * TALL;
    const tone = Math.min(.8, .5 + .3 * Math.max(0, (far - 1200) / 2000));
    paper(tone);
    block(x0, x1, -1, eaves);
    if (top > eaves) shape([[x0, eaves], [(x0 + x1) / 2, top], [x1, eaves]]);
    offices(tone, x0, x1, eaves, far < 2900 ? .22 : .12);
  }

  // Mont Royal, with bare trees along the ridge.
  paper(.4);
  const line: [number, number][] = [];
  for (let x = SHEET.left; x <= SHEET.right; x += .05) line.push([x, ridge(x) + (.05 + .09 * rnd()) * Math.min(1, Math.max(0, ridge(x)))]);
  shape([[SHEET.left, -1], ...line, [SHEET.right, -1]]);
  const mast = put(MAST.at);
  block(mast - .03, mast + .03, ridge(mast) - .1, MAST.top * HILL);
  // The road up Camillien-Houde: a few lamps in a line.
  for (let k = 0; k < 13; k++) {
    const x = -12.5 + k * .92, y = ridge(x) * (.42 + .02 * k);
    g.fillStyle = 'rgb(102 150 255)';
    g.beginPath(); g.arc(X(x), Y(y), 1.3, 0, 7); g.fill();
  }
  // The cross. Its arms are wide enough to read.
  const cross = put(CROSS.at), foot = ridge(cross), tall = (CROSS.top - CROSS.foot) * HILL;
  g.fillStyle = 'rgb(102 255 255)';
  block(cross - .045, cross + .045, foot, foot + tall);
  block(cross - .27, cross + .27, foot + tall * .66, foot + tall * .66 + .09);

  // Mile End's roofs: walk-ups, a loft with its water tank, one church.
  for (let x = SHEET.left; x < SHEET.right;) {
    const w = .8 + 1.7 * rnd(), h = .75 + .6 * rnd();
    paper(.24);
    block(x, x + w + .02, -1, h);
    if (rnd() < .6) block(x + w * .3, x + w * .3 + .13, h, h + .16 + .16 * rnd());
    if (rnd() < .5) { g.fillStyle = 'rgb(61 170 255)'; g.fillRect(X(x + w * (.2 + .6 * rnd())), Y(h * .55), 3, 5); }
    x += w;
  }
  paper(.24);
  block(-41, -37.6, -1, 2.1);
  block(-39.9, -39.2, 2.3, 2.95); shape([[-39.98, 2.93], [-39.55, 3.2], [-39.12, 2.93]]);
  for (const x of [-39.85, -39.3]) block(x, x + .05, 2, 2.4);
  block(-5.2, -4.5, -1, 2.3); shape([[-5.28, 2.28], [-4.85, 3.9], [-4.42, 2.28]]); block(-4.5, -2.3, -1, 1.45);
  return canvas;
}

export function skylineTexture(): CanvasTexture {
  const t = new CanvasTexture(drawSkyline());
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  return t;
}

/** What the street glow covers, in degrees. The foot is under the horizon: the eye can stand over the roofs. */
export const STREETS = { left: SHEET.left, right: SHEET.right, foot: -15, top: 4 };

/** Red: light that hangs in the mist over the streets. */
export function drawStreets(): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), k = 12, rnd = seeded(83);
  canvas.width = (STREETS.right - STREETS.left) * k; canvas.height = (STREETS.top - STREETS.foot) * k;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.globalCompositeOperation = 'lighter';
  const pool = (x: number, y: number, wide: number, high: number, light: number) => {
    const X = (x - STREETS.left) * k, Y = (STREETS.top - y) * k;
    g.save();
    g.translate(X, Y);
    g.scale(1, high / wide);
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, wide * k);
    // The steps follow a bell curve, so no pool shows an edge.
    for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgb(255 0 0 / ${light * (Math.exp(-4 * (i / 8) ** 2) - Math.exp(-4)) / (1 - Math.exp(-4))})`);
    g.fillStyle = fade;
    g.fillRect(-wide * k, -wide * k, 2 * wide * k, 2 * wide * k);
    g.restore();
  };
  // Far streets close up at the horizon. Near ones stand lower, wider and further apart.
  for (let up = .2, gap = 4.2; up > -11; up -= .7 + gap * .16, gap *= 1.35)
    for (let x = STREETS.left + gap * rnd(); x < STREETS.right; x += gap * (.6 + .9 * rnd())) pool(x, up + .1 * (rnd() - .5) * gap, gap * (.45 + .45 * rnd()), .6 + gap * .2, .12 + .3 * rnd());
  return canvas;
}

export function streetTexture(): CanvasTexture {
  const t = new CanvasTexture(drawStreets());
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  return t;
}
