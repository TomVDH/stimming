// Transit hub, Vancouver Waterfront: the pure sizes. What comes from the map and what is a guess must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BED, BLOCK, BOXES, feet, LEDGE, moored, PIER, PLATFORM, PLAZA, RAIL, SLIPS, STAIRS, STATION, street, through, toTrack, WALK, wall, WATER, WELL, YARD } from '../transit/src/waterfront/dims.ts';
import { COACH, HALL, HOUSES, METRO, PIER as RAFT, PLAZA as DECK, ROADS, SHORE, STATION as HOUSE, TOWERS, TRACKS, TREES } from '../transit/src/waterfront/map.ts';
import { berth, bob, ferryAt, FIRST, HOME, onBlock as over, PERIOD, SPEED, STAY, trailAt } from '../transit/src/waterfront/ferry.ts';
import { BACK, COMMUTER, CUTS, HALT, IN, MAINS, makeCommuter, makeShunt, METROS, metroAt, placeOn, seen, serviceAt, SKY, SPOT, TURN, YARD_WAY } from '../transit/src/waterfront/trains.ts';
import { SHIPS } from '../shared/vehicles/sizes.ts';
import { paved, standers } from '../transit/src/waterfront/people.ts';
import { nearest, path, spans, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 - 0.01 && x <= BLOCK.x1 + 0.01 && z >= BLOCK.back - 0.01 && z <= BLOCK.front + 0.01;
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);
const ring = l => [...l, l[0]];

test('the block is 210 by 455 m: the plan, and 130 m more water', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 210);
  assert.equal(BLOCK.front - BLOCK.back, 455);
  for (const line of [HOUSE, HALL, DECK, METRO, COACH, RAFT, SHORE, ...HOUSES.map(h => h.line), ...TOWERS.map(h => h.line), ...TRACKS.map(t => t.line), TREES]) for (const p of line) assert.ok(onBlock(p), `${p}`);
});

test('the levels lie in order: water, pier, yard, platforms, walkway, street', () => {
  const order = [BASE, BED, PIER.hull, WATER, PIER.deck, YARD, RAIL.yard, PLATFORM.coach, PLATFORM.metro, WALK.floor, 0, WALK.roof, STATION.column, STATION.cornice, STATION.top];
  order.slice(1).forEach((y, i) => assert.ok(y > order[i], `${order[i]} and ${y}`));
  assert.ok(YARD < -8 && YARD > -9 && WATER > -14.5 && WATER < -13);
});

test('the street falls to the east, and has no step', () => {
  assert.ok(Math.abs(street(0, 72)) < 1, `${street(0, 72)}`);
  assert.ok(street(-60, 73) > street(20, 97) - 0.8 && street(20, 97) > street(120, 100) + 1);
  for (const x of steps(BLOCK.x0, BLOCK.x1, 5)) for (const z of steps(50, BLOCK.front, 5)) {
    assert.ok(Math.abs(street(x + 0.1, z) - street(x, z)) < 0.02 && Math.abs(street(x, z + 0.1) - street(x, z)) < 0.02, `${x}, ${z}`);
    assert.ok(street(x, z) > -5 && street(x, z) < 3);
  }
});

test('the wall behind the street stands clear of every track', () => {
  for (const x of steps(BLOCK.x0, BLOCK.x1, 5)) {
    const { top, foot } = wall(x);
    assert.ok(top > foot, `${x}`);
    for (const { line } of TRACKS) line.forEach((b, i) => { const a = line[i - 1]; if (a && a[0] > x !== b[0] > x) assert.ok(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) < foot - 1.7, `${x}`); });
  }
});

test('a train clears both platforms, and each platform has a track on both sides', () => {
  for (const [name, line, half, xs] of [['metro', METRO, BOXES.metro.wide / 2, steps(-62, -32, 5)], ['coach', COACH, BOXES.coach.wide / 2, steps(-62, 105, 5)]]) for (const x of xs) {
    const [[a, b]] = spans(line, x), zs = TRACKS.flatMap(t => t.line.flatMap((q, i) => { const p = t.line[i - 1]; return p && p[0] > x !== q[0] > x ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; }));
    const back = Math.max(...zs.filter(z => z < (a + b) / 2)), front = Math.min(...zs.filter(z => z > (a + b) / 2));
    for (const off of [a - back, front - b]) assert.ok(off > half - 0.1 && off < half + 1.6, `${name} at ${x}: ${off}`);
  }
});

