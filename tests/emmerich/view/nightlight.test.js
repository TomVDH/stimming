import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nightLightData, LIT_KINDS, LIGHT } from '../../../emmerich/src/view/nightlightmath.js';

const at = (data, x, z, c) => data[(LIGHT.toIz(z) * LIGHT.n + LIGHT.toIx(x)) * 4 + c];
const S = (list, hp) => ({ count: list.length, list, hp: Float32Array.from(hp) });

test('the light map has 1 m cells', () => {
  assert.equal(LIGHT.cell, 1);
});

test('a lamp lights a pool that fades smoothly to nothing', () => {
  const d = nightLightData([{ x: 10, z: 10 }], S([], []));
  assert.ok(at(d, 10, 10, 0) > 200, `centre ${at(d, 10, 10, 0)}`);
  // No kinks: the slope changes by at most 5 percent of full per metre.
  for (let x = 10; x < 36; x++) {
    const k = at(d, x - 1, 10, 0) - 2 * at(d, x, 10, 0) + at(d, x + 1, 10, 0);
    assert.ok(Math.abs(k) <= 13, `kink at ${x}: ${k}`);
  }
  assert.equal(at(d, 40, 10, 0), 0);
});

test('a standing house glows softly round its walls; a collapsed one is dark', () => {
  const house = { kind: 'house', x: 0, z: 0, w: 8, d: 6, yaw: 0 };
  const lit = nightLightData([], S([house], [100]));
  assert.ok(at(lit, 5, 0, 1) > 60, `beside the wall ${at(lit, 5, 0, 1)}`);
  for (let x = 5; x < 16; x++) assert.ok(at(lit, x, 0, 1) >= at(lit, x + 1, 0, 1), `rises at ${x}`);
  assert.equal(at(lit, 20, 0, 1), 0);
  assert.equal(at(nightLightData([], S([house], [10])), 5, 0, 1), 0);
});

test('barns, piers and boats cast no window light', () => {
  for (const kind of ['barn', 'pier', 'boat']) assert.ok(!LIT_KINDS.has(kind), kind);
});
