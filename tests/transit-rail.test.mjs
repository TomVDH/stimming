import test from 'node:test';
import assert from 'node:assert/strict';
import { longOf, makeRail, midsOf, onTrack, OUT, STOCK } from '../transit/src/rail.ts';
import { AVENUE, BLOCK, DOOR, FLOOR, LINE, PIERS, RING, SQUARE, SQUARE_WIRE, STATION, STRIP, SUB, TRAIN_WIRE, TURN, UNDER, WIRE } from '../transit/src/dims.ts';
import { GIVE, pose, TRACK, TRACK_IDS } from '../transit/src/lanes.ts';
import { lamp, makeTraffic } from '../transit/src/traffic.ts';

const DT = 1 / 30, [K0, K1] = AVENUE.kerb;
// The third coach of the IC does not count.
const middle = a => a.u - longOf(a.track.kind) / 2;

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
        // A tram behind a car brakes harder.
        assert.ok(Math.abs(a.v - b.v) < Math.max(s.pull * 1.5, a.track.way ? 2.6 : 0) * DT + 0.25, `${name}: ${b.v} to ${a.v}`);
      }
      // The express passes at full speed.
      if (!s.stand && b.state === 'away' && a.state !== 'away') stops[k]++;
      if (!s.stand) assert.ok(a.state === 'away' || a.state === 'out' && a.v === s.top, name);
      if (a.state === 'stand' && b.state === 'in') { stops[k]++; assert.ok(Math.abs(middle(a) - a.track.stop) < 0.03, name); }
      if (a.state === 'away') assert.ok(a.u - a.long > a.track.to - 1 || a.u <= a.track.from, name);
    });
  }
  // A tram on the avenue has a longer way and a longer rest. The express comes every 4 minutes.
  // The shunter works on the IC of track 3 at each visit.
  stops.forEach((n, k) => assert.ok(n >= (R.all[k] === R.ic ? 3 : R.all[k].track.way || !STOCK[R.all[k].track.kind].stand ? 2 : 4), `track ${k} stopped ${n} times`));
});

test('ten minutes: a tram crosses on green, waits at the ring for cars, and touches no road vehicle', () => {
  const R = makeRail(), T = makeTraffic(), trams = R.all.filter(a => a.track.kind === 'tram'), p = { x: 0, z: 0, dx: 1, dz: 0 };
  const crossings = trams.map(() => 0), rings = trams.map(() => 0), front = a => a.u + TRACK[a.track.way].zero;
  assert.deepEqual(trams.map(a => a.track.way), [undefined, undefined, ...TRACK_IDS]);
  for (let i = 0; i < 600 / DT; i++) {
    const was = trams.map(a => ({ across: a.across, s: a.track.way && front(a) }));
    T.step(DT); R.step(DT, T);
    for (const [k, a] of trams.entries()) {
      const { way } = a.track, b = was[k];
      if (a.state === 'away') continue;
      if (!way) {
        if (a.across && !b.across) { crossings[k]++; assert.equal(lamp('main', T.t), 'green'); }
        const x0 = Math.min(a.track.dx * a.u, a.track.dx * (a.u - a.long));
        if (x0 + a.long > K0 && x0 < K1) assert.ok(a.across, `tram ${k} on the avenue at ${T.t.toFixed(1)}`);
      } else {
        // A tram that waits stands with its front on the line.
        const past = d => b.s < d + 0.6 && front(a) >= d + 0.6;
        if (past(TRACK[way].line)) { crossings[k]++; assert.notEqual(lamp('avenue', T.t), 'red', `${way} at ${T.t.toFixed(1)}`); }
        if (past(GIVE[way])) { rings[k]++; assert.ok(T.trams[way].on, `${way} at ${T.t.toFixed(1)}`); }
      }
      if (i % 5) continue;
      for (let d = 1.3; d < a.long; d += 1.2) {
        onTrack(a.track, a.u - d, p);
        for (const c of T.all) if (!c.out) for (let s = 0.9; s < c.long; s += 1) {
          const q = pose(c.path, c.s - s);
          if (Math.hypot(q.x - p.x, q.z - p.z) < 1.325 + 0.9) assert.fail(`${c.path} ${c.kind} and tram ${k} at ${T.t.toFixed(1)} s, x ${q.x.toFixed(1)} z ${q.z.toFixed(1)}`);
        }
      }
    }
  }
  crossings.forEach((n, k) => assert.ok(n >= 2, `tram ${k}: ${crossings}`));
  assert.ok(rings[2] >= 2 && rings[3] >= 2, `${rings}`);
});

test('ten minutes: no car stops hard, and the ring is open more than half of the time', () => {
  const R = makeRail(), T = makeTraffic();
  let open = 0, hard = 0, moves = 0;
  for (let i = 0; i < 600 / DT; i++) {
    const was = T.all.map(a => [a.out, a.v, a.s]);
    T.step(DT); R.step(DT, T);
    if (!Object.values(T.trams).some(g => g.since)) open++;
    T.all.forEach((a, k) => { moves++; if (!was[k][0] && a.s > was[k][2] && a.v > 0.3 && was[k][1] - a.v > 5 * DT) hard++; });
  }
  assert.ok(open > 300 / DT, `${(open * DT).toFixed(0)} s`);
  assert.ok(hard < moves * 2e-4, `${hard} of ${moves}`);
});

