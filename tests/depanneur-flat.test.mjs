// The flat above the dépanneur: every window has a room, a cover and a place in the wall.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COVER, FLOOR, GLASS, HOMES, OPENINGS, SILL } from '../depanneur/src/scene/flat.ts';
import { HOUSE } from '../depanneur/src/measures.ts';
import { DEV_ROWS } from '../shared/devrows.js';
import { GLASS as ROOMS } from '../shared/megacity/near/rooms.js';

/** The middle of an opening's glass, just inside, as x and z. */
const inside = ({ wall, x }) => wall === 'front' ? [x, -GLASS - 0.05] : [-GLASS - 0.05, -x];
const homesAt = ([x, z]) => HOMES.filter(({ rect: [x0, z0, x1, z1] }) => x > x0 && x < x1 && z > z0 && z < z1);

test('each window looks into one room and has its cover', () => {
  assert.equal(COVER.length, OPENINGS.length);
  for (const o of OPENINGS) assert.equal(homesAt(inside(o)).length, 1, `${o.wall} ${o.x}`);
});

test('both edges of each window look into the same room', () => {
  for (const o of OPENINGS) {
    const [a, b] = [-1, 1].map(s => homesAt(inside({ ...o, x: o.x + s * (o.w / 2 - 0.06) }))[0]);
    assert.ok(a && a === b, `${o.wall} ${o.x}`);
  }
});

test('the rooms stand inside the building and do not overlap', () => {
  for (const { rect: [x0, z0, x1, z1] } of HOMES) assert.ok(x0 < x1 && z0 < z1 && x0 >= -HOUSE.side && z0 >= -HOUSE.side && x1 <= 0 && z1 <= 0);
  HOMES.forEach(({ rect: a }, i) => HOMES.slice(i + 1).forEach(({ rect: b }) => assert.ok(a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3])));
});

test('each window fits the wall and the glass that the shader draws', () => {
  for (const { x, w, y: [y0, y1] } of OPENINGS) {
    assert.ok(Math.abs(x) - w / 2 > 0.3 && Math.abs(x) + w / 2 < HOUSE.side);
    assert.ok(y0 > HOUSE.floor2 && y1 < HOUSE.h - 0.68);
    // The shader draws glass from the sill to 0.32 m under the storey.
    assert.ok(y1 <= HOUSE.floor2 + FLOOR - 0.32 && SILL <= 4.5 - HOUSE.floor2 + 1e-9);
  }
});

test('the shared rows of the rooms hold the values of the module', () => {
  assert.deepEqual(Object.fromEntries(DEV_ROWS.rooms.rows.map(r => [r[0], r[5]])), { ...ROOMS });
});
