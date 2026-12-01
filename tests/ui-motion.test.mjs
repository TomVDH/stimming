import test from 'node:test';
import assert from 'node:assert/strict';
import { UI_FPS, sampledEasing } from '../shared/ui-motion.js';

test('UI defaults to 30 fps and holds samples across each frame', () => {
  assert.equal(UI_FPS, 30);
  const samples = [];
  const easing = sampledEasing(1000, p => { samples.push(p); return p; });
  assert.equal(samples.length, 31);
  assert.equal(samples[0], 0);
  assert.equal(samples.at(-1), 1);
  assert.match(easing, /^linear\(0 0%,0 /);
  assert.match(easing, /,1 100%\)$/);
});

test('short motion keeps both endpoints and preserves overshoot', () => {
  assert.equal(sampledEasing(5, p => p), 'linear(0 0%,0 100%,1 100%)');
  assert.match(sampledEasing(1000, p => Math.sin(p * Math.PI) * 2), /1\.[0-9]+ /);
});
