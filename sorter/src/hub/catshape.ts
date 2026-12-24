// The shape of the sleeping cat, made from soft round parts, with its coat.
// Metres from the belt under its middle; it faces plus z. This file only makes numbers.
import { hash } from './flow.ts';

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const linear = (hex: number): V => [hex >> 16, hex >> 8 & 255, hex & 255].map(v => { const s = v / 255; return s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }) as V;

// Faint bars stay in the black coat, as on a real cat.
const COAT = { base: linear(0x211f1f), dark: linear(0x141313), cream: linear(0x252323), pink: linear(0x4a3a3c), line: linear(0x8d8580), whisker: linear(0xe8e4de) };

// --- The head's own frame: x to its side, y up, z to the nose ---
const HEAD: V = [-0.075, 0.104, 0.128];
const [turn, nod, tip] = [0.2, -0.1, -0.16];
const headZ = unit([Math.sin(turn) * Math.cos(nod), -Math.sin(nod), Math.cos(turn) * Math.cos(nod)]);
const side0 = unit(cross([0, 1, 0], headZ)), up0 = cross(headZ, side0);
const headX = unit(add([side0[0] * Math.cos(tip), side0[1] * Math.cos(tip), side0[2] * Math.cos(tip)], up0, Math.sin(tip))), headY = cross(headZ, headX);
const onHead = (x: number, y: number, z: number): V => add(add(add(HEAD, headX, x), headY, y), headZ, z);
const inHead = (p: V): V => { const d = sub(p, HEAD); return [dot(d, headX), dot(d, headY), dot(d, headZ)]; };
/** The head's frame, for the ears. */
export const FACE = { at: HEAD, x: headX, y: headY, z: headZ };

// --- The parts ---
// A tube from a to b, or a ball with three radii. from: metres of coat before a, for the stripes.
interface Part { set: 'body' | 'leg' | 'head' | 'tail', a: V, b: V, ra: number, rb: number, ball?: V, from: number, long: number, hair: number, way: V, soft: number }
const parts: Part[] = [];
function tube(set: Part['set'], points: [number, number, number, number][], hair: number, soft: number, from = 0) {
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i].slice(0, 3) as V, b = points[i + 1].slice(0, 3) as V, long = Math.hypot(...sub(b, a));
    parts.push({ set, a, b, ra: points[i][3], rb: points[i + 1][3], from, long, hair, way: unit(sub(b, a)), soft });
    from += long;
  }
  return from;
}
const ball = (set: Part['set'], a: V, r: V, hair: number, soft: number, way: V = [0, 0, 0]) => parts.push({ set, a, b: a, ra: 0, rb: 0, ball: r, from: 0, long: 0, hair, way, soft });
// The back goes from the neck, round behind, to the rump.
tube('body', [[-0.1, 0.086, 0.075, 0.06], [-0.15, 0.084, 0.01, 0.083], [-0.125, 0.09, -0.075, 0.094], [-0.04, 0.095, -0.13, 0.102], [0.065, 0.097, -0.115, 0.107], [0.135, 0.09, -0.035, 0.106], [0.15, 0.076, 0.045, 0.09]], 0.021, 0.045);
ball('body', [0, 0.05, -0.01], [0.14, 0.075, 0.12], 0.018, 0.04, [0.6, 0, 0.6]);
// The thigh lies on top of the tucked hind leg.
ball('body', [0.115, 0.078, 0.07], [0.085, 0.072, 0.082], 0.019, 0.014, [-0.5, -0.5, 0.7]);
tube('leg', [[0.12, 0.034, 0.135, 0.034], [0.045, 0.027, 0.165, 0.026], [0.015, 0.026, 0.168, 0.029]], 0.009, 0.012);
// Two front legs lie under the chin.
tube('leg', [[-0.19, 0.045, 0.06, 0.036], [-0.165, 0.031, 0.15, 0.028], [-0.105, 0.028, 0.198, 0.029]], 0.01, 0.012);
tube('leg', [[-0.09, 0.04, 0.1, 0.034], [-0.05, 0.03, 0.17, 0.027], [-0.035, 0.029, 0.196, 0.03]], 0.009, 0.012);
ball('head', HEAD, [0.069, 0.057, 0.06], 0.0085, 0.02);
for (const s of [-1, 1]) {
  ball('head', onHead(0.036 * s, -0.016, 0.018), [0.035, 0.031, 0.034], 0.011, 0.016);
  ball('head', onHead(0.0135 * s, -0.0185, 0.054), [0.0185, 0.0145, 0.0165], 0.005, 0.009);
}
ball('head', onHead(0, -0.004, 0.05), [0.015, 0.016, 0.021], 0.004, 0.016);
ball('head', onHead(0, -0.033, 0.045), [0.017, 0.012, 0.017], 0.006, 0.01);
// The tail goes round the front to the chin.
const TAIL = tube('tail', [[0.2, 0.05, 0.03, 0.034], [0.222, 0.036, 0.105, 0.032], [0.175, 0.031, 0.185, 0.03], [0.095, 0.03, 0.228, 0.03], [0.01, 0.03, 0.244, 0.029], [-0.07, 0.03, 0.25, 0.026], [-0.125, 0.028, 0.243, 0.019]], 0.024, 0.02);

