import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { seaDefaults } from '../../../emmerich/src/view/aqua/sea.js';
import { createWaveSource, flatTile } from '../../../emmerich/src/view/aqua/waves.js';

// A synthetic live tile, 8 texels over 64 m: h and the dx, dz pair come from functions of the texel.
const M = 8, SIZE = 64;
function liveTile(h, dx = null, dz = () => 0) {
  const hData = new Float32Array(M * M), dData = dx ? new Float32Array(2 * M * M) : null;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i;
    hData[k] = h(i, j);
    if (dData) { dData[k * 2] = dx(i, j); dData[k * 2 + 1] = dz(i, j); }
  }
  return { live: 1, size: SIZE, M, T: 10, F: 1, Fh: 1, hData, dData, tex: null };
}
// Plain uniforms: no sets, no crest lift, no softening, so the height is the tile's.
function plainSea() {
  const U = seaDefaults();
  U.uSets.value = 0; U.uSharp.value = 0; U.uSoft.value = 0; U.uElev.value = 1;
  return U;
}
// The texel coordinate of world x on the tile, as the bilinear tap sees it.
const texel = (x) => (x / SIZE) * M - 0.5;

test('heightAt reads the live tile heights without a sideways push', () => {
  const U = plainSea();
  const w = createWaveSource({ uniforms: U });
  w.use([liveTile((i) => 0.25 * i), flatTile(), flatTile()]);
  for (const x of [12, 30, 41.5]) assert.ok(Math.abs(w.heightAt(x, 20) - 0.25 * texel(x)) < 1e-6, `x ${x}`);
});

test('heightAt adds the dx term: the height is the one drawn at the rest point', () => {
  const U = plainSea(), lam = U.uLambda.value;
  const w = createWaveSource({ uniforms: U });
  // A steady push of 2 m along x: the surface over x was drawn from x - 2 lambda.
  w.use([liveTile((i) => 0.25 * i, () => 2), flatTile(), flatTile()]);
  const x = 30;
  assert.ok(Math.abs(w.heightAt(x, 20) - 0.25 * texel(x - 2 * lam)) < 1e-6);
});

test('heightAt solves a varying push by fixed-point steps', () => {
  const U = plainSea(), lam = U.uLambda.value;
  const w = createWaveSource({ uniforms: U, iters: 3 });
  // dx grows with x and dz with z; each axis solves p + lambda dx(p) = x.
  w.use([liveTile((i, j) => 0.25 * i + 0.1 * j, (i) => 0.4 * i, (i, j) => -0.3 * j), flatTile(), flatTile()]);
  const solve = (x, k) => (x + lam * k * 0.5) / (1 + (lam * k * M) / SIZE);
  const x = 30, z = 25, px = solve(x, 0.4), pz = solve(z, -0.3);
  const want = 0.25 * texel(px) + 0.1 * texel(pz);
  assert.ok(Math.abs(w.heightAt(x, z) - want) < 1e-4, `${w.heightAt(x, z)} vs ${want}`);
});

test('heightAt adds the ripple and calms the waves under it', () => {
  const U = plainSea();
  const w = createWaveSource({ uniforms: U, rippleAt: () => [0.5, 1] });
  w.use([liveTile(() => 2), flatTile(), flatTile()]);
  assert.ok(Math.abs(w.heightAt(30, 20) - (2 * 0.15 + 0.5)) < 1e-6);
});

test('heightAt reads half-float bakes too', () => {
  const U = plainSea();
  const data = new Uint16Array(M * M * 4);
  for (let k = 0; k < M * M; k++) { data[k * 4] = THREE.DataUtils.toHalfFloat(1); data[k * 4 + 1] = THREE.DataUtils.toHalfFloat(0.5); }
  const bake = { live: 1, size: SIZE, M, T: 10, F: 1, tex: { image: { data } } };
  const w = createWaveSource({ uniforms: U, mode: 'bake' });
  w.use([bake, flatTile(), flatTile()]);
  assert.ok(Math.abs(w.heightAt(17, -40) - 0.5) < 1e-6);
});

