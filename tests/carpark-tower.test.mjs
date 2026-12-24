// Robot car park: the slot grid, the planner and the clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../carpark/src/tower/site.ts';
import { apply, GAP, gone, line, makeGrid, plan, schedule, TIME, where } from '../carpark/src/tower/tower.ts';
import { DOORS, FAR, GATE, HALF, IN, lane, OUT, TABLE, WAIT } from '../carpark/src/lane.ts';
import { EXITS } from '../carpark/src/tower/dims.ts';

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
      for (const m of moves) {
        const s = line(g, m), at = i => [i % B, ((i / B) | 0) % F, (i / L) | 0];
        assert.equal(s.at(-1), m.b);
        // One axis changes, one slot at a time.
        for (let i = 1; i < s.length; i++) assert.equal(at(s[i]).reduce((d, v, n) => d + Math.abs(v - at(s[i - 1])[n]), 0), 1);
      }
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
  const end = Math.max(...timed.map(m => m.t1)), slot = g.slot.slice();
  for (let t = 0; t <= end; t += 0.05) {
    // Each pallet holds the one or two slots that it stands over.
    const over = new Map();
    slot.forEach((p, i) => { if (p !== GAP) over.set(p, [i]); });
    for (const m of timed) if (t >= m.t0) {
      const s = line(g, m), u = gone(m, t - m.t0);
      over.set(m.p, [...new Set([s[Math.floor(u + 1e-9)], s[Math.ceil(u - 1e-9)]])]);
    }
    const all = [...over.values()].flat();
    assert.equal(new Set(all).size, all.length, `two pallets share a slot at ${t.toFixed(2)} s`);
  }
});

test('a long straight move runs through its slots at one speed', () => {
  const g = makeGrid(B, F, R, 3), m = { ...schedule(g, [{ p: 0, a: 5 * B, b: B }])[0] };
  assert.equal(m.n, 4);
  assert.ok(m.t1 < 4 * TIME.lift);
  const v = t => (gone(m, t + 0.01) - gone(m, t)) / 0.01;
  for (let t = TIME.lift / 2; t < m.t1 - TIME.lift / 2 - 0.01; t += 0.05) assert.ok(Math.abs(v(t) - 1.5 / TIME.lift) < 1e-6);
  // No jump in speed, and never faster than one short lift.
  for (let t = 0; t < m.t1; t += 0.01) assert.ok(Math.abs(v(t + 0.01) - v(t)) < 0.03 && v(t) <= 1.5 / TIME.lift + 1e-6);
});

test('a straight way of the chosen pallet is one move', () => {
  let stops = 0;
  const g = makeGrid(B, F, R, 1);
  for (let p = 1; p < PALLETS; p += 9) {
    const own = plan(g, p, 0).filter(m => m.p === p).map(m => line(g, m));
    own.forEach((s, i) => {
      if (i && s[1] - s[0] === own[i - 1][1] - own[i - 1][0]) stops++;
    });
  }
  assert.equal(stops, 0);
});

test('each door gets its pallet, and the pallet at the other door stays', () => {
  const g = makeGrid(B, F, R, 5);
  for (let j = 0; j < 24; j++) {
    const d = j % 2, other = EXITS[1 - d], held = g.slot[other], p = (j * 97 + 40) % PALLETS;
    if (p === held) continue;
    const moves = plan(g, p, EXITS[d], [other]);
    assert.ok(!moves.some(m => line(g, m).includes(other)), 'a move goes through the busy door');
    apply(g, moves);
    assert.equal(where(g, p), EXITS[d]);
    assert.equal(g.slot[other], held);
  }
});

test('the lanes run on without a jump, and stand clear of each other', () => {
  for (const d of DOORS.keys()) for (const way of [OUT, IN]) for (let s = 0; s < FAR; s += 0.1) {
    const a = lane(d, way, s), b = lane(d, way, s + 0.1);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.1) < 1e-3, `a jump at ${s}`);
    // The car looks along its lane: away from the tower on the way out.
    const drive = way === OUT ? 10 : -10;
    assert.ok(Math.abs((b.x - a.x) * drive - Math.cos(a.h)) < 0.02 && Math.abs((b.z - a.z) * drive + Math.sin(a.h)) < 0.02);
  }
  for (const d of DOORS.keys()) assert.ok(Math.abs(lane(d, IN, WAIT, -HALF).z - lane(d, OUT, WAIT, -HALF).z) > 1.5);
});

test('the two doors mirror each other, and their tables and in lanes stand clear', () => {
  for (const way of [OUT, IN]) for (let s = 0; s < FAR; s += 1) {
    const [a, b] = DOORS.map((_, d) => lane(d, way, s));
    assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.z + b.z) < 1e-9);
  }
  assert.ok(lane(0, IN, GATE, HALF).z - lane(1, IN, GATE, HALF).z > 0.3);
  // The longest car turns inside a circle of this radius.
  assert.ok(Math.abs(DOORS[0].z - DOORS[1].z) > 2 * Math.max(2.75, TABLE + 0.13));
});

test('the moves of two pallets share one clock and no slot', () => {
  const g = makeGrid(B, F, R, 6), slot = g.slot.slice(), free = new Float64Array(slot.length);
  const [p, q] = [g.slot[5 * B + 6], g.slot[3 * L + 4 * B + 7]];
  const one = plan(g, p, EXITS[0]), first = schedule(g, one, free);
  apply(g, one);
  const two = plan(g, q, EXITS[1], [EXITS[0]]), second = schedule(g, two, free, 5);
  assert.ok(second.every(m => m.t0 >= 5));
  const ends = [first, second].map(l => Math.max(...l.map(m => m.t1)));
  assert.ok(second.some(m => m.t0 < ends[0]), 'the two run side by side');
  const all = [...first, ...second];
  for (let t = 0; t <= Math.max(...ends); t += 0.05) {
    const over = new Map();
    slot.forEach((v, i) => { if (v !== GAP) over.set(v, [i]); });
    for (const m of all) if (t >= m.t0) {
      const s = line(g, m), u = gone(m, t - m.t0);
      over.set(m.p, [...new Set([s[Math.floor(u + 1e-9)], s[Math.ceil(u - 1e-9)]])]);
    }
    const held = [...over.values()].flat();
    assert.equal(new Set(held).size, held.length, `two pallets share a slot at ${t.toFixed(2)} s`);
  }
});
