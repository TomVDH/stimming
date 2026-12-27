// Load order: post/chain runs first.
import '../post/chain.ts';
import { BufferGeometry, CatmullRomCurve3, Color, DataTexture, DirectionalLight, Float32BufferAttribute, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, Vector3 } from 'three';
import { disposeTree, onLeave, scene } from '../setup.ts';

/* ---------- the land: an alpine peak in boreal forest, the camera's ridge, the road ---------- */
// Scene axes: +Y is up, -Z is north, +X is east.
// Azimuth runs from north through east, as in core/sky.ts.
// The peak follows the Pic du Midi de Bigorre: a rock pyramid with arêtes.
// It stands alone, over deep land on three sides.
// Source: Wikimedia Commons photos of the observatory and its peak.
// Boreal forest covers the slopes up to a ragged treeline.

// The complex stands on level pads cut into the summit's rock.
// The summit's top is the origin.
// Other modules keep clear of the summit within this radius.
export const CLEAR = 54;
// The camera's ridge lies far north of the peak, across a wide forested valley.
// From there the summit stands on the horizon.
export const RISE = { x: 0, z: -415 };
// The wide eye stands this high over the ridge.
export const EYE_H = 43;

const sstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// A hash of a lattice point and a seed, in [0, 1).
function hash(i: number, j: number, s: number): number {
  const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
// Smooth value noise in [0, 1).
export function vnoise(x: number, y: number, s: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const n0 = hash(i, j, s) + (hash(i + 1, j, s) - hash(i, j, s)) * a;
  const n1 = hash(i, j + 1, s) + (hash(i + 1, j + 1, s) - hash(i, j + 1, s)) * a;
  return n0 + (n1 - n0) * b;
}
// Sharp ridges in [0, 1]: rock ribs with gullies between.
function ridged(x: number, y: number, s: number): number {
  let sum = 0, amp = 0.5, w = 1;
  for (let i = 0; i < 4; i++) {
    const n = 1 - Math.abs(vnoise(x, y, s) * 2 - 1);
    sum += amp * n * n * w;
    w = Math.min(1, n * 1.6);
    x = x * 2.03 + 13.7; y = y * 2.03 + 5.3; amp *= 0.5;
  }
  return sum / 0.94;
}
const angDiff = (a: number, b: number): number => {
  let d = (a - b) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

// The peak's arêtes: azimuth, width in radians, strength.
// The north-east arête is broad; the road climbs beside it.
const ARETES = [[62, 0.5, 0.5], [195, 0.25, 0.2], [285, 0.25, 0.22]].map(([a, w, k]) => ({ a: a * Math.PI / 180, w, k }));
// The peak: height, the rounding radius of its top, foot radius.
// A broad top gives the complex room; the flanks run at about 34 degrees.
const PEAK = 220, CAP = 90, FOOT = 520;

// Knolls on the summit crest: x, z, height and width in metres.
// The big dome takes the highest; the classic dome a lower one to the east.
// A saddle between them holds the ops building; a shoulder to the west holds the dish.
const KNOLLS: [number, number, number, number][] = [[-12, -6, 7, 26], [42, -12, 3.5, 16], [18, 6, -4, 14], [-40, 4, 1.5, 18]];

// The camera's ridge runs east-west to the north.
const northShape = (x: number, z: number): number => Math.exp(-(((z - RISE.z + 15) / 73) ** 2)) * Math.exp(-((x / 700) ** 2));

// The land without the camera's ridge.
function lowLand(x: number, z: number): number {
  const r = Math.hypot(x, z), th = Math.atan2(x, -z);
  let ar = 0;
  for (const A of ARETES) ar = Math.max(ar, A.k * Math.exp(-((angDiff(th, A.a) / A.w) ** 2)));
  // The top rounds over smoothly, so the summit is a crest, not a plateau.
  // Near the top the crest runs east-west, as on La Silla's ridge.
  const sx = 1 - 0.45 * Math.exp(-((r / 220) ** 2));
  const rr = Math.hypot(x * sx, z) * (1 - ar), d = Math.sqrt(rr * rr + CAP * CAP) - CAP;
  const peak = PEAK * Math.max(0, 1 - d / FOOT) ** 1.6;
  // The peak stands alone: deep land surrounds it on the east, south and west.
  // The camera's ridge to the north stays.
  const north01 = Math.exp(-((th / 0.9) ** 2));
  const moat = -100 * Math.exp(-(((r - 560) / 160) ** 2)) * (1 - north01);
  // A wide valley lies between the camera's ridge and the peak.
  const valley = -60 * Math.exp(-(((z + 340) / 110) ** 2)) * Math.exp(-((x / 900) ** 2));
  // Rock ribs and gullies cover the slopes, not the summit.
  // The back country takes broader, deeper ribs.
  const rough = (26 + 16 * sstep(700, 1500, z)) * ridged(x / 120 + 3, z / 120 + 7, 11) * sstep(80, 180, r);
  const fine = 5 * (vnoise(x / 22, z / 22, 3) - 0.5);
  // Oblique seams divide the north face into slate buttresses.
  const scarp = sstep(30, 80, -z) * (1 - sstep(125, 240, r));
  const seam = x + z * 0.41 + (scarp && 9 * vnoise(x / 34, z / 39, 83));
  const escarpment = scarp && scarp * (18 * ridged(seam / 32, z / 76, 31) + 3 * ridged(seam / 7, z / 18, 15) - 8);
  // Knolls along the crest carry the domes; the ops building sits in the saddle.
  let knolls = 0;
  for (const [kx, kz, kh, kw] of KNOLLS) knolls += kh * Math.exp(-(((x - kx) ** 2 + (z - kz) ** 2) / (kw * kw)));
  knolls *= 1 - sstep(110, 150, r);
  // Rock outcrops break up the summit between the pads.
  const crag = r > 140 ? 0 : 6 * ridged(x / 22 + 1, z / 22 + 2, 4) ** 2 * (1 - sstep(100, 140, r));
  const local = peak + moat + valley + rough + fine + knolls + crag + escarpment;
  if (z < 600) return local;
  // Two forested ridges recede behind the peak, out of the valley mist.
  // The height haze fills the deep land between them, so each ridge reads as a layer.
  const edge = 1 - sstep(1150, 1550, Math.abs(x));
  // Ridged noise gives them peaks, cols and spurs, not smooth swells.
  // Their crests stay under the summit's skyline.
  const crest = 0.6 + 0.55 * ridged(x / 330 + 11, z / 330 + 3, 21);
  const mid1 = 105 * Math.exp(-(((z - 1350) / 170) ** 2)) * (0.7 + 0.3 * Math.sin(x / 310 + 1.3)) * crest * edge;
  const mid2 = 170 * Math.exp(-(((z - 2350) / 240) ** 2)) * (0.65 + 0.35 * Math.sin(x / 430 + 2.4)) * crest * edge;
  return local + mid1 + mid2;
}
// The ridge's crest stands this far under the summit.
// The eye, EYE_H over it, then sees the summit on the horizon.
const RIDGE_UNDER = 26;
const NORTH_A = (lowLand(0, 0) - RIDGE_UNDER - lowLand(RISE.x, RISE.z)) / northShape(RISE.x, RISE.z);
function base(x: number, z: number): number {
  return lowLand(x, z) + NORTH_A * northShape(x, z);
}
const TOP0 = base(0, 0);

// A buttress on the north face carries the switchbacks at about 30 degrees.
function raw(x: number, z: number): number {
  const h = base(x, z);
  const mask = Math.exp(-(((x - 115) / 90) ** 2)) * sstep(-10, -40, z);
  const apron = TOP0 - 6 - 0.6 * Math.max(0, -z - 30);
  const shelf = h + mask * Math.max(0, apron - h);
  // Shallow, dipping beds break the smooth slope above the tree line.
  if (z > -20 || z < -180 || Math.abs(x) > 205) return shelf;
  const joint = vnoise((x + z * 0.41) / 3.4, z / 5, 301);
  const bed = (shelf - x * 0.14) / 2.2 + joint * 0.42;
  const t = bed - Math.floor(bed);
  return shelf + (sstep(0.4, 0.66, t) - t + joint - 0.5) * 1.45 * sstep(20, 45, -z);
}
// The summit's height: the complex's origin.
export const TOP = raw(0, 0);

/* ---------- the building pads ---------- */
// Each building stands on its own level pad.
// A pad takes the rock's height at its centre, so the pads step down the crest.
// x, z: the centre; ax, az: half-sizes in metres; y: the pad's height.
export type Pad = { x: number; z: number; ax: number; az: number; y: number };
const pad = (x: number, z: number, ax: number, az: number): Pad => ({ x, z, ax, az, y: Math.round(raw(x, z) * 2) / 2 });
export const PADS = {
  big: pad(-12, -6, 16, 16), classic: pad(42, -12, 8, 8), ops: pad(18, 7, 15, 7.5), east: pad(42, 6, 5, 5),
  north: pad(-36, -16, 4.5, 4.5), dish: pad(-36, 9, 6.5, 6.5), mast: pad(4, -21, 3, 3),
};
// The upper floor looks over the saddle to the north.
PADS.ops.y = PADS.classic.y - 1;
const PAD_LIST = Object.values(PADS);
// A pad's edge runs out into the rock over this many metres.
// A short edge gives a crisp cut face above a pad and a fill bank below it.
const PAD_EDGE = 2.5;
// 1 on a pad, 0 off it.
function padW(p: Pad, x: number, z: number): number {
  const e = ((Math.abs(x - p.x) / p.ax) ** 4 + (Math.abs(z - p.z) / p.az) ** 4) ** 0.25;
  return 1 - sstep(1, 1 + PAD_EDGE / Math.min(p.ax, p.az), e);
}
function onPad(x: number, z: number): number {
  let w = 0;
  for (const p of PAD_LIST) w = Math.max(w, padW(p, x, z));
  return w;
}
function landNoRoad(x: number, z: number): number {
  let h = raw(x, z);
  for (const p of PAD_LIST) { const w = padW(p, x, z); if (w > 0) h += (p.y - h) * w; }
  return h;
}

/* ---------- the road: switchbacks up the buttress ---------- */
// Each leg follows the slope at its own height.
// Hairpins join the legs at their ends.
// Under the last leg the road runs down the valley to the west.
export const ROAD_W = 5;
// The legs: count, top height, drop per leg, west end, east end.
const LEGS = 6, LEG_DH = 19, LEG_XA = 45, LEG_XB = 165;

// The z of the crest at this x: the highest point north of the summit.
function crestZ(x: number): number {
  let bz = -10, bh = -1e9;
  for (let z = -10; z >= -160; z -= 2) { const h = raw(x, z); if (h > bh) { bh = h; bz = z; } }
  return bz;
}
// The first leg starts a little under the crest at its west end.
const LEG_H0 = raw(LEG_XA, crestZ(LEG_XA)) - 8;
// The z on the north face where the land stands at height h.
function faceZ(x: number, h: number): number {
  let lo = crestZ(x), hi = -280;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (raw(x, m) > h) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function roadKnots(): Vector3[] {
  const k: Vector3[] = [];
  // From the operations pad, down off the crest to the north-east.
  k.push(new Vector3(8, PADS.ops.y, -1), new Vector3(24, raw(24, -20), -20), new Vector3(38, raw(38, -38), -38));
  for (let i = 0; i < LEGS; i++) {
    const east = i % 2 === 0, xa = LEG_XA + 4 * i, xb = LEG_XB + 4 * i;
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, x = east ? xa + (xb - xa) * t : xb - (xb - xa) * t, h = LEG_H0 - LEG_DH * (i + t);
      k.push(new Vector3(x, h, faceZ(x, h)));
    }
    // The hairpin bulges past the leg's end.
    if (i < LEGS - 1) {
      const x = east ? xb + 12 : xa - 12, h = LEG_H0 - LEG_DH * (i + 1);
      k.push(new Vector3(x, h, faceZ(x, h) - 4));
    }
  }
  // Down the valley to the west, out of view.
  for (const [x, z] of [[10, -232], [-80, -240], [-220, -232], [-420, -215], [-700, -200]]) k.push(new Vector3(x, raw(x, z), z));
  return k;
}
// The road's centre line, about every 3 m, with its height.
export const ROAD: Vector3[] = (() => {
  const c = new CatmullRomCurve3(roadKnots(), false, 'centripetal');
  return c.getSpacedPoints(Math.round(c.getLength() / 3));
})();

/* ---------- the summit's spur tracks ---------- */
// Gravel tracks branch from the road to the pads, as on real summits.
export const SPUR_W = 4;
// A track through x, z points, from height y0 to y1, eased along its length.
function spur(pts: [number, number][], y0: number, y1: number): Vector3[] {
  const c = new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
  const out = c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / 2)));
  out.forEach((p, i) => { const t = i / (out.length - 1); p.y = y0 + (y1 - y0) * t * t * (3 - 2 * t); });
  return out;
}
export const SPURS: Vector3[][] = [
  // To the classic dome on its east knoll.
  spur([[10, -3], [24, -7], [35, -11]], PADS.ops.y, PADS.classic.y),
  // Along the big dome's north side to the west enclosure.
  spur([[4, -24], [-12, -27], [-28, -24], [-35, -18]], PADS.mast.y, PADS.north.y),
  // Down the west shoulder to the dish.
  spur([[-38, -12], [-42, -2], [-38, 4]], PADS.north.y, PADS.dish.y),
];

