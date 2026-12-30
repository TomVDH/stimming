// Transit hub, Montréal: the map lies on the block, the levels lie in order, and everything has room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BED, BLOCK, BOXES, DECK, FRONTS, ground, HALL, hill, inHall, inWell, LAID, layer, low, METRO, metroAt, NAVE, PIT, PLATFORM, RAIL, ROAD, ROOFS, ROOM, RUNS, TILES, toRoad, toTrack, UNDERPASS, VIADUCT, WELLS } from '../transit/src/montreal/dims.ts';
import { HOUSES, LAND, METRO as LINES, PLATFORMS, ROADS, TRACKS, TREES } from '../transit/src/montreal/map.ts';
import { LINES as TRAIN_LINES, makeTrains, place, shown, STOCK, stopOf } from '../transit/src/montreal/trains.ts';
import { HANGERS, LIVE, PORTALS, posts, WIRE, zAt } from '../transit/src/montreal/wires.ts';
import { standers } from '../transit/src/montreal/people.ts';
import { GARDEN, PAVILIONS, POOL, ROOMS, TOWERS } from '../transit/src/montreal/roof.ts';
import { spans, within } from '../transit/src/lines.ts';

const { x0, x1, back, front } = BLOCK, on = ([x, z], more = 0.01) => x >= x0 - more && x <= x1 + more && z >= back - more && z <= front + more;
const along = (a, b, step) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

