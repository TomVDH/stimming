// Transit hub, Brussels: the pure sizes. What stands on the map must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, BOXES, canopies, CANOPY, DECK, DEEP, HALL, HALLS, holeOver, leftOf, lineAt, lowOf, railOf, ROOM, STAIRS, STREET } from '../transit/src/brussels/dims.ts';
import { BUILDINGS, METRO, PLATFORMS, STANDS, STREETS, SWITCHES, TRACKS, TRAMS, VIADUCT } from '../transit/src/brussels/map.ts';
import { makeCars, LIMIT, PARKED } from '../transit/src/brussels/cars.ts';
import { standers, standY } from '../transit/src/brussels/people.ts';
import { GIVES, ROUTES } from '../transit/src/brussels/streets.ts';
import { WAYS } from '../transit/src/brussels/tracks.ts';
import { FOUL, LINES, makeTrains, place, shown, STOCK, stopOf } from '../transit/src/brussels/trains.ts';
import { fine, nearest, path, spans, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
const through = WAYS.filter(w => w.length > 4);
const area = l => Math.abs(l.reduce((s, b, i) => { const a = l[(i || l.length) - 1]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

test('the block is 250 by 245 m, as Tom chose', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 250);
  assert.equal(BLOCK.front - BLOCK.back, 245);
});

test('19 tracks come in from the platforms, and each finds its way through the switches to the city', () => {
  assert.equal(through.length, 19);
  for (const w of through) {
    assert.ok(w[w.length - 1][0] > BLOCK.x1 + 40, `${w[0]} ends at ${w[w.length - 1]}`);
    // A train runs no sharp bend.
    fine(w, 5).slice(2).forEach((p, i, all) => { if (i > 1) { const [a, b] = [all[i - 2], all[i - 1]], t = Math.atan2(p[1] - b[1], p[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); assert.ok(Math.abs(t) < 0.35, `${b}`); } });
  }
  assert.ok(SWITCHES.length > 30);
});

test('the tracks lie on the viaduct, all along it', () => {
  for (const w of through) for (const p of fine(w, 6)) {
    const decks = [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past];
    assert.ok(decks.some(d => within(p, d) || nearest([...d, d[0]], p).d < 0.6), `${p}`);
  }
});

test('a train clears every platform', () => {
  const half = BOXES.train.wide / 2;
  for (const { tracks, line } of PLATFORMS) for (const t of TRACKS) for (const p of fine(t, 4)) if (p[0] > BLOCK.x0) {
    assert.ok(!within(p, line), `a track runs through platform ${tracks} at ${p}`);
    assert.ok(nearest([...line, line[0]], p).d > half - 0.05, `${nearest([...line, line[0]], p).d} m from platform ${tracks} at ${p}`);
  }
});

test('the covered street has room for a tram, and the platforms lie 0.7 m over the rails', () => {
  assert.ok(DECK.ceiling - STREET.road > BOXES.tram.high + 0.7);
  assert.ok(Math.abs(DECK.platform - DECK.rail - 0.7) < 0.1);
  // No solid part of the viaduct stands on the tram tracks.
  for (const t of TRAMS) for (const p of fine(t, 2)) if (onBlock(p) && p[1] < 20 && p[1] > -56 && p[0] < 30) assert.ok(!within(p, VIADUCT.east), `${p}`);
});

test('the roofs over the platforms end before the platforms do', () => {
  assert.ok(canopies().length >= 8);
  for (const l of canopies()) assert.ok(Math.max(...l.map(p => p[0])) <= CANOPY.end + 0.01);
});

test('the levels under the street stand clear of each other', () => {
  assert.ok(STREET.under - HALL > 4);
  assert.ok(HALL - ROOM.slab - DEEP.upper > 3.5);
  assert.ok(railOf('upper') - 0.4 - ROOM.slab - DEEP.lower > 3.4);
  assert.equal(DEEP.lower, -17.75);
  assert.ok(lowOf('lower') < DEEP.lower);
});

test('the metro platforms and tracks stand in the station\'s room, and a train clears them', () => {
  assert.equal(STANDS.length, 6);
  for (const { level, line } of STANDS) {
    for (const [x, z] of line) assert.ok(x > ROOM.x0 + 0.5 && x < ROOM.x1 - 0.5 && z > ROOM.north && z < BLOCK.front, `${x}, ${z}`);
    for (const kind of ['Metro', 'Tram']) for (const p of fine(METRO[`${level}${kind}`], 4)) {
      assert.ok(p[0] > ROOM.x0 + 1.5 && p[0] < ROOM.x1 - 1.5, `${p}`);
      assert.ok(!within(p, line) && nearest([...line, line[0]], p).d > 1, `${level} ${kind} at ${p}`);
    }
  }
  // On each level a metro and a tram share the wide platform, on two sides that change place.
  assert.equal(lineAt('upper', [-21, 0]), 'metro');
  assert.equal(lineAt('lower', [-21, 0]), 'tram');
});

test('the stairs climb no steeper than an escalator does, and land on a floor', () => {
  for (const [name, s] of Object.entries(STAIRS)) assert.ok(Math.atan2(s.y0 - s.y1, Math.abs(s.z1 - s.z0)) < 33 * Math.PI / 180, name);
  const { street, upper, lower } = STAIRS, hall = ({ x }, z) => HALLS.some(h => x > h.a && x < h.b && z > h.c && z < h.d);
  assert.ok(hall(upper, upper.z0));
  assert.ok(HALLS.some(h => street.x > h.a && street.x < h.b));
  assert.ok(within([lower.x, lower.z1 - 1], STANDS.find(s => s.level === 'lower' && area(s.line) > 700).line));
  assert.ok(holeOver(lower).c < lower.z0);
});

test('the streets cover the block outside the viaduct and the buildings', () => {
  for (const kind of ['road', 'tram', 'walk', 'square', 'island']) assert.ok(STREETS.some(s => s.kind === kind), kind);
  // Avenue Fonsny runs through, from end to end.
  for (let x = BLOCK.x0 + 2; x < BLOCK.x1; x += 10) assert.ok(STREETS.some(s => s.kind === 'road' && spans(s.line, x).some(([a, b]) => b > 60 && a < 75 && b - a > 3)), `${x}`);
});

test('the tower stands whole on the block, 150 m high', () => {
  const tower = BUILDINGS.filter(b => b.part === 'tower' && b.top[0] > 140);
  for (const { line } of tower) for (const p of line) assert.ok(onBlock(p), `${p}`);
  assert.ok(Math.max(...tower.map(b => b.top[0])) > 148 && Math.max(...tower.map(b => b.top[0])) < 155);
});

test('everybody stands on a floor of the block', () => {
  for (const p of standers(170)) {
    assert.ok(onBlock([p.x, p.z]), `${p.x}, ${p.z}`);
    assert.ok([DECK.platform, STREET.walk, HALL, ...['upper', 'lower'].map(l => standY(l, [p.x, p.z]))].some(y => Math.abs(y - p.y) < 0.01), `${p.y}`);
  }
});

test('the helpers for lines and outlines', () => {
  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(area(leftOf(square, 4)), 40);
  assert.deepEqual(spans(square, 5), [[0, 10]]);
  assert.ok(within([5, 5], square) && !within([11, 5], square));
  assert.equal(path([[0, 0], [3, 4]]).long, 5);
  assert.equal(nearest([[0, 0], [10, 0]], [4, 3]).d, 3);
});

const upper = LINES.filter(t => !t.under), under = LINES.filter(t => t.under);
/** Runs the timetable for some minutes, and calls look every half second. */
function run(minutes, look) { const t = makeTrains(); for (let i = 0; i < minutes * 600; i++) { t.step(0.1); if (i % 5 === 0) look(t.all, i / 10); } return t; }
/** Points along the middle of a car, end to end. */
const spine = (a, i) => { const { x, z, dx, dz } = place(a, i), half = STOCK[a.kind].cars[i].long / 2; return [-1, -0.5, 0, 0.5, 1].map(k => [x + k * half * dx, z + k * half * dz]); };

test('a train stands at its platform, on the side where its doors open', () => {
  assert.equal(upper.length, 19);
  for (const t of upper) {
    const p = t.way.at(t.mark), own = PLATFORMS.filter(q => q.tracks.split(', ').includes(String(t.n))), side = t.right ? 1 : -1;
    // A point 2.5 m beside the last or first door lies on the platform.
    const back = t.way.at(t.mark + (t.city ? -12 : 12)), q = [back.x - Math.sin(back.turn) * 2.5 * side, back.z + Math.cos(back.turn) * 2.5 * side];
    assert.ok(own.some(o => within(q, o.line)), `track ${t.n}: ${q} beside ${p.x}, ${p.z}`);
  }
});

test('trains keep left: into the city on the left track of each two', () => {
  const ends = upper.map(t => ({ city: t.city, z: t.way.at(t.city ? t.way.long : 0).z })).sort((a, b) => a.z - b.z), lines = [];
  for (const e of ends) if (!lines.length || e.z - lines[lines.length - 1].z > 1.9 || e.city !== lines[lines.length - 1].city) lines.push(e);
  // To the city the left side is the north-west, with the lower z.
  assert.deepEqual(lines.slice(0, 6).map(l => l.city), [true, false, true, false, true, false]);
});

test('no two trains touch, in 30 minutes, on the switches or at the platforms', () => {
  run(30, (all, time) => {
    const cars = all.filter(a => !a.track.under).flatMap(a => STOCK[a.kind].cars.flatMap((_, i) => shown(a, i) ? [{ a, line: spine(a, i) }] : []));
    for (const c of cars) if (c.a.v > 0) for (const o of cars) if (o.a !== c.a && Math.abs(o.line[2][0] - c.line[2][0]) < 30 && Math.abs(o.line[2][1] - c.line[2][1]) < 12) {
      const d = Math.min(...c.line.map(p => nearest(o.line, p).d));
      assert.ok(d > 2.9, `${d.toFixed(2)} m between tracks ${c.a.track.n} and ${o.a.track.n} after ${time} s, at ${c.line[2]}`);
    }
  });
});

test('who holds a way through the switches holds it alone, and everybody gets one', () => {
  const left = new Map();
  let longest = 0;
  run(40, all => {
    const held = all.filter(a => a.held);
    for (const a of held) for (const b of held) assert.ok(!a.track.fouls.has(b.track.n), `${a.track.n} and ${b.track.n}`);
    for (const a of all) { if (a.state === 'out') left.set(a.track.n, true); longest = Math.max(longest, a.late); }
  });
  assert.equal(left.size, LINES.length);
  assert.ok(longest < 400, `${longest} s`);
  assert.ok(FOUL > 2.9);
});

test('trains never jump, stop at the mark, and open their doors only there', () => {
  const was = new Map();
  run(12, all => all.forEach((a, k) => {
    const w = was.get(k);
    if (w && a.state !== 'away' && w.state === a.state && w.turn === a.turn) assert.ok(a.s >= w.s && a.s - w.s <= STOCK[a.kind].top * 0.5 + 0.01, `${a.track.n}`);
    if (a.door > 0) assert.ok(a.state === 'stand' && Math.abs(a.s - stopOf(a)) < 0.03, `${a.track.n} ${a.state}`);
    if (a.state === 'out' || a.state === 'in') assert.equal(a.door, 0);
    was.set(k, { s: a.s, state: a.state, turn: a.turn });
  }));
});

test('the metro fills its platform, and the trams fit in it, with one direction on each level for each kind', () => {
  assert.equal(under.length, 4);
  assert.ok(STOCK.metro.long > 80 && STOCK.metro.long < 95);
  for (const t of under) {
    const kind = t.runs[0], front = t.way.at(stopOf({ track: t, kind })).z, rear = t.way.at(stopOf({ track: t, kind }) - STOCK[kind].long).z;
    assert.ok(Math.min(front, rear) > -38 && Math.max(front, rear) < 57, `${kind} from ${rear} to ${front}`);
  }
});

// Two rows of points along the sides of a car, from its front to its rear.
const sides = (route, s, long, half = 0.85) => { const p = {}, out = []; for (let d = 0.3; d < long; d += 1) { poseAt(route, s - d, p); for (const v of [-half, half]) out.push([p.x - v * p.dz, p.z + v * p.dx]); } return out; };
const roads = STREETS.filter(s => s.kind === 'road' || s.kind === 'tram'), onRoad = p => roads.some(r => within(p, r.line) && !(r.holes ?? []).some(h => within(p, h)));

test('each way of the cars stays on the road, keeps to the right and takes no sharp bend', () => {
  assert.equal(ROUTES.length, 18);
  for (const r of ROUTES) {
    for (let s = 1; s < r.long; s++) for (const p of sides(r, s, 0.5)) if (onBlock(p)) assert.ok(onRoad(p), `${r.id} leaves the road at ${p}`);
    assert.ok(1 / Math.max(...r.bend) > 3, `${r.id}: ${1 / Math.max(...r.bend)} m`);
  }
  // On avenue Fonsny those to the north-east drive on the front side.
  const z = id => { const r = ROUTES.find(q => q.id === id), p = {}; for (let s = 0; s < r.long; s++) if (Math.abs(poseAt(r, s, p).x - 90) < 1) return p.z; };
  assert.ok(z('west to east') > z('east to west') + 6);
  for (const g of GIVES) assert.ok(ROUTES.some(r => r.gives.some(q => q.key === g.key)), `nobody gives way at ${g.key}`);
});

test('the cars pass clear of the bridge and the columns under it', () => {
  // Each row of columns stands on a strip between two roads.
  for (let z = -33; z < 24; z += 7) for (const x of [151.5, 161.7 - 0.017 * z]) for (const r of ROUTES) for (let s = 0; s <= r.long; s++) assert.ok(Math.hypot(r.spots[2 * s] - x, r.spots[2 * s + 1] - z) > 0.5 + 0.95, `${r.id} at ${x}, ${z}`);
});

test('the parked cars stand in their bays, clear of each other and of those who drive', () => {
  assert.ok(PARKED.length > 6);
  PARKED.forEach((a, i) => {
    for (const x of [-1.9, 0, 1.9]) assert.ok(onRoad([a.x + x, a.z]), `${a.x}`);
    for (const b of PARKED.slice(0, i)) assert.ok(Math.abs(a.x - b.x) > 5);
    for (const r of ROUTES) for (let s = 0; s <= r.long; s++) assert.ok(Math.abs(r.spots[2 * s] - a.x) > 2.4 || Math.abs(r.spots[2 * s + 1] - a.z) > 1.95, `${r.id} at ${a.x}`);
  });
});

for (const seed of [7, 19]) test(`the cars keep to 30 km/h, never touch and never get stuck (seed ${seed})`, () => {
  const cars = makeCars(seed), dt = 1 / 30, waits = cars.all.map(() => 0), runs = {};
  for (let i = 0; i < 30 * 900; i++) {
    const was = cars.all.map(a => [a.s, a.out]);
    cars.step(dt);
    cars.all.forEach((a, k) => {
      if (a.out && !was[k][1]) runs[a.path] = (runs[a.path] ?? 0) + 1;
      if (a.out || was[k][1]) { waits[k] = 0; return; }
      assert.ok(a.s >= was[k][0] && a.s - was[k][0] < LIMIT * 1.1 * dt, `${a.path} jumps`);
      waits[k] = a.v < 0.05 ? waits[k] + dt : 0;
      assert.ok(waits[k] < 150, `a car stands for ${waits[k]} s on ${a.path}`);
    });
    if (i % 10) continue;
    const on = cars.all.filter(a => !a.out).map(a => sides(a.route, a.s, a.long));
    on.forEach((m, k) => { for (let j = 0; j < k; j++) if (Math.hypot(m[0][0] - on[j][0][0], m[0][1] - on[j][0][1]) < 14) for (const [x, z] of m) for (const [u, v] of on[j]) assert.ok(Math.hypot(x - u, z - v) > 0.3, `two cars touch at ${x}, ${z}`); });
  }
  for (const r of ROUTES) assert.ok(runs[r.id] > 0, `nobody drives ${r.id}`);
});
