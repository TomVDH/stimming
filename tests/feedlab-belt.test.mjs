// Tests for the feeder's belt geometry (feedlab/src/belt.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const load = async (name) => {
  const { code } = await transform(readFileSync(new URL(`../feedlab/src/${name}.ts`, import.meta.url), 'utf8'), { loader: 'ts' });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { beat, plan, pose, stops } = await load('belt');
const { rolls } = await load('shelf');
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));

const place = { cx: 1070, cy: 430, rad: 245, k: 0.6, last: 660, pitch: 186, y: 676, step: 236 };
for (const [count, cols, view, gap] of [[12, 4, 3, 2], [8, 4, 3, 2], [2, 4, 3, 2], [20, 5, 4, 1], [7, 3, 3, 1], [3, 1, 3, 1]]) {
  const p = plan(count, cols, view, gap), name = `${count} toys in ${cols} columns, ${view} rows on view`;
  test(`${name}: each toy ends in its own cell`, () => {
    const end = beat(p, p.beats.length);
    for (let i = 0; i < count; i++) {
      const at = pose(p, place, i, end), col = i % cols, row = Math.floor(i / cols);
      assert.ok(Math.abs(at.x - (place.last - (cols - 1 - col) * place.pitch)) < 1e-6);
      assert.ok(Math.abs(at.y - (place.y - (view - 1 - row) * place.step)) < 1e-6);
      assert.equal(at.scale, 1);
    }
  });
  test(`${name}: a row steps up only when it is full`, () => {
    for (let i = 0; i < count; i++) for (let b = 0; b < p.beats.length; b += 0.1) {
      const now = beat(p, b);
      if (now.lift > Math.floor(i / cols)) assert.ok(now.run >= stops(p, i) - 1e-9);
    }
  });
  test(`${name}: no toy jumps`, () => {
    for (let i = 0; i < count; i++) for (let b = 0; b < p.beats.length; b += 0.01) {
      const u = pose(p, place, i, beat(p, b)), v = pose(p, place, i, beat(p, b + 0.01));
      // Two toys sit far apart on the dial, so their steps are long.
      assert.ok(Math.hypot(u.x - v.x, u.y - v.y) < Math.max(8, 30 / count));
    }
  });
}

test('each main-shelf toy is on one side and one series roll', () => {
  const s = rolls(read('toys.json'), read('series.json'));
  for (const side of [s.toys, s.vistas]) {
    const [all, ...rest] = side;
    assert.deepEqual(rest.flatMap((r) => r.ids).sort(), [...all.ids].sort());
  }
  assert.equal(s.toys[0].ids.some((id) => s.vistas[0].ids.includes(id)), false);
});
