import test from 'node:test';
import assert from 'node:assert/strict';
import { cyclistsAt, MOST } from '../transit/src/busy.ts';
import { HOURS } from '../transit/src/hours.ts';
import { HALF, makeCyclists, ROUTES, spotOf } from '../transit/src/cyclists.ts';
import { AVENUE, BIKE_RAMP, cycleZ, FLOOR } from '../transit/src/dims.ts';
import { pose } from '../transit/src/lanes.ts';
import { makeRail } from '../transit/src/rail.ts';
import { lamp, makeTraffic } from '../transit/src/traffic.ts';

const DT = 1 / 20, [K0, K1] = AVENUE.kerb;

test('each route is one line, and on the path it keeps between the edges', () => {
  for (const [id, w] of Object.entries(ROUTES)) {
    let was = spotOf(id, 0);
    for (let s = 0.2; s < w.long; s += 0.2) {
      const p = spotOf(id, s), d = Math.hypot(...p.map((v, k) => v - was[k]));
      assert.ok(d < 0.21 && d > 0.13, `${id} at ${s.toFixed(1)}: ${d}`);
      if (w.lane(s)) { const [a, b] = cycleZ(p[0]); assert.ok(p[2] - 0.27 > a && p[2] + 0.27 < b, `${id} at ${s.toFixed(1)}`); }
      was = p;
    }
  }
});

test('ten minutes: cyclists ride both ways, cross on green, touch no vehicle and no other cyclist, and use the park', () => {
  const T = makeTraffic(), R = makeRail(), C = makeCyclists(MOST.cyclists, 18), done = { east: 0, west: 0, in: 0, out: 0 };
  let stuck = 0;
  for (let i = 0; i < 600 / DT; i++) {
    const was = C.all.map(c => ({ out: c.out, x: c.out ? 0 : spotOf(c.route, c.s)[0], route: c.route }));
    T.step(DT);
    R.step(DT, T);
    C.step(DT, T, []);
    const spots = C.all.map(c => c.out ? null : spotOf(c.route, c.s));
    C.all.forEach((c, k) => {
      if (c.out && !was[k].out) done[was[k].route]++;
      if (c.out) return;
      stuck = Math.max(stuck, c.waits);
      const [x] = spots[k], dir = c.route === 'east' || c.route === 'in' ? 1 : -1, edge = dir > 0 ? K0 : K1;
      // The front wheel leaves the kerb.
      if ((x + dir * HALF - edge) * dir > 0 && (was[k].x + dir * HALF - edge) * dir <= 0 && !was[k].out && was[k].x) assert.equal(lamp('main', T.t), 'green', `${c.route} at ${T.t.toFixed(1)}`);
    });
    if (i % 4) continue;
    assert.ok(C.all.filter(c => !c.out).length <= 18);
    const bodies = [...T.all, ...Object.values(T.trams)].filter(a => !a.out).flatMap(a => Array.from({ length: Math.ceil(a.long) }, (_, n) => pose(a.path, a.s - 0.9 - n * (a.long - 1.8) / Math.max(1, Math.ceil(a.long) - 1))));
    spots.forEach((p, k) => {
      if (!p) return;
      if (p[0] > K0 && p[0] < K1) for (const q of bodies) assert.ok(Math.hypot(q.x - p[0], q.z - p[2]) > 1.5, `${C.all[k].route} at ${T.t.toFixed(1)}: ${p[0].toFixed(1)}`);
      for (let m = k + 1; m < spots.length; m++) if (spots[m]) {
        const q = spots[m], d = Math.hypot(...p.map((v, j) => v - q[j]));
        assert.ok(d > 0.5, `${C.all[k].route} and ${C.all[m].route} at ${T.t.toFixed(1)}: ${d.toFixed(2)} at ${p.map(v => v.toFixed(1))}`);
      }
    });
  }
  assert.ok(Math.min(done.east, done.west) >= 15 && Math.min(done.in, done.out) >= 4, JSON.stringify(done));
  assert.ok(stuck < 90, `one waits ${stuck.toFixed(0)} s`);
});

test('riders give way to people on foot, and walk on the ramp', () => {
  const T = makeTraffic(), C = makeCyclists(1, 0), c = C.all[0], man = { x: K1 + 2, y: FLOOR.pavement, z: 0, seen: 1, state: 'walk' };
  Object.assign(c, { route: 'west', s: 98 - (K1 + 12), v: 4, out: false, seen: 1 });
  man.z = spotOf('west', 98 - man.x)[2];
  for (let t = 0; t < 3.5; t += DT) C.step(DT, T, [man]);
  assert.ok(spotOf('west', c.s)[0] - HALF > man.x, 'it stops before the man');
  const { from, upTo, ramp } = ROUTES.in;
  assert.ok(from < ramp[0] && upTo > ramp[1] && Math.abs(spotOf('in', ramp[1])[0] - BIKE_RAMP.x2) < 1e-6);
});

test('the rush hours have the most cyclists', () => {
  const n = Object.values(HOURS).map(cyclistsAt);
  assert.ok(Math.max(...n) === cyclistsAt(HOURS.rush) && Math.max(...n) <= MOST.cyclists && cyclistsAt(HOURS.night) >= 3);
});
