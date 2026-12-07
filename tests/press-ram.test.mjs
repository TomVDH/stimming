// Press: the ram against a load, and the can fold layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { forceAt, makePress, RAM, shown, stepPress } from '../press/src/ram.ts';
import { canLoad, foldHeight, kinks, layout, place, solid, wallHeight, CAN } from '../press/src/can.ts';

const can = () => ({ h: CAN.h + 0.02, load: d => canLoad(d), spring: 0.01 });
const run = (s, t, down, secs) => { for (let i = 0; i < secs * 60; i++) stepPress(s, t, down, 1 / 60); };

test('a free ram falls to the thing and stops at its top', () => {
  const s = makePress(), t = can();
  run(s, t, true, 1);
  assert.ok(s.face < RAM.top);
  assert.ok(s.face >= t.h - 0.02);
});

test('a held ram crushes the can until it is solid, then stalls', () => {
  const s = makePress(), t = can();
  run(s, t, true, 40);
  const f = layout();
  assert.ok(s.dmax >= solid(f) - 1e-3, `dmax ${s.dmax}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  const face = s.face;
  run(s, t, true, 2);
  assert.ok(Math.abs(s.face - face) < 1e-3);
});

test('the first fold gives: the face lurches past the piston', () => {
  const s = makePress(), t = can();
  let most = 0;
  for (let i = 0; i < 60 * 10; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(most > 0.002, `give ${most}`);
});

test('a crush stays when the ram lifts, less the spring-back', () => {
  const s = makePress(), t = can();
  run(s, t, true, 12);
  const deep = s.dmax;
  run(s, t, false, 10);
  assert.equal(s.face, RAM.top);
  assert.equal(s.F, 0);
  assert.ok(Math.abs(shown(s, t) - (deep - t.spring)) < 1e-9);
});

test('force is zero above the old crush and springs back up to it', () => {
  const t = can();
  assert.equal(forceAt(t, 0.3, 0.2), 0);
  assert.ok(forceAt(t, 0.3, 0.295) > 0);
  assert.ok(Math.abs(forceAt(t, 0.3, 0.3) - canLoad(0.3)) < 1e-9);
});

test('fold heights add up to the crushed wall', () => {
  const f = layout();
  const d = 0.37;
  assert.ok(Math.abs(wallHeight(0) - CAN.h) < 1e-9);
  assert.ok(Math.abs(wallHeight(d) - (CAN.h - d)) < 1e-9);
  assert.equal(foldHeight(f, 0, 0), f.band);
  assert.ok(Math.abs(foldHeight(f, 0, 1) - f.band * CAN.flat) < 1e-9);
});

test('the top of the wall sits at the crushed height', () => {
  const f = layout(), kk = kinks(f.n, () => 0.5), out = [0, 0];
  for (const d of [0, 0.2, 0.6]) {
    place(CAN.h, 1, d, f, kk, out);
    assert.ok(Math.abs(out[0] - wallHeight(d)) < 1e-9);
    assert.equal(out[1], 0);
  }
});
