// Explosion: the kinds' numbers and the blast's timeline (shared/explosion.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { blastAt, ventJet, ventTime } from '../shared/explosion.js';
import { EXPLOSION_FX, EXPLOSION_KINDS, kindValues } from '../shared/explosion-fx.js';

test('each kind sets known knobs, inside their range', () => {
  const rows = new Map(EXPLOSION_FX.rows.map(r => [r[0], r]));
  for (const [id, kind] of Object.entries(EXPLOSION_KINDS)) {
    for (const [k, x] of Object.entries(kind.values)) {
      const r = rows.get(k);
      assert.ok(r, `${id}: ${k}`);
      assert.ok(x >= r[2] && x <= r[3], `${id}.${k} = ${x}`);
    }
    assert.deepEqual(Object.keys(kindValues(id)).sort(), [...rows.keys()].sort());
  }
});

test('a blast flashes once, cools and climbs', () => {
  let last = blastAt(0, 0.7);
  assert.equal(last.ball, 1);
  for (let t = 0.1; t < 90; t += 0.1) {
    const b = blastAt(t, 0.7);
    assert.ok(b.flash < last.flash && b.heat < last.heat && b.rise > last.rise, `at ${t}`);
    last = b;
  }
  assert.ok(last.flash < 1e-6 && last.heat < 1e-3 && last.dust === 0 && last.push === 0 && last.ball === 0);
});

test('more yield makes a bigger blast and a longer eruption', () => {
  assert.ok(blastAt(0, 1).radius > blastAt(0, 0.2).radius);
  assert.ok(ventTime(1) > ventTime(0.2));
  assert.ok(ventJet(1, 1).speed > ventJet(0.2, 1).speed && ventJet(1, 1).speed > ventJet(1, 0).speed);
});
