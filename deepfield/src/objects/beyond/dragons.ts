// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 4, here be dragons: the edge of the universe is the edge of an old sea chart.
// The hall of mirrors is the known world, drawn in ink and wash.
// Our ball is the gilt roundel at its heart; the rhumb lines run out from it.
// Past the drawn coast the sea runs to the margin, and sea serpents swim there.
// The chart lies on a ship's chart table; a lantern swings over it in the roll.
import { Fn, Loop, float, int, vec2, vec3, vec4, uniform, uniformArray, uv, attribute, texture, texture3D, positionLocal, positionWorld, normalLocal, normalWorld, max, min, clamp, sqrt, cos, sin, dot, exp, abs, fract, floor, atan, length, normalize, mix, step, pow, fwidth, reflect, faceDirection } from 'three/tsl';
import {
  AdditiveBlending, BufferAttribute, CanvasTexture, DoubleSide, Group, Matrix3, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry,
  SRGBColorSpace, Sprite, SpriteNodeMaterial, Vector2, Vector3, Vector4,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { FOAM } from '../edge.ts';
import { Builder, sstep, ss } from './kit.ts';

// Our ball's radius once it has swelled, in hall radii.
const RB = 0.35;
// The chart lies tilted: its top edge is further from the eye.
const TILT = 24 * Math.PI / 180;
// Units are ball radii; our ball's centre is the origin, on the chart.
// CW, CH: the skin's half width and half height. NECK: the neck past the left edge.
const CW = 14.5, CH = 9.6, NECK = 2.6;
// KNOWN: the drawn coast. NET: the circle of the sixteen rose points.
const KNOWN = 5.5, NET = 8.6;
// The hall as mirror.ts lays it out: the step and the turn per step.
const SPACE = 3, TWIST = Math.PI / 5;
// The top right corner curls up past this line, round this radius.
const FOLD = 21.0, ROLL = 1.1;
// The lantern hangs from its pivot; the flame is DROP below it.
const PIVOT = new Vector3(-10.5, 6.5, 20.5), DROP = 12;
// The ship's roll, in seconds.
const ROLLT = 5.5;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const Z = V(0, 0, 1);

// The rhumb network: the centre and sixteen points on a circle.
const NODE = (k: number) => [NET * Math.cos(k * Math.PI / 8), NET * Math.sin(k * Math.PI / 8)];
const NODES = [[0, 0], ...Array.from({ length: 16 }, (_, k) => NODE(k))];
// The painted pieces: centre, half size, and their cell on the atlas in pixels.
const PCS = [
  { c: NODE(7), h: [2.1, 2.1], a: [0, 0, 1024, 1024] },
  { c: [-9.0, -6.9], h: [3.4, 1.275], a: [1024, 0, 1024, 384] },
  { c: [9.2, 6.6], h: [3.4, 1.275], a: [1024, 384, 1024, 384] },
  { c: [-9.6, -3.6], h: [3.0, 0.75], a: [1024, 768, 1024, 256] },
];
// A serpent's waterline, as a share of its cell from the foot.
const WL = 0.26;

// The props on the chart and beside it.
const HG = [3.6, -8.2], DA = [7.4, -6.4], DB = [7.9, -8.9];
const WTS = [[-12.8, 7.8], [12.7, -7.8]];
const IW = [-16.6, -10.8];
const Q0 = V(IW[0] + 0.12, IW[1] + 0.14, 1.0), QT = V(-13.6, -8.3, 4.4);
// Shadow casters as capsules: two ends and a radius.
const QD = QT.clone().sub(Q0);
const CAPS: [Vector3, Vector3, number][] = [
  [V(HG[0], HG[1], 0.14), V(DA[0], DA[1], 0.05), 0.1],
  [V(HG[0], HG[1], 0.14), V(DB[0], DB[1], 0.05), 0.1],
  [V(HG[0], HG[1], -0.05), V(HG[0], HG[1], 0.0), 0.27],
  ...WTS.map(([x, y]) => [V(x, y, -0.1), V(x, y, 0), 0.66] as [Vector3, Vector3, number]),
  [V(IW[0], IW[1], 0), V(IW[0], IW[1], 0.3), 0.72],
  [Q0, QT, 0.05],
  [Q0.clone().addScaledVector(QD, 0.45), Q0.clone().addScaledVector(QD, 0.92), 0.24],
  [V(12.6, 9.0, 0.8), V(14.0, 7.6, 0.8), 0.45],
];

// The prop kinds. ALB: albedo and gloss strength. SPC: gloss tint and sharpness.
const K = { BRASS: 0, STEEL: 1, LEAD: 2, LEATHER: 3, PEWTER: 4, INK: 5, SHAFT: 6, VANE: 7, GLASS: 8, IRON: 9 };
const ALB = [[0.13, 0.085, 0.03, 1], [0.06, 0.06, 0.065, 0.8], [0.09, 0.09, 0.095, 0.25], [0.07, 0.035, 0.018, 0.12], [0.1, 0.1, 0.1, 0.45],
  [0.004, 0.003, 0.002, 0.9], [0.5, 0.45, 0.36, 0.3], [0.78, 0.76, 0.7, 0.05], [0, 0, 0, 0.5], [0.03, 0.025, 0.02, 0.3]];
const SPC = [[1.0, 0.74, 0.38, 40], [0.9, 0.92, 1.0, 60], [0.8, 0.82, 0.85, 12], [1.0, 0.9, 0.8, 8], [0.9, 0.9, 0.92, 18],
  [1, 1, 1, 120], [1, 1, 1, 30], [1, 1, 1, 6], [1, 1, 1, 60], [0.9, 0.85, 0.8, 16]];

const sq = (x) => x.mul(x);
const hash = (v) => fract(sin(dot(v, vec2(12.9898, 78.233))).mul(43758.5453));
const sign1 = (x) => step(0, x).mul(2).sub(1);
// The lantern's flame, the moon, and the dark cabin.
const LCOL = vec3(1.0, 0.72, 0.44), LI = 150, MCOL = vec3(0.19, 0.26, 0.4), AMB = vec3(0.016, 0.011, 0.008);
const MOON = new Vector3(0.55, -0.32, 0.77).normalize();
const VEL = vec3(0.82, 0.75, 0.6), BACK = vec3(0.86, 0.8, 0.67), GOLD = vec3(1.0, 0.72, 0.32);
// Pigments as the light they let through: iron-gall ink, red lead, verdigris, indigo.
const INKC = vec3(0.1, 0.07, 0.045), INKF = vec3(0.3, 0.22, 0.15), REDT = vec3(0.86, 0.3, 0.18), GRNT = vec3(0.42, 0.66, 0.46), IND = vec3(0.22, 0.27, 0.56);
const GRAPH = vec3(0.6, 0.6, 0.63), OCHW = vec3(1.0, 0.7, 0.36), SEAT = vec3(0.8, 0.91, 0.88);

// Canvas pigments, as they look on white.
const INK = '#2a1c11', RED = '#e0644a', RED2 = '#b8381f', GRN = '#a6d0a8', GRN2 = '#5f9a6c', BLU = '#b2c4ec', BLU2 = '#6079bb';
const OCH = '#f4d58f', OCH2 = '#e2b260', PAPER = '#fbf5e8', BODY = '#9cc49a', BODYL = '#cde3c3', FIN = '#ea8a70', SEA = '#a9cfd6';
const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';

type Pt = [number, number];
// A path's frame at each point: the point, its tangent, and a normal.
// ds picks the normal's side.
function frames(pts: Pt[], ds: number) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    return { x: p[0], y: p[1], tx, ty, nx: ty * ds, ny: -tx * ds };
  });
}

