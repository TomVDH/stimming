// Tests for the feeder's belt geometry (feedlab/src/belt.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const load = async (name) => {
  const { code } = await transform(readFileSync(new URL(`../feedlab/src/${name}.ts`, import.meta.url), 'utf8'), { loader: 'ts' });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { plan, paid, pose } = await load('belt');
const { rolls } = await load('shelf');
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const grid = { x: 30, y: 14, w: 760, h: 560 }, drum = { x: 1030, y: 280, r: 200 };
const seats = (p) => p.rows.flatMap((row) => Array.from({ length: row.n }, (_, col) => ({ row, col }))).map((c, seat) => ({ ...c, seat }));

for (const scroll of [false, true]) for (const n of [1, 3, 8, 17, 73]) {
  const p = plan(n, grid, drum, { ratio: 1, max: 130, min: 44, scroll, quick: false });
  test(`${n} toys, scroll ${scroll}: every toy lands on its own cell`, () => {
    const spots = seats(p).map((c) => pose(p, c.row, c.col, c.seat, paid(p, p.total), p.total));
    assert.equal(spots.length, n);
    assert.equal(new Set(spots.map((s) => `${Math.round(s.x)},${Math.round(s.y)}`)).size, n);
    for (const s of spots) {
      assert.ok(s.landed === 1 && s.scale === 1 && s.rot === 0);
      assert.ok(s.x - p.w / 2 >= grid.x - 0.01 && s.x + p.w / 2 <= grid.x + grid.w + 0.01);
      if (!scroll) assert.ok(s.y - p.h / 2 >= grid.y - 0.01 && s.y + p.h / 2 <= grid.y + grid.h + 0.01);
    }
  });
  test(`${n} toys, scroll ${scroll}: a row snaps off with no sideways jump`, () => {
    for (const c of seats(p)) {
      const at = c.row.t1 - 1e-6;
      assert.ok(Math.abs(pose(p, c.row, c.col, c.seat, paid(p, at), at).x - pose(p, c.row, c.col, c.seat, paid(p, c.row.t1), c.row.t1).x) < 0.5);
    }
  });
  test(`${n} toys, scroll ${scroll}: the belt has no break as a toy leaves the drum`, () => {
    let last = null;
    for (let s = 0; s < 30; s += 0.01) {
      const q = pose(p, p.rows[0], 0, 5, s, 0);
      if (last) assert.ok(Math.hypot(q.x - last.x, q.y - last.y) < p.w * 0.02);
      last = q;
    }
  });
}

test('the belt never runs backward', () => {
  const p = plan(73, grid, drum, { ratio: 1, max: 130, min: 44, scroll: false, quick: false });
  let last = 0;
  for (let t = -400; t < p.total + 100; t += 4) { const s = paid(p, t); assert.ok(s >= last - 1e-9); last = s; }
});

test('each main-shelf toy is on one side and one series roll', () => {
  const s = rolls(read('toys.json'), read('series.json'));
  for (const side of [s.toys, s.vistas]) {
    const [all, ...rest] = side;
    assert.deepEqual(rest.flatMap((r) => r.ids).sort(), [...all.ids].sort());
  }
  assert.equal(s.toys[0].ids.some((id) => s.vistas[0].ids.includes(id)), false);
});
