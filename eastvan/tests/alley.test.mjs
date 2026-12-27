// Tests for the packed alley: the file's head, its budget and its paints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { paintTable } from '../alley-paints.js';

const url = new URL('../data/alley.bin.gz', import.meta.url), raw = gunzipSync(readFileSync(url));
const text = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + text)), body = raw.subarray(4 + text);
const bytes = ([at, n]) => body.subarray(at, at + n);

test('the file stays under 2.5 MB and its streams stand on 4 byte lines', () => {
  assert.ok(statSync(url).size < 2.5e6);
  assert.equal((4 + text) % 4, 0);
  for (const s of head.smooth) for (const [at] of [s.pos, s.index]) assert.equal(at % 4, 0);
});

test('each face has its corners, and each paint exists', () => {
  for (const p of [...head.still, ...head.plants]) {
    const len = bytes(p.len), mat = bytes(p.mat);
    assert.equal(len.length, mat.length);
    assert.equal(len.reduce((a, k) => a + k, 0), p.pos.n);
    assert.ok(len.every(k => k === 3 || k === 4));
    assert.ok(mat.every(m => m < head.materials.length));
    if (p.uv) assert.equal(p.uv.n, p.pos.n);
  }
});

test('the still scene and the plants stay in the triangle budget', () => {
  const tris = p => bytes(p.len).reduce((a, k) => a + k - 2, 0);
  const all = head.still.reduce((s, p) => s + tris(p), 0) + head.plants.reduce((s, p) => s + tris(p) * p.spots.n, 0) + head.smooth.reduce((s, p) => s + p.index[1] / 3, 0);
  assert.ok(all > 300e3 && all < 380e3, String(all));
});

test('the table holds the numbers of build.py', () => {
  const t = paintTable(head.materials), i = head.materials.findIndex(m => m.name === 'White trim');
  assert.ok(i >= 0);
  assert.deepEqual([...t.data.subarray(i * 4, i * 4 + 4)].map(x => +x.toFixed(3)), [0.68, 0.66, 0.61, 0.6]);
  assert.ok(t.data.every(Number.isFinite));
});

test('the pickup has a place: a foot, and two square unit ways', () => {
  const { at, ahead, up } = head.places.pickup, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  assert.equal(at.length, 3);
  assert.ok(Math.abs(dot(ahead, ahead) - 1) < 1e-3 && Math.abs(dot(up, up) - 1) < 1e-3 && Math.abs(dot(ahead, up)) < 1e-3);
  assert.ok(up[1] > 0.95, 'it stands on its wheels');
});
