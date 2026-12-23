// The dépanneur's cat: it turns slowly to the camera and never spins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { facing, GAZE, turner } from '../depanneur/src/scene/gaze.ts';

test('the face points at the eye, and stops at its farthest turn', () => {
  assert.equal(facing(0, 5), -GAZE.ahead);
  assert.ok(Math.abs(facing(2, 5) + GAZE.ahead - Math.atan2(2, 5)) < 1e-12);
  assert.equal(facing(50, 1), GAZE.most - GAZE.ahead);
  assert.equal(facing(-50, -3), -GAZE.most - GAZE.ahead);
});

test('the turn is slow, does not pass its mark, and comes to rest', () => {
  for (const dt of [1 / 60, 1 / 24, .1]) {
    const cat = turner(false), to = facing(50, 1);
    let was = cat.at, most = 0, secs = 0;
    while (cat.step(to, dt)) {
      most = Math.max(most, (cat.at - was) / dt);
      assert.ok(cat.at >= was - 1e-9 && cat.at <= to + 1e-9);
      was = cat.at; secs += dt;
      assert.ok(secs < 30);
    }
    assert.ok(most < .5, `${most} radians a second`);
    assert.ok(Math.abs(cat.at - to) < .02);
  }
});

test('with reduced motion the cat takes its place at once', () => {
  const cat = turner(true), to = facing(3, 4);
  cat.step(to, 1 / 60);
  assert.equal(cat.at, to);
  assert.equal(cat.step(to, 1 / 60), false);
});
