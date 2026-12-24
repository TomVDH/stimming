import test from 'node:test';
import assert from 'node:assert/strict';
import { longOf, makeRail, midsOf, STOCK, RUN } from '../transit/src/rail.ts';
import { AVENUE, DOOR, FLOOR, RING, SQUARE, SQUARE_WIRE, STATION, SUB, TRAIN_WIRE, WIRE } from '../transit/src/dims.ts';
import { lamp, makeTraffic, pose } from '../transit/src/traffic.ts';

const DT = 1 / 30, [K0, K1] = AVENUE.kerb;
const middle = a => a.u - a.long / 2;

test('ten minutes: each vehicle runs in, stops at the middle of its platform and leaves, gently', () => {
  const R = makeRail(), T = makeTraffic(), stops = R.all.map(() => 0);
  for (let i = 0; i < 600 / DT; i++) {
    const was = R.all.map(a => ({ ...a }));
    T.step(DT); R.step(DT, T);
    R.all.forEach((a, k) => {
      const b = was[k], s = STOCK[a.track.kind], name = `track ${k} ${a.state} at ${T.t.toFixed(1)}`;
      assert.ok(a.v >= 0 && a.v <= s.top, name);
      if (b.state !== 'away' && a.state !== 'away') {
        assert.ok(a.u >= b.u && a.u - b.u <= s.top * DT + 1e-6, name);
        // The last 3 cm take one step, from 0.25 m/s.
        assert.ok(Math.abs(a.v - b.v) < s.pull * DT * 1.5 + 0.25, `${name}: ${b.v} to ${a.v}`);
      }
      if (a.state === 'stand' && b.state === 'in') { stops[k]++; assert.ok(Math.abs(middle(a) - a.track.stop) < 0.03, name); }
      if (a.state === 'away') assert.ok(a.u - a.long > RUN - 1 || a.u <= -RUN, name);
    });
  }
  stops.forEach((n, k) => assert.ok(n >= 4, `track ${k} stopped ${n} times`));
});

test('ten minutes: a tram crosses on green or while the ring gives way, and touches no road vehicle', () => {
  const R = makeRail(), T = makeTraffic(), trams = R.all.filter(a => a.track.kind === 'tram');
  const crossings = trams.map(() => 0);
  assert.equal(trams.length, 4);
  for (let i = 0; i < 600 / DT; i++) {
    const was = trams.map(a => a.across);
    T.step(DT); R.step(DT, T);
    for (const [k, a] of trams.entries()) {
      if (a.across && !was[k]) { crossings[k]++; if (a.gate.ring) assert.ok(T.yields); else assert.equal(lamp('main', T.t), 'green'); }
      const x0 = Math.min(a.track.dx * a.u, a.track.dx * (a.u - a.long)), x1 = x0 + a.long;
      if (x1 > K0 && x0 < K1 && a.state !== 'away') assert.ok(a.across, `tram ${k} on the avenue at ${T.t.toFixed(1)}`);
      if (i % 5) continue;
      for (const c of T.all) if (!c.out) for (let s = 0.9; s < c.long; s += 1) {
        const p = pose(c.path, c.s - s);
        if (Math.abs(p.z - a.track.z) < 1.325 + 0.9 && p.x > x0 - 0.9 && p.x < x1 + 0.9) assert.fail(`${c.path} ${c.kind} and tram ${k} at ${T.t.toFixed(1)} s, x ${p.x.toFixed(1)}`);
      }
    }
  }
  crossings.forEach((n, k) => assert.ok(n >= 4, `tram ${k}: ${crossings}`));
});

test('ten minutes: no car stops hard, and the ring is open more than half of the time', () => {
  const R = makeRail(), T = makeTraffic();
  let open = 0, hard = 0, moves = 0;
  for (let i = 0; i < 600 / DT; i++) {
    const was = T.all.map(a => [a.out, a.v, a.s]);
    T.step(DT); R.step(DT, T);
    if (!T.yields) open++;
    T.all.forEach((a, k) => { moves++; if (!was[k][0] && a.s > was[k][2] && a.v > 0.3 && was[k][1] - a.v > 5 * DT) hard++; });
  }
  assert.ok(open > 300 / DT, `${(open * DT).toFixed(0)} s`);
  assert.ok(hard < moves * 2e-4, `${hard} of ${moves}`);
});

