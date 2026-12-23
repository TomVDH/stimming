// Paper plane: the phugoid glider and the flick.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flick, FOLDS, HAND, launch, ROOM, step } from '../paperplane/src/glide.ts';

// Flies a throw for up to some seconds and records the extremes.
function fly(fold, V, gamma, seconds, turn = 0) {
  const p = launch(fold, V, gamma, turn);
  const seen = { lo: V, hi: V, gLo: gamma, gHi: gamma, swept: 0, p };
  let last = p.gamma;
  for (let t = 0; t < seconds && p.phase === 'fly'; t += 1 / 240) {
    step(p, 1 / 240);
    if (p.phase !== 'fly') break;
    let d = p.gamma - last;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    last = p.gamma;
    seen.swept += d;
    seen.lo = Math.min(seen.lo, p.V); seen.hi = Math.max(seen.hi, p.V);
    seen.gLo = Math.min(seen.gLo, p.gamma); seen.gHi = Math.max(seen.gHi, p.gamma);
  }
  return seen;
}

test('a level throw at trim speed keeps a steady glide', () => {
  for (const fold of Object.values(FOLDS)) {
    const s = fly(fold, fold.V0, 0, 3);
    assert.ok(s.lo > fold.V0 * 0.75 && s.hi < fold.V0 * 1.25, `${fold.id} speed ${s.lo} ${s.hi}`);
    assert.ok(s.gLo > -0.6 && s.gHi < 0.15, `${fold.id} angle ${s.gLo} ${s.gHi}`);
  }
});

test('a fast throw loops', () => {
  for (const fold of Object.values(FOLDS)) {
    assert.ok(fly(fold, Math.min(15, fold.V0 * 2.5), 0.1, 4).swept > Math.PI * 1.8, fold.id);
  }
});

test('a slow climbing throw stalls and dives', () => {
  const s = fly(FOLDS.glider, 3, 0.9, 2);
  assert.ok(s.lo < FOLDS.glider.V0 * 0.4);
  assert.ok(s.gLo < -0.8);
});

test('every flight lands, slides and rests on the floor', () => {
  for (const [V, g] of [[6, 0], [14, 0.3], [2, -1.2], [15, 1.3], [9, -0.8]]) {
    const p = launch(FOLDS.glider, V, g, 0.2);
    for (let i = 0; i < 240 * 60 && p.phase !== 'rest'; i++) step(p, 1 / 240);
    assert.equal(p.phase, 'rest', `${V} ${g}`);
    assert.equal(p.y, 0);
    assert.ok(p.x >= ROOM.x0 && p.x <= ROOM.x1 && Math.abs(p.z) <= ROOM.z);
  }
});

test('the distance stops at the first floor touch', () => {
  const p = launch(FOLDS.glider, 6, 0, 0);
  while (p.phase === 'fly') step(p, 1 / 240);
  const land = p.x;
  assert.ok(land > 5);
  while (p.phase !== 'rest') step(p, 1 / 240);
  assert.equal(p.dist, land - HAND.x);
  assert.ok(p.x > land, 'the plane slides on');
});

test('a throw that ends behind the hand scores zero', () => {
  const back = launch(FOLDS.glider, 6, 0, 0);
  Object.assign(back, { phase: 'fall', V: 0, x: -2, y: 1 });
  while (back.phase !== 'rest') step(back, 1 / 240);
  assert.equal(back.dist, 0);
});

test('a turn bends the path to one side', () => {
  assert.ok(fly(FOLDS.glider, 6, 0, 2, 0.3).p.z < -0.5);
  assert.ok(fly(FOLDS.glider, 6, 0, 2, -0.3).p.z > 0.5);
});

// Pointer samples along a path, in pixels; y runs down.
const path = (f, ms = 160) => Array.from({ length: ms / 8 + 1 }, (_, i) => ({ t: i * 8, ...f(i * 8 / 1000) }));

test('the flick reads speed and angle from the last 80 ms', () => {
  const f = flick(path(t => ({ x: 1000 * t, y: -1000 * t })), 160);
  assert.ok(Math.abs(f.speed - Math.SQRT2 * 1000) < 1);
  assert.ok(Math.abs(f.angle - Math.PI / 4) < 1e-6);
  assert.ok(Math.abs(f.hook) < 1e-6);
});

test('a still hold before release throws nothing', () => {
  assert.equal(flick(path(t => ({ x: 1000 * t, y: 0 })), 400).speed, 0);
});

test('a curved flick has a hook', () => {
  const f = flick(path(t => ({ x: 1000 * t, y: -4000 * t * t })), 160);
  assert.ok(f.hook > 0.2);
});
