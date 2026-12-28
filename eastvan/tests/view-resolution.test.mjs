import test from 'node:test';
import assert from 'node:assert/strict';
import { viewResolution } from '../view-resolution.js';

function play(r, frames, ms, fps = 30, full = 2) {
  for (let i = 0; i < frames; i++) r.frame(ms, fps, full);
  return r.scale;
}

test('the Film cap and occasional stalls leave sharpness alone', () => {
  for (const fps of [24, 30, 60]) {
    const r = viewResolution();
    for (let n = 0; n < 12; n++) {
      play(r, 90, 1000 / fps, fps);
      r.frame(450, fps, 2);
      r.frame(720, fps, 2);
    }
    assert.equal(r.scale, 1);
  }
});

test('a sustained slowdown steps down and steady frames recover gradually', () => {
  const r = viewResolution();
  assert.equal(play(r, 119, 50), 1);
  assert.equal(play(r, 1, 50), 0.875);
  assert.equal(play(r, 200, 33), 0.875);
  assert.equal(play(r, 90, 33), 1);
  assert.equal(play(r, 500, 50), 0.5);
  r.pause();
  assert.equal(play(r, 10, 33), 0.5);
  r.reset();
  assert.equal(r.scale, 1);
});

test('a change of pixel ratio keeps the floor and the device limit', () => {
  for (const [full, floor] of [[3, 1 / 3], [1.2, 1 / 1.2], [1, 1], [0.5, 0.75]]) {
    const r = viewResolution();
    assert.equal(play(r, 600, 50, 30, full), floor);
    assert.equal(play(r, 4000, 25, 30, full), 1);
  }
});
