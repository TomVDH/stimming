// The noise table: its hash is the MaterialX hash, and each texel holds the eight corners of its cell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cornerHash, noiseTexels } from '../shared/noisetable-tsl.js';

// The same hash with whole numbers of any size, as mx_hash_int() of three.js states it.
function reference(x, y, z) {
  const M = 0xffffffffn, u = v => BigInt.asUintN(32, v), turn = (v, k) => u((v << BigInt(k)) | (v >> BigInt(32 - k)));
  const start = u(0xdeadbeefn + 12n + 13n);
  let a = u(start + BigInt(x)), b = u(start + BigInt(y)), c = u(start + BigInt(z));
  c = u((c ^ b) - turn(b, 14)); a = u((a ^ c) - turn(c, 11)); b = u((b ^ a) - turn(a, 25)); c = u((c ^ b) - turn(b, 16));
  a = u((a ^ c) - turn(c, 4)); b = u((b ^ a) - turn(a, 14)); c = u((c ^ b) - turn(b, 24));
  return Number(c & M & 15n);
}

test('the hash of a corner is the MaterialX hash', () => {
  for (let i = 0; i < 3000; i++) {
    const [x, y, z] = [i * 37 % 199 - 99, i * 53 % 211 - 105, i * 71 % 223 - 111];
    assert.equal(cornerHash(x, y, z), reference(x, y, z));
  }
});

test('a texel holds the eight corners of its cell', () => {
  const t = noiseTexels(), m = v => v & 63;
  for (const [x, y, z] of [[0, 0, 0], [5, 9, 13], [-7, 20, -30], [-1, -1, -1], [30, -32, 8]]) {
    const o = 4 * ((m(z) & 7) * 64 + m(x) + 512 * ((m(z) >> 3) * 64 + m(y)));
    for (let k = 0; k < 4; k++) assert.equal(t[o + k], cornerHash(x + (k & 1), y + (k >> 1), z) + 16 * cornerHash(x + (k & 1), y + (k >> 1), z + 1));
  }
});
