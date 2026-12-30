// A tree of boxes over triangles, for rays. Pure: no three.js here.
// The nodes stand in the order of a walk down the tree, and each one knows where to go when a ray misses it.
// So a shader walks the tree with no stack.

import { atOnce } from '../breath.js';

/** lo and hi hold three numbers a node. skip is the node after a miss.
 * leaf is 0 for an inner node, else 8 * the first place in order + the number of triangles. */
export interface Tree { count: number; lo: Float32Array; hi: Float32Array; skip: Int32Array; leaf: Int32Array; order: Uint32Array }
// The most triangles in a leaf, and the slots that a split tries.
const LEAF = 4, SLOTS = 12;
// A part of the tree with this many triangles or more is a place to pause.
const BIG = 1500;

/** Builds the tree of the triangles in at: nine numbers each.
 * first puts the nodes at high z before the others in the walk, or with -1 those at low z. The order of the triangles stays the same. */
export const buildTree = (at: Float32Array, first: 0 | 1 | -1 = 0): Tree => atOnce(growTree(at, first));
/** The same, with places to pause. */
export function* growTree(at: Float32Array, first: 0 | 1 | -1 = 0): Generator<void, Tree> {
  const n = at.length / 9, most = Math.max(1, 2 * n), order = new Uint32Array(n), mid = new Float32Array(n * 3), tl = new Float32Array(n * 3), th = new Float32Array(n * 3);
  const lo = new Float32Array(most * 3), hi = new Float32Array(most * 3), skip = new Int32Array(most), leaf = new Int32Array(most);
  for (let i = 0; i < n; i++) {
    order[i] = i;
    for (let k = 0; k < 3; k++) {
      const a = at[i * 9 + k], b = at[i * 9 + 3 + k], c = at[i * 9 + 6 + k], l = Math.min(a, b, c), h = Math.max(a, b, c);
      tl[i * 3 + k] = l;
      th[i * 3 + k] = h;
      mid[i * 3 + k] = (l + h) / 2;
    }
  }
  let count = 0;
  const num = new Uint32Array(SLOTS), sl = new Float64Array(SLOTS * 3), sh = new Float64Array(SLOTS * 3), right = new Float64Array(SLOTS), l = [0, 0, 0], h = [0, 0, 0];
  const clear = () => { l.fill(Infinity); h.fill(-Infinity); };
  const area = () => { const x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; return x * y + y * z + z * x; };
  const join = (s: number) => { for (let k = 0; k < 3; k++) { l[k] = Math.min(l[k], sl[s * 3 + k]); h[k] = Math.max(h[k], sh[s * 3 + k]); } };
  // Makes one node. Gives the place that parts its two halves, or 0 for a leaf.
  function open(from: number, to: number) {
    const me = count++, ml = [Infinity, Infinity, Infinity], mh = [-Infinity, -Infinity, -Infinity];
    clear();
    for (let i = from; i < to; i++) for (let t = order[i] * 3, k = 0; k < 3; k++, t++) {
      if (tl[t] < l[k]) l[k] = tl[t];
      if (th[t] > h[k]) h[k] = th[t];
      if (mid[t] < ml[k]) ml[k] = mid[t];
      if (mid[t] > mh[k]) mh[k] = mid[t];
    }
    lo.set(l, me * 3);
    hi.set(h, me * 3);
    if (to - from > LEAF) {
      // The split with the least area times triangles wins.
      let best = Infinity, axis = -1, cut = 0;
      for (let k = 0; k < 3; k++) {
        const wide = mh[k] - ml[k];
        if (wide < 1e-6) continue;
        num.fill(0);
        sl.fill(Infinity);
        sh.fill(-Infinity);
        for (let i = from; i < to; i++) {
          const t = order[i] * 3, s = Math.min(SLOTS - 1, Math.floor((mid[t + k] - ml[k]) / wide * SLOTS));
          num[s]++;
          for (let j = 0; j < 3; j++) { if (tl[t + j] < sl[s * 3 + j]) sl[s * 3 + j] = tl[t + j]; if (th[t + j] > sh[s * 3 + j]) sh[s * 3 + j] = th[t + j]; }
        }
        clear();
        for (let s = SLOTS - 1, sum = 0; s > 0; s--) { join(s); sum += num[s]; right[s] = sum ? area() * sum : 0; }
        clear();
        for (let s = 0, sum = 0; s < SLOTS - 1; s++) {
          join(s);
          sum += num[s];
          const cost = (sum ? area() * sum : 0) + right[s + 1];
          if (sum && sum < to - from && cost < best) { best = cost; axis = k; cut = s; }
        }
      }
      let m = (from + to) >> 1;
      if (axis >= 0) {
        const wide = mh[axis] - ml[axis];
        let a = from, b = to - 1;
        while (a <= b) {
          if (Math.min(SLOTS - 1, Math.floor((mid[order[a] * 3 + axis] - ml[axis]) / wide * SLOTS)) <= cut) a++;
          else { const q = order[a]; order[a] = order[b]; order[b--] = q; }
        }
        m = a;
      }
      // The walk meets the half that lies further to the side of first before the other one.
      const z = (a: number, b: number) => { let sum = 0; for (let i = a; i < b; i++) sum += mid[order[i] * 3 + 2]; return sum / (b - a); };
      turned = !!first && (z(m, to) - z(from, m)) * first > 0;
      return m;
    }
    leaf[me] = from * 8 + to - from;
    return 0;
  }
  let turned = false;
  function node(from: number, to: number) {
    const me = count, m = open(from, to);
    if (m && turned) { node(m, to); node(from, m); } else if (m) { node(from, m); node(m, to); }
    skip[me] = count;
  }
  function* grow(from: number, to: number): Generator<void, void> {
    if (to - from < BIG) { node(from, to); return; }
    yield;
    const me = count, m = open(from, to);
    if (turned) { yield* grow(m, to); yield* grow(from, m); } else { yield* grow(from, m); yield* grow(m, to); }
    skip[me] = count;
  }
  if (n) yield* grow(0, n);
  return { count, lo, hi, skip, leaf, order };
}
