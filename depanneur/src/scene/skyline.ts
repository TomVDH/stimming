// Montréal from Mile End, as a paper cutout: downtown, Mont Royal and the near roofs.
// Each layer is one flat tone. The sky draws it by direction, so it stands at the horizon.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three/webgpu';

/** What the sheet covers, in degrees: 0 looks down the side street, under 0 is left of it. */
export const SHEET = { left: -62, right: 38, foot: -1, top: 11 };
const W = 4096, PX = W / (SHEET.right - SHEET.left), H = Math.round((SHEET.top - SHEET.foot) * PX);

type Crown = 'flat' | 'step' | 'slope' | 'mast' | 'peak' | 'cross';
/** Middle in degrees, width and height in metres, and the crown. */
type Tower = [at: number, wide: number, high: number, crown: Crown];
// Downtown stands about twice its true size, or a wide lens loses it.
const TALL = .031, WIDE = .024;
const FAR: Tower[] = [
  [-33.5, 38, 96, 'flat'], [-31.6, 44, 128, 'step'], [-29.3, 40, 152, 'flat'], [-27.2, 34, 118, 'flat'], [-25.6, 46, 200, 'step'],
  [-23.1, 38, 142, 'flat'], [-21.4, 36, 168, 'flat'], [-19.2, 42, 132, 'flat'], [-17.3, 34, 182, 'flat'], [-15.2, 44, 138, 'step'],
  [-13.2, 32, 160, 'flat'], [-11.4, 40, 120, 'flat'], [-9.6, 36, 134, 'flat'],
];
const NEAR: Tower[] = [
  [-32.5, 52, 74, 'flat'],
  // The stock exchange tower, then the three slabs of Complexe Desjardins.
  [-30.4, 40, 190, 'flat'], [-28.4, 34, 108, 'flat'], [-27.1, 32, 126, 'flat'],
  // The copper points of the KPMG tower.
  [-24.4, 42, 146, 'peak'],
  // Place Ville Marie, the widest.
  [-21.9, 82, 188, 'cross'],
  // Sun Life, stepped like a cake.
  [-19.4, 78, 112, 'step'],
  // 1000 De La Gauchetière and its sloped copper roof.
  [-17.0, 50, 205, 'slope'],
  // 1250 René-Lévesque and its mast.
  [-14.7, 40, 199, 'mast'],
  [-13.0, 28, 187, 'flat'], [-11.2, 54, 92, 'flat'], [-9.2, 46, 104, 'step'], [-7.3, 40, 72, 'flat'],
];
/** The ridge: degrees across, degrees up. */
const RIDGE: [number, number][] = [[-28, -1], [-23, .5], [-18, 1.6], [-13, 3.4], [-8.5, 5.5], [-4.5, 6.8], [-.5, 7.3], [4, 7], [8, 5.9], [12, 5.7], [17, 5.2], [22, 3.9], [28, 2.5], [38, 1.2]];
const CROSS = -5.4;

const seeded = (n: number) => () => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };

/** Height of the ridge, through its points without a corner. */
export function ridge(at: number): number {
  const i = Math.min(RIDGE.length - 2, Math.max(0, RIDGE.findIndex(p => p[0] > at) - 1)), p = (k: number) => RIDGE[Math.min(RIDGE.length - 1, Math.max(0, k))];
  if (at <= RIDGE[0][0]) return RIDGE[0][1];
  const [a, b, c, d] = [p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1]], t = Math.min(1, (at - p(i)[0]) / (p(i + 1)[0] - p(i)[0]));
  return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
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
  const tower = ([at, wide, high, crown]: Tower, tone: number, share: number) => {
    const w = wide * WIDE / 2, h = high * TALL, x0 = at - w, x1 = at + w;
    paper(tone);
    if (crown === 'step') { block(x0, x1, -1, h * .72); block(at - w * .7, at + w * .7, -1, h * .88); block(at - w * .4, at + w * .4, -1, h); }
    else if (crown === 'slope') { block(x0, x1, -1, h * .84); shape([[x0, h * .83], [at - w * .24, h], [at + w * .24, h], [x1, h * .83]]); }
    else if (crown === 'peak') { block(x0, x1, -1, h * .8); for (const s of [-1, 0, 1]) shape([[at + (s - .5) * w * .66, h * .79], [at + s * w * .66, h * (s ? .92 : 1)], [at + (s + .5) * w * .66, h * .79]]); }
    else if (crown === 'cross') { block(x0, x1, -1, h * .955); block(at - w * .42, at + w * .42, -1, h); }
    else block(x0, x1, -1, h);
    if (crown === 'mast') { block(at + w * .2, at + w * .2 + .045, h, h + 1.15); shape([[x0, h], [at, h + .2], [x1, h]]); }
    offices(tone, x0, x1, crown === 'step' ? h * .7 : h * .8, share);
  };
  for (const t of FAR) tower(t, .78, .1);
  for (const t of NEAR) tower(t, .56, .2);

  // Mont Royal, with bare trees along the ridge.
  paper(.4);
  const line: [number, number][] = [];
  for (let x = RIDGE[0][0]; x <= SHEET.right; x += .05) line.push([x, ridge(x) + (.05 + .09 * rnd()) * Math.min(1, Math.max(0, ridge(x)))]);
  shape([[RIDGE[0][0], -1], ...line, [SHEET.right, -1]]);
  block(2.2, 2.25, ridge(2.2) - .1, ridge(2.2) + 1.5);
  // The road up Camillien-Houde: a few lamps in a line.
  for (let k = 0; k < 13; k++) {
    const x = -12.5 + k * .92, y = ridge(x) * (.42 + .02 * k);
    g.fillStyle = 'rgb(102 150 255)';
    g.beginPath(); g.arc(X(x), Y(y), 1.3, 0, 7); g.fill();
  }
  // The cross. It faces the east end.
  const foot = ridge(CROSS);
  g.fillStyle = 'rgb(102 255 255)';
  block(CROSS - .045, CROSS + .045, foot, foot + 1.02);
  block(CROSS - .27, CROSS + .27, foot + .66, foot + .75);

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
