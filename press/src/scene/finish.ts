// PBR surface maps for the press, drawn per pixel at start: no image file.
// Each map gets the size of its face, so wear never stretches.
// Maps: colour, ORM (roughness in G, metalness in B) and bump.
import { CanvasTexture, MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import type { Texture } from 'three';
import { room } from '../env.ts';

// Map pixels for one scene unit, and the map side limits.
const PX = 200, MAX = 640, MIN = 32;
// Room maps use fewer pixels: they sit far back, in the fog.
const ROOM_MAX = 384;

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
// Value noise with cx by cy cells, wrapped in both axes.
function noise(cx: number, cy: number, seed: number) {
  cx = Math.max(1, Math.round(cx)); cy = Math.max(1, Math.round(cy));
  const r = rng(seed), g = new Float32Array(cx * cy).map(() => r());
  const at = (x: number, y: number) => g[((y % cy + cy) % cy) * cx + ((x % cx + cx) % cx)];
  return (u: number, v: number) => {
    const x = u * cx, y = v * cy, x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
let cap = MAX;
const side = (units: number) => Math.max(MIN, Math.min(cap, Math.round(units * PX)));
// Fine lines stay under half the map pixels, so they never alias.
const fine = (units: number, per: number) => Math.min(units * per, side(units) / 2.5);
function tex(c: HTMLCanvasElement, srgb: boolean): Texture {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// Three canvases of one size, filled pixel by pixel.
// each() writes colour and ORM, and returns the bump height.
function maps(w: number, h: number, each: (u: number, v: number, col: number[], orm: number[]) => number) {
  const W = side(w), H = side(h);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), oc = mk(), bc = mk();
  const cx = cc.getContext('2d')!, ox = oc.getContext('2d')!, bx = bc.getContext('2d')!;
  const ci = cx.createImageData(W, H), oi = ox.createImageData(W, H), bi = bx.createImageData(W, H);
  const col = [0, 0, 0], orm = [0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    // v runs up the face, as three.js reads a canvas.
    const bump = each((x + 0.5) / W, 1 - (y + 0.5) / H, col, orm);
    ci.data[i] = col[0]; ci.data[i + 1] = col[1]; ci.data[i + 2] = col[2]; ci.data[i + 3] = 255;
    oi.data[i] = 255; oi.data[i + 1] = 255 * orm[0]; oi.data[i + 2] = 255 * orm[1]; oi.data[i + 3] = 255;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = 255 * bump; bi.data[i + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); ox.putImageData(oi, 0, 0); bx.putImageData(bi, 0, 0);
  const o = tex(oc, false);
  return { map: tex(cc, true), roughnessMap: o, metalnessMap: o, bumpMap: tex(bc, false) };
}

// How a face meets its neighbours: a box face has four edges,
// a cylinder side has two, a cap has its round rim.
export type Edges = 'box' | 'band' | 'disc';
// Distance in scene units from a face point to its nearest edge.
function edgeDist(kind: Edges, u: number, v: number, w: number, h: number) {
  if (kind === 'disc') return (0.5 - Math.hypot(u - 0.5, v - 0.5)) * w;
  const ev = Math.min(v, 1 - v) * h;
  return kind === 'band' ? ev : Math.min(Math.min(u, 1 - u) * w, ev);
}

// Machine paint on steel: a satin coat with orange peel, chipped to bare
// metal along the edges, a few knocks inside, grime low on upright faces.
export function paintMaps(rgb: number[], w: number, h: number, seed: number, kind: Edges = 'box', upright = true) {
  const mottle = noise(w * 1.5, h * 1.5, seed), peel = noise(fine(w, 60), fine(h, 60), seed + 1);
  const chip = noise(w * 5, h * 5, seed + 2), chip2 = noise(w * 14, h * 14, seed + 3);
  const knock = noise(w * 9, h * 9, seed + 4), grime = noise(w * 3, h * 3, seed + 5);
  return maps(w, h, (u, v, col, orm) => {
    const e = edgeDist(kind, u, v, w, h);
    const c = 0.6 * chip(u, v) + 0.4 * chip2(u, v);
    // Only edges push the chip noise over the line.
    const at = c + 0.55 * (1 - smooth(0, 0.06, e)) - 0.5;
    const wear = Math.max(smooth(0.68, 0.73, at), smooth(0.83, 0.86, knock(u, v) * 0.5 + c * 0.5));
    // Lifted paint darkens round each chip.
    const rim = smooth(0.6, 0.68, at) * (1 - wear);
    const p = peel(u, v);
    const dirt = smooth(0.55, 0.9, grime(u, v)) * 0.5 + (upright ? 0.5 * (1 - smooth(0, 0.25, v)) : 0);
    const m = 0.95 + 0.08 * mottle(u, v);
    for (let k = 0; k < 3; k++) {
      const paint = rgb[k] * m * (1 - 0.22 * dirt) * (1 - 0.3 * rim);
      const metal = 120 * (0.85 + 0.3 * p);
      col[k] = paint + (metal - paint) * wear;
    }
    orm[0] = 0.48 + 0.08 * p + 0.15 * dirt + (0.3 - 0.48) * wear;
    orm[1] = 0.02 + 0.9 * wear;
    return 0.75 * (1 - wear) + 0.06 * p - 0.1 * rim;
  });
}

// Ground or polished steel: fine lines along u or v, soft satin patches.
// gloss 0 is a ground finish; gloss 1 is hard chrome.
export function steelMaps(w: number, h: number, seed: number, along: 'u' | 'v', gloss: number) {
  const line = along === 'u' ? noise(w * 2, fine(h, 300), seed) : noise(fine(w, 300), h * 2, seed);
  const patch = noise(w * 2, h * 2, seed + 1);
  const base = 0.32 - 0.25 * gloss, spread = 0.16 - 0.1 * gloss;
  return maps(w, h, (u, v, col, orm) => {
    const s = line(u, v), pa = patch(u, v);
    col[0] = col[1] = col[2] = 255 * (0.94 + 0.06 * s);
    orm[0] = base + spread * s + 0.1 * smooth(0.55, 0.9, pa);
    orm[1] = 1;
    return 0.5 + 0.05 * s;
  });
}

// The bed top: surface-ground steel, a dark oil ring where things get crushed,
// rust creeping in from the rim, and gouges from old jobs.
export function bedMaps(w: number, h: number, seed: number) {
  const line = noise(w * 2, fine(h, 320), seed), patch = noise(w * 3, h * 3, seed + 1);
  const rust = noise(w * 10, h * 10, seed + 2), fleck = noise(w * 40, h * 40, seed + 3);
  const r = rng(seed + 4);
  const cuts = Array.from({ length: 10 }, () => ({ x: r(), y: r(), a: r() * Math.PI, l: 0.05 + r() * 0.2 }));
  return maps(w, h, (u, v, col, orm) => {
    const s = line(u, v), e = edgeDist('box', u, v, w, h);
    // Oil soaks the middle, where the work stands.
    const d = Math.hypot((u - 0.5) * w, (v - 0.5) * h);
    const oil = (1 - smooth(0.1, 0.5, d)) * (0.6 + 0.4 * patch(u, v));
    const rr = rust(u, v) * 0.6 + fleck(u, v) * 0.4 + 0.3 * (1 - smooth(0, 0.08, e));
    const rt = 0.85 * smooth(0.74, 0.86, rr);
    // A gouge: a thin dark line.
    let cut = 0;
    for (const c of cuts) {
      const px = (u - c.x) * w, py = (v - c.y) * h;
      const t = px * Math.cos(c.a) + py * Math.sin(c.a), n = -px * Math.sin(c.a) + py * Math.cos(c.a);
      if (t > 0 && t < c.l) cut = Math.max(cut, 1 - smooth(0.0015, 0.004, Math.abs(n)));
    }
    const ox = [112, 62, 34];
    for (let k = 0; k < 3; k++) {
      const steel = [118, 121, 125][k] * (0.96 + 0.05 * s) * (1 - 0.45 * oil) * (1 - 0.5 * cut);
      col[k] = steel + (ox[k] - steel) * rt;
    }
    orm[0] = 0.36 + 0.05 * s - 0.14 * oil + 0.5 * rt;
    orm[1] = 1 - 0.85 * rt;
    return 0.55 + 0.02 * s - 0.3 * cut + 0.08 * rt;
  });
}

// The machine paint: a deep worn blue.
export const PAINT = [26, 52, 78];
export const painted = (m: ReturnType<typeof paintMaps>) => new MeshPhysicalMaterial({
  ...m, roughness: 1, metalness: 1, bumpScale: 1.2,
  clearcoat: 0.22, clearcoatRoughness: 0.5, envMap: room, envMapIntensity: 0.45,
});
// Six paint faces for a box of w by h by d, in three.js face order.
export function paintBox(w: number, h: number, d: number, seed: number) {
  const sideM = painted(paintMaps(PAINT, d, h, seed));
  const topM = painted(paintMaps(PAINT, w, d, seed + 10, 'box', false));
  const frontM = painted(paintMaps(PAINT, w, h, seed + 20));
  return [sideM, sideM, topM, topM, frontM, frontM];
}
// Paint for a cylinder: the side band, then both caps.
export function paintCyl(r: number, h: number, seed: number) {
  const band = painted(paintMaps(PAINT, 2 * Math.PI * r, h, seed, 'band'));
  const cap = painted(paintMaps(PAINT, 2 * r, 2 * r, seed + 10, 'disc', false));
  return [band, cap, cap];
}

// Shop concrete: a 4 by 4 unit tile with mottling, pores, trowel swirls
// and hairline cracks. The floor repeats it.
export const CONCRETE_TILE = 4;
export function concreteMaps(seed: number) {
  cap = ROOM_MAX;
  const T = CONCRETE_TILE, big = noise(T * 1.2, T * 1.2, seed), mid = noise(T * 6, T * 6, seed + 1);
  const pore = noise(fine(T, 70), fine(T, 70), seed + 2), crack = noise(T * 3, T * 3, seed + 3);
  const m = maps(T * 0.8, T * 0.8, (u, v, col, orm) => {
    const b = big(u, v), md = mid(u, v), p = pore(u, v);
    // A crack runs where the crack noise crosses its middle.
    // Only some stretches of the line break through.
    const c = (1 - smooth(0.003, 0.008, Math.abs(crack(u, v) - 0.5))) * smooth(0.6, 0.75, md);
    const dark = 0.18 * smooth(0.5, 0.9, b) + 0.08 * md + 0.2 * smooth(0.82, 0.9, p) + 0.25 * c;
    const g = 96 * (1 - dark);
    col[0] = g * 0.98; col[1] = g; col[2] = g * 1.02;
    // Worn smooth in the dark patches, where boots and oil go.
    orm[0] = 0.88 - 0.25 * smooth(0.55, 0.9, b) + 0.08 * p;
    orm[1] = 0;
    return 0.6 - 0.25 * smooth(0.82, 0.9, p) - 0.4 * c + 0.05 * md;
  });
  cap = MAX;
  for (const t of [m.map, m.roughnessMap, m.bumpMap]) t.wrapS = t.wrapT = RepeatWrapping;
  return m;
}

// The shop wall: painted concrete block, a dark band below, mortar lines.
export function wallMaps(w: number, h: number, seed: number) {
  const grime = noise(w * 0.8, h * 0.8, seed), mot = noise(w * 4, h * 4, seed + 1);
  const BW = 0.8, BH = 0.4, BAND = 1.2;
  cap = ROOM_MAX;
  const m = maps(w, h, (u, v, col, orm) => {
    const x = u * w, y = v * h, row = Math.floor(y / BH);
    const bx = (x + (row % 2) * BW / 2) % BW, by = y % BH;
    const joint = 1 - smooth(0.008, 0.02, Math.min(bx, BW - bx, by, BH - by));
    const g = grime(u, v), low = y < BAND;
    const paint = low ? [30, 34, 33] : [58, 61, 58];
    const k = (0.92 + 0.1 * mot(u, v)) * (1 - 0.25 * smooth(0.5, 0.9, g)) * (1 - 0.15 * joint);
    for (let i = 0; i < 3; i++) col[i] = paint[i] * k;
    orm[0] = low ? 0.55 : 0.8;
    orm[1] = 0;
    return 0.6 - 0.2 * joint + 0.04 * mot(u, v);
  });
  cap = MAX;
  return m;
}

// Sawn spruce: pale early wood, darker late wood bands.
const EARLY = [218, 182, 134], LATE = [168, 120, 74];
// Growth rings a scene unit, across the block.
const RINGS = 32;
// Long grain on a sawn face: ring bands run up the face, wavering a little.
// across: the face's width in scene units; offset shifts the bands per face.
export function grainMaps(w: number, h: number, seed: number, offset: number) {
  const warp = noise(w * 2, h * 1.2, seed), fibre = noise(fine(w, 90), h * 3, seed + 1), stain = noise(w * 2, h * 2, seed + 2);
  return maps(w, h, (u, v, col, orm) => {
    const x = u * w + offset + 0.05 * (warp(u, v) - 0.5);
    const ring = (x * RINGS) % 1;
    // Late wood: a hard narrow band at the end of each ring.
    const late = smooth(0.6, 0.75, ring) * (1 - smooth(0.92, 1, ring));
    const f = fibre(u, v), st = 0.9 + 0.12 * stain(u, v);
    for (let k = 0; k < 3; k++) col[k] = (EARLY[k] + (LATE[k] - EARLY[k]) * late) * st * (0.95 + 0.07 * f);
    orm[0] = 0.72 - 0.1 * late + 0.06 * f;
    orm[1] = 0;
    return 0.5 + 0.12 * late + 0.05 * f;
  });
}
// End grain: rings round a pith off the block, saw marks across.
export function endMaps(w: number, h: number, seed: number) {
  const warp = noise(w * 3, h * 3, seed), saw = noise(w * 2, fine(h, 60), seed + 1);
  return maps(w, h, (u, v, col, orm) => {
    const r = Math.hypot(u * w + 0.35, v * h + 0.55) + 0.02 * (warp(u, v) - 0.5);
    const ring = (r * RINGS) % 1;
    const late = smooth(0.6, 0.75, ring) * (1 - smooth(0.92, 1, ring));
    const s = saw(u, v);
    // End grain drinks light: darker and duller than the sides.
    for (let k = 0; k < 3; k++) col[k] = (EARLY[k] + (LATE[k] - EARLY[k]) * late) * 0.78 * (0.94 + 0.08 * s);
    orm[0] = 0.86 + 0.06 * s;
    orm[1] = 0;
    return 0.5 + 0.08 * late + 0.1 * s;
  });
}
// A fresh split: pale torn fibres running up the face.
export function splitMaps(w: number, h: number, seed: number) {
  const tear = noise(fine(w, 120), h * 4, seed), lump = noise(w * 6, h * 3, seed + 1);
  return maps(w, h, (u, v, col, orm) => {
    const t = tear(u, v), l = lump(u, v);
    for (let k = 0; k < 3; k++) col[k] = EARLY[k] * (1.05 + 0.1 * t - 0.12 * l);
    orm[0] = 0.92;
    orm[1] = 0;
    return 0.3 + 0.45 * t + 0.25 * l;
  });
}

// Ball rubber: a deep red with a pebbled grip, and a moulding seam round the middle.
export function rubberMaps(w: number, h: number, seed: number) {
  const peb = noise(fine(w, 45), fine(h, 45), seed), tone = noise(w * 2, h * 2, seed + 1);
  return maps(w, h, (u, v, col, orm) => {
    const p = peb(u, v), t = tone(u, v);
    const bump = smooth(0.45, 0.7, p);
    const seam = 1 - smooth(0.002, 0.008, Math.abs(v - 0.5) * h);
    const k = (0.92 + 0.1 * t) * (1 - 0.12 * seam) * (0.94 + 0.08 * bump);
    col[0] = 178 * k; col[1] = 34 * k; col[2] = 28 * k;
    // Pebble tops wear smoother than the hollows.
    orm[0] = 0.62 - 0.12 * bump;
    orm[1] = 0;
    return 0.4 + 0.35 * bump - 0.3 * seam;
  });
}

// Brick maps tile over this many scene units, wide and high.
export const BRICK_TILE = [2.2, 1.1];
// Fired clay: a sanded red face, dark burnt flecks, a few pits.
export function brickMaps(seed: number) {
  const [W, H] = BRICK_TILE;
  const mot = noise(W * 3, H * 3, seed), sand = noise(fine(W, 80), fine(H, 80), seed + 1), pit = noise(fine(W, 25), fine(H, 25), seed + 2);
  const m = maps(W, H, (u, v, col, orm) => {
    const a = mot(u, v), s = sand(u, v), p = pit(u, v);
    const fleck = smooth(0.87, 0.92, s), hole = smooth(0.86, 0.9, p);
    const k = (0.84 + 0.26 * a) * (1 - 0.3 * fleck) * (1 - 0.2 * hole) * (0.96 + 0.08 * s);
    col[0] = 158 * k; col[1] = 66 * k * (0.9 + 0.2 * a); col[2] = 44 * k;
    orm[0] = 0.9 + 0.08 * s;
    orm[1] = 0;
    return 0.55 + 0.25 * s - 0.5 * hole;
  });
  for (const t of [m.map, m.roughnessMap, m.bumpMap]) t.wrapS = t.wrapT = RepeatWrapping;
  return m;
}
// Broken clay inside: paler, grainy, with small white lime specks.
export function brickInnerMaps(seed: number) {
  const [W, H] = BRICK_TILE;
  const mot = noise(W * 4, H * 4, seed), grain = noise(fine(W, 120), fine(H, 120), seed + 1), lime = noise(fine(W, 40), fine(H, 40), seed + 2);
  const m = maps(W, H, (u, v, col, orm) => {
    const a = mot(u, v), g = grain(u, v), l = smooth(0.86, 0.9, lime(u, v));
    const k = 0.85 + 0.2 * a + 0.12 * g;
    col[0] = 196 * k + 50 * l; col[1] = 104 * k + 110 * l; col[2] = 70 * k + 120 * l;
    orm[0] = 0.96;
    orm[1] = 0;
    return 0.35 + 0.6 * g;
  });
  for (const t of [m.map, m.roughnessMap, m.bumpMap]) t.wrapS = t.wrapT = RepeatWrapping;
  return m;
}

// Turned copper: rings from the lathe tool, a soft tarnish in patches.
// v runs round the slug's profile, so the rings circle the axis.
export function copperMaps(seed: number) {
  const tool = noise(1, fine(1, 300), seed), tar = noise(6, 4, seed + 1), fleck = noise(fine(1, 90), fine(1, 90), seed + 2);
  return maps(1, 1, (u, v, col, orm) => {
    const t = tool(u, v), p = smooth(0.45, 0.8, tar(u, v)), f = fleck(u, v);
    const k = (0.94 + 0.1 * t) * (1 - 0.3 * p);
    col[0] = 226 * k; col[1] = 142 * k * (1 - 0.08 * p); col[2] = 104 * k * (1 - 0.15 * p);
    orm[0] = 0.24 + 0.1 * t + 0.22 * p + 0.06 * f;
    orm[1] = 1;
    return 0.5 + 0.35 * (t - 0.5) + 0.1 * f;
  });
}

// Wet clay: warm grey-brown, thumb smears, a fine grit.
export function clayMaps(seed: number) {
  const mot = noise(4, 4, seed), smear = noise(12, 3, seed + 1), grit = noise(fine(1, 140), fine(1, 140), seed + 2);
  return maps(1, 1, (u, v, col, orm) => {
    const a = mot(u, v), s = smear(u, v), g = grit(u, v);
    const k = 0.88 + 0.16 * a + 0.05 * (g - 0.5);
    col[0] = 118 * k; col[1] = 108 * k; col[2] = 99 * k;
    // The smears are wetter and smoother.
    orm[0] = 0.62 - 0.22 * smooth(0.5, 0.75, s) + 0.08 * g;
    orm[1] = 0;
    return 0.5 + 0.3 * (s - 0.5) + 0.15 * (g - 0.5);
  });
}

// A sponge cake round its profile. v runs from the bottom middle,
// up the side, through the cream and jam, to the top middle.
// edges: the v where the bottom, lower side, cream and upper side end.
export function cakeMaps(seed: number, edges: number[]) {
  // The map spans the cake's girth and its profile, so pores stay round.
  const W = 2 * Math.PI * 0.5, H = 1.6;
  const pore = noise(fine(W, 60), fine(H, 60), seed), mot = noise(W * 4, H * 4, seed + 1), sugar = noise(fine(W, 120), fine(H, 120), seed + 2);
  const [, low, fill, high] = edges;
  return maps(W, H, (u, v, col, orm) => {
    const p = pore(u, v), m = mot(u, v), hole = smooth(0.62, 0.75, p);
    let r = 0, g = 0, b = 0, rough = 0.85, bump = 0.5;
    if (v < low || (v >= fill && v < high)) {
      // Golden crust on the sides and the bottom, open pores in it.
      const k = (0.9 + 0.15 * m) * (1 - 0.2 * hole);
      r = 206 * k; g = 152 * k; b = 84 * k;
      bump = 0.6 - 0.35 * hole;
    }
    if (v >= low && v < fill) {
      // Cream, with a band of jam through the middle.
      const t = (v - low) / (fill - low), jam = 1 - smooth(0.18, 0.26, Math.abs(t - 0.5));
      r = 244 - 80 * jam; g = 236 - 200 * jam; b = 222 - 186 * jam;
      rough = 0.5 - 0.25 * jam;
      bump = 0.5 + 0.1 * (m - 0.5);
    }
    if (v >= high) {
      // The top: a darker bake toward the middle, dusted with sugar.
      const t = (v - high) / (1 - high), k = (0.85 + 0.15 * m) * (1 - 0.18 * t), s = smooth(0.8, 0.84, sugar(u, v));
      r = 168 * k + 70 * s; g = 102 * k + 130 * s; b = 50 * k + 170 * s;
      bump = 0.5 + 0.2 * (m - 0.5) + 0.3 * s;
    }
    col[0] = r; col[1] = g; col[2] = b;
    orm[0] = rough;
    orm[1] = 0;
    return bump;
  });
}