test('the metro and the main line run through the block', () => {
  for (const [z, kind] of [[31.16, 'metro'], [21.06, 'metro'], [6.48, 'main'], [16.74, 'main']]) {
    const line = through(TRACKS.flatMap(t => t.line).find(p => p[0] === BLOCK.x0 && Math.abs(p[1] - z) < 0.3), kind);
    assert.ok(line[line.length - 1][0] > BLOCK.x1 - 1, `from ${z}`);
    line.slice(1).forEach((p, i) => assert.ok(p[0] > line[i][0], `${p}`));
  }
});

test('trains pass under the plaza, the hall and the walkway', () => {
  assert.ok(PLAZA.top - PLAZA.thick - RAIL.yard > BOXES.coach.high + 1);
  assert.ok(WALK.floor - 0.5 - RAIL.metro > BOXES.metro.high + 1);
  // The tallest wagon carries two containers, 6.2 m over the rails.
  assert.ok(WALK.floor - 0.5 - RAIL.yard > 5.9, `${WALK.floor - 0.5 - RAIL.yard}`);
});

test('the walkway starts in the hall, ends at the pier, and its feet stand off the tracks', () => {
  const [a] = WALK.line, b = WALK.line[WALK.line.length - 1];
  assert.ok(nearest(ring(HALL), a).d < 1 || within(a, HALL));
  assert.ok(nearest(ring(RAFT), b).d < 10);
  assert.ok(Math.abs(path(WALK.line.slice(0, 4)).long - 114) < 2);
  for (const { x, z, turn } of feet()) for (const s of [-2, 2]) {
    const p = [x - Math.sin(turn) * s, z + Math.cos(turn) * s];
    assert.ok(toTrack(p) > 1.95, `${p}: ${toTrack(p)}`);
    assert.ok(nearest(ROADS.filter(r => r.name === 'West Waterfront Road').flatMap(r => r.line).sort((q, r) => q[0] - r[0]), p).d > 4.5, `${p} stands on the road`);
  }
});

test('the stairs run from their platform to the hall', () => {
  for (const [i, { a, b, low, high }] of STAIRS.entries()) {
    assert.ok(within(a, i ? COACH : METRO), `${a}`);
    assert.ok(within(b, HALL) || nearest(ring(HALL), b).d < 1.5, `${b}`);
    assert.ok((high - low) / Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.6);
  }
  for (const p of [[WELL.a, WELL.c], [WELL.b, WELL.c], [WELL.b, WELL.d], [WELL.a, WELL.d]]) assert.ok(within(p, HALL), `${p}`);
});

const FERRY = SHIPS.ferry;
test('a ferry fits in each dock, on the block, and touches no pier', () => {
  for (const slip of SLIPS) {
    const [x, z] = moored(slip), [u, v] = slip.way;
    for (const s of steps(-FERRY.long / 2, FERRY.long / 2, 1)) for (const w of [-FERRY.wide / 2, FERRY.wide / 2]) {
      const p = [x + u * s - v * w, z + v * s + u * w];
      assert.ok(!within(p, RAFT) && onBlock(p), `${p}`);
    }
  }
});

test('the ledges reach from the pier to the doors, and the ferry clears them', () => {
  assert.ok(LEDGE.from > FERRY.wide / 2 + 0.2 && LEDGE.from < FERRY.wide / 2 + 0.5);
  assert.ok(Math.max(...FERRY.doors) + 0.9 < LEDGE.long / 2);
  assert.ok(Math.abs(PIER.deck - WATER - FERRY.floor) < 1e-9);
  for (const slip of SLIPS) for (const n of [-1, 1]) for (const s of FERRY.doors) {
    const [x, z] = moored(slip), [u, v] = slip.way;
    assert.ok(within([x + u * s - v * n * LEDGE.to, z + v * s + u * n * LEDGE.to], RAFT), `${n}, ${s}`);
  }
});

test('a ferry comes every 15 minutes, lies still, and leaves with its other end first', () => {
  const at = steps(-90, PERIOD + 90, 0.25).map(t => ({ t, ...ferryAt(t) }));
  for (const f of at) {
    const next = ferryAt(f.t + 0.25);
    assert.ok(Math.abs(next.off - f.off) <= SPEED * 0.25 + 1e-6, `a jump at ${f.t}`);
    // The doors open only while it lies in the dock.
    if (f.middle || f.outer) assert.ok(f.off === 0, `${f.t}`);
    if (f.t >= 0 && f.t <= STAY) assert.equal(f.off, 0);
    if (f.shown && f.off > 0) assert.equal(f.out, f.t > STAY && f.t < PERIOD - 90, `the lamps at ${f.t}`);
  }
  assert.ok(at.some(f => f.middle === 1 && f.outer === 1) && at.some(f => f.middle === 1 && f.outer === 0) && at.some(f => f.outer === 1 && f.middle === 0));
  // It is off the block when the page opens, and shows soon after.
  assert.ok(!ferryAt(-FIRST).shown && ferryAt(-FIRST + 10).shown && ferryAt(0).off === 0);
  assert.ok(!ferryAt(PERIOD / 2).shown);
});

