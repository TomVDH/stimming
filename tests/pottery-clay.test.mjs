// Pottery wheel: the clay wall and the pull.
import test from 'node:test';
import assert from 'node:assert/strict';
import { centre, flopAt, grow, height, makeClay, pull, push, rimShift, slender, stepFold, volume, FOLD, PULL, WOBBLE } from '../pottery/src/clay.ts';

test('a fresh lump is squat and thick', () => {
  const c = makeClay();
  assert.ok(Math.abs(height(c) - 0.34) < 1e-9);
  assert.ok(c.t[0] > 0.25);
});

test('a pull raises the wall and keeps the volume', () => {
  const c = makeClay();
  const v0 = volume(c), h0 = height(c);
  for (let k = 0; k < 3; k++) for (let y = 0; y < height(c); y += 0.01) pull(c, y, 0.01);
  assert.ok(height(c) > h0 * 1.2);
  assert.ok(Math.abs(volume(c) - v0) < 1e-9);
});

test('a hand that moves down pulls nothing', () => {
  const c = makeClay();
  assert.equal(pull(c, 0.1, -0.05), 0);
  assert.equal(pull(c, 0.1, 0), 0);
});

test('the wall never gets thinner than the limit', () => {
  const c = makeClay();
  for (let k = 0; k < 60; k++) for (let y = 0; y < height(c); y += 0.02) pull(c, y, 0.02);
  for (let i = 0; i < c.n; i++) assert.ok(c.t[i] >= PULL.min - 1e-12);
});

test('the foot thins less than the middle', () => {
  const c = makeClay();
  const t0 = c.t[0], tm = c.t[24];
  for (let y = 0; y < height(c); y += 0.01) pull(c, y, 0.01);
  assert.ok(c.t[0] / t0 > c.t[24] / tm);
});

const tall = () => {
  const c = makeClay();
  for (let k = 0; k < 12; k++) for (let y = 0; y < height(c); y += 0.01) pull(c, y, 0.01);
  return c;
};

test('a fresh lump is centred and stable', () => {
  const c = makeClay();
  assert.equal(rimShift(c), 0);
  assert.ok(slender(c) < WOBBLE.tip);
});

test('a push shifts the rim, a centred pull takes it back', () => {
  const c = makeClay();
  push(c, 0.2, 0.5, 0);
  const m = rimShift(c);
  assert.ok(m > 0);
  for (let y = 0; y < height(c); y += 0.01) centre(c, y, 0.01);
  assert.ok(rimShift(c) < m);
});

test('a tall thin wall feeds its wobble, a squat one does not', () => {
  const squat = makeClay();
  push(squat, 0.2, 0.2, 1);
  const m0 = rimShift(squat);
  assert.equal(grow(squat, 0.5), false);
  assert.equal(rimShift(squat), m0);
  const c = tall();
  assert.ok(slender(c) > WOBBLE.tip);
  push(c, 0.3, 0.05, 1);
  const m1 = rimShift(c);
  assert.ok(grow(c, 0.5));
  assert.ok(rimShift(c) > m1);
});

test('the rim never shifts past the limit', () => {
  const c = tall();
  push(c, 0.3, 50, 2);
  for (let k = 0; k < 100; k++) grow(c, 0.1);
  assert.ok(rimShift(c) <= WOBBLE.max + 1e-9);
});

test('a rim past the limit folds the wall toward its lean', () => {
  const c = tall();
  push(c, 0.3, 50, 1);
  assert.ok(c.fold >= 0);
  assert.ok(Math.abs(c.dir - 1) < 1e-6);
  for (let k = 0; k < 10; k++) stepFold(c, 0.1);
  assert.ok(flopAt(c, 1) > 1);
  assert.ok(flopAt(c, 1 + Math.PI) < 0);
});

test('the folded wall sinks into a low heap, and takes no more pulls', () => {
  const c = tall();
  push(c, 0.3, 50, 0);
  while (stepFold(c, 0.05));
  assert.ok(Math.abs(height(c) - FOLD.heap) < 1e-6);
  assert.equal(pull(c, 0.1, 0.05), 0);
  for (let i = 0; i < c.n; i++) assert.ok(c.t[i] <= 1.5 * c.r[i] + 1e-9);
});

test('the fingers mark only the wall they pass', () => {
  const c = makeClay();
  assert.equal(c.ring[30], 0);
  for (let y = 0; y < 0.1; y += 0.01) pull(c, y, 0.01);
  assert.ok(c.ring[5] > 0.2);
  assert.ok(c.ring[c.n - 1] < c.ring[5] / 4);
  for (let k = 0; k < 20; k++) for (let y = 0; y < height(c); y += 0.01) pull(c, y, 0.01);
  for (let i = 0; i < c.n; i++) assert.ok(c.ring[i] <= 1);
});
