// Planetarium: Pluto's place among the worlds, its day and its cuts.
// Run: node --test tests/planetarium-pluto.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, WORLDS } from '../planetarium/src/world/bodies.ts';
import { CUTS } from '../planetarium/src/view/cuts.ts';

test('Pluto: a dwarf after Neptune, on its side, its day backward', () => {
  const p = WORLDS.pluto;
  assert.equal(p.group, 'Dwarfs');
  assert.ok(p.rKm > 1180 && p.rKm < 1195);
  // The obliquity is 122.53 degrees: the IAU pole leans the rest of 180.
  assert.ok(Math.abs(180 - p.tilt - 122.53) < 0.01);
  assert.ok(p.dayH < -153 && p.dayH > -154);
  assert.equal(ORDER.indexOf('pluto'), ORDER.indexOf('neptune') + 1);
  assert.ok((CUTS.pluto ?? []).length >= 2);
});
