import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, registerSystem, tickWorld, hashWorld, SYSTEM_ORDER } from '../../../emmerich/src/sim/world.js';

test('the same seed gives the same world hash', () => {
  assert.equal(hashWorld(createWorld('havoc-1')).hash, hashWorld(createWorld('havoc-1')).hash);
  assert.notEqual(hashWorld(createWorld('havoc-1')).hash, hashWorld(createWorld('havoc-2')).hash);
});

test('systems step in the global order', () => {
  const w = createWorld('order');
  const calls = [];
  registerSystem(w, { name: 'debris', step: () => calls.push('debris') });
  registerSystem(w, { name: 'fluid', step: () => calls.push('fluid') });
  tickWorld(w);
  assert.deepEqual(calls, ['fluid', 'debris']);
  assert.equal(w.tick, 1);
  assert.equal(SYSTEM_ORDER[0], 'director');
});

test('a stepping system needs a known name; step-less ones do not', () => {
  const w = createWorld('names');
  assert.throws(() => registerSystem(w, { name: 'weather', step() {} }));
  assert.doesNotThrow(() => registerSystem(w, { name: 'terrain', hash() {} }));
});

test('hash parts are keyed by system name', () => {
  const w = createWorld('parts');
  registerSystem(w, { name: 'terrain', hash: (_, h) => h.u32(42) });
  assert.ok(Number.isInteger(hashWorld(w).parts.terrain));
});
