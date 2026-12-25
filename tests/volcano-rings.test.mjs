// Volcano's rings: one clock from the vent to the village, and nothing for a small burst.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blast, C_SOUND, makeWorld, step, VENT } from '../volcano/erupt.js';
import { ringsAt, ringSize } from '../volcano/rings.js';
import { EYE } from '../volcano/terrain.js';

const far = Math.hypot(EYE[0] - VENT[0], EYE[1] - VENT[1], EYE[2] - VENT[2]);

test('the front reaches the eye with the boom, after about 25 s', () => {
  const t = far / C_SOUND;
  assert.ok(t > 24 && t < 27, `${t}`);
  assert.equal(ringsAt(t, 1).radius, far);
});

test('dust dies at the foot, mist is short, and a small burst has no rings', () => {
  for (let t = 0; t < 60; t += 0.25) {
    const r = ringsAt(t, 1, 1);
    for (const k of ['shell', 'dust', 'mist']) assert.ok(r[k] >= 0 && r[k] <= 1.25, `${k} at ${t}`);
    if (t > 14) assert.equal(r.dust, 0);
    if (t < 2 || t > 6.5) assert.equal(r.mist, 0);
    assert.equal(ringsAt(t, 0.1).shell, 0);
  }
  assert.ok(ringSize(1, 1) > ringSize(1) && ringSize(1) > 0.5);
});

test('a ring lives until the boom lands and the clouds close, and then the world rests', () => {
  for (const [s, life] of [[1, 48], [0.1, 27]]) {
    const W = makeWorld();
    blast(W, s);
    let t = 0;
    while (W.rings.length && t < 60) { step(W, 1 / 30); t += 1 / 30; }
    assert.ok(Math.abs(t - life) < 0.2 && life > far / C_SOUND, `size ${s}: ${t}`);
  }
});
