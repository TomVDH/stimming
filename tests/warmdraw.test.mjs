// Warm draw: a shader that three.js throws away while it compiles never holds the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileTogether } from '../shared/warmdraw.ts';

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
