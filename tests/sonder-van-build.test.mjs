// The borrowed tower's floor plan: real flats round a core.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CORE, CORRIDOR, FLATS, flatRooms } from '../sonder/van-build-plan.js';

const over = (a, b) => [Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[1], b[1])];

test('rooms, corridor and core never overlap', () => {
  for (const high of [false, true]) {
    const all = [...flatRooms(high).rooms.map(r => r.rect), CORE, ...CORRIDOR];
    all.forEach((a, i) => all.slice(i + 1).forEach(b => { const [u, v] = over(a, b); assert.ok(u < 0.01 || v < 0.01, `${a} meets ${b}`); }));
  }
});

test('every flat has a living room, a bath and an entry on the corridor', () => {
  for (const flat of FLATS) {
    const names = flat.rooms.map(r => r[0]);
    for (const need of ['LIV', 'BA', 'ENT']) assert.ok(names.includes(need), `${flat.name} lacks ${need}`);
    const entry = flat.rooms.find(r => r[0] === 'ENT').slice(1);
    assert.ok(CORRIDOR.some(c => { const [u, v] = over(entry, c); return Math.max(u, v) >= 0.9 && Math.min(u, v) > -0.01; }), `${flat.name} has no door to the corridor`);
  }
});
