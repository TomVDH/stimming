// Salmon run: placing logs, boulders and gravel in the bed. Run: node --test tests/salmonrun-edits.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DX, NX, STEPS, WIDTH, buildBed, centre, halfWidth } from '../salmonrun/src/sim/bed.ts';
import { makeKeeper } from '../salmonrun/src/keeper/edits.ts';

const cell = (xs, ys) => Math.floor(ys / DX) * NX + Math.floor(xs / DX);
// A spot in the channel, clear of the steps.
const inCreek = (ys) => ({ xs: centre(ys), ys });

test('a boulder raises the bed under its centre and spends one', () => {
  const bed = buildBed();
  const k = makeKeeper(bed);
  const { xs, ys } = inCreek(10);
  const before = bed.z[cell(xs, ys)];
  const rect = k.place({ kind: 'boulder', xs, ys });
  assert.ok(rect);
  assert.ok(bed.z[cell(xs, ys)] > before + 0.3);
  assert.equal(k.budget().boulder, 5);
});

test('a refused place returns null and spends nothing', () => {
  const bed = buildBed();
  const k = makeKeeper(bed);
  const copy = Float32Array.from(bed.z);
  // On a step log, at the grid edge, on dry bank.
  assert.equal(k.place({ kind: 'boulder', xs: centre(STEPS[0] - 0.45), ys: STEPS[0] - 0.45 }), null);
  assert.equal(k.place({ kind: 'boulder', xs: 0.5, ys: 10 }), null);
  assert.equal(k.place({ kind: 'gravel', xs: centre(10) + halfWidth(10) * 2.4, ys: 10 }), null);
  assert.equal(k.place({ kind: 'log', xs: centre(20), ys: 20, angle: 0, len: 4 }), null);
  assert.deepEqual(k.budget(), { log: 3, boulder: 6, gravel: 20 });
  assert.deepEqual(bed.z, copy);
});

test('remove restores the heights exactly', () => {
  const bed = buildBed();
  const k = makeKeeper(bed);
  const copy = Float32Array.from(bed.z);
  k.place({ kind: 'log', xs: centre(26), ys: 26, angle: Math.PI / 2, len: 5 });
  const id = k.pieces()[0].id;
  assert.ok(k.remove(id));
  assert.deepEqual(bed.z, copy);
  assert.equal(k.budget().log, 3);
});

test('the seventh boulder in a year is refused', () => {
  const k = makeKeeper(buildBed());
  for (let n = 0; n < 6; n++) assert.ok(k.place({ kind: 'boulder', ...inCreek(5 + n * 1.5) }), `boulder ${n}`);
  assert.equal(k.place({ kind: 'boulder', ...inCreek(25) }), null);
});

test('a new year restores the budget, but the creek holds 18 boulders', () => {
  const k = makeKeeper(buildBed());
  const spots = [5, 6.5, 8, 9.5, 11, 12.5, 14, 22, 23.5, 25, 26.5, 28, 30, 38, 39.5, 41, 42.5, 44];
  for (let y = 0; y < 3; y++) {
    for (let n = 0; n < 6; n++) assert.ok(k.place({ kind: 'boulder', ...inCreek(spots[y * 6 + n]) }));
    k.newYear();
    assert.equal(k.budget().boulder, 6);
  }
  assert.equal(k.place({ kind: 'boulder', ...inCreek(7) }), null);
});

test('gravel marks its disc only', () => {
  const bed = buildBed();
  const k = makeKeeper(bed);
  const { xs, ys } = inCreek(12);
  k.place({ kind: 'gravel', xs, ys });
  assert.equal(bed.gravel[cell(xs, ys)], 1);
  assert.equal(bed.gravel[cell(xs + 0.6, ys)], 0);
  assert.equal(bed.gravel[cell(xs, ys + 0.6)], 0);
  assert.ok(k.budget().gravel < 20 && k.budget().gravel > 19);
});

test('wash clears gravel and takes back its rise', () => {
  const bed = buildBed();
  const k = makeKeeper(bed);
  const { xs, ys } = inCreek(12);
  const c = cell(xs, ys);
  const before = bed.z[c];
  k.place({ kind: 'gravel', xs, ys });
  assert.ok(bed.z[c] > before);
  assert.ok(k.wash([c]));
  assert.equal(bed.gravel[c], 0);
  assert.ok(Math.abs(bed.z[c] - before) < 1e-6);
});

test('only this summer\'s pieces can be picked up', () => {
  const k = makeKeeper(buildBed());
  k.place({ kind: 'boulder', ...inCreek(10) });
  const id = k.pieces()[0].id;
  k.newYear();
  assert.equal(k.remove(id), null);
  assert.equal(k.pieces().length, 1);
});

test('the reach is as wide as the grid', () => {
  assert.equal(WIDTH, NX * DX);
});