test('the ferry sails clear of the pier and of the spare one', () => {
  const spare = berth(1 - HOME);
  let last = null;
  for (let off = 0; over(HOME, off); off += 1) {
    const { x, z, u, v } = berth(HOME, off);
    // One metre of way is one metre on the water, and the heading turns by small steps.
    if (last) assert.ok(Math.abs(Math.hypot(x - last.x, z - last.z) - 1) < 0.001 && u * last.u + v * last.v > 0.999, `${off}`);
    last = { x, z, u, v };
    for (const s of steps(-FERRY.long / 2, FERRY.long / 2, 1)) for (const w of [-FERRY.wide / 2, FERRY.wide / 2]) assert.ok(!within([x + u * s - v * w, z + v * s + u * w], RAFT), `${off}`);
    // Its side stays far from the spare one.
    assert.ok(Math.hypot(x - spare.x, z - spare.z) > FERRY.wide + 5, `${off}`);
  }
  // It leaves by the back, and not through the side.
  assert.ok(last.z < BLOCK.back - 10 && last.x + FERRY.wide / 2 < BLOCK.x1, `${last.x}, ${last.z}`);
});

test('the wake follows the ferry: the newest place first, against its way, and none while it is away', () => {
  for (const t of [-60, -30, -8, 5, 230, 255, 280]) {
    const trail = trailAt(t), now = berth(HOME, ferryAt(t).off);
    assert.ok(trail.length > 50 && trail.length <= 69, `${t}: ${trail.length}`);
    assert.ok(Math.hypot(trail[0].x - now.x, trail[0].z - now.z) < 1e-9 && trail[0].age === 0);
    trail.slice(1).forEach((p, i) => {
      const q = trail[i], d = [q.x - p.x, q.z - p.z], far = Math.hypot(...d);
      assert.ok(p.age > q.age && p.speed <= SPEED + 1e-6 && Math.abs(Math.hypot(p.u, p.v) - 1) < 1e-9);
      // From an older place to a newer one the ferry went its own way.
      if (far > 0.5 && p.speed > 0.3) assert.ok((d[0] * p.u + d[1] * p.v) / far > 0.97, `${t}, ${p.age}`);
    });
  }
  // It goes out the other way than it came in.
  assert.ok(trailAt(-30)[0].v > 0 && trailAt(250)[0].v < 0);
  for (const t of [120, 200, 500, 700]) assert.deepEqual(trailAt(t), [], `${t}`);
});

test('the ferry moves a little on the water, and more in a storm', () => {
  const most = (rough, k) => Math.max(...steps(0, 60, 0.1).map(t => Math.abs(bob(t, rough)[k])));
  for (const k of ['y', 'pitch', 'roll']) assert.ok(most(1, k) > most(0, k) && most(0, k) > 0);
  assert.ok(most(1, 'y') < 0.1 && most(1, 'roll') * FERRY.wide / 2 < 0.05);
});

const spots = ({ row, y }, way, s) => row.cars.map(({ long }, i) => ({ ...placeOn(way, y, s, row.mids[i], long), long }));

test('the SkyTrain runs without a jump, turns behind the station, and never meets the other one', () => {
  for (let t = 0; t < TURN; t += 0.5) {
    const a = metroAt(t, 0), b = metroAt(t + 0.5, 0);
    if (a.way === b.way) assert.ok(b.s - a.s >= -1e-6 && b.s - a.s <= 9 * 0.5 + 0.01 || b.leg < a.leg, `a jump at ${t}`);
    // The doors open only at a platform.
    if (a.door) assert.ok([1, 5].includes(a.leg));
    const cars = Array.from({ length: METROS }, (_, k) => { const m = metroAt(t, k); return spots(SKY, m.way, m.s).filter(p => seen(p, p.long)); });
    for (const p of cars[0]) for (const q of cars[1]) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 3.2, `${t}: ${p.x}, ${p.z}`);
  }
  // In the tail the whole train stands past the switch, on the block. It leaves from the same place.
  const tail = Array.from({ length: TURN * 4 }, (_, i) => metroAt(i / 4, 0)).filter(m => m.leg === 3)[0], first = Array.from({ length: TURN * 4 }, (_, i) => metroAt(i / 4, 0)).find(m => m.leg === 4);
  const xs = spots(SKY, tail.way, tail.s).map(p => p.x), back = spots(SKY, first.way, first.s).map(p => p.x);
  assert.ok(Math.min(...xs) > 74 && Math.max(...xs) < BLOCK.x1);
  xs.forEach((x, i) => assert.ok(Math.abs(x - back[back.length - 1 - i]) < 1.5, `${x}`));
  assert.ok(IN.long > 300 && BACK.long > 300);
});