test('trains keep left, and trams keep right', () => {
  // Tracks lie in pairs. A driver to the right (+x) has the viewer on the right.
  const dir = z => makeRail().all.find(a => a.track.z === z).track.dx, [T1, T2, T3, T4, T5, T6] = STATION.tracks;
  // Track 4 is a terminus: its train comes in over the crossover from track 5's line, and leaves to the right.
  assert.deepEqual([T1, T2, T3, T5, T6].map(dir), [-1, 1, -1, -1, 1]);
  assert.ok(OUT.z === T4 && OUT.dx === 1 && !OUT.over);
  const a = makeRail().all.find(t => t.track.kind === 'double').track, p = { x: 0, z: 0, dx: 1, dz: 0 };
  onTrack(a, a.from, p);
  assert.ok(Math.abs(p.x - 100) < 1e-6 && p.z === T5 && p.dx === -1);
  onTrack(a, 0, p);
  assert.ok(Math.abs(p.x) < 1e-6 && Math.abs(p.z - T4) < 1e-6);
  assert.deepEqual([LINE.tram1, LINE.tram2].map(dir), [1, -1]);
});

test('the turning tracks keep off the kerbs, the columns, the island and each other', () => {
  const half = 1.325, swing = 0.6, [K, L] = AVENUE.kerb;
  for (const id of TRACK_IDS) for (let s = 0; s < TRACK[id].long; s += 0.25) {
    const { x, z } = pose(id, s), out = Math.hypot(x - RING.x, z - RING.z), far = TRACK_IDS.filter(o => o !== id)[0];
    // On the avenue a tram keeps between the median and the kerbs.
    if (z > -72 && x < L) assert.ok(Math.abs(x - AVENUE.mid) > AVENUE.median / 2 + half && x > K + half && x < L - half, `${id} ${x}`);
    if (z < STRIP.station[0] && z > BLOCK.back) for (const c of PIERS) assert.ok(Math.abs(x - c) > half + 0.6, `${id} and the column at ${c}`);
    for (let u = 0; u < TRACK[far].long; u += 2) { const q = pose(far, u); assert.ok(Math.hypot(q.x - x, q.z - z) > 2 * half + 0.4, `${id} at ${s}`); }
    // The island ends short of the bend, by the half width and the swing of the ends.
    if (out < RING.island) assert.ok(id === 'tramOut');
  }
  assert.ok(2.1 > half + swing);
});

test('the square: its trams fit the platforms, and its poles keep off the roads, crossings and tracks', () => {
  const R = makeRail(), { near, far, stand, cross } = SQUARE, { poles, rows, island: [px, pz], bend, front } = SQUARE_WIRE;
  for (const a of R.all.filter(a => a.track.way)) for (const s of [-1, 1]) {
    const x = a.track.dx * a.track.stop + s * a.long / 2;
    assert.ok(x > stand[0] && x < stand[1], `${x}`);
  }
  const clear = (x, z) => { for (const id of TRACK_IDS) for (let s = 0; s < TRACK[id].long; s += 0.5) { const p = pose(id, s); assert.ok(Math.hypot(p.x - x, p.z - z) > 2, `pole ${x} ${z} and ${id}`); } };
  for (const x of poles) for (const z of rows) {
    clear(x, z);
    assert.ok(z < near[0] - 0.3 && z > near[1] + 1 || z < far[0] - 1 && z > far[1] + 0.3, `${z}`);
    assert.ok(Math.hypot(x - RING.x, z - RING.z) > RING.out + 0.3, `${x} ${z}`);
    for (const c of cross) assert.ok(Math.abs(x - c) > 1.7 + 0.2, `${x}`);
  }
  clear(px, pz);
  assert.ok(Math.hypot(px - RING.x, pz - RING.z) < RING.island - 0.7);
  for (const { pole: [x, z] } of bend) { clear(x, z); assert.ok(x > AVENUE.kerb[1] + 0.3 && Math.hypot(x - RING.x, z - RING.z) > RING.out + 0.3, `${x} ${z}`); }
  // The poles on the avenue stand in its median, clear of the wide loads on each side.
  for (const z of front) { clear(AVENUE.mid, z); assert.ok(z > BLOCK.front - 0.1); }
  // Under the station the wire runs just below the floor.
  assert.ok(WIRE.y < UNDER.station - 0.3 && TURN.in > 20 && TURN.out > 20);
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
  opened.forEach((n, k) => assert.ok(STOCK[R.all[k].track.kind].stand ? n >= (R.all[k] === R.ic ? 1 : 2) : n === 0, `track ${k} opened ${n} times`));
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