// Road and track segments sorted into 24 m cells, so a lookup checks few segments.
// Each entry is a track index and a segment index.
const TRACKS: { pts: Vector3[]; w: number }[] = [{ pts: ROAD, w: ROAD_W }, ...SPURS.map(pts => ({ pts, w: SPUR_W }))];
const CELL = 24, REACH = ROAD_W / 2 + 12;
const cells = new Map<number, [number, number][]>();
const cellKey = (i: number, j: number): number => (i + 1000) * 4000 + (j + 1000);
TRACKS.forEach((tr, k) => {
  for (let s = 0; s + 1 < tr.pts.length; s++) {
    const a = tr.pts[s], b = tr.pts[s + 1];
    const i0 = Math.floor((Math.min(a.x, b.x) - REACH) / CELL), i1 = Math.floor((Math.max(a.x, b.x) + REACH) / CELL);
    const j0 = Math.floor((Math.min(a.z, b.z) - REACH) / CELL), j1 = Math.floor((Math.max(a.z, b.z) + REACH) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = cellKey(i, j), list = cells.get(key);
      if (list) list.push([k, s]); else cells.set(key, [[k, s]]);
    }
  }
});
// The nearest road or track point within REACH: its distance, the track's height there and its width.
function nearRoad(x: number, z: number): { d: number; y: number; w: number } {
  const list = cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
  let best = Infinity, y = 0, w = ROAD_W;
  if (!list) return { d: best, y, w };
  for (const [k, s] of list) {
    const pts = TRACKS[k].pts, a = pts[s], b = pts[s + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    const px = a.x + dx * t - x, pz = a.z + dz * t - z, d = Math.hypot(px, pz);
    if (d < best) { best = d; y = a.y + (b.y - a.y) * t; w = TRACKS[k].w; }
  }
  return { d: best, y, w };
}
// Distance in metres from a point to the road's centre line.
// Points far from the road give Infinity.
export function roadDist(x: number, z: number): number {
  return nearRoad(x, z).d;
}

// Ground height in metres at a point.
// The road cuts a flat bench into the slope; its banks run out over 10 m.
// A track's narrower bench runs out over 6 m.
export function hillHeight(x: number, z: number): number {
  const h = landNoRoad(x, z), r = nearRoad(x, z);
  if (r.d > REACH) return h;
  const reach = r.w === ROAD_W ? REACH - 1 : r.w / 2 + 6.5;
  const w = 1 - sstep(r.w / 2 + 0.6, reach, r.d);
  return h + (r.y - h) * w;
}

// The summit's top: the complex's origin.
export const SITE = new Vector3(0, TOP, 0);

/* ---------- the ground's colours ---------- */
// Linear colours under starlight.
// Forest floor and meadow, rock, snow, the platform's concrete, the road's banks.
const MEADOW = new Color(0.025, 0.042, 0.038), ROCK = new Color(0.067, 0.065, 0.061);
const SCREE = new Color(0.048, 0.046, 0.041), SNOW = new Color(0.24, 0.26, 0.28), GRAVEL = new Color(0.1, 0.097, 0.09);
const BANK = new Color(0.12, 0.11, 0.095);
// Rock shows above this height; meadow and forest below.
export const TREELINE = TOP - 35;

// Grid lines from lo to hi.
// They are dense at 0 and sparse at the ends.
// n0 and n1 are the steps on each side of 0.
function axis(lo: number, hi: number, n0: number, n1: number): number[] {
  const warp = (u: number) => 0.12 * u + 0.88 * u ** 5;
  const out: number[] = [];
  for (let i = n0; i > 0; i--) out.push(lo * warp(i / n0));
  for (let i = 0; i <= n1; i++) out.push(hi * warp(i / n1));
  return out;
}

// One mesh holds all the land in view.
// Sub-metre steps at the summit resolve abutments and road banks.
// The mesh reaches the second ridge behind the peak.
function landMesh(): BufferGeometry {
  const xs = axis(-1600, 1600, 204, 204), zs = axis(-700, 2900, 160, 112);
  const p: number[] = [], idx: number[] = [];
  for (const z of zs) for (const x of xs) p.push(x, hillHeight(x, z), z);
  const row = xs.length;
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < row - 1; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Each vertex takes a colour from its slope, height and facing.
  const n = g.getAttribute('normal'), col: number[] = [], uv: number[] = [], c = new Color();
  for (let i = 0; i < n.count; i++) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], ny = n.getY(i), nz = n.getZ(i);
    // Follow the bedding down steep faces as well as across the terraces.
    uv.push((x + z * 0.34) / 39, (y + z * 0.63 - x * 0.2) / 26);
    const ragged = (vnoise(x / 18, z / 18, 7) - 0.5) * 24;
    // Steep ground and ground over the treeline is rock.
    const rock = Math.max(sstep(0.8, 0.62, ny), sstep(TREELINE - 6, TREELINE + 10, y + ragged));
    c.copy(MEADOW).lerp(SCREE, sstep(0.88, 0.72, ny) * 0.6).lerp(ROCK, rock);
    // Snow lies in the north gullies high on the peak.
    // The gullies run downhill, so the noise stretches up and down the slope.
    const gully = vnoise(x / 6, (y + z * 0.2) / 26, 9);
    // The summit round the complex stays clear of snow.
    const snow = sstep(55, 89, Math.hypot(x, z)) * sstep(TREELINE - 25, TREELINE + 5, y) * sstep(0.1, -0.43, nz) * sstep(0.56, 0.74, gully) * sstep(0.48, 0.7, ny);
    const fracture = vnoise((x + z * 0.41) / 3, y / 7, 36);
    const bed = Math.sin(y * 2.8 - x * 0.67 + fracture * 3);
    c.multiplyScalar(0.58 + 0.58 * fracture + 0.16 * bed).lerp(SNOW, snow);
    // The road's cut banks show bare earth, so the switchbacks read from afar.
    const bank = 1 - sstep(ROAD_W / 2, REACH, nearRoad(x, z).d);
    c.lerp(BANK, bank * 0.75);
    // The pads are poured concrete.
    c.lerp(GRAVEL, onPad(x, z));
    const contact = Math.min(Math.hypot(x - PADS.big.x, z - PADS.big.z) - 12.6,
      Math.hypot(x - PADS.classic.x, z - PADS.classic.z) - 5);
    c.multiplyScalar(0.26 + 0.74 * sstep(-0.2, 2.8, contact));
    // Shade crevices where the shoulders on either side stand above the bed.
    if (Math.abs(x) < 170 && z > -155 && z < 0) {
      const hollow = p[(i - 2) * 3 + 1] + p[(i + 2) * 3 + 1] - 2 * y;
      c.multiplyScalar(1 - 0.58 * sstep(0.25, 3.4, hollow));
    }
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}
// A small repeat of brittle slate chips. The mip chain averages distant scree.
function slate(): DataTexture {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4;
    const grain = hash(i, j, 93), split = vnoise(i / 8, j / 2, 25);
    const v = Math.min(255, 67 + 117 * grain + 100 * split);
    pixels[k] = pixels[k + 1] = pixels[k + 2] = v;
    pixels[k + 3] = 255;
  }
  const t = new DataTexture(pixels, size, size);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
