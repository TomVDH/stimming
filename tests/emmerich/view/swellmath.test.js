import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SWELL, ENVELOPE, swellEnvelope, swellHeight } from '../../../emmerich/src/view/swellmath.js';

const ampSum = SWELL.reduce((s, w) => s + w.amp, 0);
const envMax = 1 + ENVELOPE.reduce((s, e) => s + e.amp, 0);

test('every swell wave obeys deep-water dispersion', () => {
  for (const w of SWELL) assert.ok(Math.abs(w.omega * w.omega - 9.81 * w.k) < 1e-9, `wave ${w.len} m`);
});

test('the swell stays gentle: peaks under half a metre', () => {
  assert.ok(ampSum * envMax < 0.5, `peak ${ampSum * envMax}`);
});

test('the swell runs toward the shore (north, -z)', () => {
  for (const w of SWELL) assert.ok(w.dz < -0.9, `dz ${w.dz}`);
});

test('the swell height moves over time and stays inside its bound', () => {
  assert.notEqual(swellHeight(10, 600, 0), swellHeight(10, 600, 1.5));
  for (let t = 0; t < 30; t += 0.7) assert.ok(Math.abs(swellHeight(-40, 620, t)) <= ampSum * envMax + 1e-9);
});

test('wave groups break the repeat: the envelope swings across the sea', () => {
  let lo = Infinity, hi = -Infinity;
  for (let x = -700; x <= 700; x += 25) for (let z = 400; z <= 760; z += 25) {
    const e = swellEnvelope(x, z, 0);
    lo = Math.min(lo, e); hi = Math.max(hi, e);
  }
  assert.ok(lo > 0.2, `low ${lo}`);
  assert.ok(hi - lo > 0.5, `swing ${hi - lo}`);
});

test('scatter 0 keeps the regular swell exactly', () => {
  for (const [x, z, t] of [[10, 600, 0], [-40, 620, 3.3], [300, 500, 12]]) {
    assert.equal(swellHeight(x, z, t, 0), swellHeight(x, z, t));
  }
});

test('scatter 1 makes wave sets: calm patches between groups', () => {
  let calm = 0, n = 0, lo = Infinity, hi = -Infinity;
  for (let x = -700; x <= 700; x += 20) for (let z = -700; z <= 760; z += 20) {
    const e = swellEnvelope(x, z, 0, 1);
    lo = Math.min(lo, e); hi = Math.max(hi, e); n++;
    if (e < 0.25) calm++;
  }
  assert.ok(calm / n > 0.15 && calm / n < 0.6, `calm share ${(calm / n).toFixed(2)}`);
  assert.ok(hi - lo > 1, `swing ${hi - lo}`);
});

test('scatter bends the crests: the phase along a crest no longer repeats', () => {
  // On a straight crest line the regular swell repeats; scattered heights differ.
  const a = swellHeight(-500, 600, 0, 1), b = swellHeight(500, 600, 0, 1);
  assert.notEqual(a.toFixed(4), b.toFixed(4));
});

test('scattered swell stays gentle and bounded', () => {
  for (let t = 0; t < 30; t += 0.9) for (let x = -600; x <= 600; x += 150) {
    assert.ok(Math.abs(swellHeight(x, 600, t, 1)) <= ampSum * envMax + 1e-9);
  }
});
