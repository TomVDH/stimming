// Soft compile: the question about a shader gets its answer from a fence, and never reaches the driver early.
import test from 'node:test';
import assert from 'node:assert/strict';
import { full, room, softCompile } from '../shared/softcompile.ts';

const DONE = 0x91b1;
function fake() {
  class GL {
    SYNC_GPU_COMMANDS_COMPLETE = 1; SYNC_STATUS = 2; SIGNALED = 3;
    asked = []; fences = []; lost = false;
    getExtension(n) { return n === 'EXT_other' ? 'other' : null; }
    linkProgram() {}
    getParameter(k) { this.limits = (this.limits ?? 0) + 1; return k; }
    shaderSource() {}
    log = []; scissor = true;
    isEnabled() { return this.scissor; }
    enable() { this.scissor = true; }
    disable() { this.scissor = false; }
    colorMask(...on) { this.now = on; }
    createRenderbuffer() { return {}; }
    createFramebuffer() { return 'dot'; }
    bindRenderbuffer() {} renderbufferStorage() {} framebufferRenderbuffer() {}
    DRAW_FRAMEBUFFER_BINDING = 'page';
    bindFramebuffer(_, f) { this.bound = f; }
    clearBufferfv(_, __, c) { (this.shades ??= []).push(c[0]); this.log.push([this.bound, this.scissor, ...(this.now ?? [])]); }
    bufferData() {}
    texImage2D() {}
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

test('a ready shader waits for the ones behind it, and one fence stands at a time', () => {
  const gl = fake(), a = {}, b = {};
  gl.linkProgram(a); gl.getProgramParameter(a, DONE);
  gl.linkProgram(b);
  // A page asks in each frame. Every fence is a parcel, so more questions add none.
  for (let i = 0; i < 100; i++) assert.equal(gl.getProgramParameter(b, DONE), false);
  assert.equal(gl.fences.length, 1);
  gl.fences[0].on = true;
  // three.js asks a ready shader more at once, and Firefox answers that after b.
  assert.equal(gl.getProgramParameter(a, DONE), false);
  assert.equal(gl.getProgramParameter(b, DONE), false);
  assert.equal(gl.fences.length, 2);
  gl.fences[1].on = true;
  assert.equal(gl.getProgramParameter(a, DONE), true);
  assert.equal(gl.getProgramParameter(b, DONE), true);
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

test('the late limits are read once, at the start', () => {
  const gl = fake();
  gl.getExtension('EXT_other');
  const n = gl.limits;
  assert.equal(gl.getParameter(0x8a30), 0x8a30);
  assert.equal(gl.limits, n);
  gl.getParameter(1);
  assert.equal(gl.limits, n + 1);
});

test('a full group waits for its fence, and a small one goes on', async () => {
  globalThis.requestAnimationFrame = f => setTimeout(f);
  const gl = fake();
  gl.shaderSource({}, 'x'.repeat(1e5));
  assert.equal(full(gl), false);
  assert.equal(room(gl), null);
  gl.texImage2D(1, 2, null);
  for (let i = 0; i < 12; i++) gl.bufferData(1, new Uint8Array(3e5));
  assert.equal(full(gl), true);
  let done = false;
  const wait = room(gl).then(() => { done = true; });
  await new Promise(r => setTimeout(r, 40));
  assert.equal(done, false);
  gl.fences.at(-1).on = true;
  await wait;
  assert.equal(full(gl), false);
  assert.equal(room({}, true), null);
  delete globalThis.requestAnimationFrame;
});

test('a small draw goes before each fence, and the page keeps its own state', () => {
  const gl = fake(), a = {};
  gl.colorMask(true, false, true, true);
  gl.linkProgram(a);
  gl.getProgramParameter(a, DONE);
  assert.deepEqual(gl.log, [['dot', false, true, true, true, true]]);
  gl.linkProgram(a);
  gl.getProgramParameter(a, DONE);
  assert.notEqual(gl.shades[0], gl.shades[1]);
  assert.deepEqual([gl.bound, gl.scissor, gl.now], ['page', true, [true, false, true, true]]);
});
