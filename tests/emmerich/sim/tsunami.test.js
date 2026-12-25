import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startTsunami, tsunamiLevel, TSUNAMI } from '../../../emmerich/src/sim/tsunami.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';
import { GC } from '../../../emmerich/src/sim/ground.js';

const ticks = (s) => Math.round(s / TICK);

test('the edge level draws down, surges past calm, then settles', () => {
  assert.equal(tsunamiLevel(0), 0);
  assert.equal(tsunamiLevel(TSUNAMI.drawn + 1), -TSUNAMI.drop);
  assert.equal(tsunamiLevel(TSUNAMI.crest + 1), TSUNAMI.rise);
  assert.equal(tsunamiLevel(TSUNAMI.calm), 0);
  assert.ok(tsunamiLevel(TSUNAMI.low - 0.1) < 0 && tsunamiLevel(TSUNAMI.high - 0.1) > 0);
});

// One run serves the flood tests; the solver is the slow part.
const w = buildWorld('havoc-1');
for (let i = 0; i < 30; i++) tickWorld(w);
const calmHash = hashWorld(w).hash;
const f = w.fluid, n = f.n;
const shallow = [], land = [];
for (let i = 0; i < n * n; i++) {
  if (f.d[i] > 0.4 && f.d[i] < 2) shallow.push(i);
  if (f.d[i] <= 0.05 && f.bed[i] > 0.5 && f.bed[i] < 4) land.push(i);
}
const wetShare = (cells) => cells.filter((i) => f.d[i] > 0.05).length / cells.length;
startTsunami(w, { x: 0, z: 400 });
const runTo = (s) => { while ((w.tick - w.tsunami.t0) * TICK < s) tickWorld(w); };
runTo(TSUNAMI.low - 0.5);
const drawnWet = wetShare(shallow);
let flooded = 0;
const reached = new Uint8Array(n * n);
while ((w.tick - w.tsunami.t0) * TICK < TSUNAMI.high + 12) {
  tickWorld(w);
  for (const i of land) if (!reached[i] && f.d[i] > 0.3) { reached[i] = 1; flooded++; }
}
runTo(TSUNAMI.calm + 0.5);

test('the sea draws back: the shallows drain before the surge', () => {
  assert.ok(shallow.length > 200, `shallow cells ${shallow.length}`);
  assert.ok(drawnWet < 0.6, `still wet ${drawnWet.toFixed(2)}`);
});

test('the surge runs up over low land and soaks it', () => {
  assert.ok(flooded / land.length > 0.25, `flooded ${flooded} of ${land.length}`);
  const g = w.ground;
  let wet = 0;
  for (let j = GC.WET; j < g.a.length; j += 4) if (g.a[j] >= 230) wet++;
  assert.ok(wet > 1000, `wet ground cells ${wet}`);
});

test('the tsunami ends with the sea back at calm level', () => {
  assert.equal(w.tsunami.done, true);
  assert.equal(f.etaSea, 0);
});

test('the Gazette hears each phase once', () => {
  const types = w.events.filter((e) => e.type.startsWith('tsunami.')).map((e) => e.type);
  assert.deepEqual(types, ['tsunami.drawback', 'tsunami.surge', 'tsunami.over']);
});

test('Reset restores the calm world', () => {
  restoreWorld(w, w.calm);
  assert.equal(hashWorld(w).hash, calmHash);
  assert.equal(w.tsunami, null);
});

test('a tsunami runs the same twice', () => {
  const run = () => {
    const v = buildWorld('havoc-1');
    for (let i = 0; i < 10; i++) tickWorld(v);
    startTsunami(v);
    for (let i = 0; i < ticks(TSUNAMI.crest); i++) tickWorld(v);
    return hashWorld(v).hash;
  };
  assert.equal(run(), run());
});
