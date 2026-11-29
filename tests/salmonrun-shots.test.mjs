// The Salmon run camera shots. Run: node --test tests/salmonrun-shots.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOTS, blend, shotFor } from '../salmonrun/src/keeper/shots.ts';

const state = (season, t = 0.5) => ({ year: 1, season, t, flow: 1, hour: 12, weather: 0 });

test('each season picks its shot', () => {
  assert.equal(shotFor(state('summer')), 'plan');
  assert.equal(shotFor(state('fall')), 'follow');
  assert.equal(shotFor(state('winter')), 'wide');
  assert.equal(shotFor(state('spring', 0.2)), 'gravel');
  assert.equal(shotFor(state('spring', 0.7)), 'shallows');
});

test('every shot id has a shot', () => {
  for (const id of ['plan', 'follow', 'leap', 'wide', 'gravel', 'shallows']) assert.ok(SHOTS[id], id);
});

test('blend ends on its two shots', () => {
  const a = SHOTS.plan, b = SHOTS.wide;
  assert.deepEqual(blend(a, b, 0), a);
  assert.deepEqual(blend(a, b, 1), b);
});

test('blend eases in and out', () => {
  const a = { eye: [0, 0, 0], look: [0, 0, 0], fov: 40 };
  const b = { eye: [10, 0, 0], look: [0, 0, 0], fov: 60 };
  const quarter = blend(a, b, 0.25).eye[0];
  assert.ok(quarter > 0 && quarter < 2.5, `quarter ${quarter}`);
  assert.equal(blend(a, b, 0.5).eye[0], 5);
  assert.equal(blend(a, b, 0.5).fov, 50);
});
