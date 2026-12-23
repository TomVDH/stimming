import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRail, STOCK, RUN } from '../transit/src/rail.ts';
import { AVENUE } from '../transit/src/dims.ts';
import { lamp, makeTraffic, pose } from '../transit/src/traffic.ts';

const DT = 1 / 30, [K0, K1] = AVENUE.kerb;
const middle = a => a.dir * (a.u - a.long / 2);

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

test('ten minutes: a tram starts to cross on green only and touches no road vehicle', () => {
  const R = makeRail(), T = makeTraffic(), trams = R.all.filter(a => a.track.kind === 'tram');
  let crossings = 0;
  for (let i = 0; i < 600 / DT; i++) {
    const was = trams.map(a => a.across);
    T.step(DT); R.step(DT, T);
    for (const [k, a] of trams.entries()) {
      if (a.across && !was[k]) { crossings++; assert.equal(lamp('main', T.t), 'green'); }
      const x0 = Math.min(a.track.dx * a.u, a.track.dx * (a.u - a.long)), x1 = x0 + a.long;
      if (x1 > K0 && x0 < K1 && a.state !== 'away') assert.ok(a.across, `tram ${k} on the avenue at ${T.t.toFixed(1)}`);
      if (i % 5) continue;
      for (const c of T.all) if (!c.out) for (let s = 0.9; s < c.long; s += 1) {
        const p = pose(c.path, c.s - s);
        if (Math.abs(p.z - a.track.z) < 1.325 + 0.9 && p.x > x0 - 0.9 && p.x < x1 + 0.9) assert.fail(`${c.path} ${c.kind} and tram ${k} at ${T.t.toFixed(1)} s, x ${p.x.toFixed(1)}`);
      }
    }
  }
  assert.ok(crossings >= 8, `${crossings}`);
});