const ground = new MeshLambertMaterial({ vertexColors: true, map: slate() });
export const hill = new Mesh(landMesh(), ground);
scene.add(hill);

// Jointed slate. Each outcrop has a common strike and several broken beds.
// A bed sinks into the slope. Its exposed lip catches the light above the cut.
function outcrops(): BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  let seed = 731;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const colour = new Color();
  for (let i = 0; i < 3300; i++) {
    const x = (rand() - 0.5) * 345, z = -20 - rand() * 113;
    const size = 0.24 + rand() ** 2.5 * 2.65;
    if (onPad(x, z) || roadDist(x, z) < 4 + size * 1.3) continue;
    const y = hillHeight(x, z);
    if (y < TREELINE - 42 || z > -29 && Math.abs(x) < 50) continue;
    const dip = 0.28 + (rand() - 0.5) * 0.45, a = -0.37 + (rand() - 0.5) * 0.84;
    const ca = Math.cos(a), sa = Math.sin(a);
    const beds = 1 + Math.floor(2 * rand()), sides = 6;
    const corners = Array.from({ length: sides }, (_, j) => {
      const phi = (j + 0.15 + rand() * 0.45) * 2 * Math.PI / sides;
      const w = size * (0.68 + rand() * 0.74);
      return [w * Math.cos(phi), w * Math.sin(phi) * 0.66];
    });
    let h = y - 0.46 * size;
    for (let k = 0; k < beds; k++) {
      const thickness = size * (0.19 + rand() * 0.33), base = pos.length / 3;
      const reach = 1 - 0.3 * k, tone = 0.65 + 0.94 * rand();
      for (let row = 0; row < 3; row++) {
        const scale = reach * [1.16, 1, 0.68][row];
        const height = row === 0 ? h - (k ? thickness * 0.5 : size * 1.7) : h + thickness * (row === 1 ? 0.54 : 1);
        for (const [u, v] of corners) {
          const dx = (u * ca - v * sa) * scale, dz = (v * ca + u * sa) * scale;
          pos.push(x + dx, height + dx * dip + dz * 0.48 + rand() * thickness * 0.52, z + dz);
          colour.copy(ROCK).multiplyScalar(tone * [0.53, 0.92, 1.25][row]).toArray(col, col.length);
        }
      }
      for (let j = 0; j < sides; j++) {
        for (let row = 0; row < 2; row++) {
          const p = base + row * sides, b = p + j, c = p + (j + 1) % sides;
          idx.push(b, b + sides, c, c, b + sides, c + sides);
        }
        const top = base + 2 * sides;
        if (j > 0 && j < sides - 1) idx.push(top, top + j + 1, top + j);
      }
      h += thickness;
    }
  }
  const geo = new BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}
const rocks = new Mesh(outcrops(), new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
scene.add(rocks);

// Flat land past the mesh hides the stars below the horizon.
const flat = new Mesh(new PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: MEADOW }));
flat.position.y = -0.5;
scene.add(flat);
onLeave(() => { disposeTree(hill); disposeTree(rocks); disposeTree(flat); });

// Starlight: a cold, dim sky over a black ground.
// The dusk raises it.
// At night it holds HEMI_I.
export const HEMI_I = 1.22;
export const hemi = new HemisphereLight(new Color(0.38, 0.52, 0.8), new Color(0.054, 0.053, 0.065), HEMI_I);
scene.add(hemi);
// Raking light separates the folded north faces.
const key = new DirectionalLight(new Color(0.74, 0.84, 1), 1.14);
key.position.set(-140, 76, -38);
scene.add(key);