// One stretch of serpent: a fin on the back, an outlined body, a belly, scales.
// ds: the side of the back. toHead: +1 if the head lies ahead along the path.
function bodyPiece(g: CanvasRenderingContext2D, pts: Pt[], w0: number, w1: number, ds: number, toHead: number) {
  const F = frames(pts, ds), n = F.length;
  const W = (i: number) => w0 + (w1 - w0) * i / (n - 1);
  const line = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  // The fin: a red web on spines, swept back toward the tail.
  const sp: { bx: number; by: number; tx: number; ty: number }[] = [];
  for (let i = 2; i < n - 2; i += 3) {
    const f = F[i], w = W(i), h = w * (0.6 + 0.25 * Math.sin(i * 1.7)), bk = -toHead;
    sp.push({ bx: f.x + f.nx * w * 0.3, by: f.y + f.ny * w * 0.3, tx: f.x + f.nx * (w * 0.5 + h) + f.tx * h * 0.45 * bk, ty: f.y + f.ny * (w * 0.5 + h) + f.ty * h * 0.45 * bk });
  }
  if (sp.length > 1) {
    g.beginPath();
    g.moveTo(sp[0].bx, sp[0].by);
    for (const s of sp) g.lineTo(s.bx, s.by);
    g.lineTo(sp[sp.length - 1].tx, sp[sp.length - 1].ty);
    for (let j = sp.length - 2; j >= 0; j--) {
      const a = sp[j + 1], b = sp[j];
      const mx = (a.tx + b.tx) / 2, my = (a.ty + b.ty) / 2, cx = (a.bx + b.bx) / 2, cy = (a.by + b.by) / 2;
      g.quadraticCurveTo(mx + (cx - mx) * 0.55, my + (cy - my) * 0.55, b.tx, b.ty);
    }
    g.closePath();
    g.fillStyle = FIN; g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
    g.lineWidth = 2.6;
    for (const s of sp) line(s.bx, s.by, s.tx, s.ty);
  }
  // The body: an ink outline, then the green.
  for (const [col, ex] of [[INK, 7], [BODY, 0]] as [string, number][]) {
    g.strokeStyle = col;
    for (let i = 0; i < n - 1; i++) { g.lineWidth = W(i) + ex; line(F[i].x, F[i].y, F[i + 1].x, F[i + 1].y); }
  }
  // A pale streak along the upper flank, and the ochre belly.
  const band = (off: number, wid: number, col: string) => {
    g.strokeStyle = col;
    for (let i = 0; i < n - 1; i++) {
      const a = F[i], b = F[i + 1], wa = W(i), wb = W(i + 1);
      g.lineWidth = wa * wid;
      line(a.x + a.nx * wa * off, a.y + a.ny * wa * off, b.x + b.nx * wb * off, b.y + b.ny * wb * off);
    }
  };
  band(0.17, 0.13, BODYL);
  band(-0.28, 0.26, OCH);
  // The belly plates.
  g.strokeStyle = INK; g.globalAlpha = 0.5; g.lineWidth = 1.4;
  for (let i = 0; i < n; i++) { const f = F[i], w = W(i); line(f.x - f.nx * w * 0.15, f.y - f.ny * w * 0.15, f.x - f.nx * w * 0.42, f.y - f.ny * w * 0.42); }
  // Scales: small arcs in staggered rows, bowed toward the head.
  g.globalAlpha = 0.55; g.lineWidth = 1.6;
  for (let i = 1; i < n - 1; i += 2) {
    const f = F[i], w = W(i), a = Math.atan2(f.ty, f.tx), a0 = a + (toHead < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const k of ((i >> 1) % 2 ? [-0.04, 0.16, 0.36] : [0.06, 0.26])) {
      g.beginPath(); g.arc(f.x + f.nx * w * k, f.y + f.ny * w * k, w * 0.09, a0, a0 + Math.PI); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

// The head, facing +x, its origin at the back of the skull.
function serpentHead(g: CanvasRenderingContext2D) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  const fill = (col: string, lw = 4) => { g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); };
  // The spout: two jets from a blowhole on the crown, falling in drops.
  for (const [c1x, c1y, c2x, c2y, ex, ey] of [[2, -104, -46, -116, -74, -60], [30, -108, 82, -114, 100, -58]]) {
    g.beginPath(); g.moveTo(16, -30); g.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
    g.strokeStyle = SEA; g.lineWidth = 11; g.stroke();
    g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    for (let j = 0; j < 4; j++) {
      g.beginPath(); g.arc(ex + (j - 1.5) * 7, ey + 12 + j * 9, 3.2 - j * 0.4, 0, Math.PI * 2);
      g.fillStyle = SEA; g.fill(); g.lineWidth = 1.5; g.stroke();
    }
  }
  // The frill: red spikes fanned behind the skull.
  g.beginPath(); g.moveTo(8, 10);
  for (let j = 0; j < 5; j++) {
    const a = -2.8 + j * 0.3, L = 72 - j * 7, b = a + 0.15;
    g.lineTo(8 + Math.cos(a) * L, -6 + Math.sin(a) * L);
    g.lineTo(8 + Math.cos(b) * L * 0.45, -6 + Math.sin(b) * L * 0.45);
  }
  g.lineTo(30, -24); g.closePath(); fill(FIN, 3);
  // The lower jaw, hung open.
  g.beginPath(); g.moveTo(18, 14); g.quadraticCurveTo(60, 30, 104, 44); g.lineTo(100, 54); g.quadraticCurveTo(52, 50, 12, 30); g.closePath(); fill(BODY);
  // Inside the mouth.
  g.beginPath(); g.moveTo(26, 6); g.lineTo(118, 2); g.lineTo(104, 44); g.quadraticCurveTo(60, 30, 18, 14); g.closePath(); fill(RED2, 2);
  // Teeth, left bare: the upper ones point down, the lower ones up.
  g.lineWidth = 1.6;
  for (let x = 40; x < 112; x += 9) {
    const y = 6 - (x - 26) * 4 / 92;
    g.beginPath(); g.moveTo(x - 3.5, y); g.lineTo(x + 3.5, y); g.lineTo(x, y + 11); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
  }
  for (let x = 32; x < 98; x += 10) {
    const y = 14 + (x - 18) * 30 / 86;
    g.beginPath(); g.moveTo(x - 3.5, y); g.lineTo(x + 3.5, y); g.lineTo(x, y - 9); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
  }
  // The tongue: a long fork curling out of the mouth.
  g.beginPath(); g.moveTo(60, 22); g.bezierCurveTo(100, 30, 128, 8, 150, 26);
  g.moveTo(150, 26); g.lineTo(163, 17); g.moveTo(150, 26); g.lineTo(160, 38);
  g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
  g.strokeStyle = RED2; g.lineWidth = 4.5; g.stroke();
  // The skull and the snout, the tip turned up.
  g.beginPath(); g.moveTo(-14, 16); g.bezierCurveTo(-22, -20, 10, -40, 38, -30); g.quadraticCurveTo(58, -22, 78, -18);
  g.quadraticCurveTo(112, -16, 124, -24); g.quadraticCurveTo(132, -14, 120, 4); g.lineTo(26, 6); g.quadraticCurveTo(10, 14, -14, 16); g.closePath();
  fill(BODY, 5);
  // Cheek scales.
  g.strokeStyle = INK; g.globalAlpha = 0.5; g.lineWidth = 1.5;
  for (let j = 0; j < 9; j++) { g.beginPath(); g.arc(4 + (j % 3) * 11, -12 + Math.floor(j / 3) * 9, 4.5, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); }
  g.globalAlpha = 1;
  // The brow, the eye, the nostril.
  g.beginPath(); g.moveTo(26, -25); g.quadraticCurveTo(44, -36, 64, -22); g.lineWidth = 3.5; g.stroke();
  g.beginPath(); g.arc(45, -13, 10, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill(); g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(47, -13, 4.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(113, -12, 3, 0, Math.PI * 2); g.lineWidth = 2; g.stroke();
}

// A sea serpent in its cell: humps through the water, a raised neck, a curled tail.
function drawSerpent(g: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, flip: boolean, humps: number[][]) {
  g.save();
  g.beginPath(); g.rect(X + 2, Y + 2, W - 4, H - 4); g.clip();
  g.translate(X, Y);
  if (flip) { g.translate(W, 0); g.scale(-1, 1); }
  g.lineJoin = 'round'; g.lineCap = 'round';
  const wl = H * (1 - WL);
  // The tail rises in a curl out of the water; its tip is a barbed fluke.
  const C: Pt = [0.915 * W, wl - 0.17 * H], R0 = 0.16 * H, tail: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, th = Math.PI / 2 + 0.6 - u * 1.75 * Math.PI, r = R0 * (1 - 0.7 * u);
    tail.push([C[0] + Math.cos(th) * r, C[1] + Math.sin(th) * r]);
  }
  bodyPiece(g, tail, 22, 5, -1, -1);
  const tip = tail[tail.length - 1], tb = tail[tail.length - 3], ta = Math.atan2(tip[1] - tb[1], tip[0] - tb[0]);
  g.save(); g.translate(tip[0], tip[1]); g.rotate(ta);
  g.beginPath(); g.moveTo(-2, 0); g.lineTo(-8, -12); g.lineTo(16, 0); g.lineTo(-8, 12); g.closePath();
  g.fillStyle = FIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  g.restore();
  // The humps, back to front.
  for (let k = humps.length - 1; k >= 0; k--) {
    const [xa, xb, hh, wd] = humps[k], pts: Pt[] = [];
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      pts.push([(xa + (xb - xa) * u) * W, wl + 30 - (hh * H + 30) * Math.pow(Math.sin(Math.PI * u), 0.85)]);
    }
    bodyPiece(g, pts, wd, wd * 0.85, 1, -1);
  }
  // The neck rises from the water and bends forward to the head.
  const J: Pt = [0.21 * W, 0.36 * H], neck: Pt[] = [];
  const b0: Pt = [0.37 * W, wl + 32], b1: Pt = [0.37 * W, 0.42 * H], b2: Pt = [0.3 * W, 0.2 * H];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, v = 1 - u;
    neck.push([v * v * v * b0[0] + 3 * v * v * u * b1[0] + 3 * v * u * u * b2[0] + u * u * u * J[0], v * v * v * b0[1] + 3 * v * v * u * b1[1] + 3 * v * u * u * b2[1] + u * u * u * J[1]]);
  }
  bodyPiece(g, neck, 44, 30, -1, 1);
  g.save(); g.translate(J[0], J[1]); g.scale(-1, 1); g.rotate(-0.12);
  serpentHead(g);
  g.restore();
  g.restore();
}

