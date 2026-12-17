// Sonder floor plans as real apartments. Run: node --test tests/sonder-units.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VAN_TOWERS, vanLayout } from '../shared/megacity/vancouver.js';
import { vanUnits, UNIT_AREA } from '../shared/megacity/vanunits.js';

const E = 1e-6;
const area = q => (q[2] - q[0]) * (q[3] - q[1]);
const overlap = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > E && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > E;
// Length of the shared edge between two boxes that do not overlap.
const shared = (a, b) => {
  const du = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), dv = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  const tu = Math.abs(a[2] - b[0]) < E || Math.abs(b[2] - a[0]) < E, tv = Math.abs(a[3] - b[1]) < E || Math.abs(b[3] - a[1]) < E;
  return Math.max(tu ? dv : 0, tv ? du : 0);
};

function each(fn) {
  for (const kind of Object.keys(VAN_TOWERS)) for (const seed of [1, 2, 3]) {
    const L = vanLayout(kind, seed);
    for (const f of vanUnits(L, seed)) fn(f, `${kind} seed ${seed} stack ${f.stack} ${f.pent ? 'pent' : 'typical'}`);
  }
}

test('rooms of a suite do not overlap each other', () => {
  each((f, tag) => f.suites.forEach((s, i) => {
    for (let a = 0; a < s.rooms.length; a++) for (let b = a + 1; b < s.rooms.length; b++)
      assert.ok(!overlap(s.rooms[a].rect, s.rooms[b].rect), `${tag} suite ${i} ${s.rooms[a].name} ${s.rooms[b].name}`);
  }));
});

test('suites do not overlap each other, the core or the corridor', () => {
  each((f, tag) => {
    const rooms = f.suites.flatMap((s, i) => s.rooms.map(r => ({ i, r })));
    for (const { r } of rooms) for (const q of [...f.core, ...f.corridor]) assert.ok(!overlap(r.rect, q), `${tag} ${r.name} hits core or corridor`);
    for (let a = 0; a < rooms.length; a++) for (let b = a + 1; b < rooms.length; b++)
      if (rooms[a].i !== rooms[b].i) assert.ok(!overlap(rooms[a].r.rect, rooms[b].r.rect), `${tag} suites ${rooms[a].i} and ${rooms[b].i} overlap`);
  });
});

test('every room lies inside the plate minus its notches', () => {
  each((f, tag) => f.suites.forEach(s => s.rooms.forEach(r => {
    const q = r.rect;
    assert.ok(q[0] >= f.plate[0] - E && q[1] >= f.plate[1] - E && q[2] <= f.plate[2] + E && q[3] <= f.plate[3] + E, `${tag} ${r.name} leaves the plate`);
    for (const n of f.notches) assert.ok(!overlap(q, n), `${tag} ${r.name} sits in a notch`);
    assert.ok(area(q) > 0.5, `${tag} ${r.name} is a sliver`);
  })));
});

test('suites, core and corridor tile the plate with no gaps', () => {
  each((f, tag) => {
    const total = f.suites.reduce((a, s) => a + s.rooms.reduce((b, r) => b + area(r.rect), 0), 0)
      + [...f.core, ...f.corridor].reduce((a, q) => a + area(q), 0);
    const plate = area(f.plate) - f.notches.reduce((a, q) => a + area(q), 0);
    assert.ok(Math.abs(total - plate) < 0.01, `${tag} covers ${total.toFixed(2)} of ${plate.toFixed(2)}`);
  });
});

test('every living room and bedroom touches the exterior', () => {
  each((f, tag) => f.suites.forEach(s => s.rooms.forEach(r => {
    // A wing may be the bedroom's passage to its hall, away from the glass.
    if ((r.name === 'LIV' || r.name === 'BED') && !r.cont) assert.ok(r.glass, `${tag} ${r.name} has no glass`);
  })));
});

test('every suite touches the corridor and has a living room with a kitchen, and a bath', () => {
  each((f, tag) => f.suites.forEach((s, i) => {
    const len = s.rooms.reduce((a, r) => a + Math.max(0, ...f.corridor.map(q => shared(r.rect, q))), 0);
    assert.ok(len >= 1, `${tag} suite ${i} (${s.type}) has no door to the corridor`);
    const names = s.rooms.map(r => r.name);
    for (const need of ['LIV', 'BA', 'ENT']) assert.ok(names.includes(need), `${tag} suite ${i} lacks ${need}`);
    // The kitchen is open: it stands in the living room.
    assert.ok(names.includes('KIT') || s.rooms.some(r => r.name === 'LIV' && r.open), `${tag} suite ${i} has no kitchen`);
  }));
});

test('suite areas hold their type ranges', () => {
  each((f, tag) => f.suites.forEach((s, i) => {
    const [lo, hi] = UNIT_AREA[s.type];
    assert.ok(s.area >= lo && s.area <= hi, `${tag} suite ${i} ${s.type} is ${s.area.toFixed(1)} m2`);
  }));
});

test('a typical floor has 4 to 8 suites and a penthouse floor has 2', () => {
  each((f, tag) => {
    if (f.pent) assert.equal(f.suites.length, 2, tag);
    else assert.ok(f.suites.length >= 4 && f.suites.length <= 8, `${tag} has ${f.suites.length}`);
  });
});

test('the same seed gives the same plans', () => {
  const a = JSON.stringify(vanUnits(vanLayout('point', 2), 2)), b = JSON.stringify(vanUnits(vanLayout('point', 2), 2));
  assert.equal(a, b);
});
