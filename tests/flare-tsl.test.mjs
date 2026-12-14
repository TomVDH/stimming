// flare-tsl.ts keeps flare.js's numbers: K, shared/flare.js FLARE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLARE } from '../shared/flare.js';
import { makeFlare } from '../shared/flare-tsl.js';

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
  for (const k of ['offset', 'veil', 'streak', 'ghost', 'ghosts', 'warm', 'screen', 'flare', 'orb', 'line', 'buoy']) assert.equal(typeof F[k], 'function', k);
  assert.ok(F.buoy(node(), node(), 1, node(), 1, node()));
});
