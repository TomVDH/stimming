// Planetarium: the turn rule, each body's true rate sped up by its own factor.
// Run: node --test tests/planetarium-turn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { turnSeconds, speed, spinRate } from '../planetarium/src/turn.ts';
import { WORLDS } from '../planetarium/src/world/bodies.ts';

const day = id => WORLDS[id].dayH / 24;

test('at ×10 one turn takes 60 to 120 s', () => {
  for (const id of Object.keys(WORLDS)) {
    const s = 2 * Math.PI / Math.abs(spinRate(day(id), 'x10'));
    assert.ok(s >= 60 && s <= 120, `${id}: ${s}`);
    assert.ok(Math.abs(s - turnSeconds(day(id))) < 1e-6);
  }
});

test('Saturn turns in about a minute at ×10', () => {
  const s = 2 * Math.PI / spinRate(day('saturn'), 'x10');
  assert.ok(s > 60 && s < 66, String(s));
});

test('a longer true day takes longer on screen', () => {
  assert.ok(turnSeconds(day('earth')) > turnSeconds(day('saturn')));
  assert.ok(turnSeconds(27.32) > turnSeconds(day('earth')));
});

test('real time turns at the true rate', () => {
  assert.equal(speed(day('earth'), 'real'), 1);
  assert.ok(Math.abs(spinRate(day('earth'), 'real') - 2 * Math.PI / (WORLDS.earth.dayH * 3600)) < 1e-12);
});

test('each rate scales the ×10 rate', () => {
  const x10 = speed(day('earth'), 'x10');
  assert.ok(Math.abs(speed(day('earth'), 'x100') / x10 - 10) < 1e-9);
  assert.ok(Math.abs(speed(day('earth'), 'x5') / x10 - 0.5) < 1e-9);
});

test('a negative day turns backward', () => {
  assert.ok(spinRate(-243.0226, 'x10') < 0);
  assert.equal(Math.abs(spinRate(-243.0226, 'x10')), spinRate(243.0226, 'x10'));
});
