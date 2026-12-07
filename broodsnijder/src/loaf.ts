// The loaf: a tin loaf built as slices, with crust and crumb made in code.
import * as THREE from 'three';
import { css } from '../../shared/stim.js';

export const SLICES = 15;
// Slice thickness, and the blade pitch.
export const T = 0.04;
export const LOAF_H = 0.235;
// The tin holds the loaf up to this height; the dome rises above it.
let TIN = 0.11;
const N = 72;

// The cross-section: flat base, straight tin sides, a dome that spills over.
function profile() {
  const s = new THREE.Shape();
  const w = 0.118, d = 0.135, y1 = 0.125, h = LOAF_H;
  s.moveTo(-w + 0.02, 0);
  s.lineTo(w - 0.02, 0);
  s.quadraticCurveTo(w, 0, w, 0.02);
  s.lineTo(w, y1 - 0.01);
  s.bezierCurveTo(d + 0.012, y1 + 0.005, d + 0.004, h - 0.035, 0.07, h - 0.006);
  s.bezierCurveTo(0.03, h + 0.004, -0.03, h + 0.004, -0.07, h - 0.006);
  s.bezierCurveTo(-d - 0.004, h - 0.035, -d - 0.012, y1 + 0.005, -w, y1 - 0.01);
  s.lineTo(-w, 0.02);
  s.quadraticCurveTo(-w, 0, -w + 0.02, 0);
  return s;
}
// The baguette section: round, with a flat base where it sat on the stone.
function roundProfile() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 96; i++) {
    const th = -Math.PI / 2 + (i / 96) * Math.PI * 2;
    pts.push(new THREE.Vector2(0.054 * Math.cos(th), Math.max(0, 0.04 + 0.048 * Math.sin(th))));
  }
  return new THREE.Shape(pts);
}
// The form in use: the builders below read it. makeLoaf sets it first.
// RING: the same count of points for every ring, evenly spaced along the outline.
let RING: THREE.Vector2[] = [], INFO: { nz: number; ny: number; v: number }[] = [], FACE: number[][] = [], SPAN = 0.3, HALF = 0.12, HEEL = 0.034;
function setForm(form: string) {
  const round = form === 'round';
  RING = (round ? roundProfile() : profile()).getSpacedPoints(N).slice(0, N);
  TIN = round ? 0.03 : 0.11;
  // SPAN: the square frame the cut face fills. HALF: the half width the heel shrinks against.
  SPAN = round ? 0.125 : 0.3; HALF = round ? 0.054 : 0.12; HEEL = round ? 0.03 : 0.034;
  // The points are evenly spaced, so the index measures the way round the outline.
  const ridge = RING.reduce((best, p, i) => (p.y - Math.abs(p.x) * 0.01 > RING[best].y - Math.abs(RING[best].x) * 0.01 ? i : best), 0);
  INFO = RING.map((p, i) => {
    const a = RING[(i + N - 1) % N], b = RING[(i + 1) % N];
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    // v is 0.5 on the ridge; the seam lies under the loaf.
    let d = (i - ridge) / N;
    if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
    // The outline runs anticlockwise, so the outward normal is the tangent turned right.
    return { nz: t.y, ny: -t.x, v: 0.5 + d };
  });
  FACE = THREE.ShapeUtils.triangulateShape(RING, []);
}