test('the square: its trams fit the platforms, and its poles keep off the roads, crossings and tracks', () => {
  const R = makeRail(), { near, far, stand, cross, west } = SQUARE;
  for (const a of R.all.filter(a => a.gate?.ring)) for (const s of [-1, 1]) {
    const x = a.track.dx * a.track.stop + s * a.long / 2;
    assert.ok(x > stand[0] && x < stand[1], `${x}`);
  }
  for (const x of SQUARE_WIRE.poles) {
    if (x === RING.x) { assert.ok(SQUARE_WIRE.island < RING.island - 0.7 && SQUARE_WIRE.island > (SQUARE.trams[0] - SQUARE.trams[1]) / 2 + 0.5); continue; }
    for (const z of SQUARE_WIRE.rows) {
      assert.ok(z < near[0] - 0.3 && z > near[1] + 1 || z < far[0] - 1 && z > far[1] + 0.3, `${z}`);
      assert.ok(Math.hypot(x - RING.x, z - RING.z) > RING.out + 0.3, `${x} ${z}`);
    }
    for (const c of [...cross, west]) assert.ok(Math.abs(x - c) > 1.7 + 0.2, `${x}`);
  }
});

test('five minutes: doors open at the platform only, take their time and are shut before the vehicle moves', () => {
  const R = makeRail(), opened = R.all.map(() => 0);
  for (let i = 0; i < 300 / DT; i++) {
    const was = R.all.map(a => ({ ...a }));
    R.step(DT);
    R.all.forEach((a, k) => {
      const b = was[k], name = `track ${k} ${a.state}`;
      assert.ok(Math.abs(a.door - b.door) <= DT / DOOR.time + 1e-9, name);
      if (a.v > 0 || a.state !== 'stand') assert.ok(a.door < 1e-9, `${name} moves with door ${a.door}`);
      if (a.door === 1 && b.door < 1) opened[k]++;
    });
  }
  opened.forEach((n, k) => assert.ok(n >= 2, `track ${k} opened ${n} times`));
});

test('the subway train fits its platform, and its doors fit the car', () => {
  assert.ok(longOf('sub') < SUB.half * 2);
  const { doors, long } = STOCK.sub.cars[0];
  assert.equal(doors.length, 4);
  // A leaf is 0.65 m wide and slides 0.66 m, so each door needs 1.31 m on each side.
  doors.forEach((x, i) => assert.ok(Math.abs(x) + 1.31 < long / 2 && (!i || x - doors[i - 1] > 2.62), `${x}`));
});

test('the tram is 32 m long and reads the same from both ends', () => {
  const { cars } = STOCK.tram, mids = midsOf('tram'), long = longOf('tram');
  assert.ok(Math.abs(long - 32) < 1e-9, `${long}`);
  // Each door leaf is 0.65 m wide.
  for (const c of cars) for (const q of c.doors) assert.ok(Math.abs(q) + 0.65 < c.long / 2);
  const doors = cars.flatMap((c, i) => c.doors.map(q => mids[i] - q)).sort((a, b) => a - b);
  doors.forEach((d, i) => assert.ok(Math.abs(d + doors[doors.length - 1 - i] - long) < 1e-9, `${doors}`));
});

test('the wires hang over the roofs and under their supports', () => {
  assert.ok(WIRE.y > 3.6 && WIRE.y + WIRE.rise < WIRE.span);
  assert.ok(TRAIN_WIRE.y > FLOOR.station - STATION.rise + 4.25 + 0.5 && TRAIN_WIRE.y + TRAIN_WIRE.rise < TRAIN_WIRE.beam);
});
