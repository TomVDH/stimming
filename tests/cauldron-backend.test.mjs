// Soup cauldron, three.js build: which browsers take the WebGL2 backend.
// Run: node --test tests/cauldron-backend.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { forceGL, visibleDeadline } from '../cauldron/src/backend.ts';

const ZEN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0 Zen/1.14';
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

test('Firefox-based browsers take WebGL2', () => assert.equal(forceGL('', ZEN), true));
test('Chromium keeps WebGPU', () => assert.equal(forceGL('', CHROME), false));
test('?gl forces WebGL2 anywhere', () => assert.equal(forceGL('?gl', CHROME), true));
test('?gpu forces WebGPU on Firefox', () => assert.equal(forceGL('?gpu', ZEN), false));

// A page opened in a background tab must not fail before anyone sees it.
test('the start deadline counts only drawn frames', async () => {
  let cb = null, failed = false;
  const d = visibleDeadline(8000, f => { cb = f; });
  d.promise.catch(() => { failed = true; });
  const run = (from, n, step) => { for (let i = 0; i < n; i++) { const f = cb; cb = null; f?.(from + i * step); } };
  // Hidden: no frames come for a minute, so nothing counts.
  await Promise.resolve();
  assert.equal(failed, false);
  // Shown after the minute: 7 s of frames, then the deadline still holds.
  run(60000, 421, 1000 / 60);
  await Promise.resolve();
  assert.equal(failed, false);
  run(67100, 120, 1000 / 60);
  await Promise.resolve();
  assert.equal(failed, true);
  d.stop();
});