test('the block has the size that Tom chose, and the map stays on it', () => {
  assert.equal(x1 - x0, 480);
  assert.ok(front - back > 185 && front - back <= 190);
  for (const { line } of [...TRACKS, ...PLATFORMS, ...ROADS]) for (const p of line) assert.ok(on(p), `${p}`);
  for (const l of Object.values(HOUSES)) for (const p of l) assert.ok(on(p), `${p}`);
  for (const p of TREES) assert.ok(on(p) && toRoad(p) > 0, `tree ${p}`);
});
test('the levels lie in order, from the metro to the tower', () => {
  const up = [BASE, METRO.floor, METRO.rail, METRO.platform, METRO.ceiling, 0, BED, RAIL, RAIL + PLATFORM, ROOM.ceiling, HALL.floor, HALL.ceiling, HALL.roof, ROOFS.hallTop, ROOFS.garden, ROOFS.ring, ROOFS.offices, ROOFS.hotel, ROOFS.tower];
  up.slice(1).forEach((y, i) => assert.ok(y > up[i], `${y} over ${up[i]}`));
});
test('the hill climbs from rue Saint-Antoine to the boulevard, as the city measured it', () => {
  assert.equal(LAND.high.length, (front - back) / LAND.dz + 1);
  for (const r of LAND.high) assert.equal(r.length, (x1 - x0) / LAND.dx + 1);
  // Heights from the city's model, less the 16.5 m of rue Saint-Antoine over the sea.
  for (const [x, z, y] of [[-190, -74, 1.3], [190, -10, 20.5], [-25, 10, 11], [-270, 100, -2.7], [50, -74, 16.5]]) assert.ok(Math.abs(hill(x, z) - y) < 0.7, `${x}, ${z}: ${hill(x, z)}`);
  // No street has a step.
  for (const { name, line } of ROADS) line.slice(1).forEach((b, i) => { const a = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s + 2 < d; s += 2) { const p = k => [a[0] + (b[0] - a[0]) * k / d, a[1] + (b[1] - a[1]) * k / d]; assert.ok(Math.abs(hill(...p(s + 2)) - hill(...p(s))) < 0.35, `${name} at ${p(s)}`); } });
});
test('the soil never stands over the tracks, and the lid never hangs into a train', () => {
  // The tallest one on the block is the intercity locomotive: 4.43 m.
  const tall = RAIL + 4.43;
  assert.ok(ROOM.ceiling > tall + 0.4);
  assert.ok(ROOFS.underOver > tall + 0.4);
  for (const { track, line } of TRACKS) for (const [x, z] of line) {
    assert.ok(low(x, z) <= BED);
    assert.ok(['lid', 'pit', 'low'].includes(layer(x, z)), `track ${track} at ${x}, ${z} lies in the ${layer(x, z)}`);
    if (layer(x, z) === 'lid') assert.ok(hill(x, z) > ROOM.ceiling + 0.35, `the street at ${x}, ${z} is too thin`);
  }
});
test('nothing hangs in the air: the viaduct carries each track that has no ground under it', () => {
  for (const [track, line] of LAID.entries()) for (const [x, z] of line) if (hill(x, z) < BED - 0.1) assert.ok(x <= x0 || within([Math.max(x0 + 0.1, x), z], VIADUCT), `track ${track} at ${x}, ${z}`);
  // A car has room under it in rue Saint-Antoine. The sign there says 4.05 m.
  for (let x = UNDERPASS[0] + 6; x < UNDERPASS[1] - 6; x += 2) for (const [a, b] of spans(VIADUCT, x)) for (let z = a; z < b; z += 4) if (toRoad([x, z]) < 0) assert.ok(BED - DECK.thick - hill(x, z) - ROAD > 3.8, `${x}, ${z}`);
});
test('the trains of the REM and ten more tracks run up from the viaduct, with no sharp turn', () => {
  assert.deepEqual(Object.keys(RUNS).filter(k => !k.startsWith('REM')).sort(), ['13', '14', '15', '16', '17', '18', '19', '20', '21', '22']);
  assert.equal(Object.keys(RUNS).filter(k => k.startsWith('REM')).length, 4);
  for (const [k, l] of Object.entries(RUNS)) {
    assert.ok(l[0][0] < x0 + 0.1, `${k} starts at ${l[0]}`);
    for (let i = 1; i + 1 < l.length; i++) { const [a, b, c] = [l[i - 1], l[i], l[i + 1]], t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); assert.ok(Math.abs(t) < 0.06, `${k} at ${b}: ${t}`); }
    // The rails lie under the whole way.
    for (const p of l) assert.ok(toTrack(p) < 0.06, `${k} has no rail at ${p}`);
  }
});
test('a train clears each platform, and each platform stands beside two tracks', () => {
  assert.equal(new Set(PLATFORMS.map(p => p.tracks)).size, 6);
  for (const { tracks, line } of PLATFORMS) {
    for (const p of line) assert.ok(toTrack(p) > 1.55, `${tracks} at ${p}: ${toTrack(p)}`);
    const xs = line.map(p => p[0]);
    for (const x of along(Math.min(...xs) + 3, Math.max(...xs) - 3, 10)) for (const [a, b] of spans(line, x)) assert.ok(b - a > 1.7 && toTrack([x, a]) < 2.75 && toTrack([x, b]) < 2.75, `${tracks} at ${x}`);
  }
});
test('the metro crosses under the hill in its own tunnel', () => {
  for (const [a, b] of LINES) for (const [x, z] of [a, b]) assert.ok(Math.abs(x - metroAt(z)) + BOXES.metro.wide / 2 < METRO.half, `${x}`);
  assert.ok(METRO.ceiling - METRO.rail > BOXES.metro.high && METRO.ceiling < Math.min(...LAND.high.flat()));
});
test('the tiles of the land have an edge at each wall of the pit, the room and the hall', () => {
  for (const x of [PIT.x0, PIT.x1, HALL.x0, HALL.x1]) assert.ok(TILES.x.some(v => Math.abs(v - x) < 0.06), `${x}`);
  for (const z of [PIT.back, ROOM.back, HALL.front]) assert.ok(TILES.z.some(v => Math.abs(v - z) < 0.06), `${z}`);
});
test('the long room lies in the hall, and each stair lands on its platform', () => {
  for (const [x, z] of [[NAVE.x0, NAVE.z0], [NAVE.x1, NAVE.z1]]) assert.ok(inHall(x, z), `${x}, ${z}`);
  assert.ok(NAVE.top < HALL.roof && NAVE.sill > HALL.floor + 3);
  // An escalator climbs at 30 degrees, and has to end inside its opening.
  assert.ok((HALL.floor - RAIL - PLATFORM) * Math.sqrt(3) < WELLS.x1 - WELLS.x0 - 1);
  for (const z of WELLS.z) for (const x of [WELLS.x0, WELLS.x1]) for (const s of [-1, 1]) {
    const p = [x, z + s * WELLS.half];
    assert.ok(PLATFORMS.some(l => within(p, l.line)), `no platform under ${p}`);
    assert.ok(p[0] > NAVE.x0 + 2 && p[0] < NAVE.x1 - 2 && p[1] > NAVE.z0 + 2 && p[1] < NAVE.z1 - 2);
  }
});
test('the roof garden lies on the concrete block, and no tree stands in a room or in the pool', () => {
  assert.ok(GARDEN.length > 30);
  for (const p of GARDEN) assert.ok(within(p, HOUSES.bonaventure) && !within(p, POOL) && [...ROOMS, ...TOWERS, ...PAVILIONS].every(([a, b, c, d]) => p[0] < a || p[0] > b || p[1] < c || p[1] > d), `tree ${p}`);
  for (const p of POOL) assert.ok([...ROOMS, ...PAVILIONS].every(([a, b, c, d]) => p[0] < a || p[0] > b || p[1] < c || p[1] > d), `pool ${p}`);
  for (const r of [...ROOMS, ...TOWERS, ...PAVILIONS]) assert.ok(r[0] < r[1] && r[2] < r[3] && r[4] > ROOFS.garden);
});
test('each row of windows fits its storey and its house', () => {
  const tops = { hotel: ROOFS.hotel, hotelTop: ROOFS.hotelTop, podium: ROOFS.podium, offices: ROOFS.offices, tower: ROOFS.tower, concrete: ROOFS.garden, ring: ROOFS.ring, brick: HALL.roof, doors: HALL.roof };
  for (const [k, top] of Object.entries(tops)) { const r = FRONTS[k]; assert.ok(r.high < r.storey && r.share < 1 && r.from + r.high <= r.to && r.to <= top, k); }
  // Fifteen rows of rooms stand over the hotel's foot.
  const { from, to, storey, high } = FRONTS.hotel;
  assert.equal(Math.floor((to - from - high) / storey + 1), 15);
});
test('everybody stands on a floor, off the roads and the rails', () => {
  const all = standers(320);
  assert.ok(all.length > 300);
  for (const { x, y, z } of all) {
    assert.ok(!inWell(x, z, 0.3) || y < HALL.floor && !inWell(x, z), `in the stairs at ${x}, ${z}`);
    if (Math.abs(y - RAIL - PLATFORM) < 0.01) { assert.ok(toTrack([x, z]) > 1.9, `${x}, ${z}`); continue; }
    assert.ok(Math.abs(y - ground(x, z)) < 0.01, `${x}, ${y}, ${z}`);
    if (y !== HALL.floor) assert.ok(toRoad([x, z]) > 0.5 && layer(x, z) !== 'strip', `${x}, ${z}`);
  }
});

