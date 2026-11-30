import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNT, freq, isSharp, size, ringScale, PARTS, partialDecay, swingPeriod, swingSettle,
  KEY_NOTE, NATURALS, SHARPS, BATONS, SLOT, ROW_SPLIT, batonAt,
} from '../beiaard/notes.js';

test('the row runs C4 to C6', () => {
  assert.equal(COUNT, 25);
  assert.ok(Math.abs(freq(0) - 261.626) < 0.01);
  assert.ok(Math.abs(freq(9) - 440) < 1e-9);
  assert.ok(Math.abs(freq(24) - 1046.502) < 0.01);
});

test('two octaves hold fifteen naturals and ten sharps', () => {
  assert.equal(NATURALS.length, 15);
  assert.equal(SHARPS.length, 10);
  assert.deepEqual(SHARPS.slice(0, 5), [1, 3, 6, 8, 10]);
  assert.equal(isSharp(0), false);
  assert.equal(isSharp(24), false);
});

test('a bell has the five partials of a minor-third bell', () => {
  assert.deepEqual(PARTS.map(p => p.name), ['hum', 'prime', 'tierce', 'quint', 'nominal']);
  assert.deepEqual(PARTS.map(p => p.ratio), [0.5, 1, 1.2, 1.5, 2]);
});

test('big bells ring longer, and the hum outlasts every other partial', () => {
  assert.equal(partialDecay(0, 0), 12);
  assert.ok(Math.abs(partialDecay(24, 0) - 3) < 1e-9);
  for (let i = 0; i < COUNT; i++) {
    for (let p = 1; p < PARTS.length; p++) assert.ok(partialDecay(i, p) < partialDecay(i, p - 1));
    if (i) {
      assert.ok(ringScale(i) < ringScale(i - 1));
      assert.ok(size(i) < size(i - 1));
      assert.ok(swingPeriod(i) < swingPeriod(i - 1));
      assert.ok(swingSettle(i) < swingSettle(i - 1));
    }
  }
});

test('the keys cover every bell once', () => {
  assert.equal(KEY_NOTE.size, COUNT);
  assert.deepEqual([...KEY_NOTE.values()].sort((a, b) => a - b), [...Array(COUNT).keys()]);
  assert.equal(KEY_NOTE.get('z'), 0);
  assert.equal(KEY_NOTE.get('i'), 24);
  // The number row and S, D, G, H, J are the sharps.
  for (const k of 'sdghj23567') assert.equal(isSharp(KEY_NOTE.get(k)), true, k);
});

test('the baton row maps points to batons', () => {
  assert.equal(batonAt(-0.01, 0.5), -1);
  assert.equal(batonAt(0.5, 1.2), -1);
  // The front row is naturals only.
  assert.equal(batonAt(0.001, 0.9), 0);
  assert.equal(batonAt(0.999, 0.9), 24);
  for (const b of BATONS) {
    const v = b.sharp ? ROW_SPLIT / 2 : (1 + ROW_SPLIT) / 2;
    assert.equal(batonAt(b.x, v), b.i);
  }
  // Between E and F there is no sharp: the back row gives a natural.
  const gap = 3 * SLOT;
  assert.equal(isSharp(batonAt(gap + 0.001, 0.1)), false);
});