// Seeded random keeps each loaf the same on every load.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texture(c: HTMLCanvasElement, colour: boolean) {
  const tex = new THREE.CanvasTexture(c);
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- looks ---------- */
type Lch = [number, number, number];
interface LookSpec {
  stops: [number, Lch][]; split: Lch[]; patch: Lch[]; pore: Lch; blister: Lch;
  flour: number; flourA: number; flourSpread: number;
  crumb: Lch; core: Lch; edge: Lch; hole: Lch; holeRim: Lch; rim: Lch[]; skin: Lch;
  holes: number; holeK: number; seeds: number; dome: [number, number]; bump: number; form: string;
  glow?: number; seam?: number; cracks?: number; plain?: boolean; ice?: boolean; gloss?: number[];
  shine?: boolean; knot?: boolean; face?: boolean; aura?: number; stamp?: boolean;
  metal?: [number, number]; plates?: boolean; key?: boolean; fuzz?: boolean; shrooms?: boolean;
  pores?: boolean; poles?: boolean; fruit?: boolean; icing?: boolean; rainbow?: boolean;
  taper?: boolean; scores?: number;
}
// One look per bread type: the palette, the hole count, the dome height.
const LOOKS = {
  tin: {
    stops: [[0, [0.73, 0.12, 76]], [0.2, [0.7, 0.125, 72]], [0.26, [0.6, 0.13, 60]], [0.3, [0.5, 0.125, 52]], [0.4, [0.56, 0.135, 58]], [0.5, [0.6, 0.135, 62]]],
    split: [[0.4, 0.105, 46], [0.66, 0.13, 68], [0.76, 0.11, 78]],
    patch: [[0.36, 0.1, 45], [0.78, 0.13, 78]], pore: [0.66, 0.12, 70], blister: [0.72, 0.13, 70],
    flour: 5200, flourA: 1, flourSpread: 0.22,
    crumb: [0.925, 0.042, 88], core: [0.95, 0.035, 90], edge: [0.86, 0.06, 80], hole: [0.62, 0.085, 66], holeRim: [0.8, 0.07, 76],
    rim: [[0.84, 0.08, 78], [0.72, 0.11, 68], [0.5, 0.125, 55]], skin: [0.56, 0.115, 60],
    holes: 1100, holeK: 1, seeds: 0, dome: [0.93, 0.08], bump: 2.2, form: 'tin',
  },
  // Stone rye: a near-black crust under thick flour, a dense grey crumb with seeds.
  rye: {
    stops: [[0, [0.36, 0.07, 55]], [0.2, [0.33, 0.07, 52]], [0.26, [0.26, 0.06, 45]], [0.3, [0.21, 0.05, 40]], [0.4, [0.26, 0.06, 48]], [0.5, [0.29, 0.06, 50]]],
    split: [[0.13, 0.03, 40], [0.4, 0.07, 55], [0.48, 0.07, 60]],
    patch: [[0.14, 0.04, 40], [0.42, 0.08, 60]], pore: [0.26, 0.05, 45], blister: [0.36, 0.07, 55],
    flour: 9000, flourA: 1.3, flourSpread: 0.42,
    crumb: [0.5, 0.055, 62], core: [0.55, 0.05, 66], edge: [0.42, 0.06, 55], hole: [0.3, 0.05, 50], holeRim: [0.42, 0.055, 58],
    rim: [[0.44, 0.06, 58], [0.34, 0.06, 50], [0.18, 0.045, 40]], skin: [0.2, 0.05, 42],
    holes: 520, holeK: 0.6, seeds: 240, dome: [0.8, 0.05], bump: 3.4, form: 'tin',
  },
  // Lava loaf: a basalt crust split by glowing cracks, a molten crumb.
  lava: {
    stops: [[0, [0.2, 0.02, 40]], [0.2, [0.18, 0.02, 35]], [0.3, [0.14, 0.015, 30]], [0.4, [0.17, 0.02, 35]], [0.5, [0.19, 0.025, 38]]],
    split: [[0.08, 0.02, 30], [0.45, 0.19, 42], [0.78, 0.17, 72]],
    patch: [[0.08, 0.01, 30], [0.28, 0.03, 45]], pore: [0.12, 0.01, 30], blister: [0.26, 0.03, 40],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.3, 0.13, 34], core: [0.5, 0.18, 55], edge: [0.18, 0.08, 28], hole: [0.6, 0.19, 62], holeRim: [0.42, 0.17, 45],
    rim: [[0.2, 0.07, 30], [0.13, 0.03, 30], [0.09, 0.015, 30]], skin: [0.11, 0.015, 30],
    holes: 700, holeK: 1, seeds: 0, dome: [0.9, 0.1], bump: 4, form: 'tin', glow: 1.7, seam: 0xff7a22, cracks: 46,
  },
  // Ice loaf: a block of clear blue ice under frost, white bubbles in its core, a fish frozen in its side.
  ice: {
    stops: [[0, [0.93, 0.03, 230]], [0.2, [0.9, 0.045, 232]], [0.3, [0.84, 0.065, 235]], [0.4, [0.8, 0.075, 238]], [0.5, [0.86, 0.055, 234]]],
    split: [[0.7, 0.07, 240], [0.9, 0.04, 232], [0.96, 0.02, 230]],
    patch: [[0.72, 0.09, 242], [0.97, 0.015, 230]], pore: [0.95, 0.02, 230], blister: [0.98, 0.01, 230],
    flour: 9000, flourA: 1.2, flourSpread: 0.36,
    crumb: [0.86, 0.065, 234], core: [0.93, 0.035, 232], edge: [0.76, 0.085, 240], hole: [0.98, 0.008, 230], holeRim: [0.92, 0.035, 232],
    rim: [[0.9, 0.04, 232], [0.82, 0.07, 236], [0.72, 0.09, 242]], skin: [0.8, 0.075, 238],
    holes: 420, holeK: 0.5, seeds: 0, dome: [0.96, 0.03], bump: 0.8, form: 'tin', plain: true, ice: true, gloss: [0.16, 0.9], seam: 0xbfe6ff,
  },
  // Balloon loaf: yellow latex blown up in the shape of a loaf, shiny, with a knot at one end.
  balloon: {
    stops: [[0, [0.86, 0.17, 95]], [0.2, [0.84, 0.18, 93]], [0.3, [0.8, 0.18, 90]], [0.4, [0.83, 0.18, 92]], [0.5, [0.9, 0.15, 97]]],
    split: [[0.7, 0.17, 85], [0.86, 0.17, 95], [0.92, 0.12, 98]],
    patch: [[0.78, 0.18, 88], [0.9, 0.15, 97]], pore: [0.86, 0.17, 95], blister: [0.92, 0.12, 98],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.7, 0.17, 86], core: [0.64, 0.16, 82], edge: [0.78, 0.18, 90], hole: [0.6, 0.15, 80], holeRim: [0.68, 0.16, 84],
    rim: [[0.84, 0.18, 93], [0.8, 0.18, 90], [0.74, 0.17, 87]], skin: [0.8, 0.18, 90],
    holes: 0, holeK: 0.4, seeds: 0, dome: [1.04, 0.05], bump: 0, form: 'tin', plain: true, shine: true, knot: true, gloss: [0.1, 0.97], seam: 0xfff0a0,
  },
  // Ghost loaf: pale, half there, with a faint light of its own and a face in its side.
  ghost: {
    stops: [[0, [0.97, 0.012, 240]], [0.2, [0.95, 0.02, 242]], [0.3, [0.9, 0.035, 245]], [0.4, [0.93, 0.025, 243]], [0.5, [0.98, 0.01, 240]]],
    split: [[0.8, 0.04, 250], [0.94, 0.02, 242], [0.98, 0.01, 240]],
    patch: [[0.84, 0.04, 250], [0.99, 0.005, 240]], pore: [0.97, 0.012, 240], blister: [0.99, 0.005, 240],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.95, 0.02, 242], core: [0.98, 0.01, 240], edge: [0.88, 0.04, 248], hole: [0.84, 0.045, 250], holeRim: [0.92, 0.03, 244],
    rim: [[0.96, 0.015, 240], [0.92, 0.03, 244], [0.86, 0.045, 250]], skin: [0.9, 0.035, 245],
    holes: 90, holeK: 0.5, seeds: 0, dome: [1.0, 0.04], bump: 0, form: 'tin', plain: true, face: true, gloss: [0.55, 0.5, 0], aura: 0.35, seam: 0xdfe8ff,
  },
  // Gold bar loaf: a cast ingot in the shape of a loaf, polished, with a stamp along its top.
  gold: {
    stops: [[0, [0.84, 0.15, 92]], [0.2, [0.8, 0.155, 88]], [0.3, [0.72, 0.15, 82]], [0.4, [0.78, 0.155, 86]], [0.5, [0.88, 0.14, 95]]],
    split: [[0.6, 0.14, 75], [0.8, 0.155, 88], [0.9, 0.12, 96]],
    patch: [[0.66, 0.15, 78], [0.9, 0.12, 96]], pore: [0.8, 0.155, 88], blister: [0.92, 0.1, 98],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.82, 0.15, 90], core: [0.88, 0.13, 95], edge: [0.72, 0.15, 82], hole: [0.6, 0.14, 75], holeRim: [0.76, 0.15, 84],
    rim: [[0.86, 0.14, 94], [0.78, 0.155, 86], [0.68, 0.15, 80]], skin: [0.72, 0.15, 82],
    holes: 0, holeK: 0.4, seeds: 0, dome: [0.84, 0.01], bump: 1.4, form: 'tin', plain: true, stamp: true, metal: [1, 0.3], seam: 0xfff2b0,
  },
  // Clockwork loaf: riveted brass plates in the shape of a loaf, with a wind-up key in one end.
  clock: {
    stops: [[0, [0.7, 0.11, 86]], [0.2, [0.66, 0.115, 84]], [0.3, [0.58, 0.11, 80]], [0.4, [0.63, 0.115, 83]], [0.5, [0.72, 0.105, 88]]],
    split: [[0.4, 0.09, 70], [0.62, 0.11, 82], [0.72, 0.1, 88]],
    patch: [[0.48, 0.1, 74], [0.76, 0.1, 90]], pore: [0.62, 0.11, 82], blister: [0.78, 0.09, 92],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.42, 0.08, 78], core: [0.5, 0.09, 82], edge: [0.32, 0.07, 72], hole: [0.16, 0.03, 70], holeRim: [0.62, 0.11, 84],
    rim: [[0.68, 0.11, 86], [0.58, 0.11, 80], [0.44, 0.09, 74]], skin: [0.58, 0.11, 80],
    holes: 150, holeK: 1.6, seeds: 0, dome: [0.92, 0.04], bump: 2.2, form: 'tin', plain: true, plates: true, key: true, metal: [1, 0.36], seam: 0xffe2a0,
  },
  // Moss loaf: a loaf left in the woods. Deep green moss all over, dark soil inside, mushrooms on top.
  moss: {
    stops: [[0, [0.5, 0.13, 135]], [0.2, [0.46, 0.13, 138]], [0.3, [0.38, 0.11, 142]], [0.4, [0.44, 0.13, 136]], [0.5, [0.55, 0.14, 128]]],
    split: [[0.28, 0.08, 145], [0.5, 0.13, 135], [0.62, 0.14, 125]],
    patch: [[0.3, 0.09, 148], [0.64, 0.15, 122]], pore: [0.6, 0.15, 124], blister: [0.66, 0.15, 118],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.3, 0.05, 60], core: [0.34, 0.055, 64], edge: [0.36, 0.1, 135], hole: [0.16, 0.03, 55], holeRim: [0.26, 0.045, 58],
    rim: [[0.48, 0.13, 135], [0.4, 0.12, 140], [0.3, 0.08, 120]], skin: [0.4, 0.12, 140],
    holes: 700, holeK: 0.8, seeds: 260, dome: [0.96, 0.07], bump: 5, form: 'tin', plain: true, fuzz: true, shrooms: true, seam: 0xd8ff9a,
  },
  // Sponge loaf: a kitchen sponge in the shape of a loaf. Bright yellow, huge holes, a green scouring pad on top.
  sponge: {
    stops: [[0, [0.9, 0.17, 100]], [0.2, [0.88, 0.175, 98]], [0.3, [0.84, 0.175, 96]], [0.4, [0.87, 0.175, 98]], [0.5, [0.9, 0.17, 100]]],
    split: [[0.7, 0.16, 90], [0.86, 0.17, 98], [0.92, 0.14, 102]],
    patch: [[0.78, 0.17, 92], [0.94, 0.13, 104]], pore: [0.72, 0.16, 90], blister: [0.94, 0.12, 104],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.9, 0.17, 100], core: [0.92, 0.16, 101], edge: [0.84, 0.175, 96], hole: [0.6, 0.15, 86], holeRim: [0.78, 0.17, 93],
    rim: [[0.88, 0.175, 98], [0.84, 0.175, 96], [0.78, 0.17, 92]], skin: [0.84, 0.175, 96],
    holes: 900, holeK: 2.4, seeds: 0, dome: [0.9, 0.0], bump: 3, form: 'tin', plain: true, pores: true, seam: 0xfff6a0,
  },
  // Magnet loaf: a bar magnet in the shape of a loaf. Dark iron, one end red, one end blue.
  magnet: {
    stops: [[0, [0.42, 0.01, 250]], [0.2, [0.4, 0.012, 250]], [0.3, [0.34, 0.012, 250]], [0.4, [0.38, 0.012, 250]], [0.5, [0.46, 0.01, 250]]],
    split: [[0.2, 0.01, 250], [0.4, 0.012, 250], [0.5, 0.01, 250]],
    patch: [[0.26, 0.012, 250], [0.52, 0.01, 250]], pore: [0.44, 0.01, 250], blister: [0.56, 0.008, 250],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.46, 0.01, 250], core: [0.52, 0.008, 250], edge: [0.36, 0.012, 250], hole: [0.24, 0.01, 250], holeRim: [0.42, 0.01, 250],
    rim: [[0.44, 0.01, 250], [0.38, 0.012, 250], [0.3, 0.012, 250]], skin: [0.36, 0.012, 250],
    holes: 40, holeK: 0.4, seeds: 0, dome: [0.88, 0.02], bump: 1, form: 'tin', plain: true, poles: true, metal: [1, 0.42], seam: 0xd0d8ff,
  },
  // Baeksulgi: a Korean steamed rice cake. Pure white, matt and dense, a flat top, a fine dust of rice flour.
  baek: {
    stops: [[0, [0.97, 0.006, 95]], [0.2, [0.96, 0.008, 92]], [0.3, [0.94, 0.01, 90]], [0.4, [0.955, 0.008, 92]], [0.5, [0.97, 0.006, 95]]],
    split: [[0.9, 0.01, 90], [0.95, 0.008, 92], [0.97, 0.006, 95]],
    patch: [[0.92, 0.012, 88], [0.985, 0.004, 95]], pore: [0.93, 0.01, 90], blister: [0.985, 0.004, 95],
    flour: 7000, flourA: 0.7, flourSpread: 0.5,
    crumb: [0.965, 0.006, 95], core: [0.975, 0.005, 95], edge: [0.94, 0.01, 90], hole: [0.88, 0.012, 88], holeRim: [0.95, 0.008, 92],
    rim: [[0.96, 0.008, 92], [0.94, 0.01, 90], [0.92, 0.012, 88]], skin: [0.94, 0.01, 90],
    holes: 500, holeK: 0.22, seeds: 0, dome: [0.8, 0.0], bump: 0.5, form: 'tin', plain: true, seam: 0xffffff,
  },
  // Jelly loaf: a clear red jelly from a mould, smooth and wet, with fruit set inside.
  jelly: {
    stops: [[0, [0.56, 0.21, 22]], [0.2, [0.54, 0.22, 20]], [0.3, [0.5, 0.21, 18]], [0.4, [0.52, 0.22, 20]], [0.5, [0.6, 0.2, 24]]],
    split: [[0.4, 0.18, 15], [0.6, 0.2, 22], [0.7, 0.17, 28]],
    patch: [[0.44, 0.2, 15], [0.66, 0.18, 28]], pore: [0.6, 0.19, 24], blister: [0.72, 0.14, 30],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.55, 0.21, 20], core: [0.62, 0.2, 24], edge: [0.46, 0.2, 16], hole: [0.72, 0.14, 30], holeRim: [0.6, 0.19, 24],
    rim: [[0.58, 0.2, 22], [0.52, 0.21, 19], [0.46, 0.2, 16]], skin: [0.5, 0.21, 18],
    holes: 60, holeK: 0.4, seeds: 0, dome: [0.98, 0.03], bump: 0.3, form: 'tin', plain: true, fruit: true, gloss: [0.06, 0.82], seam: 0xff9aa0,
  },
  // The quiet loaf: too pale, too smooth, no split. Something lives in it.
  eye: {
    stops: [[0, [0.86, 0.06, 80]], [0.2, [0.84, 0.07, 76]], [0.3, [0.8, 0.085, 70]], [0.4, [0.77, 0.095, 66]], [0.5, [0.76, 0.1, 64]]],
    split: [[0.4, 0.105, 46], [0.66, 0.13, 68], [0.76, 0.11, 78]],
    patch: [[0.7, 0.09, 55], [0.88, 0.06, 80]], pore: [0.8, 0.07, 72], blister: [0.82, 0.08, 70],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.93, 0.03, 40], core: [0.95, 0.025, 50], edge: [0.86, 0.06, 28], hole: [0.72, 0.09, 25], holeRim: [0.86, 0.06, 30],
    rim: [[0.86, 0.06, 30], [0.8, 0.08, 40], [0.7, 0.1, 55]], skin: [0.76, 0.1, 64],
    holes: 380, holeK: 0.7, seeds: 0, dome: [1.0, 0.07], bump: 1.2, form: 'tin', plain: true,
  },
  // Party loaf: pink icing with sprinkles on a golden loaf, a rainbow crumb.
  party: {
    stops: [[0, [0.78, 0.11, 80]], [0.2, [0.76, 0.12, 76]], [0.3, [0.72, 0.125, 72]], [0.4, [0.7, 0.13, 70]], [0.5, [0.7, 0.13, 70]]],
    split: [[0.4, 0.105, 46], [0.66, 0.13, 68], [0.76, 0.11, 78]],
    patch: [[0.55, 0.12, 55], [0.84, 0.1, 82]], pore: [0.68, 0.12, 70], blister: [0.76, 0.12, 74],
    flour: 0, flourA: 0, flourSpread: 0.2,
    crumb: [0.95, 0.03, 90], core: [0.97, 0.02, 90], edge: [0.9, 0.04, 85], hole: [0.99, 0.01, 90], holeRim: [0.97, 0.02, 90],
    rim: [[0.86, 0.08, 80], [0.76, 0.11, 72], [0.62, 0.13, 62]], skin: [0.7, 0.13, 70],
    holes: 520, holeK: 0.6, seeds: 0, dome: [0.95, 0.08], bump: 2.4, form: 'tin', plain: true, icing: true, rainbow: true,
  },
  // Baguette: a round tapered stick, five diagonal scores, an open wild crumb.
  baguette: {
    stops: [[0, [0.76, 0.115, 80]], [0.2, [0.72, 0.125, 74]], [0.3, [0.64, 0.135, 66]], [0.4, [0.57, 0.14, 59]], [0.5, [0.55, 0.14, 57]]],
    split: [[0.4, 0.105, 46], [0.66, 0.13, 68], [0.76, 0.11, 78]],
    patch: [[0.38, 0.11, 46], [0.8, 0.12, 80]], pore: [0.66, 0.12, 70], blister: [0.74, 0.13, 72],
    flour: 2600, flourA: 0.9, flourSpread: 0.2,
    crumb: [0.93, 0.045, 90], core: [0.95, 0.035, 92], edge: [0.87, 0.06, 82], hole: [0.6, 0.09, 68], holeRim: [0.8, 0.07, 78],
    rim: [[0.84, 0.08, 78], [0.7, 0.12, 66], [0.48, 0.125, 52]], skin: [0.55, 0.125, 58],
    holes: 420, holeK: 1.5, seeds: 0, dome: [1, 0], bump: 2.6, form: 'round', taper: true, scores: 5,
  },
} satisfies Record<string, LookSpec>;
export type LoafKind = keyof typeof LOOKS;