const COUNT_ = parts.length, D = new Float64Array(COUNT_), H = new Float64Array(COUNT_);
const SETS = ['body', 'leg', 'head', 'tail'];
// Each part as flat numbers: the set, the softness, the start, then a ball's radii or a tube's way, length and radii.
const FLAT = new Float64Array(COUNT_ * 12);
parts.forEach((p, i) => FLAT.set([SETS.indexOf(p.set), p.soft, ...p.a, p.ball ? 1 : 0, ...(p.ball ? [...p.ball, 0, 0, 0] : [...p.way, p.long, p.ra, p.rb])], i * 12));
const [hx, hy, hz] = [headX, headY, headZ].map(v => new Float64Array(v));
const smin = (a: number, b: number, k: number) => { const d = a > b ? a - b : b - a, m = a < b ? a : b; if (d >= k) return m; const h = (k - d) / k; return m - h * h * k / 4; };
/** The distance to the cat's skin, negative inside. */
export function skinAt(x: number, y: number, z: number): number {
  let body = 1, leg = 1, head = 1, tail = 1;
  for (let i = 0, o = 0; i < COUNT_; i++, o += 12) {
    const set = FLAT[o], dx = x - FLAT[o + 2], dy = y - FLAT[o + 3], dz = z - FLAT[o + 4], a = FLAT[o + 6], b = FLAT[o + 7], c = FLAT[o + 8];
    let d: number;
    if (FLAT[o + 5]) {
      const own = set === 2;
      const u = (own ? dx * hx[0] + dy * hx[1] + dz * hx[2] : dx) / a, v = (own ? dx * hy[0] + dy * hy[1] + dz * hy[2] : dy) / b, w = (own ? dx * hz[0] + dy * hz[1] + dz * hz[2] : dz) / c;
      const k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt(u * u / a / a + v * v / b / b + w * w / c / c);
      d = k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(a, b, c);
    } else {
      const long = FLAT[o + 9], h = H[i] = clamp((dx * a + dy * b + dz * c) / long), f = h * long, u = dx - a * f, v = dy - b * f, w = dz - c * f;
      d = Math.sqrt(u * u + v * v + w * w) - FLAT[o + 10] - (FLAT[o + 11] - FLAT[o + 10]) * h;
    }
    D[i] = d;
    const soft = FLAT[o + 1];
    if (set === 0) body = smin(body, d, soft); else if (set === 1) leg = smin(leg, d, soft); else if (set === 2) head = smin(head, d, soft); else tail = smin(tail, d, soft);
  }
  const all = smin(smin(smin(body, leg, 0.012), head, 0.016), tail, 0.006);
  // The belt presses the bottom flat.
  return -smin(-all, y - 0.003, 0.012);
}
const EPS = 0.0015;
const outAt = ([x, y, z]: V): V => unit([
  skinAt(x + EPS, y, z) - skinAt(x - EPS, y, z), skinAt(x, y + EPS, z) - skinAt(x, y - EPS, z), skinAt(x, y, z + EPS) - skinAt(x, y, z - EPS),
]);

// Smooth noise, zero to one, from a table.
const GRAIN = Float32Array.from({ length: 512 }, (_, i) => hash(i, 3, 1));
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (v: number) => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j), w = s(z - k);
  const at = (a: number, b: number, c: number) => GRAIN[(i + a) * 73 + (j + b) * 179 + (k + c) * 283 & 511];
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
}