test('at its two stops the SkyTrain stands beside its platform', () => {
  for (const leg of [1, 5]) {
    const m = Array.from({ length: TURN * 4 }, (_, i) => metroAt(i / 4, 0)).find(q => q.leg === leg && q.door === 1), on = spots(SKY, m.way, m.s).filter(p => p.x > BLOCK.x0 && p.x < -32);
    assert.ok(on.length);
    for (const p of on) { const d = nearest(ring(METRO), [p.x, p.z]).d; assert.ok(d > 1.3 && d < 2, `${leg}: ${d}`); }
  }
});

test('the commuter train follows the hour, and stands beside its platform', () => {
  assert.deepEqual([5, 7, 8.3, 12.5, 16.13, 17.4, 23].map(serviceAt), ['rest', 'arrive', 'arrive', 'rest', 'leave', 'leave', 'rest']);
  for (const [k, { way, right }] of MAINS.entries()) for (const p of spots(COMMUTER, way, HALT[k])) {
    assert.ok(p.x > BLOCK.x0 && p.x < 100);
    const side = right ? 1 : -1, out = [p.x - p.dz * side * 3.3, p.z + p.dx * side * 3.3];
    assert.ok(within(out, COACH), `${k}: ${out}`);
    assert.ok(!within([p.x, p.z], COACH));
  }
  const run = (hour, seconds) => { const c = makeCommuter(), moves = [0, 0]; c.set(hour); for (let t = 0; t < seconds; t += 0.1) { const was = c.all.map(a => a.state); c.step(0.1); c.all.forEach((a, i) => { if (was[i] !== a.state && a.state === 'stand') moves[i]++; assert.ok(a.state === 'stand' || a.door < 0.2 || a.off < 0.5, 'a door is open on the way'); }); } return { c, moves }; };
  for (const h of [8, 17]) { const { moves } = run(h, 900); assert.ok(moves[0] >= 2 && moves[1] >= 2, `${h}: ${moves}`); }
  // At noon one train stands with its doors shut.
  const { c, moves } = run(12, 600);
  assert.deepEqual([c.all[0].state, c.all[1].state, moves[1], c.all[0].door], ['stand', 'away', 0, 0]);
});

test('the yard locomotive walks its wagons in and out, clear of the platforms', () => {
  const s = makeShunt();
  let most = 0, states = new Set();
  for (let t = 0; t < 900; t += 0.1) { s.step(0.1); most = Math.max(most, s.a.v); states.add(s.a.state); }
  assert.ok(most <= 2.21 && states.size === 4);
  for (const row of CUTS) { assert.equal(row.cars.at(-1).body, 'dieselLoco'); for (const p of spots({ row, y: 0 }, YARD_WAY, SPOT)) assert.ok(p.x < BLOCK.x1 && !within([p.x, p.z], COACH)); }
});

test('the streets keep off the old station, and the towers stand across the street from it', () => {
  for (const p of HOUSE) for (const r of ROADS) assert.ok(nearest(r.line, p).d > r.wide / 2, `${p} on ${r.name}`);
  for (const { line } of TOWERS) for (const p of line) assert.ok(p[1] > nearestStreet(p), `${p}`);
  function nearestStreet([x]) { return 72.8 + (x + 62.9) * 0.29; }
});

test('everybody stands on a floor of the block', () => {
  const all = standers(240);
  assert.ok(all.length > 230, `${all.length}`);
  for (const p of all) {
    assert.ok(onBlock([p.x, p.z]));
    const flat = [PLATFORM.metro, PLATFORM.coach, PLAZA.top, PIER.deck].some(y => y === p.y);
    if (!flat) assert.ok(Math.abs(p.y - street(p.x, p.z)) < 1e-6 && paved([p.x, p.z]), `${p.x}, ${p.z}`);
  }
});