test('use binds the tiles to the sea uniforms', () => {
  const U = seaDefaults();
  const w = createWaveSource({ uniforms: U });
  const a = [liveTile(() => 0), flatTile(), flatTile()];
  a[0].tex = new THREE.Texture();
  w.use(a, null);
  assert.equal(U.uT0.value, a[0].tex);
  assert.equal(U.uTB0.value, a[0].tex);
  assert.equal(U.uSize.value.x, SIZE);
  assert.equal(w.tiles, a);
  assert.equal(w.tilesB, null);
});

test('heightAt reads flat water before the sea uniforms exist', () => {
  const w = createWaveSource();
  assert.equal(w.heightAt(10, 20), 0);
});

test('heightAt is the drawn height: c0 + c1, no c2, as the vertex shader moves it', () => {
  const U = plainSea(), lam = U.uLambda.value;
  U.uSharp.value = 1; U.uRef.value = 2;
  const ref = 1, sharp = 1;
  const ss = (e) => { const k = Math.min(1, Math.max(0, e)); return k * k * (3 - 2 * k); };
  const pinch = (h) => Math.max(1 + sharp * 1.1 * ss((Math.min(1.5, Math.max(-1.5, h / ref)) + 0.2) / 1.2), 0.2);
  const shapeY = (h) => { const hn = Math.min(1.5, Math.max(-1.5, h / ref)); return h + sharp * ref * (hn > 0 ? 0.35 : 0.12) * hn * hn; };
  // c0 slopes in x with a steady push; c2 lifts the whole sea by 1 m.
  const c2 = liveTile(() => 1);
  const w = createWaveSource({ uniforms: U, iters: 3 });
  w.use([liveTile((i) => 0.05 * i, () => 2), flatTile(), c2]);
  const x = 30, h0 = (p) => 0.05 * texel(p);
  let p = x;
  for (let i = 0; i < 3; i++) p = x - 2 * lam * pinch(h0(p));
  const want = shapeY(h0(p));
  assert.ok(Math.abs(w.heightAt(x, 20) - want) < 1e-6, `${w.heightAt(x, 20)} vs ${want}`);
});

test('c1 fades between 1800 and 3000 m from the eye, as in the vertex shader', () => {
  const U = plainSea();
  let eye = { x: 30, y: 100, z: 20 };
  const w = createWaveSource({ uniforms: U, eyeOf: () => eye });
  w.use([liveTile(() => 1), liveTile(() => 2), flatTile()]);
  assert.ok(Math.abs(w.heightAt(30, 20) - 3) < 1e-6);
  eye = { x: 30 + 2400, y: 0, z: 20 };
  assert.ok(Math.abs(w.heightAt(30, 20) - 2) < 1e-6);
  eye = { x: 30 + 3200, y: 0, z: 20 };
  assert.ok(Math.abs(w.heightAt(30, 20) - 1) < 1e-6);
});

test("'auto' readback runs only while heightAt is asked", async () => {
  const U = plainSea();
  const w = createWaveSource({ uniforms: U, renderer: {}, readback: 'auto' });
  await Promise.resolve();
  const casc = { readback: true, update() {} };
  const tiles = [{ ...liveTile(() => 0), liveCasc: casc }, flatTile(), flatTile()];
  w.use(tiles);
  w.update(0);
  assert.equal(casc.readback, false);
  w.heightAt(1, 1);
  w.update(0.1);
  assert.equal(casc.readback, true);
  w.update(0.2);
  assert.equal(casc.readback, false);
});

test('heightAt scales the waves by k, as the host waveK does', () => {
  const U = plainSea();
  const w = createWaveSource({ uniforms: U });
  w.use([liveTile(() => 2), flatTile(), flatTile()]);
  assert.ok(Math.abs(w.heightAt(30, 20, 0.25) - 0.5) < 1e-6);
});

