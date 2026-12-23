// Tests for the feeder's belt geometry (feedlab/src/belt.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const load = async (name) => {
  const { code } = await transform(readFileSync(new URL(`../feedlab/src/${name}.ts`, import.meta.url), 'utf8'), { loader: 'ts' });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { along, clear, full, pose, pull } = await load('belt');
const { rolls } = await load('shelf');
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));

for (const n of [1, 2, 4, 6, 9]) {
  const line = { x0: 120, pitch: 210, y: 200, cx: 0, r: 80, n, k: 0.45 };
  // The tightest exit the page allows.
  line.cx = line.x0 + (n - 1) * line.pitch + clear(line);
  test(`a reel of ${n} lands on its ${n} columns`, () => {
    for (let seat = 0; seat < n; seat++) {
      const p = pose(line, seat, full(line));
      assert.ok(Math.abs(p.x - (line.x0 + seat * line.pitch)) < 1e-6);
      assert.ok(Math.abs(p.y - line.y) < 1e-6 && p.rot === 0 && Math.abs(p.scale - 1) < 1e-9);
    }
  });
  test(`a reel of ${n}: the string has no break at the exit`, () => {
    let last = null;
    for (let s = 0; s < full(line); s += 0.005) {
      const p = pose(line, n - 1, s);
      if (last) assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < line.pitch * 0.03);
      last = p;
    }
  });
}

test('the belt only runs forward', () => {
  for (let q = 0; q < 1; q += 0.01) assert.ok(pull(q + 0.01) >= pull(q));
  for (let u = -4; u < 8; u += 0.1) assert.ok(along(u + 0.1, 0.4) > along(u, 0.4));
});

test('each main-shelf toy is on one side and one series roll', () => {
  const s = rolls(read('toys.json'), read('series.json'));
  for (const side of [s.toys, s.vistas]) {
    const [all, ...rest] = side;
    assert.deepEqual(rest.flatMap((r) => r.ids).sort(), [...all.ids].sort());
  }
  assert.equal(s.toys[0].ids.some((id) => s.vistas[0].ids.includes(id)), false);
});
