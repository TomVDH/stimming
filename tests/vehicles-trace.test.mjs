import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTree } from '../shared/vehicles/bvh.ts';

// A repeatable chance.
let seed = 5;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 700, at = Float32Array.from({ length: N * 9 }, (_, i) => i);
for (let i = 0; i < N; i++) { const m = [rand() * 20, rand() * 4, rand() * 3]; for (let k = 0; k < 9; k++) at[i * 9 + k] = m[k % 3] + rand() * 1.5; }

function meets(t, o, d) {
  const p = k => [0, 1, 2].map(i => at[t * 9 + k * 3 + i]), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const a = p(0), e = sub(p(1), a), f = sub(p(2), a), s = sub(o, a), g = cross(d, f), det = dot(e, g), r = cross(s, e), u = dot(s, g) / det, w = dot(d, r) / det, z = dot(f, r) / det;
  return u >= 0 && w >= 0 && u + w <= 1 && z > 0 ? z : Infinity;
}
/** The walk of the shader. */
function walk({ count, lo, hi, skip, leaf, order }, o, d) {
  let i = 0, best = Infinity, steps = 0;
  while (i < count) {
    steps++;
    let near = 0, far = best;
    for (let k = 0; k < 3; k++) { const a = (lo[i * 3 + k] - o[k]) / d[k], b = (hi[i * 3 + k] - o[k]) / d[k]; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
    if (near > far) { i = skip[i]; continue; }
    for (let q = leaf[i] >> 3, end = q + (leaf[i] & 7); q < end; q++) best = Math.min(best, meets(order[q], o, d));
    i++;
  }
  return { best, steps };
}

test('a ray finds the same nearest triangle with the tree as without it, in each order of the walk', () => {
  const trees = [0, 1, -1].map(first => buildTree(at, first));
  assert.deepEqual([...trees[0].order].sort((a, b) => a - b), Array.from({ length: N }, (_, i) => i));
  assert.deepEqual(trees[1].order, trees[2].order, 'both walks share the triangles');
  let hits = 0;
  for (let n = 0; n < 200; n++) {
    const o = [rand() * 20, rand() * 4, 8], d = [rand() - 0.5, rand() - 0.5, -1 - rand()];
    let best = Infinity;
    for (let t = 0; t < N; t++) best = Math.min(best, meets(t, o, d));
    if (best < Infinity) hits++;
    for (const tree of trees) assert.equal(walk(tree, o, d).best, best);
  }
  assert.ok(hits > 50);
});

test('the walk from the near side takes fewer steps', () => {
  const steps = [1, -1].map(first => { const tree = buildTree(at, first); seed = 9; let sum = 0; for (let n = 0; n < 200; n++) sum += walk(tree, [rand() * 20, rand() * 4, 8], [rand() - 0.5, rand() - 0.5, -1]).steps; return sum; });
  assert.ok(steps[0] < steps[1], steps.join(' against '));
});

test('an empty list makes an empty tree', () => assert.equal(buildTree(new Float32Array(0)).count, 0));
