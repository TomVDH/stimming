import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpells, SPANS, SPELL } from '../depanneur/src/snow/spells.ts';

const dice = n => () => (n = (n * 16807) % 2147483647) / 2147483647;

test('each storm rolls in slowly, holds for 15 s or more, then ends', () => {
  const spells = createSpells(dice(7)), dt = 1 / 30, full = .9, runs = { lull: [], rise: [], hold: [], end: [] };
  let last = spells.part, secs = 0, before = full * SPELL.calm;
  for (let t = 0; t < 7200; t += dt) {
    const storm = spells.step(dt, full);
    assert.ok(storm >= full * SPELL.calm - 1e-9 && storm <= full + 1e-9);
    assert.ok(Math.abs(storm - before) < .003, 'no jump');
    before = storm;
    if (spells.part !== last) { runs[last].push(secs); secs = 0; last = spells.part; }
    secs += dt;
  }
  assert.ok(runs.hold.length > 20);
  assert.ok(Math.min(...runs.hold) >= 15 - dt);
  assert.ok(Math.min(...runs.rise) >= SPANS.rise[0] - dt);
  // Some storms go on for much longer than others.
  assert.ok(Math.max(...runs.hold) > 2 * Math.min(...runs.hold));
});

test('no storm at 0, and no lull when all of the storm stays', () => {
  const spells = createSpells(dice(3)), calm = SPELL.calm;
  for (let t = 0; t < 300; t += .1) assert.equal(spells.step(.1, 0), 0);
  SPELL.calm = 1;
  for (let t = 0; t < 300; t += .1) assert.equal(spells.step(.1, .7), .7);
  SPELL.calm = calm;
});

test('a storm that strikes is in at once, then ends', () => {
  const spells = createSpells(dice(5));
  spells.step(.1, 1);
  spells.strike(18);
  assert.equal(spells.step(.1, .9), .9);
  for (let t = 0; t < 18; t += .1) spells.step(.1, .9);
  assert.equal(spells.part, 'end');
});