test('update reads back c0 and c1 only, and steps a shared cascade once', async () => {
  const w = createWaveSource({ uniforms: plainSea(), renderer: {}, readback: true });
  await Promise.resolve();
  const calls = [0, 0, 0];
  const casc = (k) => ({ readback: null, update() { calls[k]++; } });
  const C = [0, 1, 2].map(casc);
  const tiles = C.map((c) => ({ ...liveTile(() => 0), liveCasc: c }));
  w.use(tiles, tiles);
  w.update(0);
  assert.deepEqual(C.map((c) => c.readback), [true, true, false]);
  assert.deepEqual(calls, [1, 1, 1]);
});

test('readHz spaces the readbacks; the frames between skip them', async () => {
  const w = createWaveSource({ uniforms: plainSea(), renderer: {}, readback: true, readHz: 10 });
  await Promise.resolve();
  const dues = [];
  const tiles = [{ ...liveTile(() => 0), liveCasc: { readback: null, update(r, t, due) { dues.push(due); } } }, flatTile(), flatTile()];
  w.use(tiles);
  w.update(0);
  w.update(0.01);
  assert.deepEqual(dues, [true, false]);
  // The readback source stays on between due frames.
  assert.equal(tiles[0].liveCasc.readback, true);
});

test('flat tiles share the sea stand-in, and freeing one keeps it', async () => {
  const { flatLayer } = await import('../../../emmerich/src/view/aqua/sea.js');
  const { freeTile } = await import('../../../emmerich/src/view/aqua/waves.js');
  const a = flatTile(), b = flatTile();
  assert.equal(a.tex, flatLayer());
  assert.equal(b.tex, a.tex);
  let freed = 0;
  a.tex.addEventListener('dispose', () => freed++);
  freeTile(a);
  assert.equal(freed, 0);
  // A bake tile frees its own texture.
  const own = { tex: { dispose: () => freed++ } };
  freeTile(own);
  assert.equal(freed, 1);
});

test('the live kernels compile before their first dispatch, and again after the systems switch', async () => {
  const { gpuLayout, PRESETS } = await import('../../../emmerich/src/view/aqua/spectrum.js');
  const compiled = new Set(), early = [];
  const stub = {
    compute(nodes) { for (const n of [nodes].flat()) if (!compiled.has(n)) early.push(n); },
    compileComputeAsync: async (nodes) => { for (const n of nodes) compiled.add(n); },
    getArrayBufferAsync: async (a) => new Float32Array(a.array.length).buffer,
  };
  const W = createWaveSource({ renderer: stub, mode: 'gpu', layout: gpuLayout(64) });
  await W.load('rough');
  assert.equal(early.length, 0);
  W.setSystems({ systems: PRESETS.rough.systems, damp: 0, cut: 0.5, chop: 1.6, foamShare: 0.03, foamLife: 4 });
  await W.compile();
  W.update(1);
  assert.equal(early.length, 0);
  // The systems path adds a spectrum pass per tile; it compiles too.
  assert.ok(W.tiles.every((c) => compiled.has(c.liveCasc.spectrum.kernel)));
});

test('setSystems reaches every live tile and leaves setSeas by name working', async () => {
  const { gpuLayout, PRESETS } = await import('../../../emmerich/src/view/aqua/spectrum.js');
  const stub = { compute() {}, compileComputeAsync: async () => {}, getArrayBufferAsync: async (a) => new Float32Array(a.array.length).buffer };
  const W = createWaveSource({ renderer: stub, mode: 'gpu', layout: gpuLayout(64) });
  const tiles = await W.load('rough');
  W.setSystems({ systems: PRESETS.rough.systems, damp: 0, cut: 0.5, chop: 1.6, foamShare: 0.03, foamLife: 4 });
  assert.ok(tiles.every((c) => c.liveCasc.spectrum?.dirty));
  assert.doesNotThrow(() => W.setSeas('calm'));
});

