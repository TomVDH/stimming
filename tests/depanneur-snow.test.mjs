// Checks depanneur/src/snow/grid.ts: the shovel keeps the snow's volume.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const resolveDir = fileURLToPath(new URL('../depanneur/src/', import.meta.url));
const contents = "export * from './snow/grid.ts'; export * from './measures.ts';";
const { outputFiles } = await build({ stdin: { contents, resolveDir, loader: 'ts' }, bundle: true, write: false, format: 'esm', target: 'es2022', logLevel: 'silent' });
const G = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);
const { PACKED, REPOSE, SLUMP, SNOW, createSnow, fall, heightAt, push, settle, stamp, takeBox, volume } = G;

const finite = s => s.h.every(Number.isFinite) && s.h.every(v => v >= 0);
const highest = s => s.h.reduce((m, v) => Math.max(m, v), 0);
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= Math.abs(b) * share, `${what}: ${a} is not ${b}`);
const open = s => s.solid.reduce((n, v) => n + (v ? 0 : 1), 0);

test('fall adds metres over the open ground only', () => {
  const s = createSnow(), v = volume(s), wall = s.solid.indexOf(1), h = s.h[wall];
  fall(s, 0.02);
  near(volume(s) - v, 0.02 * open(s) * SNOW.cell ** 2, 1e-3, 'added');
  assert.equal(s.h[wall], h);
});

test('push keeps the volume and clears the ground behind the blade', () => {
  const s = createSnow(), v = volume(s);
  const moved = push(s, -5, 2.2, -3.5, 2.2, 0.7);
  assert.ok(moved > 0.03, `moved ${moved}`);
  near(volume(s), v, 1e-4, 'volume');
  for (let x = -4.95; x <= -3.5; x += 0.05) for (const dz of [-0.25, 0, 0.25]) assert.ok(heightAt(s, x, 2.2 + dz) <= PACKED + 1e-6, `snow at ${x}, ${dz}: ${heightAt(s, x, 2.2 + dz)}`);
});

test('a 3 m stroke in one call leaves no gap, at any angle', () => {
  for (const [x0, z0, x1, z1] of [[-6, 5, -3, 5], [7, -6, 7, -3], [2, 5, 4.12, 7.12], [1.5, 6.5, 4.3, 5.4]]) {
    const s = createSnow();
    push(s, x0, z0, x1, z1, 0.7);
    for (let t = 0; t <= 1; t += 0.01) {
      const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      assert.ok(heightAt(s, x, z) <= PACKED + 1e-6, `snow at ${x}, ${z}: ${heightAt(s, x, z)}`);
    }
  }
});

test('a stroke piles the snow ahead of the blade', () => {
  const s = createSnow(), was = heightAt(s, -2.75, 2);
  push(s, -5, 2, -3, 2, 0.7);
  assert.ok(heightAt(s, -2.75, 2) > was + 0.08, `${was} to ${heightAt(s, -2.75, 2)}`);
});

test('the wall and the edge of the grid lose no snow', () => {
  for (const stroke of [[-4, 2, -4, -2], [2, -4, -2, -4], [0.8, 0.8, -3, -3], [6, 6, 14, 14], [-9, 5, -16, 5], [7, -9, 7, -15]]) {
    const s = createSnow(), v = volume(s);
    push(s, ...stroke, 0.7);
    settle(s, 30);
    assert.ok(finite(s), `${stroke}: a bad cell`);
    near(volume(s), v, 1e-4, `${stroke}`);
  }
});

test('a stroke of no length and a stroke off the grid change nothing', () => {
  const s = createSnow(), was = s.h.slice();
  assert.equal(push(s, 3, 3, 3, 3, 0.7), 0);
  assert.equal(push(s, 40, 40, 45, 40, 0.7), 0);
  assert.deepEqual(s.h, was);
});

test('settle brings a pile under the slope that holds, and keeps it', () => {
  const s = createSnow();
  s.h.fill(0.1);
  const { nx, cell } = SNOW, at = (x, z) => Math.floor((z - SNOW.z0) / cell) * nx + Math.floor((x - SNOW.x0) / cell);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) s.h[at(5, 6) + j * nx + i] = 1.2;
  const v = volume(s);
  let left = 1;
  for (let k = 0; k < 200 && left > 0; k++) left = settle(s, 10, { i0: 280, j0: 290, i1: 370, j1: 390 });
  assert.equal(left, 0, 'it never comes to rest');
  near(volume(s), v, 1e-4, 'volume');
  let steep = 0;
  for (let j = 290; j < 389; j++) for (let i = 280; i < 369; i++) {
    const k = j * nx + i, y = s.ground[k] + s.h[k];
    for (const n of [k + 1, k + nx]) steep = Math.max(steep, Math.abs(y - s.ground[n] - s.h[n]) / cell);
  }
  assert.ok(steep <= REPOSE * 1.05, `slope ${steep}`);
});

