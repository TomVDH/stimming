// Pollen film: one front for two backends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { POLLEN_COLOURS, POLLEN_FX } from '../shared/pollen-fx.js';
import { POLLEN, pollenUniforms } from '../shared/pollen.js';

test('the WebGL2 half takes every knob of the front, each one once', () => {
  const seats = Object.keys(POLLEN_FX.defaults).map(k => {
    const x = pollenUniforms({ [k]: 0.123 }), y = pollenUniforms({ [k]: 0.321 });
    return Object.keys(x).flatMap(u => x[u].map((v, i) => (v !== y[u][i] ? `${u}.${i}` : '')).filter(Boolean));
  });
  for (const [i, s] of seats.entries()) assert.equal(s.length, 1, `${Object.keys(POLLEN_FX.defaults)[i]}: ${s}`);
  assert.equal(new Set(seats.flat()).size, seats.length);
  for (const u of Object.keys(pollenUniforms())) assert.ok(POLLEN.includes(`uniform vec4 ${u};`), u);
});

test('neutral covers no water, and a colour is a share of the light', () => {
  assert.equal(POLLEN_FX.neutral.cover, 0);
  for (const c of Object.values(POLLEN_COLOURS).flat()) assert.ok(c > 0 && c < 1);
});
