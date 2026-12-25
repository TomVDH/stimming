// Wet ground: the blur's width that the card's figure draws, against the shader's own terms.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WETGROUND_FX, wdSpread } from '../shared/wetground-fx.js';

test('a point at the water stays sharp, and a high one blurs more', () => {
  const { still, film } = WETGROUND_FX.defaults;
  assert.equal(wdSpread(film, 0), 0);
  assert.ok(wdSpread(still, 4) > wdSpread(still, 2));
  assert.ok(wdSpread(film, 2) > wdSpread(still, 2), 'a film blurs more than a puddle');
});

test('the width is what wdMirror() spreads, seen from the eye', () => {
  // The shader takes rough² · focal · alpha pixels. A metre at the point covers focal / (high + eye) pixels.
  for (const [rough, high, eye] of [[0.16, 2, 10], [0.3, 5, 3]]) {
    const focal = 540, alpha = high / (high + eye), pixels = rough * rough * focal * alpha;
    assert.ok(Math.abs(pixels * (high + eye) / focal - wdSpread(rough, high)) < 1e-9);
  }
});
