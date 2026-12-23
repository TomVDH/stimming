import test from 'node:test';
import assert from 'node:assert/strict';
import { goboSun, growLeaves, goboWind, LEAF_SUN } from '../shared/gobo.js';

// Leaf shadows' tree, seed 7: the counts its frames depend on.
// The last layer is the near twig: stem pieces, buds, stalks and leaves (stimming-t6a3).
test('the leaf tree keeps its shape', () => {
  const t = growLeaves(7);
  assert.equal(t.branches.length, 12);
  assert.deepEqual(t.layers.map(L => L.count), [5032, 5998, 62, 168]);
  assert.deepEqual(growLeaves(7).layers[2].data, t.layers[2].data);
});

// The slant is a unit vector; the disc stretches along it.
test('the sun gives the slant and the disc', () => {
  const s = goboSun(58, 28);
  assert.ok(Math.abs(Math.hypot(...s.slant) - 1) < 1e-12);
  const [rn, rj] = s.discAt(1);
  assert.ok(rj > rn && Math.abs(rn - 0.00465 / s.dir[2]) < 1e-15);
  assert.deepEqual(LEAF_SUN.dir, s.dir);
});

// The same steps give the same pose; a calm tree settles.
test('the wind is deterministic and settles', () => {
  const run = () => {
    const w = goboWind(growLeaves(7));
    w.gust(-1.8, 1);
    for (let i = 0; i < 120; i++) w.advance(1 / 30, { amb: 0.6 });
    return w;
  };
  const a = run(), b = run();
  assert.deepEqual([...a.pack()], [...b.pack()]);
  let m = Infinity;
  for (let i = 0; i < 600; i++) m = a.advance(1 / 30, { amb: 0, settle: 1, calm: true }).motion;
  assert.ok(m < 2e-4, `motion ${m}`);
});
