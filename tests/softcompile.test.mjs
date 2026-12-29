// Soft compile: the question about a shader gets its answer from a fence, and never reaches the driver early.
import test from 'node:test';
import assert from 'node:assert/strict';
import { softCompile } from '../shared/softcompile.ts';

const DONE = 0x91b1;
function fake() {
  class GL {
    SYNC_GPU_COMMANDS_COMPLETE = 1; SYNC_STATUS = 2; SIGNALED = 3;
    asked = []; fences = []; lost = false;
    getExtension(n) { return n === 'EXT_other' ? 'other' : null; }
    linkProgram() {}
    getProgramParameter(p, k) { this.asked.push(k); return 'driver'; }
    isContextLost() { return this.lost; }
    fenceSync() { const f = { on: false, gone: false }; this.fences.push(f); return f; }
    deleteSync(f) { f.gone = true; }
    getSyncParameter(f) { return f.on ? 3 : 0; }
    flush() {}
  }
  assert.equal(softCompile(GL.prototype, false), true);
  return new GL();
}

test('a shader is ready when the fence behind it is', () => {
  const gl = fake(), a = {}, b = {};
  assert.equal(gl.getExtension('KHR_parallel_shader_compile').COMPLETION_STATUS_KHR, DONE);
  assert.equal(gl.getExtension('EXT_other'), 'other');
  gl.linkProgram(a); gl.linkProgram(b);
  assert.equal(gl.getProgramParameter(a, DONE), false);
  assert.equal(gl.getProgramParameter(b, DONE), false);
  assert.equal(gl.fences.length, 1);
  gl.fences[0].on = true;
  assert.equal(gl.getProgramParameter(b, DONE), true);
  assert.equal(gl.getProgramParameter(a, DONE), true);
  assert.deepEqual(gl.asked, []);
  assert.equal(gl.getProgramParameter(a, 5), 'driver');
});

test('a link after the fence asks for a new fence', () => {
  const gl = fake(), a = {}, b = {};
  gl.linkProgram(a); gl.getProgramParameter(a, DONE);
  gl.linkProgram(b);
  gl.fences[0].on = true;
  assert.equal(gl.fences[0].gone, true);
  assert.equal(gl.getProgramParameter(a, DONE), false);
  gl.fences[1].on = true;
  assert.equal(gl.getProgramParameter(a, DONE), true);
});

test('a lost context never holds a page', () => {
  const gl = fake(), a = {};
  gl.linkProgram(a); gl.lost = true;
  assert.equal(gl.getProgramParameter(a, DONE), true);
});

test('a browser that has the extension keeps its own', () => {
  const own = () => {}, proto = { getExtension: own };
  assert.equal(softCompile(proto, true), false);
  assert.equal(proto.getExtension, own);
});
