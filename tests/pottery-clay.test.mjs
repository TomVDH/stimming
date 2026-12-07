// Pottery wheel: the clay wall and the pull.
import test from 'node:test';
import assert from 'node:assert/strict';
import { height, makeClay, pull, volume, PULL } from '../pottery/src/clay.ts';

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