// A 32 point wind rose: a fleur-de-lis at north, a cross at east, the winds' initials.
function drawRose(g: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  g.save(); g.translate(cx, cy);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const P = (a: number, r: number): Pt => [Math.sin(a) * r, -Math.cos(a) * r];
  const circle = (r: number, lw: number, fill?: string) => {
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  };
  // The outer band: 32 cells, red and ochre by turns.
  for (let i = 0; i < 32; i++) {
    const a0 = (i - 0.5) * Math.PI / 16 - Math.PI / 2, a1 = a0 + Math.PI / 16;
    g.beginPath(); g.arc(0, 0, R, a0, a1); g.arc(0, 0, R * 0.9, a1, a0, true); g.closePath();
    g.fillStyle = i % 2 ? OCH : RED; g.fill();
  }
  circle(R, 4); circle(R * 0.9, 3); circle(R * 1.035, 2);
  circle(R * 0.36, 3, OCH);
  // A point: two halves, one light and one dark, so it looks cut.
  const pt = (a: number, L: number, rb: number, da: number, cA: string, cB: string) => {
    const T = P(a, L), B1 = P(a - da, rb), B2 = P(a + da, rb);
    g.lineWidth = 2.5; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(B1[0], B1[1]); g.lineTo(T[0], T[1]); g.closePath(); g.fillStyle = cA; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(T[0], T[1]); g.lineTo(B2[0], B2[1]); g.closePath(); g.fillStyle = cB; g.fill(); g.stroke();
  };
  const A = (i: number) => i * Math.PI / 16;
  for (let i = 1; i < 32; i += 2) pt(A(i), R * 0.5, R * 0.15, Math.PI / 32, RED, RED2);
  for (let i = 2; i < 32; i += 4) pt(A(i), R * 0.66, R * 0.2, Math.PI / 16, GRN, GRN2);
  for (let i = 4; i < 32; i += 8) pt(A(i), R * 0.8, R * 0.25, Math.PI / 10, BLU, BLU2);
  for (let i = 0; i < 32; i += 8) pt(A(i), i === 0 ? R * 0.8 : i === 8 ? R * 0.84 : R * 0.97, R * 0.28, Math.PI / 9, PAPER, INK);
  circle(R * 0.07, 3, OCH2);
  g.beginPath(); g.arc(0, 0, R * 0.015, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  // The fleur-de-lis stands on the north point.
  g.save(); g.translate(0, -R * 0.78);
  const h = R * 0.4, w = h * 0.5;
  g.lineWidth = 3; g.strokeStyle = INK;
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 0.1 * w, -0.3 * h);
    g.bezierCurveTo(s * 0.5 * w, -0.78 * h, s * 1.08 * w, -0.52 * h, s * 0.86 * w, -0.2 * h);
    g.bezierCurveTo(s * 0.78 * w, -0.08 * h, s * 0.6 * w, -0.16 * h, s * 0.64 * w, -0.3 * h);
    g.bezierCurveTo(s * 0.56 * w, -0.46 * h, s * 0.3 * w, -0.36 * h, s * 0.1 * w, -0.16 * h);
    g.closePath(); g.fillStyle = OCH2; g.fill(); g.stroke();
  }
  g.beginPath(); g.moveTo(-0.13 * w, -0.24 * h);
  g.bezierCurveTo(-0.46 * w, -0.56 * h, -0.14 * w, -0.86 * h, 0, -h);
  g.bezierCurveTo(0.14 * w, -0.86 * h, 0.46 * w, -0.56 * h, 0.13 * w, -0.24 * h);
  g.closePath(); g.fillStyle = OCH; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-0.13 * w, -0.04 * h); g.lineTo(0, 0.12 * h); g.lineTo(0.13 * w, -0.04 * h); g.closePath(); g.fillStyle = OCH2; g.fill(); g.stroke();
  g.beginPath(); g.rect(-0.42 * w, -0.27 * h, 0.84 * w, 0.11 * h); g.fillStyle = RED; g.fill(); g.stroke();
  g.restore();
  // The cross beyond the east point.
  g.save(); g.translate(R * 0.98, 0);
  const cw = R * 0.03, ca = R * 0.1;
  g.beginPath();
  g.moveTo(-cw, -ca); g.lineTo(cw, -ca); g.lineTo(cw, -cw); g.lineTo(ca * 0.8, -cw); g.lineTo(ca * 0.8, cw); g.lineTo(cw, cw);
  g.lineTo(cw, ca * 1.3); g.lineTo(-cw, ca * 1.3); g.lineTo(-cw, cw); g.lineTo(-ca * 0.8, cw); g.lineTo(-ca * 0.8, -cw); g.lineTo(-cw, -cw); g.closePath();
  g.fillStyle = RED; g.fill(); g.lineWidth = 2.5; g.stroke();
  g.restore();
  // The winds' initials: Greco, Scirocco, Ostro, Libeccio, Ponente, Maestro.
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `italic 700 ${Math.round(R * 0.16)}px ${SERIF}`;
  for (const [ch, i] of [['G', 4], ['S', 12], ['O', 16], ['L', 20], ['P', 24], ['M', 28]] as [string, number][]) {
    const [x, y] = P(A(i), R * 1.13);
    g.fillText(ch, x, y);
  }
  g.restore();
}

