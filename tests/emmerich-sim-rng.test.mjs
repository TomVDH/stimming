import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRng, hashString } from '../emmerich/src/sim/rng.ts';

const seq = (rng, n) => Array.from({ length: n }, () => rng.u32());
const golden = (name) => JSON.parse(readFileSync(new URL(`./fixtures/emmerich-${name}`, import.meta.url), 'utf-8'));

test('same seed gives the same sequence', () => {
  assert.deepEqual(seq(createRng('havoc-1'), 100), seq(createRng('havoc-1'), 100));
});

test('different seeds give different sequences', () => {
  assert.notDeepEqual(seq(createRng('havoc-1'), 8), seq(createRng('havoc-2'), 8));
});

test('a fork does not depend on earlier draws', () => {
  const a = createRng('s');
  a.u32();
  a.u32();
  assert.equal(a.fork('terrain').u32(), createRng('s').fork('terrain').u32());
});

test('forks with different labels differ', () => {
  assert.notEqual(createRng('s').fork('a').u32(), createRng('s').fork('b').u32());
});

test('float stays in [0, 1) and int stays in range', () => {
  const r = createRng(7);
  for (let i = 0; i < 10000; i++) {
    const f = r.float();
    assert.ok(f >= 0 && f < 1);
    const k = r.int(3, 9);
    assert.ok(Number.isInteger(k) && k >= 3 && k < 9);
  }
});

test('save and load restore the stream', () => {
  const r = createRng('x');
  r.u32();
  const s = r.save();
  const next = seq(r, 4);
  r.load(s);
  assert.deepEqual(seq(r, 4), next);
});

test('hashString is FNV-1a and stable', () => {
  assert.equal(hashString(''), 0x811c9dc5);
  assert.equal(hashString('emmerich'), hashString('emmerich'));
  assert.notEqual(hashString('emmerich'), hashString('havod'));
});

test('the sequence matches the golden file', () => {
  assert.deepEqual(seq(createRng('havoc-1'), 8), golden('rng.json'));
});
