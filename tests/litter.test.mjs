// Leaf litter: one front for two backends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LITTER_COLOURS, LITTER_FX, LITTER_KINDS } from '../shared/litter-fx.js';
import { LITTER, litterUniforms } from '../shared/litter.js';

test('the WebGL2 half takes every knob of the front, each one once', () => {
  const at = k => { const x = litterUniforms({ [k]: 0.123 }), y = litterUniforms({ [k]: 0.321 }); return Object.keys(x).flatMap(u => x[u].map((v, i) => (v !== y[u][i] ? `${u}.${i}` : '')).filter(Boolean)); };
  const seats = Object.keys(LITTER_FX.defaults).map(at);
  for (const [i, s] of seats.entries()) assert.equal(s.length, 1, `${Object.keys(LITTER_FX.defaults)[i]}: ${s}`);
  assert.equal(new Set(seats.flat()).size, seats.length);
  for (const u of Object.keys(litterUniforms())) assert.ok(LITTER.includes(`uniform vec4 ${u};`), u);
});

test('each leaf kind has its colours, and a colour is a share of the light', () => {
  const leaves = LITTER_KINDS.indexOf('Twig');
  for (const name of ['green', 'turning', 'autumn', 'brown']) assert.equal(LITTER_COLOURS[name].length, leaves, name);
  for (const c of Object.values(LITTER_COLOURS).flat(2)) assert.ok(c > 0 && c < 1);
});

test('neutral gives a flat, plain, dry leaf', () => {
  const v = { ...LITTER_FX.defaults, ...LITTER_FX.neutral };
  for (const k of ['curl', 'bend', 'ripple', 'veins', 'wet', 'spots']) assert.equal(v[k], 0, k);
});
