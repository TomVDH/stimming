import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandSharpness } from '../../../emmerich/src/view/capture.js';

const W = 30, H = 30;
const image = (fn) => Float32Array.from({ length: W * H }, (_, i) => fn(i % W, Math.floor(i / W)));

test('a flat image has zero sharpness in every third', () => {
  assert.deepEqual(bandSharpness(image(() => 128), W, H), [0, 0, 0]);
});

test('a checkerboard of 0 and 255 scores 2 in every third', () => {
  const s = bandSharpness(image((x, y) => ((x + y) % 2) * 255), W, H);
  assert.deepEqual(s, [2, 2, 2]);
});

test('detail only in the middle third shows only there', () => {
  // The middle third is rows 10 to 19; flat rows 10 and 19 stop leaks.
  const s = bandSharpness(image((x, y) => (y >= 11 && y < 19 ? (x % 2) * 255 : 0)), W, H);
  assert.equal(s[0], 0);
  assert.ok(s[1] > 0.5, `middle ${s[1]}`);
  assert.equal(s[2], 0);
});