interface Coat { color: V, way: V, hair: number, breath: number, tail: number }
// The coat at a point on the skin: near parts share its colour and the way its hair lies.
function coatAt(p: V): Coat {
  skinAt(...p);
  let near = 1, total = 0, hair = 0, breath = 0, tail = 0, dark = 0, cream = 0, way: V = [0, 0, 0];
  for (const d of D) near = Math.min(near, d);
  const n = noise(p[0] * 34, p[1] * 34, p[2] * 34) - 0.5, h = inHead(p);
  parts.forEach((q, i) => {
    const w = Math.exp((near - D[i]) / 0.006);
    if (w < 1e-3) return;
    total += w; hair += w * q.hair;
    const s = q.from + H[i] * q.long;
    if (q.set === 'body') {
      // Bands go over the back and end before the belly.
      const bands = q.ball ? 0.55 * ramp(0.1, 0.7, Math.sin((p[0] - p[2]) * 105 + n * 5)) : ramp(-0.05, 0.6, Math.sin(s * 118 + n * 4.6));
      dark += w * bands * ramp(0.035, 0.085, p[1]);
      breath += w * ramp(0.03, 0.13, p[1]) * (q.ball ? 0.7 : ramp(0.05, 0.16, s) * (1 - 0.6 * ramp(0.4, 0.5, s)));
    } else if (q.set === 'tail') {
      dark += w * ramp(-0.1, 0.5, Math.sin(s * 150 + n * 2)) * (1 - ramp(TAIL - 0.075, TAIL - 0.055, s));
      cream += w * ramp(TAIL - 0.075, TAIL - 0.055, s + n * 0.02);
      tail += w * ramp(TAIL - 0.24, TAIL, s);
    } else if (q.set === 'leg') {
      cream += w * ramp(q.long * 0.2, q.long, s - q.from + n * 0.02) * (q.from > 0 ? 1 : 0);
      dark += w * 0.5 * ramp(0.2, 0.7, Math.sin(s * 150)) * (q.from > 0 ? 0 : 1);
    } else {
      // Lines go back over the brow; two more go out from each eye.
      const brow = ramp(0.016, 0.03, h[1] + n * 0.006) * ramp(0.1, 0.65, Math.cos(h[0] * 400 + n)) * (1 - ramp(0.03, 0.04, Math.abs(h[0])));
      const cheek = ramp(0.034, 0.044, Math.abs(h[0])) * ramp(0.15, 0.7, Math.cos((h[1] - 0.004 - 0.2 * Math.abs(h[0])) * 300)) * ramp(-0.03, -0.016, h[1]);
      dark += w * Math.max(brow, 0.85 * cheek);
      cream += w * ramp(0.022, 0.034, h[2] + n * 0.008) * ramp(0.002, -0.01, h[1] - 0.012 * ramp(0.02, 0, Math.abs(h[0])));
      // Hair lies back from the nose.
      const back = sub(p, onHead(0, -0.012, 0.075));
      way = add(way, unit(back), w);
      return;
    }
    way = add(way, q.way, w);
  });
  // The chest and the belly are pale.
  const base = blend(blend(COAT.base, COAT.dark, clamp(dark / total) * 0.88), COAT.cream, clamp(cream / total));
  const shade = 0.9 + 0.36 * (noise(p[0] * 70 + 9, p[1] * 70, p[2] * 70) - 0.35);
  return { color: [base[0] * shade, base[1] * shade, base[2] * shade], way, hair: hair / total, breath: breath / total, tail: tail / total };
}
// How open a point is to the light: the skin near it hides the rest.
function openAt(p: V, n: V) {
  let shut = 0;
  for (const h of [0.012, 0.03, 0.06]) shut += Math.max(0, h - skinAt(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h;
  return (1 - 0.8 * Math.min(1, shut / 2.2)) * mix(0.45, 1, ramp(-0.01, 0.055, p[1] + 0.02 * n[1]));
}

// --- The mesh ---
export interface Shape { position: Float32Array, normal: Float32Array, color: Float32Array, move: Float32Array, index: Uint32Array, skin: number }
class Pen {
  position: number[] = []; normal: number[] = []; color: number[] = []; move: number[] = []; index: number[] = [];
  /** Adds a point; move has the way it goes with a breath, and its share of the tail's swing. */
  dot(p: V, n: V, c: V, go: V = [0, 0, 0], tail = 0) {
    this.position.push(...p); this.normal.push(...n); this.color.push(...c); this.move.push(...go, tail);
    return this.position.length / 3 - 1;
  }
  done(skin: number): Shape {
    return { position: new Float32Array(this.position), normal: new Float32Array(this.normal), color: new Float32Array(this.color), move: new Float32Array(this.move), index: new Uint32Array(this.index), skin };
  }
}
// The same numbers on every visit.
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const BREATH = 0.0085;

// One hair: a thin blade that both sides show.
function hair(pen: Pen, p: V, n: V, way: V, long: number, wide: number, lift: number, c: V, go: V, tail: number) {
  const flat = add(way, n, -dot(way, n)), dir = unit(add(add(unit(flat), n, lift), [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.55));
  const across = unit(cross(dir, n)), end = add(p, dir, long), tone = 0.86 + 0.3 * rnd();
  end[1] = Math.max(0.002, end[1]);
  const lit = unit(add(add(n, dir, 0.22), [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.35));
  const low: V = [c[0] * 0.66, c[1] * 0.62, c[2] * 0.58], high: V = [c[0] * 1.14 * tone, c[1] * 1.14 * tone, c[2] * 1.14 * tone];
  const a = pen.dot(add(p, across, -wide / 2), lit, low, go, tail), b = pen.dot(add(p, across, wide / 2), lit, low, go, tail), e = pen.dot(end, lit, high, go, tail);
  pen.index.push(a, b, e, b, a, e);
}

const CELL = 0.0085, LOW: V = [-0.3, -0.008, -0.275], COUNT = [70, 28, 69];
/** The body: the skin, the face, then the hair. HAIRS is the count of hairs. */
export function catBody(HAIRS: number): Shape {
  const pen = new Pen(), [nx, ny, nz] = COUNT, row = nx + 1, floor = row * (ny + 1);
  const field = new Float32Array(floor * (nz + 1)), ids = new Int32Array(field.length).fill(-1);
  const at = (i: number, j: number, k: number) => i + j * row + k * floor;
  const read = (i: number, j: number, k: number) => skinAt(LOW[0] + i * CELL, LOW[1] + j * CELL, LOW[2] + k * CELL), B = 4, reach = B * CELL;
  // A block far from the skin takes one value, which saves most of the work.
  for (let k = 0; k <= nz; k += B) for (let j = 0; j <= ny; j += B) for (let i = 0; i <= nx; i += B) {
    const mid = read(i + (B - 1) / 2, j + (B - 1) / 2, k + (B - 1) / 2), far = Math.abs(mid) > 1.3 * reach;
    for (let w = k; w < Math.min(k + B, nz + 1); w++) for (let v = j; v < Math.min(j + B, ny + 1); v++) for (let u = i; u < Math.min(i + B, nx + 1); u++) field[at(u, v, w)] = far ? mid : read(u, v, w);
  }
  const open: number[] = [];
  // One point in each cell that the skin goes through.
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let hits = 0, x = 0, y = 0, z = 0;
    for (let e = 0; e < 12; e++) {
      const axis = e >> 2, u = e & 1, v = e >> 1 & 1, o = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0];
      const a = field[at(i + o[0], j + o[1], k + o[2])], b = field[at(i + o[0] + +(axis === 0), j + o[1] + +(axis === 1), k + o[2] + +(axis === 2))];
      if (a < 0 === b < 0) continue;
      const t = a / (a - b);
      hits++; x += o[0] + (axis === 0 ? t : 0); y += o[1] + (axis === 1 ? t : 0); z += o[2] + (axis === 2 ? t : 0);
    }
    if (!hits) continue;
    let p: V = [LOW[0] + (i + x / hits) * CELL, LOW[1] + (j + y / hits) * CELL, LOW[2] + (k + z / hits) * CELL];
    // Two steps bring the point onto the skin.
    for (let r = 0; r < 2; r++) p = add(p, outAt(p), -skinAt(...p));
    const n = outAt(p), coat = coatAt(p), light = openAt(p, n), c = coat.color;
    open.push(light);
    ids[at(i, j, k)] = pen.dot(p, n, [c[0] * light * 0.8, c[1] * light * 0.78, c[2] * light * 0.75], [n[0] * BREATH * coat.breath, n[1] * BREATH * coat.breath, n[2] * BREATH * coat.breath], coat.tail);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) pen.index.push(a, c, b, a, d, c); else pen.index.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const v = field[at(i, j, k)] < 0;
    if (v !== field[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !v);
    if (v !== field[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !v);
    if (v !== field[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !v);
  }
  const skinIndex = pen.index.slice(), marks = face(pen), skin = pen.index.length;
  coatOver(pen, skinIndex, open, HAIRS, marks);
  return pen.done(skin);
}

// The point of the face straight behind x and y of the head's frame.
function onFace(x: number, y: number): V {
  let z = 0.12;
  for (let i = 0; i < 40; i++) { const d = skinAt(...onHead(x, y, z)); z -= d * 0.8; if (Math.abs(d) < 1e-5) break; }
  return onHead(x, y, z);
}
// Closed eyes, a nose, a mouth and whiskers. Gives back the points that hair must not cover.
function face(pen: Pen): V[] {
  const marks: V[] = [];
  const line = (points: [number, number][], thick: number, c: V, lift = 0) => {
    const path = points.map(([x, y]) => onFace(x, y)), ring: number[][] = [];
    path.forEach((p, i) => {
      const way = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])), n = outAt(p), u = unit(cross(way, n)), r = thick * Math.sqrt(Math.max(0.12, 1 - (2 * i / (path.length - 1) - 1) ** 4));
      ring.push([...Array(6).keys()].map(k => { const a = k * Math.PI / 3, o = add([n[0] * Math.cos(a), n[1] * Math.cos(a), n[2] * Math.cos(a)], u, Math.sin(a)); return pen.dot(add(add(p, n, lift), o, r), o, c); }));
      marks.push(p);
    });
    for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < 6; k++) { const m = (k + 1) % 6; pen.index.push(ring[i][k], ring[i + 1][k], ring[i][m], ring[i][m], ring[i + 1][k], ring[i + 1][m]); }
  };
  const along = (n: number, f: (t: number) => [number, number]) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
  for (const s of [-1, 1]) {
    line(along(13, t => { const u = 2 * t - 1; return [s * (0.029 + 0.0145 * u), 0.0095 + 0.0008 * u - 0.0072 * (1 - u * u)]; }), 0.0018, COAT.line, 0.0018);
    line(along(8, t => [s * 0.0125 * t, -0.0215 - 0.0055 * Math.sin(t * 2.4)]), 0.001, COAT.line);
    for (let k = 0; k < 4; k++) {
      const p = onFace(s * (0.017 + 0.003 * (k & 1)), -0.0145 - 0.0035 * k), out = unit(add(add([headX[0] * s, headX[1] * s, headX[2] * s], headY, 0.16 - 0.17 * k), headZ, 0.25)), end = add(p, out, 0.062 - 0.004 * k), n = headZ;
      end[1] -= 0.006;
      const a = pen.dot(add(p, headY, 0.0006), n, COAT.whisker), b = pen.dot(add(p, headY, -0.0006), n, COAT.whisker), e = pen.dot(end, n, COAT.whisker);
      pen.index.push(a, b, e, b, a, e);
    }
  }
  // The nose is a small soft triangle.
  const mid = onFace(0, -0.0085), centre = pen.dot(add(mid, headZ, 0.0032), headZ, COAT.pink), rim: number[] = [];
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, r = 0.0064 * (1 + 0.24 * Math.cos(3 * (a - Math.PI / 2 + Math.PI))), x = Math.cos(a) * r * 1.15, y = Math.sin(a) * r * 0.85, o = add([headX[0] * Math.cos(a), headX[1] * Math.cos(a), headX[2] * Math.cos(a)], headY, Math.sin(a));
    rim.push(pen.dot(add(onFace(x, -0.0085 + y), headZ, 0.0006), unit(add(headZ, o, 0.9)), [COAT.pink[0] * 0.8, COAT.pink[1] * 0.75, COAT.pink[2] * 0.75]));
  }
  for (let k = 0; k < 14; k++) pen.index.push(centre, rim[k], rim[(k + 1) % 14]);
  marks.push(mid, onFace(0, -0.0185));
  return marks;
}

