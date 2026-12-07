// Planetarium: the clouds' two fields and their storms.
// Run: node --test tests/planetarium-clouds.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIOD, LIFE, layers, storms } from '../planetarium/src/world/cloudmath.ts';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('layers: the two weights sum to 1, and each field changes only at weight 0', () => {
  for (const t of [0, 0.4, 1.5, 2.99, 17.3, 20430.7]) {
    const L = layers(t);
    assert.equal(L.length, 2);
    near(L[0].w + L[1].w, 1);
    for (const l of L) assert.ok(l.days >= 0 && l.days < PERIOD);
  }
  // Just before and after a field's change, its weight is near 0.
  const e = 1e-4, a = layers(PERIOD - e)[0], b = layers(PERIOD + e)[0];
  assert.notDeepEqual(a.seed, b.seed);
  assert.ok(a.w < 1e-3 && b.w < 1e-3);
  // The fields have their own seeds, small enough for the shader.
  const L = layers(20430.7);
  assert.notDeepEqual(L[0].seed, L[1].seed);
  for (const s of L[0].seed) assert.ok(s >= 0 && s < 64);
});

test('storms: unit centres, born and gone at strength 0, turning by hemisphere', () => {
  const S = storms(12.25);
  assert.equal(S.length, 6);
  for (const s of S) {
    near(Math.hypot(...s.at), 1);
    // The sample turns against the flow: north, negative.
    if (Math.abs(s.spin) > 1e-6) assert.equal(Math.sign(s.spin), s.at[1] > 0 ? -1 : 1);
    assert.ok(s.radius > 0 && s.radius < 0.3);
  }
  // A storm's strength is 0 at its birth and at its end.
  const e = 1e-5;
  near(storms(LIFE - e)[0].spin, 0, 1e-3);
  near(storms(LIFE + e)[0].spin, 0, 1e-3);
  assert.deepEqual(storms(5.5), storms(5.5));
});
