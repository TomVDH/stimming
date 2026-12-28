import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHasher } from '../../../emmerich/src/sim/hash.js';

const digestOf = (fn) => {
  const h = createHasher();
  fn(h);
  return h.digest();
};

test('f32 rounds to 1e-4', () => {
  assert.equal(digestOf((h) => h.f32(0.00004)), digestOf((h) => h.f32(0)));
  assert.notEqual(digestOf((h) => h.f32(1.2346)), digestOf((h) => h.f32(1.2345)));
});

test('digest is stable and order sensitive', () => {
  assert.equal(digestOf((h) => { h.u32(1); h.u32(2); }), digestOf((h) => { h.u32(1); h.u32(2); }));
  assert.notEqual(digestOf((h) => { h.u32(1); h.u32(2); }), digestOf((h) => { h.u32(2); h.u32(1); }));
});

test('array hashes floats by value and ints exactly', () => {
  assert.equal(digestOf((h) => h.array(new Float32Array([1.5, 2]))), digestOf((h) => { h.f32(1.5); h.f32(2); }));
  assert.equal(digestOf((h) => h.array(new Uint8Array([3, 4]))), digestOf((h) => { h.u32(3); h.u32(4); }));
});
