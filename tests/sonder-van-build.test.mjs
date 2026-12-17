// The borrowed tower's floor plan: real flats round a core.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, FLOOR, planTower, CORE, CORRIDOR, SERVICE, FLATS, TOP, CROWN, CROWN_CORRIDOR, flatRooms, doorsOf } from '../sonder/van-build-plan.js';
import { layRoom, meets } from '../shared/megacity/near/layout.js';

const over = (a, b) => [Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[1], b[1])];

test('rooms, corridor and core never overlap', () => {
  for (const high of [0, 1, 2]) {
    const all = [...flatRooms(high).rooms.map(r => r.rect), CORE, SERVICE, ...(high > 1 ? CROWN_CORRIDOR : CORRIDOR)];
    all.forEach((a, i) => all.slice(i + 1).forEach(b => { const [u, v] = over(a, b); assert.ok(u < 0.01 || v < 0.01, `${a} meets ${b}`); }));
  }
});

test('you can walk from the front door to every room', () => {
  for (const flat of [...FLATS, ...TOP, ...CROWN]) {
    const names = flat.rooms.map(r => r[0]), doors = doorsOf(flat, CROWN.includes(flat) ? CROWN_CORRIDOR : CORRIDOR);
    for (const need of ['LIV', 'BA', 'ENT', 'BED']) assert.ok(names.includes(need), `${flat.name} lacks ${need}`);
    assert.equal(doors[0]?.from, -1, `${flat.name} has no front door`);
    names.forEach((n, i) => assert.ok(n === 'cont' || doors.some(d => d.room === i), `${flat.name}: no way to ${n} ${i}`));
  }
});

test('a bedroom takes a double bed', () => {
  for (const flat of [...FLATS, ...CROWN]) for (const [n, x0, z0, x1, z1] of flat.rooms) if (n === 'BED') assert.ok(Math.min(x1 - x0, z1 - z0) >= 2.8, `${flat.name}: a bedroom is ${Math.min(x1 - x0, z1 - z0).toFixed(2)} m wide`);
});

test('the flats fill most of the floor', () => {
  const area = q => (q[2] - q[0]) * (q[3] - q[1]), flats = FLATS.flatMap(f => f.rooms.map(r => area(r.slice(1)))).reduce((a, b) => a + b), shared = [CORE, SERVICE, ...CORRIDOR].map(area).reduce((a, b) => a + b);
  assert.ok(flats / (flats + shared) > 0.82, `${(flats / (flats + shared)).toFixed(2)}`);
});

for (const floor of [12, 31, 34]) test(`floor ${floor}: each room follows the drawn plan, with a kitchen, a table, a sofa and free doorways`, () => {
  const back = floor > 29 ? 1.29 : 0;
  // A pane for each stretch of glass, 2.5 m wide, on one floor.
  const panes = [];
  const run = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2.5)), r = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) panes.push({ o: [x0 + (x1 - x0) * i / n, BASE + floor * FLOOR + 0.1, z0 + (z1 - z0) * i / n], r, w: len / n, h: 2.2 });
  };
  run(-9.54, 5.6, -9.54, 9.8); run(-6.9, back ? 9.87 : 11.16, -4.3, back ? 9.87 : 11.16); run(-11.7, 0.1, -11.7, 5); run(-4.2, 10.95 - back, -1.3, 10.95 - back); run(-1.2, 9.1 - back, 6.2, 9.1 - back); run(6.4, 7.9 - back, 9, 7.9 - back);
  run(14.82, 6.66, 14.82, 2.43); run(13.05, 1.7, 13.05, -0.75); run(13.05, -0.75, 13.05, -3.1); run(13.53, -4.9, 13.53, -6.7); run(-9.32, -3.4, -9.32, -1.7);
  if (floor > 33) { run(12.3, -7.64, 9.1, -7.64); run(9, -7.64, 6.4, -7.64); run(6.2, -7.64, -3, -7.64); run(-3.2, -7.64, -6.9, -7.64); }
  else { run(13.53, -7.8, 13.53, -9.6); run(12.5, -10.6, 7.7, -10.6); run(6.4, -10.6, 4.6, -10.6); run(1.1, -12.62, -4.9, -12.62); run(3.3, -10.8, 1.3, -10.8); run(-5.3, -10.66, -8.6, -10.66); }
  const homes = planTower(panes).plan.homes, living = homes.filter(h => h.use === 1);
  assert.equal(living.length, floor > 33 ? 5 : 6);
  assert.equal(living.filter(r => r.fit.out).length, floor > 33 ? 2 : 3);
  for (const room of homes) for (let s = 1; s < 40; s++) {
    const l = layRoom(room, 1, s), has = n => l.claims.some(c => c.name === n);
    if (room.use === 1 && !l.rare) for (const n of room.fit.kit ? ['kitchen', 'dining table', 'sofa'] : ['sofa']) assert.ok(has(n), `room ${room.col}, seed ${s}: no ${n}`);
    if (room.use === 2) assert.ok(has('bed'), `room ${room.col}, seed ${s}: no bed`);
    const way = room.fit.out;
    if (way) {
      const W = room.width, q = way.side === 'f' ? [way.from, way.to, 0, 2, -0.9, 0] : way.side === 'b' ? [way.from, way.to, 0, 2, -room.depth, 0.9 - room.depth] : way.side === 'l' ? [0.12, 1.02, 0, 2, way.from, way.to] : [W - 1.02, W - 0.12, 0, 2, way.from, way.to];
      for (const c of l.claims) if (!['window thing', 'paper star', 'pendant', 'lamp shade', 'disco ball'].includes(c.name)) assert.ok(!c.boxes.some(b => meets(b, q)), `room ${room.col}, seed ${s}: the ${c.name} blocks the balcony door`);
    }
    const drawn = (l.door[2] ? 1 : 0) + l.ways.length;
    assert.equal(drawn, room.fit.ways.length, `room ${room.col}: a doorway is missing`);
  }
});

test('the last window on the curve faces out, over the step too', () => {
  for (const [f, z] of [[12, 7.41], [31, 6.12]]) {
    const p = planTower([{ o: [8.17, BASE + f * FLOOR + 0.37, z], r: 0.61, w: 0.96, h: 1.89 }]);
    assert.deepEqual(p.columns.map(c => c.turn), [0]);
  }
});
