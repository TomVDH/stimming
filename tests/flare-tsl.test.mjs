// flare-tsl.ts keeps flare.js's numbers: K, shared/flare.js FLARE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLARE, FLARE_LENS } from '../shared/flare.js';
import { makeFlare } from '../shared/flare-tsl.js';
import { readFileSync } from 'node:fs';

// A stand-in for TSL: every call gives a node that takes any method.
const node = () => new Proxy(function () {}, { get: () => node(), apply: () => node() });
const T = new Proxy({}, { get: () => () => node() });

test('the Buoy Business constants match flare.js', () => {
  const F = makeFlare(T);
  const bb = FLARE.match(/const vec4 FL_BB = vec4\(([^)]*)\)/)[1].split(',').map(Number);
  assert.deepEqual(F.BB, bb);
  assert.equal(F.BB_STREAK, Number(FLARE.match(/FL_BB_STREAK = ([\d.]+)/)[1]));
  assert.equal(F.BB_GHOST, Number(FLARE.match(/FL_BB_GHOST = ([\d.]+)/)[1]));
});

test('every FLARE part has a TSL function', () => {
  const F = makeFlare(T);
  for (const k of ['offset', 'veil', 'streak', 'ghost', 'ghosts', 'warm', 'screen', 'flare', 'orb', 'line', 'buoy', 'lens', 'ring']) assert.equal(typeof F[k], 'function', k);
  assert.ok(F.buoy(node(), node(), 1, node(), 1, node()));
  assert.ok(F.lens(...Array.from({ length: 12 }, node)));
});

test('flLens() in TSL keeps the numbers of its GLSL', () => {
  const src = readFileSync(new URL('../shared/flare-tsl.ts', import.meta.url), 'utf8');
  for (const n of ['0.55', '0.45', '1.15', '0.8', '0.12', '0.16', '0.28, 0.75', '1.3, 2.8', '33.33', '0.1031']) assert.ok(src.includes(n) && FLARE_LENS.includes(n), n);
});

test('the lens ghosts stand once in the code, in a loop that Windows does not write out', () => {
  const src = readFileSync(new URL('../shared/flare-tsl.ts', import.meta.url), 'utf8');
  assert.equal(src.match(/\biris\(/g).length, 1);
  assert.equal(src.match(/[^ ] lensGhosts\(/g)?.length ?? 0, 1);
  assert.match(src, /end: min\(count, rows\.length\)/);
});