// Hair over the skin's triangles, by area; short hair stands closer.
function coatOver(pen: Pen, index: number[], open: number[], count: number, marks: V[]) {
  const P = pen.position, N = pen.normal, read = (list: number[], i: number): V => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
  const sums: number[] = [];
  let sum = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => read(P, index[i + k]));
    const low = Math.max(a[1], b[1], c[1]) < 0.007, small = inHead(a), head = Math.hypot(...small) < 0.085;
    sum += low ? 0 : Math.hypot(...cross(sub(b, a), sub(c, a))) * (head ? 3.2 : 1);
    sums.push(sum);
  }
  let tri = 0;
  for (let i = 0; i < count; i++) {
    const want = (i + rnd()) / count * sum;
    while (sums[tri] < want && tri < sums.length - 1) tri++;
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const id = [0, 1, 2].map(k => index[tri * 3 + k]), of = (list: number[]): V => add(blend(read(list, id[0]), read(list, id[1]), u), sub(read(list, id[2]), read(list, id[0])), v);
    const p = of(P), n = unit(of(N)), coat = coatAt(p), light = open[id[0]] + (open[id[1]] - open[id[0]]) * u + (open[id[2]] - open[id[0]]) * v;
    let room = 1;
    if (coat.hair < 0.016) for (const m of marks) room = Math.min(room, Math.hypot(...sub(p, m)));
    if (room < 0.0042) continue;
    const long = Math.min(coat.hair * (0.65 + 0.7 * rnd()), 0.45 * (room - 0.0042) + 0.001), c = coat.color, b = BREATH * coat.breath;
    hair(pen, add(p, n, -0.0008), n, coat.way, long, coat.hair > 0.012 ? 0.0034 : 0.0021, 0.38, [c[0] * light, c[1] * light, c[2] * light], [n[0] * b, n[1] * b, n[2] * b], coat.tail);
  }
}

