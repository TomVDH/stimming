// Robot car park: the slot grid, the planner and the clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, GAP, makeGrid, plan, schedule, where } from '../carpark/src/tower.ts';
import { FAR, HALF, IN, lane, OUT, WAIT } from '../carpark/src/lane.ts';

const B = 10, F = 8, R = 4, L = B * F, PALLETS = R * (B * F - (F - 1));

test('a fresh tower has one gap in each row on each floor under the top', () => {
  const g = makeGrid(B, F, R, 7);
  for (let y = 0; y < F * R; y++) {
    const gaps = [...g.slot.slice(y * B, y * B + B)].filter(v => v === GAP).length;
    assert.equal(gaps, y % F === F - 1 ? 0 : 1);
  }
  assert.notEqual(g.slot[0], GAP);
});

test('every pallet reaches the exit, and every move is legal', () => {
  // Three towers share the pallets, so each one gets a run.
  for (const seed of [1, 2, 3]) {
    const base = makeGrid(B, F, R, seed);
    for (let p = seed - 1; p < PALLETS; p += 3) {
      const g = { ...base, slot: base.slot.slice() };
      const t = performance.now();
      const moves = plan(g, p, 0);
      assert.ok(performance.now() - t < 1500, `plan for ${p} is too slow`);
      for (const m of moves) assert.ok([1, B, L].includes(Math.abs(m.a - m.b)), 'a pallet moves one slot at a time');
      apply(g, moves);
      assert.equal(where(g, p), 0);
    }
  }
});

test('the far top corner of the back row comes down in a fair time', () => {
  const g = makeGrid(B, F, R, 1);
  const p = g.slot[L * R - 1];
  const timed = schedule(g, plan(g, p, 0));
  const end = Math.max(...timed.map(m => m.t1));
  assert.ok(end < 130, `run takes ${end.toFixed(1)} s`);
});

test('moves on the clock never share a slot at one time', () => {
  const g = makeGrid(B, F, R, 3);
  const timed = schedule(g, plan(g, g.slot[L * R - 1], 0));
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const a = timed[i], b = timed[j];
    const share = [a.a, a.b].some(s => s === b.a || s === b.b);
    if (share) assert.ok(b.t0 >= a.t1, `moves ${i} and ${j} overlap`);
  }
});

test('the lanes run on without a jump, and stand clear of each other', () => {
  for (const way of [OUT, IN]) for (let s = 0; s < FAR; s += 0.1) {
    const a = lane(way, s), b = lane(way, s + 0.1);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.1) < 1e-3, `a jump at ${s}`);
    // The car looks along its lane: away from the tower on the way out.
    const drive = way === OUT ? 10 : -10;
    assert.ok(Math.abs((b.x - a.x) * drive - Math.cos(a.h)) < 0.02 && Math.abs((b.z - a.z) * drive + Math.sin(a.h)) < 0.02);
  }
  assert.ok(lane(IN, WAIT, -HALF).z - lane(OUT, WAIT, -HALF).z > 1.5);
});
