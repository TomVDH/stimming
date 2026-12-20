import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoilover } from '../cauldron/src/sim/boilover.ts';
import { createVortex } from '../cauldron/src/sim/vortex.ts';
import { createPours, LIQ } from '../cauldron/src/sim/pour.ts';

test('each pour delivers the same dye mass across frame rates, even against the rim', () => {
  for (const kind of Object.keys(LIQ)) for (const dt of [1 / 60, 0.047]) {
    const pours = createPours();
    let mass = 0, threads = 0;
    const w = {
      cookFX: true, reduced: false, level: 0, rs: 0.95, imps: [],
      flow: () => [1, 0], sound() {}, drop() {}, sprinkle() { threads++; },
      emit(e) {
        if (e.type === 0) {
          assert.ok(Math.hypot(e.x, e.z) <= 1);
          mass += e.mass;
        }
      },
    };
    pours.start(kind, 0.89, 0, null, w);
    for (let i = 0; i < 2 / dt; i++) pours.step(dt, w);
    assert.equal(pours.list.length, 0);
    assert.ok(Math.abs(mass - LIQ[kind].mass) < 1e-8, `${kind} at ${dt}: ${mass}`);
    assert.equal(threads, kind === 'saffron' ? 9 : 0);
  }
});

test('boilover needs sustained heat and thick soup; cutting heat can save it', () => {
  const pot = createBoilover();
  function run(seconds, heat, thick) {
    let spilled = false;
    for (let i = 0; i < seconds * 60; i++) {
      const s = pot.step(1 / 60, heat, thick, true);
      if (s.spill > 0) spilled = true;
      assert.ok(s.rise >= 0 && s.rise < 0.13);
    }
    return spilled;
  }
  assert.equal(run(10, 1, 0), false);
  assert.equal(run(10, 0.5, 1), false);
  assert.equal(run(3, 1, 1), false);
  assert.equal(run(5, 0, 1), false);
  assert.equal(run(5, 1, 1), true);
  assert.deepEqual(pot.step(0.05, 1, 1, false), { foam: 0, rise: 0, spill: 0 });
});

test('a sustained stroke winds a deeper funnel than alternating strokes', () => {
  const steady = createVortex(), reverse = createVortex();
  let a, b;
  for (let i = 0; i < 120; i++) {
    a = steady.step(1 / 60, 1.1, 0);
    b = reverse.step(1 / 60, i % 30 < 15 ? 1.1 : -1.1, 0);
  }
  assert.ok(a > 0.8 && b < 0.05);
  for (let i = 0; i < 180; i++) a = steady.step(1 / 60, 0, 0);
  assert.ok(a < 0.01);
});
