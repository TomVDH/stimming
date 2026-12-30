import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, LINKS, ROUTES } from '../transit/src/routes.ts';
import { hits } from '../shared/diorama/routes.ts';
import { makeCrowd } from '../transit/src/crowd.ts';
import { makeRail } from '../transit/src/rail.ts';
import { makeTraffic } from '../transit/src/traffic.ts';
import { FLOOR, STATION } from '../transit/src/dims.ts';
import { BOLLARDS } from '../transit/src/furniture.ts';
import { ON, ZEBRAS } from '../transit/src/zebras.ts';

const { floorOf, free, heightOf, knots: KNOTS, route } = ROUTES;
const DT = 1 / 20;
// The floors leave 0.3 m to their edges, so this much past the line is still on the floor.
const onFloor = (id, x, z) => [-0.3, 0, 0.3].some(a => [-0.3, 0, 0.3].some(b => FLOORS[id].inside(x + a, z + b)));

test('each end of a flight is a free place to stand', () => {
  KNOTS.slice(0, LINKS.length * 2).forEach(k => assert.ok(free(k.floor, k.x, k.z), `${k.floor} ${k.x.toFixed(1)} ${k.z}`));
});

test('each end of a crossing is a free place to stand', () => {
  for (const { a, b, ends, rides } of ZEBRAS) if (!rides) for (const [at, floor] of [[a, ends[0]], [b, ends[1]]]) assert.ok(free(floor, ...at), `${floor} ${at}`);
});

test('no bollard stands in a crossing, or where people walk', () => {
  for (const [x, z] of BOLLARDS) {
    for (const { a, b, rides } of ZEBRAS) if (!rides) for (const at of [a, b]) assert.ok(Math.hypot(at[0] - x, at[1] - z) > 1.2, `${x} ${z}`);
    for (const id of Object.keys(FLOORS)) if (Math.abs(floorOf(id).y - FLOOR.pavement) < 0.01) assert.ok(!FLOORS[id].inside(x, z) || !free(id, x, z), `${id} ${x} ${z}`);
  }
});

test('ten minutes: people cross before standing vehicles only, and nobody waits long', () => {
  const R = makeRail(), T = makeTraffic(), C = makeCrowd(400, R.all, T);
  const waits = new Map(), at = T.all.map(() => 0);
  let crossed = 0, longest = 0, still = 0;
  for (let i = 0; i < 600 / DT; i++) {
    const was = T.all.map(a => a.s);
    T.step(DT); R.step(DT, T); C.step(DT);
    T.all.forEach((a, k) => {
      if (a.out) return;
      at[k] = a.v < 0.05 && !(a.wait > 0) ? at[k] + DT : 0;
      still = Math.max(still, at[k]);
      for (const c of ON[a.path]) {
        const on = T.walks[c.i].on;
        assert.ok(!(on && was[k] <= c.at && a.s > c.at + 0.1), `${a.path} drives on crossing ${c.i} at ${T.t.toFixed(1)} with ${on} on it`);
      }
    });
    T.walks.forEach((w, k) => { if (w.on) assert.ok(w.tram > 0, `a tram meets people on crossing ${k} at ${T.t.toFixed(1)}`); });
    for (const p of C.all) {
      const over = p.state === 'walk' ? p.way[p.next]?.over : undefined;
      if (over === undefined || p.gone) { if (waits.delete(p)) crossed++; continue; }
      waits.set(p, (waits.get(p) ?? 0) + DT);
      longest = Math.max(longest, waits.get(p));
    }
  }
  assert.ok(crossed > 400, `${crossed} crossed`);
  assert.ok(longest < 90, `a person waits ${longest.toFixed(0)} s`);
  assert.ok(still < 300, `a vehicle stands ${still.toFixed(0)} s`);
});

test('a way leads from each stop to each other stop, and keeps clear of the walls', () => {
  const { stops, place } = makeCrowd(0, makeRail().all, makeTraffic());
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
  const R = makeRail(), T = makeTraffic(), C = makeCrowd(300, R.all, T);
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
      // The express passes at the first platform's far edge.
      const back = p.z - STATION.platforms[0][1];
      if (Math.abs(p.y - FLOOR.station) < 0.1 && back > -4) assert.ok(back > 1, `${name} is ${back.toFixed(1)} m from the express`);
      assert.ok(Math.hypot(p.x - at[k][0], p.y - at[k][1], p.z - at[k][2]) < 0.25, `${name} jumps`);
      const b = p.way[p.next], a = p.way[p.next - 1];
      if (b?.ride) { rode++; return; }
      if (p.state === 'walk' && b?.over !== undefined && p.gone) return;
      if (p.state === 'board' || p.state !== 'wait' && (p.next === 1 || a?.ride || p.way[p.next + 1]?.ride)) return;
      const floor = p.state === 'wait' ? p.goal.floor : (b.over === undefined ? b : a).floor;
      assert.ok(Math.abs(p.y - heightOf(floor, p.x, p.z)) < 0.01, `${name} not at ${heightOf(floor, p.x, p.z)}`);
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

test('the crowd follows the hour: it fades to the number asked for, and holds it', () => {
  const R = makeRail(), T = makeTraffic(), C = makeCrowd(1500, R.all, T, 5, 100);
  const on = () => C.all.filter(p => p.state !== 'away' && !p.goes && !p.ends).length;
  const run = sec => { for (let i = 0; i < sec / DT; i++) { T.step(DT); R.step(DT, T); C.step(DT); } };
  assert.equal(on(), 100);
  C.busy(1200, 'fade');
  run(8);
  assert.ok(on() > 1100, `${on()} after 8 s`);
  run(90);
  assert.ok(on() > 950 && on() < 1400, `${on()} later`);
  C.busy(80, 'fade');
  run(8);
  assert.ok(on() < 130, `${on()} left`);
  C.busy(600, 'now');
  assert.equal(on(), 600);
  C.busy(900, 'walk');
  run(1);
  assert.ok(on() < 700, `${on()} came in one second`);
  run(40);
  assert.ok(on() > 780, `${on()} after 40 s`);
});
