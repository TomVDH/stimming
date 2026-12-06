// @ts-check
// Edge City: the building kinds. Each kind is a few plain boxes.
// Boxes stack or meet face to face; they never overlap, so no face flickers.
import { MASS, WALL } from '../megacity/protos.js';

/**
 * Puts one box in a lot's own frame, in metres.
 * x runs along the lot's long side, z across it, y up from the ground.
 * @typedef {(x: number, z: number, y: number, w: number, h: number, d: number, kind: number, col: number[]) => void} Put
 */
/**
 * Builds one building.
 * w and d are the lot's long and short sides; h is the height.
 * lod 0 is full, 1 is middle, 2 is far.
 * @typedef {(put: Put, w: number, d: number, h: number, r: () => number, lod: number, tone: number[]) => void} Kind
 */

/** Glass styles, carried in the red byte of a wall: 1 is ribbon windows, 2 is full glazing. */
export const RIBBON = [1, 0, 0], GLAZED = [2, 0, 0];

/** @type {Kind} A low bar on a glass ground floor. */
function bar(put, w, d, h, r, lod, tone) {
  const bw = w * (0.8 + 0.18 * r()), bd = d * (0.5 + 0.4 * r());
  if (lod > 1 || h < 14) { put(0, 0, 0, bw, h, bd, MASS, tone); return; }
  // The glass ground floor stands back under the white mass.
  put(0, 0, 0, bw - 4, 5, bd - 4, WALL, GLAZED);
  const band = Math.min(h - 5, 3.6 * Math.max(1, Math.round((h - 5) * 0.3 / 3.6)));
  put(0, 0, 5, bw, h - 5 - band, bd, MASS, tone);
  put(0, 0, h - band, bw, band, bd, WALL, RIBBON);
}

/** @type {Kind} A thin slab: a glass body between two blank white ends. */
function slab(put, w, d, h, r, lod, tone) {
  const sw = w * (0.78 + 0.18 * r()), sd = Math.min(d * 0.9, sw * (0.2 + 0.12 * r()));
  if (lod > 1) { put(0, 0, 0, sw, h, sd, WALL, RIBBON); return; }
  // The ends stand proud of the glass, a little wider than the body.
  const e = sw * 0.07, ed = sd + 3;
  put(0, 0, 0, sw - 2 * e, h, sd, WALL, RIBBON);
  put(-(sw - e) / 2, 0, 0, e, h + 3, ed, MASS, tone);
  put((sw - e) / 2, 0, 0, e, h + 3, ed, MASS, tone);
}

/** @type {Kind} A monolith: a blank white mass, cut by one deep glass slot. */
function monolith(put, w, d, h, r, lod, tone) {
  const mw = Math.min(w, d * 1.6) * (0.7 + 0.2 * r()), md = d * (0.7 + 0.2 * r());
  // A plinth fills the lot round the foot.
  const pod = lod < 2 ? 8 + 6 * r() : 0;
  if (pod) put(0, 0, 0, w * 0.94, pod, d * 0.94, MASS, tone);
  if (lod > 1) { put(0, 0, 0, mw, h, md, MASS, tone); return; }
  // The slot runs most of the height; a full-width crown closes it.
  const s = mw * (0.1 + 0.06 * r()), side = (mw - s) / 2, top = h * (0.86 + 0.06 * r()), off = (r() - 0.5) * side * 0.8;
  const lw = side + off, rw = side - off;
  put(-mw / 2 + lw / 2, 0, pod, lw, top - pod, md, MASS, tone);
  put(mw / 2 - rw / 2, 0, pod, rw, top - pod, md, MASS, tone);
  put(-mw / 2 + lw + s / 2, 0, pod, s, top - pod, md - 6, WALL, GLAZED);
  put(0, 0, top, mw, h - top, md, MASS, tone);
}

/** @type {Kind} Stepped tiers of glass, each set back on a white band. */
function stepped(put, w, d, h, r, lod, tone) {
  const n = lod > 1 ? 2 : 2 + Math.floor(r() * 3), bw = w * (0.8 + 0.15 * r()), bd = d * (0.75 + 0.2 * r());
  let y = 0;
  for (let i = 0; i < n; i++) {
    const k = 1 - 0.2 * i, tier = h * (i === n - 1 ? 1 - y / h : (0.55 - 0.1 * i) * (1 - y / h)), band = lod > 1 ? 0 : Math.min(3.6, tier * 0.3);
    put(0, 0, y, bw * k, tier - band, bd * k, WALL, RIBBON);
    if (band) put(0, 0, y + tier - band, bw * k, band, bd * k, MASS, tone);
    y += tier;
  }
}

/** @type {Kind} Twin slabs, linked by bridges in the sky. */
function twin(put, w, d, h, r, lod, tone) {
  const sw = w * (0.7 + 0.2 * r()), sd = d * (0.26 + 0.06 * r()), gap = d * 0.94 - 2 * sd, h2 = h * (0.7 + 0.25 * r());
  put(0, -(gap + sd) / 2, 0, sw, h, sd, WALL, RIBBON);
  put(0, (gap + sd) / 2, 0, sw, h2, sd, WALL, RIBBON);
  if (lod > 1) return;
  // Each bridge meets both slabs face to face.
  for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
    const y = h2 * (0.3 + 0.6 * (i + r() * 0.5) / n);
    put((r() - 0.5) * sw * 0.5, 0, y, sw * (0.16 + 0.1 * r()), 7, gap, MASS, tone);
  }
}

