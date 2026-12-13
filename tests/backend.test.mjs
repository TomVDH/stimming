// Checks shared/backend.ts: the backend rule and the start deadline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transform } from 'esbuild';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../shared/backend.ts', import.meta.url), 'utf8');
const { code } = await transform(src, { loader: 'ts', format: 'esm' });
const { forceGL, visibleDeadline, hasWebGPU, canWebGPU } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

const FF = 'Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0';
const CR = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/142.0 Safari/537.36';

test('forceGL: Firefox takes WebGL2, ?gpu and ?gl win', () => {
  assert.equal(forceGL('', CR), false);
  assert.equal(forceGL('', FF), true);
  assert.equal(forceGL('?gl', CR), true);
  assert.equal(forceGL('?gpu', FF), false);
  assert.equal(forceGL('?gl&gpu', CR), false);
});

test('visibleDeadline: only drawn frames count, gaps cap at 100 ms', async () => {
  const frames = [];
  const next = cb => frames.push(cb);
  const dl = visibleDeadline(250, next);
  let failed = false;
  dl.promise.catch(() => { failed = true; });
  // One long gap counts as 100 ms only.
  let t = 0;
  for (const dt of [0, 5000, 100, 40]) { t += dt; frames.shift()(t); }
  await Promise.resolve();
  assert.equal(failed, false);
  frames.shift()(t + 20);
  await Promise.resolve();
  assert.equal(failed, true);
});

test('visibleDeadline: stop ends the watch', async () => {
  const frames = [];
  const dl = visibleDeadline(10, cb => frames.push(cb));
  let failed = false;
  dl.promise.catch(() => { failed = true; });
  dl.stop();
  frames.shift()(0);
  await Promise.resolve();
  assert.equal(failed, false);
  assert.equal(frames.length, 0);
});

test('hasWebGPU: no GPU, a throw and a null adapter are false', async () => {
  assert.equal(await hasWebGPU(undefined), false);
  assert.equal(await hasWebGPU({ requestAdapter: async () => { throw new Error('x'); } }), false);
  assert.equal(await hasWebGPU({ requestAdapter: async () => null }), false);
  assert.equal(await hasWebGPU({ requestAdapter: async () => ({}) }), true);
});

test('canWebGPU: an adapter is not enough; the spare canvas must take a context', async () => {
  const gpu = { requestAdapter: async () => ({}) };
  assert.equal(await canWebGPU(gpu, () => ({ getContext: () => null })), false);
  assert.equal(await canWebGPU(gpu, () => ({ getContext: () => { throw new Error('x'); } })), false);
  assert.equal(await canWebGPU(gpu, () => ({ getContext: () => ({}) })), true);
  assert.equal(await canWebGPU(undefined, () => ({ getContext: () => ({}) })), false);
});