test('heightAt follows the crest lean: crests shift downwind by lean times height', () => {
  const U = plainSea();
  U.uLean.value = 0.5; U.uLeanDir.value.set(1, 0);
  const w = createWaveSource({ uniforms: U, iters: 4 });
  // h = 0.25 texel(p) = p / 32 - 0.125 m; the rest point solves p + 0.5 h(p) = x.
  w.use([liveTile((i) => 0.25 * i), flatTile(), flatTile()]);
  const x = 30, px = (x + 0.0625) / (1 + 1 / 64);
  assert.ok(Math.abs(w.heightAt(x, 20) - 0.25 * texel(px)) < 1e-4, `${w.heightAt(x, 20)} vs ${0.25 * texel(px)}`);
});
test('a lean of 0 leaves the height as before', () => {
  const U = plainSea();
  const w = createWaveSource({ uniforms: U });
  w.use([liveTile((i) => 0.25 * i), flatTile(), flatTile()]);
  assert.equal(U.uLean.value, 0);
  assert.ok(Math.abs(w.heightAt(30, 20) - 0.25 * texel(30)) < 1e-6);
});
test('switching to the systems path frees the old cascades', async () => {
  const { gpuLayout, PRESETS } = await import('../../../emmerich/src/view/aqua/spectrum.js');
  const stub = { compute() {}, compileComputeAsync: async () => {}, getArrayBufferAsync: async (a) => new Float32Array(a.array.length).buffer };
  const W = createWaveSource({ renderer: stub, mode: 'gpu', layout: gpuLayout(64) });
  const tiles = await W.load('rough');
  const old = tiles.map((c) => c.liveCasc), freed = [];
  old.forEach((L) => { const d = L.dispose; L.dispose = (r) => { freed.push(L); d(r); }; });
  W.setSystems({ systems: PRESETS.rough.systems, damp: 0, cut: 0.5, chop: 1.6, foamShare: 0.03, foamLife: 4 });
  assert.equal(freed.length, 3);
});

test('a push that would fold the surface is held back to the edge of folding', () => {
  const U = plainSea(), lam = U.uLambda.value;
  const w = createWaveSource({ uniforms: U, iters: 80 });
  // dx falls 20 m per texel: lambda times dDx/dx is far below -1, so the raw push folds.
  w.use([liveTile((i) => 0.25 * i, (i) => -20 * i), flatTile(), flatTile()]);
  // dx(p) = -2.5 p + 10; the held push has slope -0.75, so J = 0.25: p - 0.75 p + 3 = x.
  const a = 0.75 / (2.5 * lam), x = 10, p = (x - a * lam * 10) / (1 - a * lam * 2.5);
  assert.ok(Math.abs(w.heightAt(x, 20) - 0.25 * texel(p)) < 1e-3, `${w.heightAt(x, 20)} vs ${0.25 * texel(p)}`);
});

test('foam calibration reads one tile a frame, each after the last readback lands', async () => {
  const { gpuLayout, PRESETS } = await import('../../../emmerich/src/view/aqua/spectrum.js');
  let hold = false;
  const held = [];
  const stub = {
    compute() {}, compileComputeAsync: async () => {},
    getArrayBufferAsync(a, rb = null) {
      const buf = new Float32Array(a.array.length).buffer;
      if (rb) rb.buffer = buf;
      if (!hold) return Promise.resolve(rb ?? buf);
      return new Promise((res) => held.push({ a, land: () => res(rb ?? buf) }));
    },
  };
  const W = createWaveSource({ renderer: stub, mode: 'gpu', layout: gpuLayout(64), readback: false });
  await W.load('rough');
  W.setSystems({ systems: PRESETS.rough.systems, damp: 0, cut: 0.5, chop: 1.6, foamShare: 0.03, foamLife: 4 });
  hold = true;
  const tick = () => new Promise((r) => setImmediate(r));
  W.update(1);
  W.update(1.02);
  assert.equal(held.length, 1);
  for (let k = 1; k < 3; k++) {
    held[k - 1].land();
    await tick();
    W.update(1 + k * 0.04);
    W.update(1.02 + k * 0.04);
    assert.equal(held.length, k + 1);
  }
  assert.deepEqual(held.map((h) => h.a), W.tiles.map((c) => c.liveCasc.P.value));
  held[2].land();
  await tick();
  W.update(1.2);
  assert.equal(held.length, 3);
});
