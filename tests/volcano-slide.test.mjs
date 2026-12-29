// Krakatoa's slide: the lowest block goes first, nothing outruns a real slide, and all of it comes to rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAST, GREAT, LETS_GO, slid, slideAt, STILL } from '../volcano/slide.js';

test('the blocks go from the foot up, and gather speed', () => {
  assert.deepEqual([...LETS_GO].sort((a, b) => a - b), LETS_GO);
  assert.equal(slid(-1), 0);
  assert.ok(slid(1) < 8, 'a slow start');
  for (let t = 0; t < 60; t += 0.5) {
    assert.ok(slid(t + 0.5) - slid(t) <= FAST * 0.5 + 1e-6);
    const { way } = slideAt(t);
    for (let k = 1; k < 4; k++) assert.ok(way[k] <= way[k - 1], `block ${k} at ${t}`);
  }
});

test('nothing moves at the start, and at the end the slabs are gone and the rubble lies', () => {
  assert.deepEqual(slideAt(0).way, [0, 0, 0, 0]);
  const end = slideAt(STILL);
  // The shader drops a slab after 2600 m, and the rubble's fan ends at 5200 m.
  assert.ok(end.way.every(d => d > 2600) && end.front - 700 > 5200);
});

test('the dust rises with the slide, stays short of the village and clears', () => {
  let high = 0;
  for (let t = 0; t < 200; t++) { const { dust, rumble } = slideAt(t); high = Math.max(high, dust.high * dust.thick); assert.ok(dust.front <= 5900 && dust.thick >= 0 && dust.thick <= 1 && rumble >= 0 && rumble <= 1); }
  assert.ok(high > 400);
  assert.equal(slideAt(120).dust.thick, 0);
  assert.ok(slideAt(GREAT).dust.high < 200, 'low while the slabs part');
});