// A ribbon banner with swallowtail ends; the words ride its wave.
function drawBanner(g: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number) {
  g.save(); g.translate(X, Y);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const top = (x: number) => H * 0.24 + H * 0.07 * Math.sin(x / W * Math.PI * 2 + 0.6);
  const bh = H * 0.42, x0 = W * 0.13, x1 = W * 0.87;
  // The tails fold behind the band, lower, cut in a swallowtail.
  for (const [xe, s] of [[x0, -1], [x1, 1]] as [number, number][]) {
    const t = top(xe) + bh * 0.3;
    g.beginPath(); g.moveTo(xe - s * W * 0.02, t);
    g.lineTo(xe + s * W * 0.11, t + bh * 0.08);
    g.lineTo(xe + s * W * 0.075, t + bh * 0.5);
    g.lineTo(xe + s * W * 0.12, t + bh * 0.95);
    g.lineTo(xe - s * W * 0.02, t + bh * 0.9);
    g.closePath(); g.fillStyle = OCH2; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
    // The fold, in shadow.
    g.beginPath(); g.moveTo(xe, top(xe) + bh); g.lineTo(xe - s * W * 0.02, t + bh * 0.9); g.lineTo(xe - s * W * 0.02, top(xe) + bh * 0.62); g.closePath();
    g.fillStyle = '#b98a4a'; g.fill(); g.stroke();
  }
  // The band.
  g.beginPath(); g.moveTo(x0, top(x0));
  for (let x = x0; x <= x1; x += 8) g.lineTo(x, top(x));
  g.lineTo(x1, top(x1) + bh);
  for (let x = x1; x >= x0; x -= 8) g.lineTo(x, top(x) + bh);
  g.closePath(); g.fillStyle = '#f8e9c6'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  // Shade lines where the band turns at its ends.
  g.globalAlpha = 0.45; g.lineWidth = 1.5;
  for (const [xe, s] of [[x0, 1], [x1, -1]] as [number, number][]) for (let j = 1; j < 6; j++) {
    const x = xe + s * j * 7;
    g.beginPath(); g.moveTo(x, top(x) + 4); g.lineTo(x, top(x) + bh - 4); g.stroke();
  }
  g.globalAlpha = 1;
  // The words, in red, each letter turned to the band's slope.
  const text = 'HIC SVNT DRACONES';
  g.font = `600 64px ${SERIF}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const gap = 6, widths = [...text].map(ch => g.measureText(ch).width + gap), total = widths.reduce((a, b) => a + b, 0) - gap;
  const k = Math.min(1, (x1 - x0) * 0.86 / total);
  g.fillStyle = '#a8281a';
  let x = (x0 + x1) / 2 - total * k / 2;
  [...text].forEach((ch, i) => {
    const xm = x + widths[i] * k / 2, sl = (top(xm + 1) - top(xm - 1)) / 2;
    g.save(); g.translate(x, top(xm) + bh / 2 + 2); g.rotate(Math.atan(sl)); g.scale(k, k);
    g.fillText(ch, 0, 0);
    g.restore();
    x += widths[i] * k;
  });
  g.restore();
}

// The atlas: the rose, two serpents, the banner.
function drawAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 1024;
  const g = c.getContext('2d')!;
  drawRose(g, 512, 512, 410);
  drawSerpent(g, 1024, 0, 1024, 384, true, [[0.42, 0.57, 0.36, 34], [0.61, 0.74, 0.3, 28], [0.78, 0.88, 0.22, 22]]);
  drawSerpent(g, 1024, 384, 1024, 384, false, [[0.44, 0.62, 0.34, 32], [0.67, 0.84, 0.26, 25]]);
  drawBanner(g, 1024, 768, 1024, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createDragons({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. rb: our ball's radius now, in Mpc.
  // toRig, toRigN: world to the rig's frame. camL: the eye in the rig. pxL: a pixel there, in ball radii.
  // LP: the flame in the rig. flick: the flame's flicker. moon: the window light's drift.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0), rb: uniform(1), pxL: uniform(0.01), nC: uniform(CAPS.length, 'int'),
    toRig: uniform(new Matrix4()), toRigN: uniform(new Matrix3()), camL: uniform(new Vector3()), LP: uniform(new Vector3()),
    flick: uniform(1), moon: uniform(new Vector2()),
  };
  const CA = uniformArray(CAPS.map(([a, , r]) => new Vector4(a.x, a.y, a.z, r)), 'vec4');
  const CB = uniformArray(CAPS.map(([, b]) => new Vector4(b.x, b.y, b.z, 0)), 'vec4');
  const KA = uniformArray(ALB.map(a => new Vector4(...a)), 'vec4'), KS = uniformArray(SPC.map(a => new Vector4(...a)), 'vec4');
  const tt = U.t.sub(U.t0);
  const rigP = () => U.toRig.mul(vec4(positionWorld, 1)).xyz;
  const rigN = () => normalize(U.toRigN.mul(normalWorld));
  const MV = vec3(MOON.x, MOON.y, MOON.z);

  // The least distance between segments p0 p1 and q0 q1, and where it falls on p0 p1.
  const segSeg = (p0, p1, q0, q1) => {
    const d1 = p1.sub(p0), d2 = q1.sub(q0), r = p0.sub(q0);
    const a = max(dot(d1, d1), 1e-6), e = max(dot(d2, d2), 1e-6), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2);
    const s0 = clamp(b.mul(f).sub(c.mul(e)).div(max(a.mul(e).sub(b.mul(b)), 1e-6)), 0, 1);
    const t = clamp(b.mul(s0).add(f).div(e), 0, 1);
    const s = clamp(b.mul(t).sub(c).div(a), 0, 1);
    return { d: length(p0.add(d1.mul(s)).sub(q0.add(d2.mul(t)))), s };
  };
  // The props' shadows at P: from the lantern, from the moon, and in contact.
  const shade = (P) => {
    const sl = float(1).toVar(), sm = float(1).toVar(), ao = float(1).toVar();
    const dl = length(U.LP.sub(P)).toVar();
    Loop({ start: 0, end: U.nC, type: 'int', name: 'ic' }, ({ ic }) => {
      const A = CA.element(ic).toVar(), B = CB.element(ic).toVar(), r = A.w;
      const L1 = segSeg(P, U.LP, A.xyz, B.xyz);
      // The penumbra widens with the gap from caster to ground.
      const h = L1.s.mul(dl);
      const w = h.div(max(dl.sub(h), 0.3)).mul(0.45).add(0.02);
      sl.mulAssign(sstep(r.sub(w), r.add(w), L1.d));
      const L2 = segSeg(P, P.add(MV.mul(30)), A.xyz, B.xyz);
      const w2 = L2.s.mul(30 * 0.05).add(0.03);
      sm.mulAssign(sstep(r.sub(w2), r.add(w2), L2.d));
      const pa = P.sub(A.xyz), ba = B.xyz.sub(A.xyz), hh = clamp(dot(pa, ba).div(max(dot(ba, ba), 1e-6)), 0, 1);
      ao.mulAssign(float(1).sub(sstep(r.mul(1.6).add(0.4), r, length(pa.sub(ba.mul(hh)))).mul(0.45)));
    });
    return { sl, sm, ao };
  };
  // The stern window's light on the table: three panes by two, in old glass.
  const pane = (q) => {
    const wob = texture3D(noise, vec3(q.mul(0.4), 0.66)).level(0).g.sub(0.5).mul(0.18);
    const v = q.sub(vec2(4.6, 0.8).add(U.moon)).add(wob), ca = Math.cos(0.18), sa = Math.sin(0.18);
    const x = v.x.mul(ca).add(v.y.mul(sa)), y = v.y.mul(ca).sub(v.x.mul(sa));
    const box = sstep(3.4, 2.95, abs(x)).mul(sstep(2.15, 1.75, abs(y)));
    const fx = fract(x.add(1.05).div(2.1)), dbx = min(fx, float(1).sub(fx)).mul(2.1);
    const bars = sstep(0.05, 0.16, min(dbx, abs(y)));
    const glass = hash(vec2(floor(x.add(1.05).div(2.1)), step(0, y))).mul(0.3).add(0.8);
    return box.mul(bars).mul(glass);
  };
  // Light at P on N: the lantern, the moon through the window, the cabin.
  const light = (P, N, Vw, gloss, Sh) => {
    const gl = typeof gloss === 'number' ? float(gloss) : gloss;
    const sl = Sh ? Sh.sl : float(1), sm = Sh ? Sh.sm : float(1), ao = Sh ? Sh.ao : float(1);
    const toL = U.LP.sub(P), d2 = dot(toL, toL), l = toL.div(sqrt(d2));
    // The lantern's own hood and frame block it close to the flame.
    const lamp = LCOL.mul(U.flick.mul(LI).div(d2.add(1))).mul(sl).mul(sstep(0.9, 1.5, sqrt(d2)));
    // Trace back along the moon's way to the table's plane.
    const win = pane(P.xy.sub(MV.xy.mul(P.z.div(MOON.z)))).mul(sm);
    const nrm = gl.add(8).div(30);
    const diff = lamp.mul(max(dot(N, l), 0)).add(MCOL.mul(win).mul(max(dot(N, MV), 0))).add(AMB).mul(ao);
    const spec = lamp.mul(pow(max(dot(N, normalize(l.add(Vw))), 0), gl)).add(MCOL.mul(win).mul(pow(max(dot(N, normalize(MV.add(Vw))), 0), gl))).mul(nrm).mul(ao);
    return { diff, spec };
  };
  // The skin's outline as a distance: negative inside.
  // A round cornered box, the neck on the left, a ragged edge.
  const skin = (p, fine) => {
    const rc = 0.6;
    const qx = abs(p.x).sub(CW - rc), qy = abs(p.y).sub(CH - rc);
    const box = length(max(vec2(qx, qy), 0)).add(min(max(qx, qy), 0)).sub(rc);
    const nk = length(vec2(p.x.add(CW).div(NECK), p.y.add(0.3).div(2.8))).sub(1).mul(Math.min(NECK, 2.8));
    // A smooth union, so the neck grows out of the skin.
    const hk = max(float(1.2).sub(abs(box.sub(nk))), 0).div(1.2);
    let sd = min(box, nk).sub(hk.mul(hk).mul(0.3));
    sd = sd.add(texture3D(noise, vec3(p.mul(0.06), 0.37)).level(0).g.sub(0.5).mul(0.45));
    if (fine) sd = sd.add(texture3D(noise, vec3(p.mul(1.3), 0.53)).level(0).a.sub(0.5).mul(0.04));
    return sd;
  };

  // The table: dark oak planks under thin, worn varnish.
  const tm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  tm.colorNode = Fn(() => {
    const P = rigP(), q = P.xy, Vw = normalize(U.camL.sub(P));
    const pl = floor(q.y.div(2.3)), fy = fract(q.y.div(2.3)), hp = hash(vec2(pl, 3.7));
    const warp = texture3D(noise, vec3(q.x.mul(0.02).add(hp), q.y.mul(0.2), 0.27)).level(0).g;
    const ring = fract(q.y.mul(2.2).add(warp.mul(5)).add(hp.mul(7)));
    const late = sstep(0.55, 0.85, ring).mul(sstep(1.0, 0.9, ring));
    const streak = texture3D(noise, vec3(q.x.mul(0.04), q.y.mul(4), hp.mul(3))).level(0).a;
    const fleck = sstep(0.8, 0.9, texture3D(noise, vec3(q.x.mul(0.5), q.y.mul(3), 0.61)).level(0).a);
    let alb = mix(vec3(0.1, 0.055, 0.028), vec3(0.045, 0.024, 0.012), late.mul(0.7).add(streak.mul(0.3)));
    alb = alb.mul(hp.mul(0.3).add(0.85)).add(vec3(0.03, 0.02, 0.01).mul(fleck));
    // The seams between planks.
    alb = alb.mul(float(1).sub(sstep(0.03, 0.0, min(fy, float(1).sub(fy)).mul(2.3)).mul(0.85)));
    // Ink spilt long ago beside the well.
    const sp = length(q.sub(vec2(IW[0] + 1.1, IW[1] + 0.9))).add(texture3D(noise, vec3(q.mul(0.8), 0.15)).level(0).g.mul(0.5));
    alb = alb.mul(float(1).sub(sstep(0.75, 0.6, sp).mul(0.6)));
    // The varnish is thin where hands and charts slide.
    const wear = texture3D(noise, vec3(q.mul(0.12), 0.88)).level(0).g;
    const N = normalize(vec3(0, streak.sub(0.5).mul(0.06), 1));
    const Sh = shade(P);
    const { diff, spec } = light(P, N, Vw, 40, Sh);
    // The skin's own edge shadow on the wood.
    const sd = skin(q, false);
    const edge = float(1).sub(sstep(0.3, 0, sd).mul(step(0, sd)).mul(0.5));
    return vec4(alb.mul(diff).add(spec.mul(wear.mul(0.25).add(0.05))).mul(edge), sstep(0, 0.55, U.fade));
  })();
  const table = new Mesh(new PlaneGeometry(150, 100), tm);
  table.position.set(0, 0, -0.03);

  // The chart: vellum, drawn and painted, its top right corner curled.
  const X0 = -(CW + NECK + 0.8), WID = 2 * CW + NECK + 1.6, HEI = 2 * CH + 1.6;
  const cg = new PlaneGeometry(WID, HEI, 220, 140).translate(X0 + WID / 2, 0, 0);
  // Triangles past the fold draw last, the highest last of all.
  {
    const pos = cg.attributes.position, idx = cg.index!.array as any, tris: number[][] = [];
    const sOf = (i: number) => pos.getX(i) + pos.getY(i);
    for (let i = 0; i < idx.length; i += 3) tris.push([sOf(idx[i]) + sOf(idx[i + 1]) + sOf(idx[i + 2]), idx[i], idx[i + 1], idx[i + 2]]);
    tris.sort((a, b) => a[0] - b[0]);
    const ni = new (idx.constructor)(idx.length);
    tris.forEach((t, i) => { ni[i * 3] = t[1]; ni[i * 3 + 1] = t[2]; ni[i * 3 + 2] = t[3]; });
    cg.setIndex(new BufferAttribute(ni, 1));
  }
  const E2 = vec2(Math.SQRT1_2, Math.SQRT1_2);
  const atl = drawAtlas();
  const cm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: DoubleSide });
  // Past the fold line the skin rolls up round a cylinder.
  cm.positionNode = Fn(() => {
    const p = positionLocal.xy, s = max(dot(p, E2).sub(FOLD / Math.SQRT2), 0), ph = s.div(ROLL);
    return vec3(p.sub(E2.mul(s)).add(E2.mul(sin(ph).mul(ROLL))), float(1).sub(cos(ph)).mul(ROLL));
  })();
  cm.colorNode = Fn(() => {
    const p = vec2(uv().x.mul(WID).add(X0), uv().y.mul(HEI).sub(HEI / 2)).toVar();
    const pxw = max(fwidth(p.x), 1e-4).toVar();
    const lineA = (dd, w) => { const ww = typeof w === 'number' ? float(w) : w; return sstep(ww.add(pxw), ww.sub(pxw), dd); };
    const P = rigP(), Vw = normalize(U.camL.sub(P));
    const fd = faceDirection, front = step(0, fd);
    const sd = skin(p, true).toVar();
    const rho = length(p).toVar();

    // The skin's surface: cockled, creased once, rolled at the corner.
    const ph = max(dot(p, E2).sub(FOLD / Math.SQRT2), 0).div(ROLL);
    // The step is one noise cell, so the slope has no seams at cell edges.
    const ck = (o) => texture3D(noise, vec3(p.add(o).mul(0.1), 0.42)).level(0).g;
    const c0 = ck(vec2(0, 0)), gx = ck(vec2(1.25, 0)).sub(c0), gy = ck(vec2(0, 1.25)).sub(c0);
    const cx = p.x.sub(1.6), crease = sstep(0.3, 0, abs(cx));
    const tilt = vec2(gx.mul(-0.3).add(sign1(cx).mul(crease).mul(0.05)), gy.mul(-0.3));
    const N0 = vec3(E2.mul(sin(ph).negate()).add(tilt.mul(cos(ph))), cos(ph));
    const N = normalize(N0).mul(fd);

    // The skin's tone: mottle, veins, follicles, handling at the edges.
    const n1 = texture3D(noise, vec3(p.mul(0.11), 0.13)).level(0), n2 = texture3D(noise, vec3(p.mul(2.5), 0.57)).level(0);
    const tone = VEL.mul(n1.g.sub(0.5).mul(0.16).add(1)).toVar();
    tone.mulAssign(float(1).sub(sstep(0.82, 0.92, n2.a).mul(0.06)));
    tone.mulAssign(float(1).sub(sstep(-1.4, 0, sd).mul(0.3)));
    const vn = texture3D(noise, vec3(p.mul(0.07), 0.81)).level(0).g;
    tone.mulAssign(mix(vec3(1), vec3(0.88, 0.8, 0.74), sstep(0.02, 0.0, abs(vn.sub(0.5))).mul(0.5)));
    // Foxing: rust spots in a few patches.
    const fox = sstep(0.06, 0.02, texture3D(noise, vec3(p.mul(0.3), 0.33)).level(0).r).mul(sstep(0.68, 0.8, n1.a));
    tone.mulAssign(mix(vec3(1), vec3(0.8, 0.62, 0.45), fox.mul(0.6)));
    // A tide line where water once stood.
    const tl = length(p.sub(vec2(-3.6, -7.2))).add(texture3D(noise, vec3(p.mul(0.6), 0.91)).level(0).g.sub(0.5).mul(0.9));
    tone.mulAssign(float(1).sub(sstep(1.95, 1.8, tl).mul(0.07)));
    tone.mulAssign(mix(vec3(1), vec3(0.78, 0.64, 0.48), sstep(0.07, 0.0, abs(tl.sub(1.9))).mul(0.7)));
    // The crease is darker along its line.
    tone.mulAssign(float(1).sub(sstep(0.04, 0, abs(cx)).mul(0.08)));

    // The painted pieces. Each gives its pigment, its cover, and its own place.
    const piece = (i, dy) => {
      const pc = PCS[i], [ax, ay, aw, ah] = pc.a;
      const l = p.sub(vec2(pc.c[0], pc.c[1])).div(vec2(pc.h[0] * 2, pc.h[1] * 2)).add(0.5);
      const lv = l.y.sub(dy);
      const inside = step(0, l.x).mul(step(l.x, 1)).mul(step(0, lv)).mul(step(lv, 1));
      const cu = clamp(l.x, 0.002, 0.998), cv = clamp(lv, 0.002, 0.998);
      const s = texture(atl, vec2(cu.mul(aw).add(ax).div(2048), float(1).sub(float(1).sub(cv).mul(ah).add(ay).div(1024))));
      return { rgb: s.rgb, a: s.a.mul(inside), l };
    };
    // A serpent bobs; the sea's surface hides it below its waterline.
    const serp = (i, ph0) => {
      const pc = piece(i, sin(tt.mul(0.6).add(ph0)).mul(0.02));
      const wl = sin(pc.l.x.mul(38).add(tt.mul(0.9)).add(ph0)).mul(0.012).add(WL);
      const on = sstep(wl, wl.add(0.006), pc.l.y);
      const inX = sstep(0.03, 0.09, pc.l.x).mul(sstep(0.98, 0.92, pc.l.x)).mul(step(0, pc.l.y)).mul(step(pc.l.y, 1));
      const surf = lineA(abs(pc.l.y.sub(wl)).mul(PCS[i].h[1] * 2), 0.011).mul(inX);
      return { rgb: pc.rgb, a: pc.a.mul(on), surf };
    };
    const rose = piece(0, 0), sA = serp(1, 0), sB = serp(2, 2.1), ban = piece(3, 0);
    const sup = max(max(rose.a, ban.a), max(sA.a, sB.a));
    const T = vec3(1).toVar();
    const ink = (cov, col) => T.mulAssign(mix(vec3(1), col, cov));

    // The known world: the hall's copies, reserved white in an indigo wash.
    const cell = floor(p.div(SPACE).add(0.5)), o = p.sub(cell.mul(SPACE)).toVar(), r = length(o).toVar();
    const cd = length(cell).mul(SPACE);
    const ours = step(cd, 0.5), drawn = step(cd, KNOWN - 1.0).mul(float(1).sub(ours)), sketch = step(KNOWN - 1.0, cd).mul(sstep(11, 6, cd));
    const A = cell.x.add(cell.y).mul(TWIST), ca = cos(A), sa = sin(A);
    const th = atan(o.y, o.x);
    const wob = texture3D(noise, vec3(cos(th).mul(0.5), sin(th).mul(0.5), cell.x.mul(0.13).add(cell.y.mul(0.29)))).level(0).g.sub(0.5).mul(0.05);
    const rw = r.add(wob);
    const inC = sstep(float(1).add(pxw), float(1).sub(pxw), rw).mul(drawn);
    // Plummet: the guide circle of the rose points.
    ink(lineA(abs(rho.sub(NET)), 0.006).mul(0.5), GRAPH);
    // The rhumb lines: sixteen lines through each point, every 11.25 degrees.
    // The eight winds in ink, the half winds in green, the quarter winds in red.
    for (const [nx, ny] of NODES) {
      const q = p.sub(vec2(nx, ny)), th = atan(q.y, q.x);
      const j = floor(th.div(Math.PI / 16).add(0.5));
      const dd = abs(length(q).mul(sin(th.sub(j.mul(Math.PI / 16)))));
      const jm = j.sub(floor(j.div(4)).mul(4));
      const prin = step(jm, 0.5), half = step(abs(jm.sub(2)), 0.5);
      const w = mix(mix(float(0.009), float(0.011), half), float(0.013), prin);
      ink(lineA(dd, w).mul(0.5).mul(float(1).sub(max(sup, inC))), mix(mix(REDT, GRNT, half), INKF, prin));
    }

    // The foam, stippled with the pen's point: the hall's own foam.
    const fo = vec2(o.x.mul(ca).add(o.y.mul(sa)), o.y.mul(ca).sub(o.x.mul(sa)));
    // The pen draws the foam coarser than the hall shows it.
    const foam = sstep(0.36, 0.6, texture3D(noise, vec3(fo, 0).mul(FOAM * 0.16).add(vec3(cell, 0).mul(0.371))).level(0).b);
    // The foam's light web stays bare; the pen dots the dark between.
    const gq = o.div(0.075), gf = fract(gq).sub(0.5), dk = float(1).sub(foam), dotR = dk.mul(0.4).mul(hash(floor(gq)).mul(0.4).add(0.8));
    const far = sstep(0.015, 0.035, pxw);
    const stip = mix(sstep(dotR.add(0.06), dotR.sub(0.06), length(gf)).mul(sstep(0.7, 0.85, dk)), dk.mul(0.2), far);
    // The warm side in ochre wash; hatching on the cool side.
    const rn = o.div(max(r, 1e-3)), side = max(dot(rn, vec2(ca, sa)), 0).mul(sstep(0.3, 0.95, r));
    const cool = max(dot(rn, vec2(ca, sa)).negate(), 0).mul(sstep(0.45, 0.95, r));
    const hl = fract(dot(o, vec2(ca.sub(sa), sa.add(ca)).mul(Math.SQRT1_2)).div(0.07));
    const hatch = mix(sstep(0.22, 0.1, min(hl, float(1).sub(hl))), float(0.25), far).mul(cool);
    // A violet wash, deeper toward the rim, so each copy reads as a ball.
    // The foam's web is left near bare, as the hall shows it light.
    const half = sqrt(max(float(1).sub(r.mul(r)), 0));
    const body = mix(vec3(0.12, 0.16, 0.66), vec3(0.32, 0.4, 1.0), half);
    ink(inC, mix(body, vec3(0.8, 0.84, 1.0), foam.mul(half.mul(0.35).add(0.15))));
    ink(inC.mul(side).mul(0.85), OCHW);
    ink(inC.mul(stip).mul(0.85), INKC);
    ink(inC.mul(hatch).mul(0.5), INKC);
    // The pen's outline, gone over twice.
    ink(lineA(abs(rw.sub(1)), 0.024).mul(drawn), INKC);
    ink(lineA(abs(r.sub(wob.mul(0.7)).sub(1.035)), 0.01).mul(drawn).mul(0.5), INKC);
    // Copies past the coast are only sketched, in plummet, then nothing.
    ink(lineA(abs(rw.sub(1)), 0.012).mul(sketch).mul(0.55).mul(float(1).sub(sup)), GRAPH);

    // The wash: pigment granulates, and pools at its edges.
    const goldM = sstep(float(1).add(pxw), float(1).sub(pxw), rho);
    const inK = sstep(float(KNOWN).add(pxw), float(KNOWN).sub(pxw), rho);
    const gran = texture3D(noise, vec3(p.mul(1.7), 0.21)).level(0).a;
    const pool = sstep(KNOWN - 0.45, KNOWN - 0.05, rho).mul(0.7).add(sstep(1.35, 1.0, r).mul(drawn).mul(0.6)).add(sstep(1.35, 1.0, rho).mul(0.6));
    // Stars: specks of bare skin, left by the painter.
    const sg = p.div(0.23), sc = floor(sg), so = fract(sg).sub(0.5).sub(vec2(hash(sc.add(5.1)), hash(sc.add(9.3))).sub(0.5).mul(0.6));
    const star = sstep(0.16, 0.06, length(so)).mul(step(0.92, hash(sc)));
    const washK = inK.mul(float(1).sub(inC)).mul(float(1).sub(goldM)).mul(float(1).sub(star.mul(0.85)));
    ink(washK, pow(IND, vec3(gran.sub(0.5).mul(0.5).add(1).add(pool))));

    // The coast: a graduated ring, red and bare by turns, then water lines.
    const ang = atan(p.y, p.x), sgN = 2 * Math.PI / 72, sgI = floor(ang.div(sgN));
    const band = sstep(float(KNOWN).sub(pxw), float(KNOWN).add(pxw), rho).mul(sstep(float(KNOWN + 0.28).add(pxw), float(KNOWN + 0.28).sub(pxw), rho));
    ink(band.mul(fract(sgI.mul(0.5)).mul(2)).mul(0.9), REDT);
    const fa = fract(ang.div(sgN)), tick = lineA(min(fa, float(1).sub(fa)).mul(sgN).mul(rho), 0.008).mul(band);
    ink(max(max(lineA(abs(rho.sub(KNOWN)), 0.02), lineA(abs(rho.sub(KNOWN + 0.28)), 0.02)), max(tick, lineA(abs(rho.sub(KNOWN + 0.36)), 0.01))), INKC);
    const rr = rho.sub(KNOWN + 0.36), ni = floor(rr.div(0.2).add(0.5));
    const dlw = abs(rr.sub(ni.mul(0.2)).add(texture3D(noise, vec3(p.mul(0.5), 0.19)).level(0).g.sub(0.5).mul(0.04)));
    const wlines = lineA(dlw, 0.01).mul(step(0.5, ni)).mul(step(ni, 7.5)).mul(float(1).sub(ni.div(9)));
    ink(wlines.mul(0.8).mul(float(1).sub(sup)), INKC);
    // The sea: a green wash near the coast, then waves hatched in rows that drift.
    const seaK = sstep(KNOWN + 0.3, KNOWN + 0.4, rho);
    ink(seaK.mul(sstep(KNOWN + 4.5, KNOWN + 0.4, rho).mul(0.6).add(0.25)).mul(gran.mul(0.3).add(0.7)), SEAT);
    const row = floor(p.y.div(0.3)), yr = p.y.sub(row.mul(0.3));
    const xw = p.x.add(tt.mul(0.05)).add(hash(vec2(row, 1.7)).mul(0.42)), cxw = floor(xw.div(0.42));
    const dwv = abs(yr.sub(0.04).sub(sin(fract(xw.div(0.42)).mul(Math.PI)).mul(0.07)));
    const seaFar = sstep(KNOWN + 1.75, KNOWN + 2.3, rho).mul(sstep(-0.3, -1.2, sd));
    ink(lineA(dwv, 0.0095).mul(step(0.3, hash(vec2(cxw, row)))).mul(seaFar).mul(float(1).sub(sup)).mul(0.75), INKC);

    // The pieces themselves, and the sea's surface at each serpent.
    ink(rose.a, rose.rgb);
    ink(ban.a, ban.rgb);
    ink(sA.a, sA.rgb);
    ink(sB.a, sB.rgb);
    ink(max(sA.surf, sB.surf).mul(0.8), INKC);
    // Our ball's frame: ink, red, ink.
    ink(max(lineA(abs(rho.sub(1.02)), 0.016), lineA(abs(rho.sub(1.135)), 0.008)), INKC);
    ink(lineA(abs(rho.sub(1.085)), 0.025).mul(0.9), REDT);
    // The crease wore the ink thin along its line.
    const worn = mix(vec3(1), T, float(1).sub(sstep(0.05, 0, abs(cx)).mul(0.12)));

    // Wormholes go through to the table.
    const wg = p.div(0.38), wc = floor(wg), wo = fract(wg).sub(0.5).mul(0.38), wr = hash(wc.add(3.1)).mul(0.04).add(0.045);
    const hole = sstep(wr.add(pxw), wr.sub(pxw), length(wo)).mul(step(0.72, hash(wc))).mul(sstep(1.3, 0.6, length(p.sub(vec2(12.4, -2.0)))));
    const rim = sstep(0.03, 0, abs(length(wo).sub(wr).sub(0.015))).mul(step(0.72, hash(wc))).mul(sstep(1.3, 0.6, length(p.sub(vec2(12.4, -2.0)))));
    tone.mulAssign(float(1).sub(rim.mul(0.4)));

    const Sh = shade(P);
    const alb = mix(BACK.mul(n1.g.sub(0.5).mul(0.1).add(1)), tone.mul(worn), front);
    const { diff, spec } = light(P, N, Vw, 10, Sh);
    const col = alb.mul(diff).add(spec.mul(0.035)).toVar();

    // The gilt roundel: gold leaf on raised gesso, punched in the hall's foam.
    const gfo = vec2(p.x.mul(cos(0.4)).add(p.y.mul(sin(0.4))), p.y.mul(cos(0.4)).sub(p.x.mul(sin(0.4))));
    const gfoam = sstep(0.36, 0.6, texture3D(noise, vec3(gfo, 0).mul(FOAM).add(vec3(0.3, 0.7, 0.2).mul(0.371))).level(0).b);
    const pg = p.div(0.06), pgf = fract(pg).sub(0.5);
    const punch = mix(sstep(0.36, 0.22, length(pgf)), float(0.3), far).mul(gfoam).mul(sstep(0.9, 0.82, rho));
    const Ng = normalize(vec3(p.mul(0.45).sub(pgf.mul(punch).mul(1.6).mul(float(1).sub(far))), 1));
    const { diff: gd, spec: gs } = light(P, Ng, Vw, 60, Sh);
    const gold = GOLD.mul(gd.mul(0.22).add(gs.mul(1.6))).mul(float(1).sub(punch.mul(0.35)));
    col.assign(mix(col, gold, goldM.mul(front)));

    const edge = sstep(pxw, pxw.negate(), sd);
    return vec4(col, edge.mul(float(1).sub(hole)).mul(sstep(0, 0.55, U.fade)));
  })();
  const chart = new Mesh(cg, cm);

  // One material shades every prop by its kind.
  const aK = attribute('aK', 'float'), aR = attribute('aR', 'float');
  const pm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  // A tube thinner than a pixel swells to one.
  pm.positionNode = positionLocal.add(normalLocal.mul(max(U.pxL.mul(0.55).sub(aR), 0).mul(step(1e-5, aR))));
  pm.colorNode = Fn(() => {
    const ki = int(aK.add(0.5)), A = KA.element(ki), Sp = KS.element(ki);
    const P = rigP(), Vw = normalize(U.camL.sub(P)), N0 = rigN();
    const isV = step(abs(aK.sub(K.VANE)), 0.5), isG = step(abs(aK.sub(K.GLASS)), 0.5);
    // The vane faces up on both sides; its barbs show as fine slanted lines.
    const N = normalize(mix(N0, N0.mul(sign1(N0.z)), isV));
    const barb = fract(uv().x.mul(150).sub(uv().y.mul(9)));
    const alb = A.rgb.mul(mix(float(1), sstep(0.0, 0.3, barb).mul(0.25).add(0.75), isV));
    const { diff, spec } = light(P, N, Vw, Sp.w, null);
    // Metal mirrors the cabin, lit warm by the lamp.
    const dL = length(U.LP.sub(P)), lampI = U.flick.mul(LI).div(dL.mul(dL).add(1)).mul(sstep(0.9, 1.5, dL));
    const env = Sp.rgb.mul(max(reflect(Vw.negate(), N).z, 0).mul(0.5).add(0.15)).mul(lampI.mul(0.6).add(0.01)).mul(A.w);
    // The glass glows from the flame inside, brightest at its middle.
    const em = vec3(1.0, 0.5, 0.18).mul(U.flick).mul(exp(sq(uv().y.sub(0.5).div(0.35)).negate()).mul(0.45).add(0.12)).mul(isG);
    return vec4(alb.mul(diff).add(spec.mul(Sp.rgb).mul(A.w)).add(env).add(em), U.fade);
  })();
  const propMesh = (b: Builder, order: number) => {
    const m = new Mesh(b.geometry(), pm);
    m.renderOrder = order;
    m.frustumCulled = false;
    return m;
  };

  const b = new Builder();
  // The lead weights, on leather pads, with a ring to lift them.
  for (const [x, y] of WTS) {
    b.tube(V(x, y, 0), V(x, y, 0.06), 0.9, K.LEATHER, 28).disc(V(x, y, 0.06), Z, 0.9, K.LEATHER, 28);
    b.tube(V(x, y, 0.06), V(x, y, 0.4), 0.8, K.LEAD, 28, 0.78).tube(V(x, y, 0.4), V(x, y, 0.5), 0.78, K.LEAD, 28, 0.64);
    b.disc(V(x, y, 0.5), Z, 0.64, K.LEAD, 28).tube(V(x, y, 0.5), V(x, y, 0.62), 0.1, K.BRASS, 10);
    const ring: Vector3[] = [];
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; ring.push(V(x + Math.cos(a) * 0.17, y, 0.79 + Math.sin(a) * 0.17)); }
    b.path(ring, 0.03, K.BRASS, 6);
  }
  // The brass dividers, open, with steel points.
  const hg = V(HG[0], HG[1], 0.12);
  for (const t of [DA, DB]) {
    const tip = V(t[0], t[1], 0.015), dir = tip.clone().sub(hg).normalize(), p1 = tip.clone().addScaledVector(dir, -0.6);
    b.tube(hg.clone().addScaledVector(dir, 0.15), p1, 0.1, K.BRASS, 10, 0.055).tube(p1, tip, 0.05, K.STEEL, 8, 0.006);
  }
  b.tube(V(HG[0], HG[1], 0), V(HG[0], HG[1], 0.26), 0.27, K.BRASS, 22).disc(V(HG[0], HG[1], 0.26), Z, 0.27, K.BRASS, 22);
  b.disc(V(HG[0], HG[1], 0.265), Z, 0.08, K.STEEL, 10);
  // The pewter inkwell; the ink shows in its neck.
  const iw = (z: number) => V(IW[0], IW[1], z);
  b.tube(iw(0), iw(0.14), 0.92, K.PEWTER, 32).disc(iw(0.14), Z, 0.92, K.PEWTER, 32);
  b.tube(iw(0.14), iw(0.72), 0.8, K.PEWTER, 32, 0.74).tube(iw(0.72), iw(0.86), 0.74, K.PEWTER, 32, 0.44);
  b.disc(iw(0.9), Z, 0.42, K.INK, 24);
  b.tube(iw(0.86), iw(0.98), 0.44, K.PEWTER, 24, 0.42).tube(iw(0.98), iw(1.02), 0.47, K.PEWTER, 24);
  // The quill leans out of the well; its vane droops a little.
  const qd = QD.clone().normalize(), ql = QD.length();
  b.tube(Q0, QT, 0.05, K.SHAFT, 8, 0.016);
  const qs = new Vector3().crossVectors(qd, Z).normalize(), at = (s: number) => Q0.clone().addScaledVector(qd, ql * s);
  for (const sg of [1, -1]) {
    const wmax = sg > 0 ? 0.6 : 0.32, NS = 26;
    const wd = (s: number) => wmax * Math.pow(Math.max(Math.sin(Math.PI * (s - 0.3) / 0.68), 0), 0.5);
    const out = (s: number) => at(s).addScaledVector(qs, sg * wd(s)).addScaledVector(qd, -wd(s) * 0.35).add(V(0, 0, -0.18 * wd(s)));
    for (let i = 0; i < NS; i++) {
      const s0 = 0.3 + 0.68 * i / NS, s1 = 0.3 + 0.68 * (i + 1) / NS;
      b.quad(at(s0), at(s1), out(s1), out(s0), K.VANE, i / NS, (i + 1) / NS);
    }
  }
  const props = propMesh(b, 5.3);

  // The lantern, in its own frame: the pivot at the origin, hanging down.
  const lb = new Builder(), Lz = (z: number) => V(0, 0, -z);
  // The chain: links turned across and along by turns.
  for (let i = 0; i < 31; i++) {
    const z0 = i * 0.34, z1 = z0 + 0.4, w = 0.075, ax = i % 2 ? V(1, 0, 0) : V(0, 1, 0);
    lb.path([Lz(z0).addScaledVector(ax, -w), Lz(z0).addScaledVector(ax, w), Lz(z1).addScaledVector(ax, w), Lz(z1).addScaledVector(ax, -w), Lz(z0).addScaledVector(ax, -w)], 0.026, K.IRON, 5);
  }
  const ringL: Vector3[] = [];
  for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; ringL.push(V(Math.cos(a) * 0.15, 0, -10.75 - Math.sin(a) * 0.15)); }
  lb.path(ringL, 0.035, K.BRASS, 6);
  // The hood, with its smoke vent.
  lb.tube(Lz(10.88), Lz(10.98), 0.1, K.BRASS, 14).disc(Lz(10.88), Z, 0.1, K.BRASS, 14);
  lb.tube(Lz(10.98), Lz(11.32), 0.12, K.BRASS, 24, 0.4).tube(Lz(11.32), Lz(11.4), 0.42, K.BRASS, 24);
  // The globe: far bars, the glass, then near bars and guards.
  const GR = [[11.4, 0.44], [11.6, 0.62], [12.25, 0.62], [12.48, 0.44]];
  const bar = (a: number) => GR.map(([z, r]) => V(Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), -z));
  const near = (a: number) => Math.cos(a) * 0.35 - Math.sin(a) * 0.94 > 0;
  const guard = (z: number, nearSide: boolean) => {
    const pts: Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; if (near(a) === nearSide) pts.push(V(Math.cos(a) * 0.66, Math.sin(a) * 0.66, -z)); else if (pts.length) { lb.path(pts.splice(0), 0.025, K.IRON, 5); } }
    if (pts.length > 1) lb.path(pts, 0.025, K.IRON, 5);
  };
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; if (!near(a)) lb.path(bar(a), 0.03, K.IRON, 5); }
  guard(11.75, false); guard(12.1, false);
  for (let i = 0; i + 1 < GR.length; i++) lb.tube(Lz(GR[i][0]), Lz(GR[i + 1][0]), GR[i][1], K.GLASS, 28, GR[i + 1][1]);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; if (near(a)) lb.path(bar(a), 0.03, K.IRON, 5); }
  guard(11.75, true); guard(12.1, true);
  // The base and its font.
  lb.tube(Lz(12.48), Lz(12.58), 0.46, K.BRASS, 24).tube(Lz(12.58), Lz(12.75), 0.46, K.BRASS, 24, 0.28).disc(Lz(12.75), V(0, 0, -1), 0.28, K.BRASS, 16);
  const lan = new Group();
  lan.position.copy(PIVOT);
  const lanM = propMesh(lb, 5.6);
  // The flame's glow round the globe.
  const glm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  glm.scaleNode = vec2(3.6, 3.6);
  glm.colorNode = Fn(() => {
    const r = length(uv().sub(0.5)).mul(2);
    const gw = exp(sq(r.div(0.12)).negate()).mul(0.25).add(exp(r.div(-0.15)).mul(0.1)).add(exp(r.div(-0.5)).mul(0.03));
    return vec4(vec3(1.0, 0.55, 0.22).mul(gw).mul(U.flick).mul(U.fade), 1);
  })();
  const glow = new Sprite(glm);
  glow.position.set(0, 0, -DROP);
  glow.renderOrder = 5.7;
  glow.frustumCulled = false;
  lan.add(lanM, glow);

  table.renderOrder = 5.0;
  chart.renderOrder = 5.1;
  for (const m of [table, chart]) m.frustumCulled = false;
  const rig = new Group();
  // Groups keep order 0: a group's order would sort its children apart.
  rig.add(table, chart, props, lan);
  // The rig's frame: x right, y the chart's north, z out of the chart.
  const Y = u.clone().multiplyScalar(Math.cos(TILT)).addScaledVector(d, -Math.sin(TILT)), Zr = new Vector3().crossVectors(rt, Y);
  const rot = new Matrix4().makeBasis(rt, Y, Zr);
  rig.quaternion.setFromRotationMatrix(rot);
  U.toRigN.value.setFromMatrix4(rot).transpose();
  const group = new Group();
  group.add(rig);

  const inv = new Matrix4(), cw = new Vector3(), o3 = new Vector3();
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value - U.t0.value;
    const rb = R * (RB * S / R) ** ss(0.12, 0.65, f);
    U.rb.value = rb;
    rig.scale.setScalar(rb);
    // The ship rolls; the lantern keeps to the plumb, so it swings over the table.
    const w = 2 * Math.PI * t / ROLLT;
    lan.rotation.set(0.03 * Math.sin(w + 1.3), 0.09 * Math.sin(w), 0);
    U.moon.value.set(0.9 * Math.sin(w + 1.2), 0.25 * Math.sin(w + 2.0));
    U.flick.value = 1 + 0.035 * Math.sin(t * 11.3) + 0.025 * Math.sin(t * 17.9 + 1) + 0.02 * Math.sin(t * 5.1);
    rig.updateMatrixWorld(true);
    U.LP.value.set(0, 0, -DROP).applyEuler(lan.rotation).add(lan.position);
    inv.copy(rig.matrixWorld).invert();
    U.toRig.value.copy(inv);
    cw.copy(cam.position);
    U.camL.value.copy(cw).applyMatrix4(inv);
    U.pxL.value = U.px.value * cw.distanceTo(rig.getWorldPosition(o3)) / rb;
  };
  const enter = (t: number) => { U.t0.value = t; };
  return { id: 'dragons', group, U, frame, enter, hideMirror: true };
}
