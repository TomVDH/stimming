import test from 'node:test';
import assert from 'node:assert/strict';
import { carsAt, MOST, peopleAt } from '../transit/src/busy.ts';
import { HOURS } from '../transit/src/hours.ts';
import { makeCrowd } from '../transit/src/crowd.ts';
import { makeRail } from '../transit/src/rail.ts';
import { makeTraffic } from '../transit/src/traffic.ts';
import { ON } from '../transit/src/zebras.ts';

const DT = 1 / 20;
test('five minutes of rush hour: the roads keep moving, and people cross before standing vehicles only', () => {
  const R = makeRail(), T = makeTraffic(7, carsAt(HOURS.rush)), C = makeCrowd(MOST.people * 1.25, R.all, T, 5, peopleAt(HOURS.rush));
  let through = 0, crossed = 0, most = 0;
  for (let i = 0; i < 300 / DT; i++) {
    const was = T.all.map(a => [a.s, a.out]);
    T.step(DT); R.step(DT, T); C.step(DT);
    T.all.forEach((a, k) => {
      if (a.out) { if (!was[k][1]) through++; return; }
      for (const c of ON[a.path]) assert.ok(!(T.walks[c.i].on && was[k][0] <= c.at && a.s > c.at + 0.1), `${a.path} drives on crossing ${c.i} at ${T.t.toFixed(1)}`);
    });
    for (const w of T.walks) { crossed += w.on * DT; most = Math.max(most, w.on); }
  }
  const on = C.all.filter(p => p.state !== 'away').length;
  assert.ok(through > 60, `${through} vehicles left`);
  assert.ok(crossed > 1000 && most > 15, `${crossed.toFixed(0)} s on the crossings, ${most} at once`);
  assert.ok(on > 3000 && on < 5000, `${on} people`);
});
