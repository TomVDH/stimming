// Ray-traced GI: when it works, when it rests, and what each change costs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROBEGI_FX } from '../shared/probegi-fx.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';
import { makeRayGI } from '../shared/raygi.js';

// A device that only counts: each pass logs its pipeline's label.
globalThis.GPUShaderStage = { COMPUTE: 4, FRAGMENT: 2 };
globalThis.GPUBufferUsage = { UNIFORM: 64, COPY_DST: 8, COPY_SRC: 4, STORAGE: 128 };
globalThis.GPUTextureUsage = { TEXTURE_BINDING: 4, STORAGE_BINDING: 8, COPY_SRC: 1, COPY_DST: 2 };
const device = () => ({
  queue: { writeBuffer() {} },
  createBindGroupLayout: () => ({}), createPipelineLayout: () => ({}), createShaderModule: () => ({}), createBindGroup: () => ({}),
  createComputePipelineAsync: async d => ({ label: d.label }),
  createBuffer: d => ({ size: d.size, destroy() {} }),
  createTexture: d => ({ size: d.size, createView: () => ({}), destroy() {} }),
});
const encoder = log => ({
  clearBuffer: () => log.push('clear'), copyTextureToTexture() {}, copyBufferToBuffer() {},
  beginComputePass: () => ({ setPipeline: p => log.push(p.label.replace('Ray GI ', '')), setBindGroup() {}, dispatchWorkgroups() {}, end() {} }),
});
const cam = (x = 0) => ({ eye: [x, 1.7, 3], right: [1, 0, 0], up: [0, 0.6, 0], fwd: [0, 0, -1] });
const start = async values => {
  const gi = await makeRayGI(device(), { scene: '', values: { samples: 16, rays: 2, soft: 0, ...values } });
  gi.size(200, 100);
  const run = c => { const log = []; const more = gi.frame(encoder(log), c); return { log, more }; };
  return { gi, run };
};

test('it stops at the sample limit and then draws no pass', async () => {
  const { gi, run } = await start();
  let n = 1;
  while (run(cam()).more) n++;
  assert.equal(n, 8);
  assert.equal(gi.samples, 16);
  assert.deepEqual(run(cam()), { log: [], more: false });
});

test('a still camera traces its surfaces once', async () => {
  const { run } = await start();
  assert.deepEqual(run(cam()).log, ['clear', 'surface', 'trace']);
  assert.deepEqual(run(cam()).log, ['trace']);
});

test('a camera move keeps the light; a light change clears it', async () => {
  const { gi, run } = await start();
  run(cam());
  assert.deepEqual(run(cam(0.1)).log, ['surface', 'move', 'trace']);
  gi.reset();
  assert.deepEqual(run(cam(0.1)).log, ['clear', 'trace']);
  gi.values.bounces = 3;
  assert.ok(run(cam(0.1)).log.includes('clear'), 'another bounce is another light');
});

test('no light at zero intensity, and a move meanwhile is not lost', async () => {
  const { gi, run } = await start();
  run(cam());
  gi.values.gain = 0;
  assert.deepEqual(run(cam(1)).log, []);
  gi.values.gain = 1;
  assert.deepEqual(run(cam(1)).log, ['surface', 'move', 'trace']);
});

test('only a scene with mirrors gets the mirror code, and must bring its functions', async () => {
  const code = async more => {
    const d = device(), all = [];
    d.createShaderModule = m => { all.push(m.code); return {}; };
    await makeRayGI(d, { scene: '', ...more });
    return all.join('\n');
  };
  const plain = await code({}), glass = await code({ mirrors: { count: 3, keep: 0.82 } });
  assert.ok(!plain.includes('giPass') && plain.includes('fn giFold('), 'the module folds nothing itself');
  assert.ok(glass.includes('rgKeep *= 0.82') && glass.includes('var left = 3') && !glass.includes('fn giFold('));
  // The view's own surfaces stay exact.
  const slack = await code({ near: 0.003 });
  assert.ok(slack.includes('rgMarch(o, d, 0.003)') && slack.includes('rgMarch(rg.eye.xyz, d, 0.0005)'));
});

test('a map of surfaces needs no camera, and a reset places its surfaces again', async () => {
  const gi = await makeRayGI(device(), { scene: '', place: true, values: { samples: 16, rays: 2, soft: 0 } });
  gi.size(200, 100);
  const run = () => { const log = []; gi.frame(encoder(log)); return log; };
  assert.deepEqual(run(), ['clear', 'surface', 'trace']);
  assert.deepEqual(run(), ['trace']);
  gi.reset(8);
  assert.deepEqual(run(), ['trace'], 'a light that moves leaves the surfaces');
  gi.reset();
  assert.deepEqual(run(), ['clear', 'surface', 'trace']);
});

test('only a host that asks gets the map and the dimming code', async () => {
  const code = async more => {
    const d = device(), all = [];
    d.createShaderModule = m => { all.push(m.code); return {}; };
    await makeRayGI(d, { scene: '', ...more });
    return all.join('\n');
  };
  const plain = await code({}), map = await code({ place: true }), water = await code({ fade: true });
  assert.ok(!/giPlace|giFade/.test(plain));
  assert.equal(map.match(/giPlace\(/g).length, 2);
  assert.ok(!map.includes('rgMarch(rg.eye.xyz'), 'no ray leaves the camera');
  assert.ok(water.includes('through *= giFade(t);'));
});

test('a new size makes new pictures; the same size does not', async () => {
  const { gi } = await start();
  assert.equal(gi.size(200, 100), false);
  gi.values.res = 1;
  assert.equal(gi.size(200, 100), true);
});

test('the two bounced-light effects share their light knobs', () => {
  for (const k of ['gain', 'bleed', 'bounces']) {
    const row = fx => fx.rows.find(r => r[0] === k).slice(0, 6);
    assert.deepEqual(row(RAYGI_FX), row(PROBEGI_FX));
  }
});

test('a soft reset keeps some old light and gathers again', async () => {
  const { gi, run } = await start();
  while (run(cam()).more);
  gi.reset(8);
  assert.deepEqual(run(cam()).log, ['trace']);
  assert.equal(gi.samples, 10);
  let n = 1;
  while (run(cam()).more) n++;
  assert.equal(n, 3);
});
