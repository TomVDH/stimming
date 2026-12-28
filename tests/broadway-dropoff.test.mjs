import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlace } from '../transit/src/broadway/people.ts';
import { makeTraffic } from '../transit/src/broadway/traffic.ts';
import { makeTrains } from '../transit/src/broadway/trains.ts';

test('Commercial–Broadway: the fast bus only lets people off on the Drive', () => {
  const road = makeTraffic(), trains = makeTrains(), crowd = makePlace(600, trains.all, road, 300);
  const end = crowd.stops.find(s => s.weight === 0);
  assert.ok(end && end.load > 0);
  function check() {
    assert.ok(crowd.all.some(p => p.state === 'wait'));
    assert.ok(!crowd.all.some(p => p.goal === end));
  }
  check();
  crowd.busy(468, 'now');
  check();
  const bus = road.all.find(b => b.route === 'ends');
  Object.assign(bus, { out: false, door: 1, wait: 20 });
  let left = 0;
  for (let i = 0; i < 60; i++) {
    const away = crowd.all.filter(p => p.state === 'away');
    crowd.step(0.05);
    for (const p of away) if (p.state === 'walk' && end.doors.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 2)) left++;
  }
  check();
  assert.ok(left > 0);
});
