// Warm draw: a shader that three.js throws away while it compiles never holds the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { softCompile } from '../shared/softcompile.js';
import { compileTogether, lateParts } from '../shared/warmdraw.ts';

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