/** @type {Kind} A glass tower on a white podium, under a white crown. */
function podium(put, w, d, h, r, lod, tone) {
  const pod = 12 + 14 * r(), tw = Math.min(w, d) * (0.5 + 0.2 * r()), td = tw * (0.8 + 0.2 * r()), crown = lod > 1 ? 0 : h * 0.07;
  put(0, 0, 0, w * 0.94, pod, d * 0.94, MASS, tone);
  put(0, 0, pod, tw, h - pod - crown, td, WALL, GLAZED);
  if (crown) put(0, 0, h - crown, tw, crown, td, MASS, tone);
}

/** @type {Kind} A glass shaft that carries a white block out over one side. */
function cantilever(put, w, d, h, r, lod, tone) {
  const sw = w * (0.45 + 0.1 * r()), sd = d * (0.6 + 0.2 * r()), top = h * (0.72 + 0.08 * r()), bw = w * (0.85 + 0.1 * r());
  put(-(bw - sw) / 2, 0, 0, sw, top, sd, WALL, RIBBON);
  put(0, 0, top, bw, h - top, sd + (lod > 1 ? 0 : 4), MASS, tone);
}

/** Every kind, by name. */
export const KINDS = { bar, slab, monolith, stepped, twin, podium, cantilever };

// Which kinds suit which height: low, middle, tall.
const LOW = [['bar', 1]], MIDDLE = [['bar', 0.25], ['slab', 0.3], ['stepped', 0.2], ['twin', 0.15], ['cantilever', 0.1]];
const TALL = [['slab', 0.25], ['monolith', 0.25], ['podium', 0.2], ['twin', 0.1], ['stepped', 0.1], ['cantilever', 0.1]];
/**
 * Picks a kind for a height.
 * @param {number} h @param {() => number} r
 * @returns {keyof typeof KINDS}
 */
export function pickKind(h, r) {
  const list = h < 30 ? LOW : h < 120 ? MIDDLE : TALL;
  let x = r();
  for (const [id, p] of list) { x -= /** @type {number} */ (p); if (x < 0) return /** @type {keyof typeof KINDS} */ (id); }
  return /** @type {keyof typeof KINDS} */ (list[0][0]);
}

/* ---------- megastructures: one to a big block, a few to a city ---------- */

/** @type {Kind} A gate: two white piers joined high up by a glass span. */
function arch(put, w, d, h, r, lod, tone) {
  const pw = w * (0.13 + 0.05 * r()), pd = d * (0.3 + 0.1 * r()), x = (w * 0.92 - pw) / 2, beam = h * (0.1 + 0.04 * r()), inner = 2 * x - pw;
  for (const s of [-1, 1]) put(s * x, 0, 0, pw, h, pd, MASS, tone);
  if (lod > 1) { put(0, 0, h - beam, inner, beam, pd, MASS, tone); return; }
  // The span: a glass band between two white chords, face to face with both piers.
  const chord = beam * 0.25;
  put(0, 0, h - beam, inner, chord, pd, MASS, tone);
  put(0, 0, h - beam + chord, inner, beam - 2 * chord, pd, WALL, GLAZED);
  put(0, 0, h - chord, inner, chord, pd, MASS, tone);
}

/** @type {Kind} A sky slab: a long glass block held high on white cores. */
function skyslab(put, w, d, h, r, lod, tone) {
  const sw = w * 0.92, sd = d * (0.22 + 0.08 * r()), base = h * (0.62 + 0.1 * r()), n = 3 + Math.floor(r() * 2), cw = sd * 0.7;
  for (let i = 0; i < n; i++) put(-sw / 2 + cw / 2 + i * (sw - cw) / (n - 1), 0, 0, cw, base, cw, MASS, tone);
  put(0, 0, base, sw, h - base, sd, WALL, RIBBON);
  if (lod < 2) put(0, 0, h, sw, 6, sd, MASS, tone);
}

/** @type {Kind} A wall: one vast white blade, split by a glass seam. */
function wall(put, w, d, h, r, lod, tone) {
  const ww = w * (0.8 + 0.12 * r()), wd = d * (0.1 + 0.05 * r());
  if (lod > 1) { put(0, 0, 0, ww, h, wd, MASS, tone); return; }
  const s = ww * 0.04, side = (ww - s) / 2;
  put(-(s + side) / 2, 0, 0, side, h, wd, MASS, tone);
  put((s + side) / 2, 0, 0, side, h, wd, MASS, tone);
  put(0, 0, 0, s, h * 0.94, wd - 6, WALL, GLAZED);
  put(0, 0, h * 0.94, s, h * 0.06, wd, MASS, tone);
}

/** @type {Kind} An arcology: a terraced white mountain with glass on every step. */
function arcology(put, w, d, h, r, lod, tone) {
  const n = lod > 1 ? 3 : 6, step = h / n;
  for (let i = 0; i < n; i++) {
    const k = 1 - i / (n + 0.6), band = lod > 1 ? 0 : step * 0.3;
    put(0, 0, i * step, w * 0.92 * k, step - band, d * 0.92 * k, MASS, tone);
    if (band) put(0, 0, i * step + step - band, w * 0.92 * k, band, d * 0.92 * k, WALL, RIBBON);
  }
}

/** Every megastructure, with its height range in metres. */
export const MEGAS = { arch: [950, 1150], skyslab: [700, 850], wall: [750, 900], arcology: [500, 620] };
/** @type {Record<keyof typeof MEGAS, Kind>} */
export const MEGA_KINDS = { arch, skyslab, wall, arcology };
