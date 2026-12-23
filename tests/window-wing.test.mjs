// Window seat's wing: the outline, the section and the joint with the winglet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Z_FOLD, Z_ROOT, WINGLET, edges, frame, skin } from '../window/src/wingplan.ts';

test('the chord narrows from the root to the winglet tip', () => {
  let last = Infinity;
  for (let z = Z_ROOT; z <= Z_FOLD; z += 0.5) { const [le, te] = edges(z); assert.ok(le - te < last && le > te, `z ${z}`); last = le - te; }
  for (let u = 0.02; u <= 1; u += 0.02) { const { c } = WINGLET(u); assert.ok(c < last && c > 0.2, `u ${u}`); last = c; }
});

test('the winglet starts on the wing with no step', () => {
  const w = WINGLET(0), f = frame(Z_FOLD);
  assert.ok(Math.abs(w.le - f.le) < 1e-6 && Math.abs(w.c - f.c) < 1e-6 && Math.abs(w.y - f.yc) < 1e-6);
  // The slope across the joint turns by less than two degrees.
  const a = frame(Z_FOLD - 0.1), b = WINGLET(0.1 / 3.7);
  const turn = Math.atan2(b.y - w.y, b.z - w.z) - Math.atan2(w.y - a.yc, 0.1);
  assert.ok(Math.abs(turn) < 2 * Math.PI / 180, `turn ${turn}`);
});

test('the upper skin stays above the lower skin', () => {
  for (const z of [1.2, 8, 16, 24]) for (let s = 0.01; s < 1; s += 0.01) assert.ok(skin(s, z, 1)[1] > skin(s, z, -1)[1], `s ${s} z ${z}`);
});
