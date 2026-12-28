// Robot car park: the slot grid, the planner and the clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../carpark/src/tower/site.ts';
import { CAR, EMPTY, VAN } from '../carpark/src/pace.ts';
import { apply, fillRow, GAP, gone, line, plan, schedule, TIME, where } from '../carpark/src/tower/tower.ts';
import { DOORS, FAR, IN, lane, OUT, place, SLIM, SPACE, TABLES, WAIT } from '../carpark/src/lane.ts';
import { APART, B, BAY, bayX, EACH, ENTRY, EXIT, F, R, rowZ, X0 } from '../carpark/src/tower/dims.ts';

const TOP = B * F - 1;
const makeRow = seed => { const g = { B, F, slot: new Int16Array(B * F) }; assert.equal(fillRow(g, seed, 0), EACH); return g; };

test('a fresh row has a clear ground floor, and one gap on each floor under the top', () => {
  for (const seed of [1, 7, 99]) {
    const g = makeRow(seed);
    for (let y = 0; y < F; y++) {
      const gaps = [...g.slot.slice(y * B, y * B + B)].filter(v => v === GAP).length;
      assert.equal(gaps, y === 0 ? B - 2 : y === F - 1 ? 0 : 1);
    }
    assert.ok(g.slot[EXIT] !== GAP && g.slot[ENTRY] === EACH - 1);
  }
});

test('every pallet reaches the exit, and every move is legal', () => {
  for (const seed of [1, 2, 3]) {
    const base = makeRow(seed);
    for (let p = 0; p < EACH - 1; p++) {
      const g = { ...base, slot: base.slot.slice() };
      const t = performance.now();
      const moves = plan(g, p, EXIT, [ENTRY]);
      assert.ok(performance.now() - t < 500, `plan for ${p} is too slow`);
      for (const m of moves) {
        const s = line(g, m), at = i => [i % B, (i / B) | 0];
        assert.equal(s.at(-1), m.b);
        assert.ok(!s.includes(ENTRY), 'a move goes through the way in');
        // One axis changes, one slot at a time.
        for (let i = 1; i < s.length; i++) assert.equal(at(s[i]).reduce((d, v, n) => d + Math.abs(v - at(s[i - 1])[n]), 0), 1);
      }
      apply(g, moves);
      assert.equal(where(g, p), EXIT);
    }
  }
});

test('the far top corner comes down in a fair time', () => {
  const g = makeRow(1);
  const timed = schedule(g, plan(g, g.slot[TOP], EXIT, [ENTRY]));
  const end = Math.max(...timed.map(m => m.t1));
  assert.ok(end < 130, `run takes ${end.toFixed(1)} s`);
});

test('moves on the clock never share a slot at one time', () => {
  const g = makeRow(3);
  const timed = schedule(g, plan(g, g.slot[TOP], EXIT, [ENTRY]));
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
  const g = makeRow(3), m = { ...schedule(g, [{ p: 0, a: 5 * B, b: B }])[0] };
  assert.equal(m.n, 4);
  assert.ok(m.t1 < 4 * TIME.lift);
  const v = t => (gone(m, t + 0.01) - gone(m, t)) / 0.01;
  for (let t = TIME.lift / 2; t < m.t1 - TIME.lift / 2 - 0.01; t += 0.05) assert.ok(Math.abs(v(t) - 1.5 / TIME.lift) < 1e-6);
  // No jump in speed, and never faster than one short lift.
  for (let t = 0; t < m.t1; t += 0.01) assert.ok(Math.abs(v(t + 0.01) - v(t)) < 0.03 && v(t) <= 1.5 / TIME.lift + 1e-6);
});

test('a straight way of the chosen pallet is one move, but where the row is too full for it', () => {
  let stops = 0, all = 0;
  for (const seed of [1, 2]) {
    const g = makeRow(seed);
    for (let p = 0; p < EACH - 1; p += 2) {
      const own = plan(g, p, EXIT, [ENTRY]).filter(m => m.p === p).map(m => line(g, m));
      all++;
      if (own.some((s, i) => i && s[1] - s[0] === own[i - 1][1] - own[i - 1][0])) stops++;
    }
  }
  assert.ok(stops < all / 6, `${stops} of ${all}`);
});

test('a pallet runs at the speed of its load', () => {
  const g = makeRow(3), m = [{ p: 0, a: EXIT, b: EXIT + 5 }], end = pace => schedule(g, m, undefined, 0, () => pace)[0].t1;
  for (const pace of [EMPTY, CAR]) assert.ok(Math.abs(end(pace) * pace - end(VAN)) < 1e-9);
});

test('each row has a straight lane out on the left and one in on the right', () => {
  assert.equal(TABLES.length, 0);
  assert.equal(DOORS.length, 2 * R);
  for (const [d, { through }] of DOORS.entries()) {
    const r = d % R, way = through === 'out' ? -1 : 1, kind = through === 'out' ? OUT : IN;
    for (let s = 0; s <= FAR; s += 5) {
      const { x, z, h } = place(d, lane(d, kind, s));
      assert.ok(Math.abs(x - (bayX(through === 'out' ? 0 : B - 1) + way * s)) < 1e-9 && Math.abs(z - rowZ(r)) < 1e-9);
      // Every car looks left, on its pallet and on the street.
      assert.ok(Math.abs(Math.cos(h) + 1) < 1e-9);
    }
  }
  // Two cars side by side keep apart, and the first one in line stands clear of the wall.
  assert.ok(APART > 2 * SLIM && SPACE > 5.2 && WAIT - BAY.L / 2 > 6 && X0 < 0);
});

test('the moves of two pallets share one clock and no slot', () => {
  const g = makeRow(6), slot = g.slot.slice(), free = new Float64Array(slot.length);
  const [p, q] = [g.slot[3 * B + 1], g.slot[4 * B + 7]];
  const one = plan(g, p, EXIT, [ENTRY]), first = schedule(g, one, free);
  apply(g, one);
  const two = plan(g, q, EXIT + B, [EXIT, ENTRY], 1), second = schedule(g, two, free, 1);
  assert.ok(second.every(m => m.t0 >= 1));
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
