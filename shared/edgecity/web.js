// @ts-check
// Edge City: a street web from a real map, in place of the grid.
// Streets come as polylines in grid metres: u ahead, v right.
import { BufferAttribute, BufferGeometry } from 'three';
import { ROAD } from '../megacity/protos.js';

const CELL = 120;

/**
 * Indexes a street web for quick nearest-street questions.
 * @param {number[][]} streets Each [width, u0, v0, u1, v1, ...] in metres.
 * @param {(u: number, v: number) => boolean} land Streets off land are dropped.
 */
export function makeWeb(streets, land) {
  /** @type {number[]} Each segment: u0, v0, u1, v1, width. */
  const seg = [];
  for (const s of streets) for (let i = 1; i + 3 < s.length; i += 2) {
    const u0 = s[i], v0 = s[i + 1], u1 = s[i + 2], v1 = s[i + 3];
    if (land((u0 + u1) / 2, (v0 + v1) / 2)) seg.push(u0, v0, u1, v1, s[0]);
  }
  const n = seg.length / 5, cut = new Uint8Array(n), hash = new Map();
  const key = (a, b) => a * 65536 + b;
  for (let i = 0; i < n; i++) {
    const o = i * 5, r = seg[o + 4] / 2;
    const a0 = Math.floor((Math.min(seg[o], seg[o + 2]) - r) / CELL), a1 = Math.floor((Math.max(seg[o], seg[o + 2]) + r) / CELL);
    const b0 = Math.floor((Math.min(seg[o + 1], seg[o + 3]) - r) / CELL), b1 = Math.floor((Math.max(seg[o + 1], seg[o + 3]) + r) / CELL);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = key(a, b); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(i); }
  }
  const near = { d: 0, du: 1, dv: 0 };
  /**
   * The nearest street edge to a point within reach metres.
   * `d` is the gap to the kerb; `du`, `dv` give the street's direction.
   * @param {number} u @param {number} v @param {number} [reach]
   */
  function nearest(u, v, reach = 240) {
    near.d = reach; near.du = 1; near.dv = 0;
    const a0 = Math.floor((u - reach) / CELL), a1 = Math.floor((u + reach) / CELL), b0 = Math.floor((v - reach) / CELL), b1 = Math.floor((v + reach) / CELL);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const i of hash.get(key(a, b)) ?? []) {
      if (cut[i]) continue;
      const o = i * 5, su = seg[o + 2] - seg[o], sv = seg[o + 3] - seg[o + 1], L2 = su * su + sv * sv || 1;
      const t = Math.max(0, Math.min(1, ((u - seg[o]) * su + (v - seg[o + 1]) * sv) / L2));
      const d = Math.hypot(u - seg[o] - su * t, v - seg[o + 1] - sv * t) - seg[o + 4] / 2;
      if (d < near.d) { const L = Math.sqrt(L2); near.d = d; near.du = su / L; near.dv = sv / L; }
    }
    return near;
  }
  /**
   * Drops every street that passes near a point, as for a megastructure's plaza.
   * @param {number} u @param {number} v @param {number} r
   */
  function clear(u, v, r) {
    for (let i = 0; i < n; i++) {
      const o = i * 5, su = seg[o + 2] - seg[o], sv = seg[o + 3] - seg[o + 1], L2 = su * su + sv * sv || 1;
      const t = Math.max(0, Math.min(1, ((u - seg[o]) * su + (v - seg[o + 1]) * sv) / L2));
      if (Math.hypot(u - seg[o] - su * t, v - seg[o + 1] - sv * t) < r) cut[i] = 1;
    }
  }
  /**
   * The streets as flat quads, in the city's vertex layout.
   * Each quad runs on past both ends by half its width, to close the bends.
   * @param {(u: number, v: number) => number[]} xz Grid metres to world x, z.
   */
  function geometry(xz) {
    let m = 0;
    for (let i = 0; i < n; i++) if (!cut[i]) m++;
    const pos = new Float32Array(m * 12), nrm = new Int8Array(m * 12), col = new Uint8Array(m * 16), info = new Float32Array(m * 12), idx = new Uint32Array(m * 6);
    for (let i = 0, q = 0; i < n; i++) {
      if (cut[i]) continue;
      const o = i * 5, w = seg[o + 4], su = seg[o + 2] - seg[o], sv = seg[o + 3] - seg[o + 1], L = Math.hypot(su, sv) || 1, eu = su / L, ev = sv / L;
      // Wider streets sit a little higher, so crossings never flicker.
      const y = 0.12 + w * 0.004, ext = w / 2;
      const ends = [[seg[o] - eu * ext, seg[o + 1] - ev * ext, 0], [seg[o + 2] + eu * ext, seg[o + 3] + ev * ext, L + 2 * ext]];
      let c = 0;
      for (const [pu, pv, along] of ends) for (const side of [-1, 1]) {
        const [x, z] = xz(pu - ev * side * w / 2, pv + eu * side * w / 2), p = q * 4 + c;
        pos.set([x, y, z], p * 3); nrm.set([0, 127, 0], p * 3); col.set([Math.min(255, w * 8), 0, 0, ROAD * 63], p * 4); info.set([0, side * w / 2, along], p * 3);
        c++;
      }
      const b = q * 4;
      idx.set([b, b + 1, b + 2, b + 1, b + 3, b + 2], q * 6);
      q++;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nrm, 3, true));
    g.setAttribute('aCol', new BufferAttribute(col, 4, true));
    g.setAttribute('aInfo', new BufferAttribute(info, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    return { geometry: g, tris: m * 2 };
  }
  return { nearest, clear, geometry, get count() { return n; } };
}