/** The four corners of a car on its track. */
const corners = (a, i, wide) => { const p = place(a, i), half = STOCK[a.kind].cars[i].long / 2; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [p.x + p.dx * half * u - p.dz * wide / 2 * v, p.z + p.dz * half * u + p.dx * wide / 2 * v]); };
const boxed = l => l.reduce(([a, b, c, d], [x, z]) => [Math.min(a, x), Math.max(b, x), Math.min(c, z), Math.max(d, z)], [Infinity, -Infinity, Infinity, -Infinity]);
/** True when two outlines with four corners overlap: no side of either parts them. */
const meet = (p, q) => [p, q].every(l => l.every((a, i) => { const b = l[(i + 1) % 4], n = [b[1] - a[1], a[0] - b[0]], on = r => r.map(c => c[0] * n[0] + c[1] * n[1]), [u, v] = [on(p), on(q)]; return Math.max(...u) > Math.min(...v) && Math.max(...v) > Math.min(...u); }));

test('for forty minutes the trains never jump or touch, stop at their platforms, and open their doors only there', () => {
  const T = makeTrains(), was = T.all.map(a => ({ s: a.s, state: a.state })), stops = {}, DT = 0.25;
  let most = 0;
  for (let t = 0; t < 2400; t += DT) {
    T.step(DT);
    T.all.forEach((a, i) => {
      const { top } = STOCK[a.kind], b = was[i];
      if (a.state === b.state && a.state !== 'away') assert.ok(Math.abs(a.s - b.s) <= top * DT + 0.01, `${a.track.name} jumps`);
      if (a.door > 0) assert.ok(a.state === 'stand' && Math.abs(a.s - stopOf(a)) < 0.03, `${a.track.name} has open doors on the way`);
      if (a.state === 'stand' && b.state === 'in') stops[a.track.name] = (stops[a.track.name] ?? 0) + 1;
      Object.assign(b, { s: a.s, state: a.state });
    });
    if (t % 1) continue;
    // Only one train at a time moves on the track that four platforms share.
    assert.ok(T.all.filter(a => a.track.shares && ['in', 'back'].includes(a.state)).length < 2);
    const on = T.all.filter(a => a.track.name[0] !== 'm').map(a => STOCK[a.kind].cars.flatMap((c, i) => shown(a, i) ? [corners(a, i, 3.2)] : []));
    most = Math.max(most, on.flat().length);
    const wide = on.map(l => l.map(boxed));
    for (let i = 0; i < on.length; i++) for (let k = i + 1; k < on.length; k++) on[i].forEach((p, m) => on[k].forEach((q, n) => {
      const [u, v] = [wide[i][m], wide[k][n]];
      if (u[0] < v[1] && v[0] < u[1] && u[2] < v[3] && v[2] < u[3]) assert.ok(!meet(p, q), `${T.all[i].track.name} touches ${T.all[k].track.name} after ${t} s at ${p[0]}`);
    }));
  }
  for (const l of TRAIN_LINES) if (l.name[0] !== 'm') assert.ok(stops[l.name] >= 3, `${l.name} had ${stops[l.name] ?? 0} trains`);
  // A light train every three minutes or so, each way.
  assert.ok(stops['REM 20'] > 9 && stops['REM 20'] < 17, `${stops['REM 20']}`);
  assert.ok(most > 20 && most < 45, `${most} cars at a time`);
});
test('each train clears the platforms on its way, and stands whole beside its own', () => {
  for (const track of TRAIN_LINES.filter(l => l.name[0] !== 'm')) for (const kind of track.runs) {
    const { cars, long } = STOCK[kind];
    for (let s = long + 42; s < (track.ends ? stopOf({ track, kind }) : track.way.long - 42); s += 3) cars.forEach((_, i) => { for (const p of corners({ track, kind, s }, i, 3.2)) assert.ok(!PLATFORMS.some(l => within(p, l.line)), `${track.name}: a car cuts the platform at ${p}`); });
    const s = stopOf({ track, kind });
    cars.forEach((c, i) => { for (const d of c.doors) { const p = place({ track, kind, s }, i), f = c.back ? -1 : 1, side = track.right ? 1 : -1, q = [p.x + p.dx * d * f - p.dz * 2.4 * side, p.z + p.dz * d * f + p.dx * 2.4 * side]; assert.ok(PLATFORMS.some(l => within(q, l.line)), `${track.name}: a door opens beside no platform at ${q}`); } });
  }
});
test('the wires hang over their tracks, under the ceiling and the house, and no post stands in the way of a train', () => {
  // The train's roof stands about 4 m over the rails.
  assert.ok(WIRE.y > RAIL + 4.1);
  assert.ok(WIRE.y < ROOM.ceiling - 0.2 && PORTALS.tall < ROOFS.underOver);
  for (const x of PORTALS.x) for (const z of posts(x)) { assert.ok(toTrack([x, z]) > 1.75, `a post at ${x}, ${z} stands ${toTrack([x, z])} m from a track`); assert.ok(within([x, z], VIADUCT) || layer(x, z) !== 'low', `a post at ${x}, ${z} stands beside the viaduct`); }
  for (const x of HANGERS) for (const l of LIVE) assert.ok(toTrack([x, zAt(l, x)]) < 0.06);
});