/** One ear, with its base at zero: y goes to the tip, z to the open side. */
export function catEar(): Shape {
  const pen = new Pen(), W = 0.029, TALL = 0.055, U = 12, V_ = 12, FOLD = 1.3;
  const sheet = (inner: boolean) => (u: number, v: number): V => {
    const wide = (W - (inner ? 0.0022 : 0)) * Math.sqrt(Math.max(0, 1 - v)) * (1 - 0.18 * v), a = u * FOLD;
    return [wide * Math.sin(a) / Math.sin(FOLD), v * (TALL - (inner ? 0.002 : 0)) - 0.006, -0.021 * (1 - 0.7 * v) * (Math.cos(a) - Math.cos(FOLD)) / (1 - Math.cos(FOLD)) + (inner ? 0.0022 : 0) - 0.008 * v * v];
  };
  for (const inner of [false, true]) {
    const at = sheet(inner), first = pen.position.length / 3;
    for (let j = 0; j <= V_; j++) for (let i = 0; i <= U; i++) {
      const u = 2 * i / U - 1, v = Math.min(0.995, j / V_), p = at(u, v), du = sub(at(u + 0.01, v), at(u - 0.01, v)), dv = sub(at(u, Math.min(0.999, v + 0.01)), at(u, v - 0.01));
      const n = unit(cross(dv, du)), face: V = inner ? [-n[0], -n[1], -n[2]] : n, deep = inner ? mix(0.55, 1, v) * mix(1, 0.8, 1 - Math.abs(u)) : mix(0.7, 1, v);
      const c = inner ? blend(COAT.pink, COAT.cream, 0.25 + 0.4 * Math.abs(u) ** 3) : blend(COAT.base, COAT.dark, 0.35 + 0.5 * v);
      pen.dot(p, face, [c[0] * deep, c[1] * deep, c[2] * deep]);
    }
    for (let j = 0; j < V_; j++) for (let i = 0; i < U; i++) {
      const a = first + j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1;
      if (inner) pen.index.push(a, b, c, b, d, c); else pen.index.push(a, c, b, b, c, d);
    }
  }
  const skin = pen.index.length, out = sheet(false);
  for (let i = 0; i < 1500; i++) {
    const v = 1 - Math.sqrt(1 - rnd() * 0.99), u = 2 * rnd() - 1, p = out(u, v), n = unit(cross(sub(out(u, v + 0.005), out(u, v - 0.005)), sub(out(u + 0.01, v), out(u - 0.01, v))));
    const c = blend(COAT.base, COAT.dark, 0.35 + 0.5 * v), k = mix(0.7, 1, v);
    hair(pen, p, n, [0, 1, 0], 0.006 + 0.003 * rnd(), 0.0018, 0.2, [c[0] * k, c[1] * k, c[2] * k], [0, 0, 0], 0);
  }
  // Long pale hairs grow from both inner edges.
  for (let i = 0; i < 110; i++) {
    const s = i & 1 ? 1 : -1, v = 0.04 + 0.42 * rnd(), p = sheet(true)(s * (0.7 + 0.28 * rnd()), v);
    hair(pen, p, [0, 0, 1], [-s * 0.75, 0.8, 0.2], 0.014 + 0.012 * rnd(), 0.0016, 0.35, COAT.cream, [0, 0, 0], 0);
  }
  return pen.done(skin);
}
/** Where the ears stand on the head, and their turns: out, then open to the side. */
export const EARS = [-1, 1].map(s => ({ at: onHead(0.0385 * s, 0.037, -0.004), lean: -0.42 * s, open: 0.4 * s }));
