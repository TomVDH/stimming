// Döner: the cone grid and the flat cut of the knife.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, colAt, CORE, cutRow, heat, makeCone, radiusAt, stack } from '../doner/src/cone.ts';

const fresh = () => { const c = makeCone(40, 96, -0.6, 1.2); stack(c, 0.2, 0.34, 7); clean(c); return c; };

test('a fresh cone is wider at the top and brown all round', () => {
  const c = fresh();
  assert.ok(radiusAt(c, c.nh - 3, 0) > radiusAt(c, 2, 0));
  assert.ok(c.b.every(v => v === 1));
});

test('a cut lowers only the front cells of its row', () => {
  const c = fresh();
  const before = c.r.slice();
  const e = radiusAt(c, 10, 0) - 0.02;
  const area = cutRow(c, 10, 0, e);
  assert.ok(area > 0);
  assert.ok(Math.abs(radiusAt(c, 10, 0) - e) < 1e-6);
  assert.equal(c.b[10 * c.na + colAt(c, 0)], 0);
  // The back of the row and the next rows stay the same.
  assert.equal(radiusAt(c, 10, Math.PI), before[10 * c.na + colAt(c, Math.PI)]);
  for (let j = 0; j < c.na; j++) assert.equal(c.r[11 * c.na + j], before[11 * c.na + j]);
  assert.equal(c.lo, 10);
  assert.equal(c.hi, 10);
});

test('the cut is a flat chord', () => {
  const c = fresh();
  const e = 0.18;
  cutRow(c, 20, 0, e);
  const da = Math.PI * 2 / c.na;
  for (let j = 1; j < 8; j++) {
    const r = c.r[20 * c.na + j];
    assert.ok(r * Math.cos(j * da) <= e + 1e-6);
  }
});

test('the same cut twice removes nothing more', () => {
  const c = fresh();
  cutRow(c, 5, 0.3, 0.15);
  assert.equal(cutRow(c, 5, 0.3, 0.15), 0);
});

test('the knife stops at the core', () => {
  const c = fresh();
  cutRow(c, 30, 0, 0);
  assert.ok(Math.abs(radiusAt(c, 30, 0) - CORE) < 1e-6);
});

test('the heat browns only the cells that face it', () => {
  const c = fresh();
  for (let i = 0; i < c.nh; i++) { cutRow(c, i, 0, 0.15); cutRow(c, i, Math.PI, 0.15); }
  clean(c);
  // The heater faces spit angle pi while the spit has not turned.
  heat(c, 0, Math.PI, Math.PI / 3, 0.4, 2);
  assert.ok(c.b[20 * c.na + colAt(c, Math.PI)] > 0.3);
  assert.equal(c.b[20 * c.na + colAt(c, 0)], 0);
  assert.equal(c.tlo, 0);
  assert.equal(c.thi, c.nh - 1);
});

test('the heat follows the spit as it turns', () => {
  const c = fresh();
  for (let i = 0; i < c.nh; i++) cutRow(c, i, 0, 0.15);
  clean(c);
  // Half a turn brings the front cells round to the heater.
  heat(c, Math.PI, Math.PI, Math.PI / 3, 0.4, 2);
  assert.ok(c.b[20 * c.na + colAt(c, 0)] > 0.3);
});

test('a done crust stays done and marks nothing', () => {
  const c = fresh();
  heat(c, 0, Math.PI, Math.PI / 3, 0.4, 2);
  assert.ok(c.b.every(v => v === 1));
  assert.ok(c.thi < c.tlo);
});
