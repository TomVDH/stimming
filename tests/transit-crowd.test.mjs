import test from 'node:test';
import assert from 'node:assert/strict';
import { floorOf, FLOORS, free, hits, KNOTS, LINKS, route } from '../transit/src/routes.ts';
import { makeCrowd } from '../transit/src/crowd.ts';
import { makeRail } from '../transit/src/rail.ts';
import { makeTraffic } from '../transit/src/traffic.ts';

const DT = 1 / 20;
// The floors leave 0.3 m to their edges, so this much past the line is still on the floor.
const onFloor = (id, x, z) => [-0.3, 0, 0.3].some(a => [-0.3, 0, 0.3].some(b => FLOORS[id].inside(x + a, z + b)));

test('each end of a flight is a free place to stand', () => {
  KNOTS.slice(0, LINKS.length * 2).forEach(k => assert.ok(free(k.floor, k.x, k.z), `${k.floor} ${k.x.toFixed(1)} ${k.z}`));
});

test('a way leads from each stop to each other stop, and keeps clear of the walls', () => {
  const { stops, place } = makeCrowd(0, makeRail().all, makeTraffic().all);
  const spots = stops.map(place);
  for (const a of spots) for (const b of spots) {
    const way = route(a, b);
    assert.ok(way, `${a.floor} to ${b.floor}`);
    way.forEach((p, i) => {
      if (i === 0 || i === way.length - 1 || p.ride || way[i + 1]?.ride) return;
      assert.ok(!floorOf(p.floor).walls.some(w => hits(w, p.x, p.z, 0.1)), `${p.floor} ${p.x.toFixed(1)} ${p.z.toFixed(1)}`);
    });
  }
});

test('four minutes: people stay on their floors, out of the walls, and board standing vehicles only', () => {
  const R = makeRail(), T = makeTraffic(), C = makeCrowd(300, R.all, T.all);
  let boarded = 0, rode = 0, off = 0;
  for (let i = 0; i < 240 / DT; i++) {
    T.step(DT); R.step(DT, T);
    const was = C.all.map(p => p.state), at = C.all.map(p => [p.x, p.y, p.z]);
    C.step(DT);
    C.all.forEach((p, k) => {
      const name = `${k} ${p.state} at ${C.t.toFixed(1)}: ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`;
      if (was[k] === 'board' && p.state === 'away') { boarded++; assert.ok(p.goal.stands() > 0, name); }
      if (was[k] === 'away' && p.state === 'walk') off++;
      if (p.state === 'away' || was[k] === 'away') return;
      assert.ok(Math.hypot(p.x - at[k][0], p.y - at[k][1], p.z - at[k][2]) < 0.25, `${name} jumps`);
      const b = p.way[p.next], a = p.way[p.next - 1];
      if (b?.ride) { rode++; return; }
      if (p.state === 'board' || p.state !== 'wait' && (p.next === 1 || a?.ride || p.way[p.next + 1]?.ride)) return;
      const floor = p.state === 'wait' ? p.goal.floor : b.floor;
      assert.equal(p.y, floorOf(floor).y, name);
      assert.ok(onFloor(floor, p.x, p.z), `${name} off ${floor}`);
      // A person may brush a corner by 10 cm.
      const w = floorOf(floor).walls.find(q => hits(q, p.x, p.z, -0.1));
      assert.ok(!w, `${name} in a wall on ${floor}`);
    });
  }
  assert.ok(boarded > 100, `${boarded} boarded`);
  assert.ok(off > 100, `${off} came`);
  assert.ok(rode > 1000, `${rode}`);
});
