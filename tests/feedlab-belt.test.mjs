// Tests for the feeder's belt geometry (feedlab/src/belt.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const load = async (name) => {
  const { code } = await transform(readFileSync(new URL(`../feedlab/src/${name}.ts`, import.meta.url), 'utf8'), { loader: 'ts' });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { beat, clear, full, lands, pose } = await load('belt');
const { rolls } = await load('shelf');
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));

for (const n of [1, 2, 4, 6, 9]) {
  const line = { x0: 120, pitch: 168, y: 200, cx: 0, r: 80, n, k: 0.45, roll: 400 };
  // The tightest exit the page allows.
  line.cx = line.x0 + (n - 1) * line.pitch + clear(line);
  test(`a reel of ${n} lands on its ${n} columns and stands still`, () => {
    for (const late of [0, 0.4]) for (let seat = 0; seat < n; seat++) {
      const p = pose(line, seat, beat(line, lands(line) + late));
      assert.ok(Math.abs(p.x - (line.x0 + seat * line.pitch)) < 0.05 && Math.abs(p.y - line.y) < 0.05, `${seat}: ${p.x}, ${p.y}`);
      assert.ok(Math.abs(p.rot) < 1e-3 && Math.abs(p.scale - 1) < 1e-3);
    }
  });
  test(`a reel of ${n}: no toy jumps at any time`, () => {
    for (const seat of [-0.5, 0, n - 1, n - 0.5]) {
      let last = null;
      for (let t = 0; t < lands(line) + 0.2; t += 0.004) {
        const p = pose(line, seat, beat(line, t));
        if (last) assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 9, `seat ${seat} at ${t.toFixed(3)}: ${Math.hypot(p.x - last.x, p.y - last.y)}`);
        last = p;
      }
    }
  });
  test(`a reel of ${n}: the belt only runs forward`, () => {
    let last = -1;
    for (let t = 0; t < lands(line); t += 0.01) { const { s } = beat(line, t); assert.ok(s >= last - 1e-9); last = s; }
    assert.ok(Math.abs(last - full(line)) < 0.01);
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
