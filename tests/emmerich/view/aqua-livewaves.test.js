import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveCascade, kth } from '../../../emmerich/src/view/aqua/livewaves.js';

// A tiny cascade; the stub renderer runs no compute.
const M = 4, N = M * M;
const md = { M, size: 10, T: 5, chop: 1, foamLife: 2, spec: new Float32Array(N * 4), kw: new Float32Array(N * 4) };
const stub = { compute() {} };

test('with readback off, hmax eases to the calibrated seas instead of stepping', () => {
  const L = liveCascade(md);
  L.setSeas({ ...md, hmax: 2 }, { ...md, hmax: 2 });
  L.readback = false;
  L.update(stub, 0);
  // The first frame takes the calibrated value; nothing came before.
  assert.equal(L.hmax, 2);
  // A readback EMA had settled at 1; a toggle off eases from there.
  L.hmax = 1;
  L.update(stub, 0.1);
  assert.ok(L.hmax > 1 && L.hmax < 1.1, `${L.hmax}`);
  for (let i = 0; i < 400; i++) L.update(stub, 0.1 + i / 60);
  assert.ok(Math.abs(L.hmax - 2) < 1e-3);
});

test('a frame that is not due starts no readback', () => {
  const L = liveCascade(md);
  let reads = 0;
  const r = { compute() {}, getArrayBufferAsync: () => { reads++; return new Promise(() => {}); } };
  L.readback = true;
  L.update(r, 0, false);
  assert.equal(reads, 0);
  L.update(r, 0.1, true);
  assert.equal(reads, 2);
  // One readback runs at a time.
  L.update(r, 0.2, true);
  assert.equal(reads, 2);
});

test('with a GPU spectrum, update runs its pass only when dirty', () => {
  const runs = [], r = { compute: (k) => runs.push(k) };
  const L = liveCascade(md, { seeds: new Float32Array(N * 4) });
  L.readback = false;
  L.spectrum.dirty = true;
  L.update(r, 0); L.update(r, 0.1);
  assert.equal(runs.filter((k) => k === L.spectrum.kernel).length, 1);
});
test('setSeas without spec keeps the spectrum buffer', () => {
  const L = liveCascade(md, { seeds: new Float32Array(N * 4) });
  L.setSeas({ chop: 1, foamLife: 2 }, { chop: 1.5, foamLife: 3 });
  assert.ok(L.kernels.length > 0);
  assert.equal(L.spectrum.dirty, true);
});

test('kth finds the value a full sort puts at k, duplicates included', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const n of [1, 2, 3, 10, 257, 4096]) {
    for (const dup of [false, true]) {
      const a = new Float32Array(n).map(() => (dup ? Math.floor(rnd() * 5) : rnd() * 4 - 2));
      const sorted = a.slice().sort();
      for (const k of [0, n >> 1, Math.floor(n * 0.03), n - 1]) assert.equal(kth(a.slice(), k), sorted[k], `n ${n} k ${k}`);
    }
  }
  assert.equal(kth(new Float32Array(4), 4), undefined);
});

// P holds 3 N vec2: (h, dx), (dz, dxx), (dzz, dxz); with chop 1 and dzz = dxz = 0, J = 1 + dxx.
function fieldRenderer(dxx) {
  const reads = [];
  return {
    reads,
    compute() {},
    async getArrayBufferAsync(attr, rb = null) {
      const a = new Float32Array(attr.array.length);
      dxx.forEach((v, i) => { a[(N + i) * 2 + 1] = v; });
      reads.push(rb);
      if (!rb) return a.buffer;
      rb.buffer = a.buffer;
      rb.addEventListener('release', () => { rb.buffer = null; });
      return rb;
    },
  };
}

test('calibrateNow reads the last update through one reused buffer and runs no compute', async () => {
  const dxx = Array.from({ length: N }, (_, i) => (i * 7) % N / N);
  const r = fieldRenderer(dxx), runs = [];
  r.compute = (k) => runs.push(k);
  const L = liveCascade(md);
  const a = await L.calibrateNow(r, 1, 0.25), b = await L.calibrateNow(r, 1, 0.25);
  assert.equal(runs.length, 0);
  assert.equal(a.thr, dxx.map((v) => 1 + v).sort((x, y) => x - y)[Math.floor(N * 0.25)]);
  assert.deepEqual(b, a);
  assert.ok(r.reads[0] && r.reads[0] === r.reads[1]);
  assert.equal(r.reads[0].buffer, null);
});

test('a calibration while one is in flight takes a one-off buffer', async () => {
  const r = fieldRenderer(new Array(N).fill(0));
  const L = liveCascade(md);
  const m = { ...md, foamShare: 0.5 };
  await Promise.all([L.calibrateNow(r, 1, 0.5), L.calibrate(r, m)]);
  assert.ok(r.reads[0]);
  assert.equal(r.reads[1], null);
  assert.equal(m.thr, 1);
});
