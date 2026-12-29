// Warm draw: a shader that three.js throws away while it compiles never holds the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { softCompile } from '../shared/softcompile.js';
import { compileTogether, lateParts, sendPictures } from '../shared/warmdraw.ts';

const READY = 0x91b1;
test('a deleted program counts as ready', async () => {
  const gl = { getProgramParameter: (p, key) => (p.gone ? null : key === READY ? p.ready : p.linked) }, done = [];
  const backend = Object.assign(Object.create({ _completeCompile: (_, pipeline) => done.push(pipeline.programGPU) }), { gl, get: pipeline => pipeline });
  const pipes = Object.create({ getForRender: (part, list) => list?.push(Promise.resolve()) });
  await compileTogether({ backend, _pipelines: pipes }, async () => { pipes.getForRender({}, []); });
  assert.equal(gl.getProgramParameter({ gone: true }, READY), true);
  assert.equal(gl.getProgramParameter({ gone: true }, 1), null);
  assert.equal(gl.getProgramParameter({ ready: false }, READY), false);
  backend._completeCompile({}, {});
  backend._completeCompile({}, { programGPU: 'a' });
  assert.deepEqual(done, ['a']);
});

test('a late part holds the picture only while its shader compiles, and only in Firefox', async () => {
  const frames = [], raf = globalThis.requestAnimationFrame, turn = async () => { frames.splice(0).forEach(f => f()); await new Promise(r => setImmediate(r)); };
  globalThis.requestAnimationFrame = f => frames.push(f);
  try {
    for (const soft of [true, false]) {
      class GL { getExtension() { return null; } linkProgram() {} getProgramParameter() {} getParameter() { return 1; } colorMask() {} }
      if (soft) softCompile(GL.prototype, false);
      const gl = new GL();
      gl.getExtension('');
      let ready;
      const pipes = Object.create({ getForRender: (part, list) => list?.push(new Promise(r => { ready = r; })), updateForRender() {} });
      const late = lateParts({ backend: { gl }, _pipelines: pipes });
      assert.equal(late.busy(), false);
      pipes.updateForRender({});
      assert.equal(late.busy(), soft);
      await turn();
      assert.equal(late.busy(), soft);
      ready();
      await new Promise(r => setImmediate(r));
      assert.equal(late.busy(), false);
      frames.length = 0;
    }
  } finally { globalThis.requestAnimationFrame = raf; }
});

test('the compile looks for its context at the depth of the real draw', async () => {
  const asked = [], contexts = Object.create({ get: (target, mrt, depth = 0) => { asked.push(depth); } }), renderer = { _renderContexts: contexts };
  const work = async () => { contexts.get(null, null); contexts.get(null, null, 5); };
  await compileTogether(renderer, work, { depth: 1 });
  await compileTogether(renderer, work);
  assert.deepEqual(asked, [1, 5, 0, 5]);
  await assert.rejects(compileTogether(renderer, async () => { throw new Error('no'); }, { depth: 1 }));
  assert.equal(Object.hasOwn(contexts, 'get'), false);
});

test('each picture goes up once, and only in Firefox', async () => {
  const picture = (more = {}) => ({ isTexture: true, version: 1, image: {}, ...more }), a = picture(), b = picture(), late = picture({ version: 0 });
  const leaf = { isNode: true, isTextureNode: true, value: b, getChildren: () => [] }, top = { isNode: true, getChildren: () => [leaf, leaf] };
  const parts = [{ material: { map: a, colorNode: top } }, { material: [{ map: a, bumpMap: late }, { map: picture({ isRenderTargetTexture: true }) }] }, {}];
  const scene = { traverse: f => parts.forEach(f) }, sent = [];
  class GL { getExtension() { return null; } linkProgram() {} getProgramParameter() {} getParameter() { return 1; } colorMask() {} isContextLost() { return true; } isEnabled() { return false; }
    createRenderbuffer() {} createFramebuffer() { return {}; } bindRenderbuffer() {} renderbufferStorage() {} bindFramebuffer() {} framebufferRenderbuffer() {} clearBufferfv() {} fenceSync() {} deleteSync() {} flush() {} }
  assert.equal(await sendPictures({ backend: { gl: new GL() }, initTexture: t => sent.push(t) }, scene), 0);
  softCompile(GL.prototype, false);
  const gl = new GL(), raf = globalThis.requestAnimationFrame;
  gl.getExtension('');
  globalThis.requestAnimationFrame = f => setTimeout(f);
  try { assert.equal(await sendPictures({ backend: { gl }, initTexture: t => sent.push(t) }, scene), 2); } finally { globalThis.requestAnimationFrame = raf; }
  assert.deepEqual(new Set(sent), new Set([a, b]));
});