// The extra material fields of a bread that gives off light.
const glowing = (e: HTMLCanvasElement | null, L: LookSpec) => (e ? { emissiveMap: texture(e, true), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: L.glow } : {});

/* ---------- crumb ---------- */
// The cut face fills a square frame SPAN units wide, the base at v = 0.02.
const faceUV = (z: number, y: number): [number, number] => [z / SPAN + 0.5, y / SPAN + 0.02];
function traceFace(ctx: CanvasRenderingContext2D, n: number) {
  ctx.beginPath();
  RING.forEach((p, i) => { const [u, v] = faceUV(p.x, p.y); if (i) ctx.lineTo(u * n, n - v * n); else ctx.moveTo(u * n, n - v * n); });
  ctx.closePath();
}
// One cut face: cream crumb, uneven air holes, a baked rim. It returns colour and height.
function crumbMaps(seed: number, L: LookSpec) {
  const n = 512, r = rng(seed);
  const c = canvas(n, n), b = canvas(n, n);
  const ctx = c.getContext('2d')!, btx = b.getContext('2d')!;
  // A glowing bread gets a third map: the light it gives off.
  const e = L.glow ? canvas(n, n) : null, etx = e && e.getContext('2d');
  if (etx) { etx.fillStyle = '#000'; etx.fillRect(0, 0, n, n); }
  ctx.fillStyle = css(L.skin); ctx.fillRect(0, 0, n, n);
  btx.fillStyle = '#b0b0b0'; btx.fillRect(0, 0, n, n);
  for (const g of [ctx, btx, etx]) { if (g) { g.save(); traceFace(g, n); g.clip(); } }
  if (etx) {
    // The heart of the loaf is white hot; it cools to red at the crust.
    const heat = etx.createRadialGradient(n / 2, n * 0.6, n * 0.03, n / 2, n * 0.6, n * 0.42);
    heat.addColorStop(0, '#fff3c0'); heat.addColorStop(0.3, '#ffb23a'); heat.addColorStop(0.65, '#e2480e'); heat.addColorStop(1, '#5a0c02');
    etx.fillStyle = heat; etx.fillRect(0, 0, n, n);
  }
  ctx.fillStyle = css(L.crumb); ctx.fillRect(0, 0, n, n);
  if (L.rainbow) {
    // Six layers of coloured sponge, bottom to top, with wavy joins.
    const hues = [305, 255, 200, 145, 95, 50, 20];
    hues.forEach((hue, k) => {
      const y0 = n - (0.02 + (k / 7) * 0.8) * n;
      ctx.fillStyle = css([0.74, 0.2, hue]);
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= n; x += 16) ctx.lineTo(x, y0 + Math.sin(x * 0.03 + k * 1.7) * 5);
      ctx.lineTo(n, 0); ctx.closePath(); ctx.fill();
    });
  }
  // The crumb is denser and darker toward the crust.
  const glow = ctx.createRadialGradient(n / 2, n * 0.58, n * 0.08, n / 2, n * 0.58, n * 0.46);
  glow.addColorStop(0, css(L.core, 0.6)); glow.addColorStop(1, css(L.edge, 0.45));
  // The soft core wash would bleach a coloured crumb.
  if (!L.rainbow) { ctx.fillStyle = glow; ctx.fillRect(0, 0, n, n); }
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = css([L.crumb[0] - 0.085 + r() * 0.1, 0.05, 82], L.rainbow ? 0.05 : 0.16);
    ctx.beginPath(); ctx.ellipse(r() * n, r() * n, 8 + r() * 26, 5 + r() * 14, r() * 3.14, 0, 6.3); ctx.fill();
  }
  // Air holes: most are fine, a few are large; they lean upward, as proofed dough does.
  for (let i = 0; i < L.holes; i++) {
    const q = r(), big = q < 0.035, mid = q < 0.22;
    const a = (big ? 7 + r() * 8 : mid ? 3 + r() * 3.5 : 1.2 + r() * 1.8) * L.holeK;
    const bb = a * (0.5 + r() * 0.45), x = r() * n, y = r() * n, rot = Math.PI / 2 + (r() - 0.5) * 1.5;
    const hole = ctx.createRadialGradient(x, y - bb * 0.2, 0, x, y, a);
    hole.addColorStop(0, css([L.hole[0] - r() * 0.1, L.hole[1], L.hole[2]], 0.9)); hole.addColorStop(1, css(L.holeRim, 0.5));
    ctx.fillStyle = hole;
    ctx.beginPath(); ctx.ellipse(x, y, a, bb, rot, 0, 6.3); ctx.fill();
    btx.fillStyle = `rgba(20, 20, 20, ${big ? 0.95 : mid ? 0.7 : 0.4})`;
    btx.beginPath(); btx.ellipse(x, y, a, bb, rot, 0, 6.3); btx.fill();
    // Each hole is a pocket of brighter melt.
    if (etx) { etx.fillStyle = 'rgba(255, 226, 130, 0.55)'; etx.beginPath(); etx.ellipse(x, y, a, bb, rot, 0, 6.3); etx.fill(); }
  }
  // Seeds: pale ovals pressed into the crumb.
  for (let i = 0; i < L.seeds; i++) {
    const x = r() * n, y = r() * n, rot = r() * 3.14;
    ctx.fillStyle = css([0.74 + r() * 0.1, 0.07, 84]);
    ctx.beginPath(); ctx.ellipse(x, y, 4.5, 2.2, rot, 0, 6.3); ctx.fill();
    btx.fillStyle = '#e0e0e0';
    btx.beginPath(); btx.ellipse(x, y, 4.5, 2.2, rot, 0, 6.3); btx.fill();
  }
  // The rim: a soft baked band, then the dark skin.
  traceFace(ctx, n);
  ctx.lineWidth = 36; ctx.strokeStyle = css(L.rim[0], 0.28); ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = css(L.rim[1], 0.5); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = css(L.rim[2]); ctx.stroke();
  traceFace(btx, n);
  btx.lineWidth = 8; btx.strokeStyle = '#e8e8e8'; btx.stroke();
  ctx.restore(); btx.restore();
  if (etx) {
    // The crust rim is dark rock.
    traceFace(etx, n);
    etx.lineWidth = 12; etx.strokeStyle = '#000'; etx.stroke();
    etx.restore();
  }
  return { map: texture(c, true), bumpMap: texture(b, false), ...glowing(e, L) };
}