test('a step presses the snow, never under the packed layer', () => {
  const s = createSnow(), was = heightAt(s, -4, 2.3);
  stamp(s, -4, 2.3, 0);
  const one = heightAt(s, -4, 2.3);
  assert.ok(one < was * 0.6, `${was} to ${one}`);
  for (let i = 0; i < 20; i++) stamp(s, -4, 2.3, 0);
  assert.ok(heightAt(s, -4, 2.3) >= PACKED - 1e-6);
});

test('the changed box covers every changed cell, then clears', () => {
  const s = createSnow(), was = s.h.slice();
  takeBox(s);
  push(s, -5, 2, -3.7, 2.6, 0.7);
  settle(s, 5);
  const b = takeBox(s);
  for (let k = 0; k < was.length; k++) if (s.h[k] !== was[k]) {
    const i = k % s.nx, j = (k - i) / s.nx;
    assert.ok(i >= b.i0 && i < b.i1 && j >= b.j0 && j < b.j1, `cell ${i}, ${j}`);
  }
  assert.equal(takeBox(s), null);
});

test('snow does not slide back through the blade', () => {
  // The way the toy plays it: short pushes, with the pile sliding after each.
  for (const [x, z, ux, uz] of [[-6, 2.2, 1, 0], [7, 2, 0.6, -0.8], [2, 5.6, -Math.SQRT1_2, -Math.SQRT1_2]]) {
    const s = createSnow(), v = volume(s), step = 0.09, n = 22, half = 0.35;
    for (let k = 0; k < n; k++) {
      const a = [x + ux * step * k, z + uz * step * k], b = [a[0] + ux * step, a[1] + uz * step];
      push(s, ...a, ...b, half * 2);
      settle(s, 4, undefined, { x: b[0], z: b[1], ux, uz, half });
    }
    near(volume(s), v, 1e-4, 'volume');
    let deep = 0;
    for (let t = 0.1; t < n * step - 0.1; t += 0.05) deep = Math.max(deep, heightAt(s, x + ux * t, z + uz * t));
    assert.ok(deep <= PACKED * 2, `${x}, ${z}: ${deep} m in the lane`);
  }
});

test('dumped snow slumps to a gentler slope than snow as it fell', () => {
  const s = createSnow(), { nx, cell } = SNOW;
  for (let k = 0; k < 12; k++) { push(s, -6, 2.2, -4, 2.2, 0.7); fall(s, 0.05); }
  takeBox(s);
  for (let k = 0; k < 200 && settle(s, 10, { i0: 80, j0: 220, i1: 200, j1: 320 }) > 0; k++);
  let steep = 0;
  for (let j = 222; j < 318; j++) for (let i = 82; i < 198; i++) {
    const k = j * nx + i, y = s.ground[k] + s.h[k];
    for (const n of [k + 1, k + nx]) {
      const d = y - s.ground[n] - s.h[n], from = d > 0 ? k : n;
      if (s.loose[from] && s.h[from] > PACKED * 2) steep = Math.max(steep, Math.abs(d) / cell);
    }
  }
  assert.ok(steep <= SLUMP * 1.05 && SLUMP < REPOSE, `slope ${steep}`);
});

test('snow against a wall makes no spike', () => {
  for (const [x, z, ux, uz] of [[-4, 2.6, 0, -1], [2.6, 2.6, -Math.SQRT1_2, -Math.SQRT1_2], [6.6, -7.7, -1, 0]]) {
    const s = createSnow(), v = volume(s), was = highest(s);
    for (let turn = 0; turn < 6; turn++) for (let k = 0; k < 30; k++) {
      const a = [x + ux * 0.08 * k, z + uz * 0.08 * k], b = [a[0] + ux * 0.08, a[1] + uz * 0.08];
      push(s, ...a, ...b, 0.7);
      settle(s, 4, undefined, { x: b[0], z: b[1], ux, uz, half: 0.35 });
    }
    near(volume(s), v, 1e-4, 'volume');
    assert.ok(highest(s) <= Math.max(was, 0.95) + 1e-3, `${x}, ${z}: ${highest(s)} m high`);
  }
});

test('the snow under the parked car stays', () => {
  const s = createSnow(), { x, z } = G.PARKED, was = heightAt(s, x, z);
  push(s, x - 2, z, x + 2, z, 0.7);
  assert.equal(heightAt(s, x, z), was);
});