/* ---------- crust ---------- */
// The skin unrolled: u along the loaf, v across it; v = 0.5 is the top ridge.
function crustMaps(L: LookSpec) {
  const w = 1024, h = 512, r = rng(77);
  const c = canvas(w, h), b = canvas(w, h);
  const ctx = c.getContext('2d')!, btx = b.getContext('2d')!;
  // Bake tone across the loaf: pale tin sides, a dark shoulder, a deep golden dome.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [t, lch] of L.stops) { g.addColorStop(t, css(lch)); if (t < 0.5) g.addColorStop(1 - t, css(lch)); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#808080'; btx.fillRect(0, 0, w, h);
  // Uneven baking: soft dark and light patches, stretched along the loaf.
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = h * (0.22 + r() * 0.56), a = 10 + r() * 46, bb = 5 + r() * 16, dark = r() < 0.55;
    ctx.fillStyle = dark ? css(L.patch[0], 0.05 + r() * 0.07) : css(L.patch[1], 0.04 + r() * 0.07);
    ctx.beginPath(); ctx.ellipse(x, y, a, bb, (r() - 0.5) * 0.5, 0, 6.3); ctx.fill();
    btx.fillStyle = dark ? 'rgba(60, 60, 60, 0.08)' : 'rgba(210, 210, 210, 0.08)';
    btx.beginPath(); btx.ellipse(x, y, a, bb, 0, 0, 6.3); btx.fill();
  }
  // The tin sides keep a faint sheen of fine pores.
  for (let i = 0; i < 2600; i++) {
    const top = r() < 0.5, y = top ? r() * h * 0.2 : h - r() * h * 0.2;
    ctx.fillStyle = css(L.pore, 0.1 + r() * 0.14);
    ctx.fillRect(r() * w, y, 1 + r() * 2.5, 1 + r() * 1.5);
  }
  // The split: the dome tears along the ridge and shows paler crumb.
  const wave = (x: number) => h * 0.5 + Math.sin(x * 0.009) * 7 + Math.sin(x * 0.031 + 2) * 3;
  for (const [lw, style, bump] of (L.scores || L.plain ? [] : [[24, css(L.split[0], 0.5), '#a8a8a8'], [14, css(L.split[1]), '#4a4a4a'], [6, css(L.split[2], 0.85), '#303030']]) as [number, string, string][]) {
    for (const [gg, st] of [[ctx, style], [btx, bump]] as [CanvasRenderingContext2D, string][]) {
      gg.strokeStyle = st; gg.lineCap = 'round'; gg.lineJoin = 'round';
      gg.beginPath();
      for (let x = 70; x <= w - 70; x += 12) {
        const taper = Math.min(1, (x - 70) / 90, (w - 70 - x) / 90);
        gg.lineWidth = Math.max(1, lw * (0.35 + 0.65 * taper) * (0.8 + 0.4 * Math.sin(x * 0.05)));
        gg.lineTo(x, wave(x));
        gg.stroke(); gg.beginPath(); gg.moveTo(x, wave(x));
      }
    }
  }
  // Scores: diagonal cuts that opened in the oven, each with a dark raised ear.
  for (let k = 0; k < (L.scores || 0); k++) {
    const x = 110 + ((k + 0.5) / L.scores!) * (w - 220), y = h * 0.5;
    for (const [gg, fill, ear] of [[ctx, css([0.84, 0.085, 86]), css([0.36, 0.1, 44])], [btx, '#2c2c2c', '#f0f0f0']] as [CanvasRenderingContext2D, string, string][]) {
      gg.save();
      gg.translate(x, y); gg.rotate(-0.42);
      gg.fillStyle = fill;
      gg.beginPath(); gg.ellipse(0, 0, 84, 15, 0, 0, 6.3); gg.fill();
      gg.strokeStyle = ear; gg.lineWidth = 6; gg.lineCap = 'round';
      gg.beginPath(); gg.ellipse(0, 0, 84, 15, 0, Math.PI * 1.02, Math.PI * 1.98); gg.stroke();
      gg.restore();
    }
  }
  // Cracks: jagged lines where the rock crust split; melt shows in them.
  const e = L.glow ? canvas(w, h) : null, etx = e && e.getContext('2d');
  if (etx) {
    etx.fillStyle = '#000'; etx.fillRect(0, 0, w, h);
    // The ridge split is the widest vent.
    for (const [lw, style] of [[20, '#b8300a'], [10, '#ff8a1e'], [4, '#ffe9a0']] as [number, string][]) {
      etx.strokeStyle = style; etx.lineWidth = lw; etx.lineCap = 'round'; etx.lineJoin = 'round';
      etx.beginPath();
      for (let x = 70; x <= w - 70; x += 12) etx.lineTo(x, wave(x));
      etx.stroke();
    }
  }
  for (let k = 0; k < (L.cracks || 0); k++) {
    let x = r() * w, y = h * (0.14 + r() * 0.72), a = r() * 6.3;
    const pts: [number, number][] = [[x, y]];
    for (let j = 0, steps = 4 + Math.floor(r() * 7); j < steps; j++) {
      a += (r() - 0.5) * 1.5;
      x += Math.cos(a) * (10 + r() * 22); y += Math.sin(a) * (8 + r() * 16);
      pts.push([x, y]);
    }
    const lw = 1.5 + r() * 3.5;
    for (const [gg, style, k2] of [[ctx, 'rgba(0, 0, 0, 0.8)', 1.8], [btx, '#202020', 1.6], [etx!, '#c23a0c', 1.5], [etx!, '#ffb347', 0.6]] as [CanvasRenderingContext2D, string, number][]) {
      gg.strokeStyle = style; gg.lineWidth = lw * k2; gg.lineCap = 'round'; gg.lineJoin = 'round';
      gg.beginPath();
      pts.forEach(([px, py], j) => { if (j) gg.lineTo(px, py); else gg.moveTo(px, py); });
      gg.stroke();
    }
  }
  // Blisters: small raised bubbles on the dome.
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = h * (0.28 + r() * 0.44), a = 1.5 + r() * 3.5;
    ctx.fillStyle = css(L.blister, 0.5); ctx.beginPath(); ctx.arc(x, y, a, 0, 6.3); ctx.fill();
    ctx.fillStyle = css(L.patch[0], 0.35); ctx.beginPath(); ctx.arc(x + a * 0.3, y + a * 0.35, a * 0.8, 0, 6.3); ctx.fill();
    btx.fillStyle = 'rgba(245, 245, 245, 0.8)'; btx.beginPath(); btx.arc(x, y, a, 0, 6.3); btx.fill();
  }
  if (L.fruit) {
    // Fruit hangs in the jelly: orange rounds, green rounds, dark berries.
    for (let i = 0; i < 46; i++) {
      const x = w * (0.05 + r() * 0.9), y = h * (0.08 + r() * 0.84), k = r(), rad = h * (0.012 + r() * 0.016);
      ctx.globalAlpha = 0.8;
      if (k < 0.4) {
        // An orange round: a rind, a pale ring, segments.
        ctx.fillStyle = css([0.74, 0.17, 62]); ctx.beginPath(); ctx.arc(x, y, rad * 1.5, 0, 6.3); ctx.fill();
        ctx.fillStyle = css([0.86, 0.13, 80]); ctx.beginPath(); ctx.arc(x, y, rad * 1.2, 0, 6.3); ctx.fill();
        ctx.strokeStyle = css([0.74, 0.17, 62]); ctx.lineWidth = 1.5;
        for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a * 1.047) * rad * 1.2, y + Math.sin(a * 1.047) * rad * 1.2); ctx.stroke(); }
      } else if (k < 0.7) {
        ctx.fillStyle = css([0.72, 0.17, 135]); ctx.beginPath(); ctx.arc(x, y, rad * 1.3, 0, 6.3); ctx.fill();
        ctx.fillStyle = css([0.9, 0.08, 120]); ctx.beginPath(); ctx.arc(x, y, rad * 0.5, 0, 6.3); ctx.fill();
      } else { ctx.fillStyle = css([0.3, 0.12, 320]); ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // One long wet highlight runs along the top.
    const shine = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.56);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0)'); shine.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)'); shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shine; ctx.fillRect(0, h * 0.44, w, h * 0.12);
  }
  if (L.shine) {
    // Latex: two long highlights along the loaf, and no other mark.
    for (const [y0, a] of [[0.47, 0.5], [0.3, 0.22]]) {
      const shine = ctx.createLinearGradient(0, h * (y0 - 0.035), 0, h * (y0 + 0.035));
      shine.addColorStop(0, 'rgba(255, 255, 255, 0)'); shine.addColorStop(0.5, `rgba(255, 255, 255, ${a})`); shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = shine; ctx.fillRect(w * 0.06, h * (y0 - 0.035), w * 0.88, h * 0.07);
    }
  }
  if (L.face) {
    // A face in each long side: two dark eyes and a long mouth.
    for (const fy of [0.2, 0.8]) {
      const e = h * 0.022, up = fy < 0.5 ? 1 : -1;
      ctx.fillStyle = 'rgba(30, 34, 60, 0.82)';
      for (const dx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(w * 0.5 + dx * w * 0.035, h * fy + up * e * 0.9, e * 0.8, e * 1.25, 0, 0, 6.3); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * fy - up * e * 1.5, e * 0.9, e * 1.5, 0, 0, 6.3); ctx.fill();
    }
  }
  if (L.stamp) {
    // The stamp along the ridge: a sunk frame, a mark and a fineness, as on an ingot.
    const sx = w * 0.3, sw = w * 0.4, sy = h * 0.455, sh = h * 0.09;
    for (const [gg, edge, ink] of [[ctx, css([0.62, 0.14, 76], 0.9), css([0.6, 0.14, 74])], [btx, '#3a3a3a', '#303030']] as [CanvasRenderingContext2D, string, string][]) {
      gg.strokeStyle = edge; gg.lineWidth = 3; gg.strokeRect(sx, sy, sw, sh);
      gg.fillStyle = ink; gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.font = `700 ${Math.round(sh * 0.42)}px Georgia, serif`;
      gg.fillText('FINE BREAD', sx + sw / 2, sy + sh * 0.3);
      gg.font = `700 ${Math.round(sh * 0.36)}px Georgia, serif`;
      gg.fillText('999.9  ·  1 LOAF', sx + sw / 2, sy + sh * 0.72);
    }
  }
  if (L.plates) {
    // Plates: a seam every fifth of the loaf and one along each flank, with a row of rivets beside each seam.
    const seamX = [0.2, 0.4, 0.6, 0.8].map(u => u * w), seamY = [0.27, 0.73].map(v => v * h);
    for (const [gg, line, dot, hi] of [[ctx, css([0.3, 0.07, 70], 0.85), css([0.8, 0.1, 92]), css([0.4, 0.08, 72])], [btx, '#2a2a2a', '#f4f4f4', '#555555']] as [CanvasRenderingContext2D, string, string, string][]) {
      gg.strokeStyle = line; gg.lineWidth = 3;
      for (const x of seamX) { gg.beginPath(); gg.moveTo(x, 0); gg.lineTo(x, h); gg.stroke(); }
      for (const y of seamY) { gg.beginPath(); gg.moveTo(0, y); gg.lineTo(w, y); gg.stroke(); }
      const rivet = (x: number, y: number) => { gg.fillStyle = hi; gg.beginPath(); gg.arc(x + 1, y + 1.5, 4.6, 0, 6.3); gg.fill(); gg.fillStyle = dot; gg.beginPath(); gg.arc(x, y, 4, 0, 6.3); gg.fill(); };
      for (const x of seamX) for (let y = h * 0.04; y < h; y += h * 0.075) for (const d of [-13, 13]) rivet(x + d, y);
      for (const y of seamY) for (let x = w * 0.02; x < w; x += w * 0.036) for (const d of [-12, 12]) rivet(x, y + d);
    }
  }
  if (L.fuzz) {
    // Moss: thousands of short tufts, pale and dark, so the crust looks soft.
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h, len = 3 + r() * 6, a = r() * 6.3, pale = r() < 0.5;
      ctx.strokeStyle = pale ? css(L.patch[1], 0.35 + r() * 0.3) : css(L.patch[0], 0.3 + r() * 0.3);
      ctx.lineWidth = 1 + r();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      btx.fillStyle = pale ? 'rgba(235, 235, 235, 0.5)' : 'rgba(40, 40, 40, 0.4)';
      btx.beginPath(); btx.arc(x, y, 1.5 + r() * 2, 0, 6.3); btx.fill();
    }
  }
  if (L.pores) {
    // Huge open pores all over, each a dark pit with a pale lip.
    for (let i = 0; i < 520; i++) {
      const x = r() * w, y = r() * h, a = 4 + r() * 15, bb = a * (0.6 + r() * 0.4), rot = r() * 3.14;
      ctx.fillStyle = css(L.patch[1], 0.7); ctx.beginPath(); ctx.ellipse(x - 1, y - 1.5, a + 2, bb + 2, rot, 0, 6.3); ctx.fill();
      ctx.fillStyle = css(L.hole, 0.9); ctx.beginPath(); ctx.ellipse(x, y, a, bb, rot, 0, 6.3); ctx.fill();
      btx.fillStyle = 'rgba(20, 20, 20, 0.9)'; btx.beginPath(); btx.ellipse(x, y, a, bb, rot, 0, 6.3); btx.fill();
    }
    // The scouring pad: a rough green band along the top.
    for (const [gg, fill] of [[ctx, css([0.5, 0.14, 150])], [btx, '#9a9a9a']] as [CanvasRenderingContext2D, string][]) { gg.fillStyle = fill; gg.fillRect(0, h * 0.36, w, h * 0.28); }
    for (let i = 0; i < 6000; i++) {
      const x = r() * w, y = h * (0.36 + r() * 0.28), len = 3 + r() * 7, a = r() * 6.3;
      ctx.strokeStyle = r() < 0.5 ? css([0.62, 0.14, 148], 0.6) : css([0.36, 0.11, 152], 0.6);
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      btx.fillStyle = r() < 0.5 ? 'rgba(240, 240, 240, 0.6)' : 'rgba(30, 30, 30, 0.5)'; btx.fillRect(x, y, 2, 2);
    }
  }
  if (L.poles) {
    // The two poles: a red end and a blue end, each with its letter on the ridge and on both flanks.
    for (const [x0, fill, letter] of [[0, css([0.52, 0.2, 27]), 'N'], [0.76, css([0.48, 0.17, 255]), 'S']] as [number, string, string][]) {
      ctx.fillStyle = fill; ctx.fillRect(x0 * w, 0, w * 0.24, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(h * 0.11)}px Georgia, serif`;
      for (const [fy, turn] of [[0.5, 0], [0.2, Math.PI], [0.8, 0]]) {
        ctx.save(); ctx.translate((x0 + 0.12) * w, h * fy); ctx.rotate(turn); ctx.fillText(letter, 0, 0); ctx.restore();
      }
    }
  }
  if (L.ice) {
    // A fish hangs in the ice, seen through each long side.
    for (const fy of [0.2, 0.8]) {
      const fx = w * 0.5, fl = w * 0.13, fh = h * 0.045, dir = fy < 0.5 ? 1 : -1;
      ctx.save();
      ctx.translate(fx, h * fy); ctx.scale(dir, 1);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = css([0.72, 0.17, 50]);
      ctx.beginPath(); ctx.ellipse(0, 0, fl, fh, 0, 0, 6.3); ctx.fill();
      // The tail, a fin and an eye.
      ctx.beginPath(); ctx.moveTo(-fl * 0.85, 0); ctx.lineTo(-fl * 1.5, -fh * 1.2); ctx.lineTo(-fl * 1.5, fh * 1.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = css([0.62, 0.17, 42]);
      ctx.beginPath(); ctx.moveTo(-fl * 0.2, -fh * 0.9); ctx.lineTo(fl * 0.25, -fh * 1.7); ctx.lineTo(fl * 0.35, -fh * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#10141c';
      ctx.beginPath(); ctx.arc(fl * 0.62, -fh * 0.2, fh * 0.22, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    // Long pale cracks run through the block.
    for (let i = 0; i < 26; i++) {
      let x = r() * w, y = h * (0.1 + r() * 0.8);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 1 + r() * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 60; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  if (L.icing) {
    // Icing: a pink coat over the dome that runs down in drips.
    const edge = (x: number) => 0.2 + 0.02 * Math.sin(x * 0.045) + 0.07 * Math.pow(Math.max(0, Math.sin(x * 0.021 + 1)), 6) + 0.05 * Math.pow(Math.max(0, Math.sin(x * 0.034 + 4)), 8);
    for (const [gg, fill] of [[ctx, css([0.82, 0.11, 2])], [btx, '#d8d8d8']] as [CanvasRenderingContext2D, string][]) {
      gg.fillStyle = fill;
      gg.beginPath();
      for (let x = 0; x <= w; x += 6) gg.lineTo(x, h * (0.5 - edge(x)));
      for (let x = w; x >= 0; x -= 6) gg.lineTo(x, h * (0.5 + edge(x + 300)));
      gg.closePath(); gg.fill();
    }
    // A soft shine runs along the ridge.
    const shine = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.58);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0)'); shine.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)'); shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shine; ctx.fillRect(0, h * 0.42, w, h * 0.16);
    // Sprinkles: short bright rods, pressed into the icing.
    for (let i = 0; i < 620; i++) {
      const x = r() * w, y = h * (0.5 + (r() - 0.5) * 0.36), a = r() * 3.14, len = 5 + r() * 4;
      for (const [gg, style] of [[ctx, css([0.72 + r() * 0.2, 0.17, r() * 360])], [btx, '#ffffff']] as [CanvasRenderingContext2D, string][]) {
        gg.strokeStyle = style; gg.lineWidth = 3; gg.lineCap = 'round';
        gg.beginPath(); gg.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len); gg.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); gg.stroke();
      }
    }
  }
  // Flour dust: thick by the ridge, thin on the shoulders.
  for (let i = 0; i < L.flour; i++) {
    const off = (r() + r() + r() - 1.5) * L.flourSpread, y = h * (0.5 + off), a = 0.5 + r() * 1.3;
    ctx.fillStyle = css([0.96, 0.02, 90], Math.min(0.9, (0.06 + r() * 0.2) * L.flourA));
    ctx.beginPath(); ctx.arc(r() * w, y, a, 0, 6.3); ctx.fill();
  }
  return { map: texture(c, true), bumpMap: texture(b, false), ...glowing(e, L) };
}

/* ---------- geometry ---------- */
// Each ring point: its outline normal, and its place across the skin.
const lift = (y: number, hf: number) => (y <= TIN ? y : TIN + (y - TIN) * hf);

// A small builder: it collects triangles for two material groups.
function mesher() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], groups: [number[], number[]] = [[], []];
  const vert = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); return pos.length / 3 - 1; };
  // Each triangle turns to face along its normals.
  const tri = (g: 0 | 1, a: number, b: number, c: number) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * nor[a * 3] + (uz * vx - ux * vz) * nor[a * 3 + 1] + (ux * vy - uy * vx) * nor[a * 3 + 2];
    if (d >= 0) groups[g].push(a, b, c); else groups[g].push(a, c, b);
  };
  const done = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...groups[0], ...groups[1]]);
    geo.addGroup(0, groups[0].length, 0);
    geo.addGroup(groups[0].length, groups[1].length, 1);
    return geo;
  };
  return { vert, tri, done };
}

const LEN = SLICES * T;

/**
 * One slice, centred on x = 0, its base at y = 0.
 * @param {number} x0 The slice centre along the loaf.
 * @param {number} hfA Dome height factor at the -x face.
 * @param {number} hfB Dome height factor at the +x face.
 * @param {number} end -1 or 1 for a heel; 0 for an inner slice.
 * @param {number} kA The section scale at the -x face; under 1 tapers the loaf.
 * @param {number} kB The section scale at the +x face.
 */
function sliceGeo(x0: number, hfA: number, hfB: number, end: number, kA = 1, kB = 1) {
  const m = mesher();
  const u = (x: number) => 0.04 + 0.92 * ((x0 + x) / LEN + 0.5);
  // A ring of skin at x: scaled by k0 for the taper, pulled in by `inset` for the round heel.
  const ring = (x: number, hf: number, inset: number, nx: number, k0: number) => RING.map((p, i) => {
    const k = 1 - inset / HALF, cy = TIN;
    const y = lift(p.y, hf), n = INFO[i], len = Math.hypot(nx, 1);
    return m.vert(x, (cy + (y - cy) * k) * k0, p.x * k * k0, nx / len, n.ny / len, n.nz / len, u(x), n.v);
  });
  const band = (a: number[], b: number[]) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.tri(1, a[i], b[i], b[j]); m.tri(1, a[i], b[j], a[j]); } };
  const face = (x: number, hf: number, dir: number, k0: number) => {
    const ids = RING.map(p => m.vert(x, lift(p.y, hf) * k0, p.x * k0, dir, 0, 0, ...faceUV(p.x, p.y)));
    for (const [a, b, c] of FACE) m.tri(0, ids[a], ids[b], ids[c]);
  };
  const h = T / 2;
  band(ring(-h, hfA, 0, 0, kA), ring(h, hfB, 0, 0, kB));
  for (const dir of [-1, 1]) {
    const hf = dir < 0 ? hfA : hfB, k0 = dir < 0 ? kA : kB;
    if (dir !== end) { face(dir * h, hf, dir, k0); continue; }
    // The heel: the skin rolls over a round edge to a flat end.
    const R = HEEL, STEPS = 6;
    let prev = ring(dir * h, hf, 0, 0, k0);
    for (let s = 1; s <= STEPS; s++) {
      const a = (s / STEPS) * Math.PI / 2;
      const next = ring(dir * (h + R * Math.sin(a)), hf, R * (1 - Math.cos(a)), dir * Math.tan(a * 0.98), k0);
      band(prev, next);
      prev = next;
    }
    const k = (1 - R / HALF) * k0, xe = dir * (h + R);
    // The flat end takes plain dome skin, clear of the split.
    const centre = m.vert(xe, TIN * k0, 0, dir, 0, 0, 0.3, 0.38);
    const cap = RING.map(p => m.vert(xe, TIN * k0 + (lift(p.y, hf) - TIN) * k, p.x * k, dir, 0, 0, 0.3 + p.x, 0.34 + p.y * 0.3));
    for (let i = 0; i < N; i++) m.tri(1, centre, cap[i], cap[(i + 1) % N]);
  }
  return m.done();
}

/**
 * Builds the loaf as a group of slices that sit flush.
 */
export function makeLoaf(kind: LoafKind = 'tin') {
  const L: LookSpec = LOOKS[kind];
  setForm(L.form);
  // Ice and jelly are glossy and a little see-through (gloss: roughness, opacity, clear coat; aura: its own light); bread is matt.
  const wet = L.gloss ? { roughness: L.gloss[0], clearcoat: L.gloss[2] ?? 1, clearcoatRoughness: 0.08, transparent: true, opacity: L.gloss[1], envMapIntensity: 1.5, ...(L.aura ? { emissive: new THREE.Color(0.75, 0.82, 1), emissiveIntensity: L.aura } : {}) } : null;
  // A metal loaf: metalness and roughness.
  const hard = L.metal ? { metalness: L.metal[0], roughness: L.metal[1], envMapIntensity: 1.4 } : null;
  const crust = hard ? new THREE.MeshStandardMaterial({ ...crustMaps(L), bumpScale: L.bump, ...hard }) : wet ? new THREE.MeshPhysicalMaterial({ ...crustMaps(L), bumpScale: L.bump, ...wet }) : new THREE.MeshStandardMaterial({ ...crustMaps(L), bumpScale: L.bump, roughness: 0.74 });
  const crumbs = [11, 29, 53].map(seed => (hard ? new THREE.MeshStandardMaterial({ ...crumbMaps(seed, L), bumpScale: 0.3, ...hard, roughness: 0.22 }) : wet ? new THREE.MeshPhysicalMaterial({ ...crumbMaps(seed, L), bumpScale: 0.6, ...wet }) : new THREE.MeshStandardMaterial({ ...crumbMaps(seed, L), bumpScale: 1.6, roughness: 0.96 })));
  // The dome rises toward the middle of the loaf, a little unevenly.
  const r = rng(5), hf: number[] = [];
  for (let b = 0; b <= SLICES; b++) hf.push(L.dome[0] + L.dome[1] * Math.sin((b / SLICES) * Math.PI) + (r() - 0.5) * 0.012);
  // A tapered loaf narrows over its last three slices.
  const taper = (b: number) => (L.taper ? 0.5 + 0.5 * Math.sin(Math.min(1, Math.min(b, SLICES - b) / 3.2) * Math.PI / 2) : 1);
  const group = new THREE.Group(), slices: THREE.Mesh[] = [];
  for (let i = 0; i < SLICES; i++) {
    const x0 = (i - (SLICES - 1) / 2) * T;
    const end = i === 0 ? -1 : i === SLICES - 1 ? 1 : 0;
    const slice = new THREE.Mesh(sliceGeo(x0, hf[i], hf[i + 1], end, taper(i), taper(i + 1)), [crumbs[i % 3], crust]);
    slice.castShadow = slice.receiveShadow = true;
    slice.userData.x0 = x0;
    slice.position.x = x0;
    group.add(slice);
    slices.push(slice);
  }
  if (L.knot) {
    // The knot: a rolled lip and a short tail on the last slice.
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.006, 8, 16), crust), tail = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 12), crust);
    lip.rotation.y = Math.PI / 2; lip.position.set(T / 2 + 0.036, 0.1, 0);
    tail.rotation.z = Math.PI / 2; tail.position.set(T / 2 + 0.056, 0.1, 0);
    lip.castShadow = tail.castShadow = true;
    slices[SLICES - 1].add(lip, tail);
  }
  // Mushrooms: three stand on the loaf from the start; one more waits on each slice, too small to see.
  const sprouts: THREE.Group[] = [];
  if (L.shrooms) {
    const stemG = new THREE.CylinderGeometry(0.006, 0.008, 0.03, 8), capG = new THREE.SphereGeometry(0.02, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    stemG.translate(0, 0.015, 0);
    capG.scale(1, 0.75, 1); capG.translate(0, 0.026, 0);
    const stemM = new THREE.MeshStandardMaterial({ color: 0xe9e0c8, roughness: 0.8 });
    const caps = [0xb23a2a, 0xc79a5a, 0x8a5aa8, 0xd8c7a0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
    const q = rng(77);
    const shroom = (slice: THREE.Object3D, size: number, z: number, cap: number) => {
      const m = new THREE.Group();
      m.add(new THREE.Mesh(stemG, stemM), new THREE.Mesh(capG, caps[cap]));
      m.children.forEach(o => { o.castShadow = true; });
      // It stands on the top of the slice, where the dome is at z.
      m.position.set(0, LOAF_H * (0.93 - 1.6 * z * z / 0.0182), z);
      m.rotation.set((q() - 0.5) * 0.4, q() * 6, (q() - 0.5) * 0.4);
      m.userData.size = size;
      m.scale.setScalar(size);
      slice.add(m);
      return m;
    };
    shroom(slices[4], 2.2, 0.01, 0); shroom(slices[8], 1.3, -0.04, 1); shroom(slices[11], 1.6, 0.035, 0);
    for (let i = 0; i < SLICES; i++) { const m = shroom(slices[i], 0.7 + q() * 1.1, (q() - 0.5) * 0.14, Math.floor(q() * 4)); m.scale.setScalar(0.001); sprouts.push(m); }
  }
  let key: THREE.Group | null = null;
  if (L.key) {
    // The key: a shaft out of the last slice, and two loops to wind it by.
    key = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.3 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 10), steel);
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.035;
    key.add(shaft);
    for (const sy of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20), steel); loop.position.set(0.07, sy * 0.024, 0); key.add(loop); }
    key.traverse(o => { o.castShadow = true; });
    key.position.set(T / 2, 0.11, 0);
    slices[SLICES - 1].add(key);
  }
  // Seam lights: a thin bright outline at each cut, just proud of the crust.
  const rim = new THREE.ShapeGeometry(new THREE.Shape(RING.map(p => new THREE.Vector2(p.x * 1.04, TIN + (p.y - TIN) * 1.04))));
  rim.rotateY(Math.PI / 2);
  const seams: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let b = 1; b < SLICES; b++) {
    const mat = new THREE.MeshBasicMaterial({ color: L.seam || 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const seam = new THREE.Mesh(rim, mat);
    seam.position.x = (b - SLICES / 2) * T;
    seam.visible = false;
    group.add(seam);
    seams.push(seam);
  }
  // half: the half depth of the loaf, front to back.
  // glow: the materials that give off light, and their rest strength.
  return { group, slices, seams, half: Math.max(...RING.map(p => p.x)), key, sprouts, glow: L.glow ? [crust, ...crumbs] : [], glowBase: L.glow || 0 };
}
export type Loaf = ReturnType<typeof makeLoaf>;
