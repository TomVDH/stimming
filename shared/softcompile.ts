// Soft compile: a page keeps moving in Firefox and Zen while WebGL2 shaders compile.
//
//   import { softCompile } from '../shared/softcompile.js';
//   softCompile();            // once, before the first WebGL2 renderer
//   await renderer.compileAsync(scene, camera);   // three.js now waits with no stop in the page
//
// Chrome has KHR_parallel_shader_compile: the page asks if a shader is ready, and gets an answer at once.
// Firefox has not. Its compiler runs in another process, but the first question about a shader stops the page until the queue is empty.
// A fence goes in the same queue, behind the shaders. The page may ask about a fence with no stop.
// So this adds the extension's question to the context, and a fence gives the answer.
// The whole compile takes as long as before. A page that draws before its shaders are ready still stops.
//
// Firefox also stops the page when it has sent about 70 parcels of work with no answer. A parcel is 100 kB, or one upload.
// So the work goes in small groups, and the page waits for each group with a fence:
//   await room(gl);           // waits only when a group is full. It costs nothing in Chrome
//   await room(gl, true);     // waits for all work so far
//   if (full(gl)) ...         // the group is full: start nothing new

import { nextDraw } from './breath.js';

const EXT = 'KHR_parallel_shader_compile', DONE = 0x91b1;
// K: Firefox asks for an answer at 20 parcels and stops the page past 70 (WebGLChild.cpp). The calls that nobody counts here need a margin.
const GROUP = 24, PARCEL = 1e5;
// MAX_UNIFORM_BLOCK_SIZE and MAX_TEXTURE_MAX_ANISOTROPY: three.js asks for them late, and each answer waits for the queue.
const LIMITS = [0x8a30, 0x84ff];

/** One context's queue. waiting: linked, with no answer yet. asked: those in front of the fence. fence: the one fence that stands. sent: parcels since the last rest. dot: a buffer of one pixel. mask: the page's colour mask. */
type Queue = { waiting: Set<WebGLProgram>; asked: Set<WebGLProgram>; fence: WebGLSync | null; sent: number; rest: Promise<void> | null; limits: Map<number, unknown> | null; dot: WebGLFramebuffer | null; mask: boolean[] };
const queues = new WeakMap<object, Queue>();
let shade = 0;

/**
 * A fence behind all work so far.
 * K: on Windows, Firefox answers a fence with no draw before it after 1.2 s (Sigma, 2026-12-29). So one pixel is cleared first, off the screen.
 * K: only questions that Firefox answers from its own notes are safe here. The colour mask is not one of them, so the queue keeps it.
 */
function fenced(gl: any): WebGLSync {
  const q = queues.get(gl)!, was = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), cut = gl.isEnabled(gl.SCISSOR_TEST), mask = q.mask, masked = mask.includes(false);
  if (q.dot) gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, q.dot);
  else {
    const held = gl.getParameter(gl.RENDERBUFFER_BINDING), pixel = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, pixel);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, q.dot = gl.createFramebuffer());
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, pixel);
    gl.bindRenderbuffer(gl.RENDERBUFFER, held);
  }
  if (cut) gl.disable(gl.SCISSOR_TEST);
  if (masked) gl.colorMask(true, true, true, true);
  // K: the same colour twice is skipped, and the 1.2 s come back.
  gl.clearBufferfv(gl.COLOR, 0, [(shade = (shade + 1) % 256) / 255, 0, 0, 1]);
  if (masked) gl.colorMask(...mask);
  if (cut) gl.enable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, was);
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  // K: each flush sends a parcel, however small.
  q.sent++;
  return fence;
}

/** How many parcels a call sends. An image or a large list goes in a parcel of its own, and closes the one before it. */
function parcels(a: any[]): number {
  for (const x of a) {
    if (typeof x === 'string') return x.length / PARCEL;
    if (x && typeof x === 'object' && !(globalThis.WebGLShader && x instanceof WebGLShader)) return x.byteLength > PARCEL || x.byteLength === undefined ? 2 : x.byteLength / PARCEL;
  }
  return 0;
}

/** True when the group is full. Always false for a context with a parallel compile. */
export const full = (gl: object | undefined): boolean => (gl ? queues.get(gl)?.sent ?? 0 : 0) >= GROUP;

/** True for a context with no parallel compile: Firefox and Zen. */
export const soft = (gl: object | undefined): boolean => !!gl && queues.has(gl);

/** Counts work that no call here shows, in parcels: a first draw with a new shader, for one. */
export const spend = (gl: object | undefined, parcels: number): void => { const q = gl && queues.get(gl); if (q) q.sent += parcels; };

/** Waits until the graphics card has done all work so far: when the group is full, or always with all. Null when there is nothing to wait for. */
export function room(gl: any, all = false): Promise<void> | null {
  const q = gl && queues.get(gl);
  if (!q || !(all || full(gl))) return null;
  return q.rest ??= (async () => {
    const fence = fenced(gl), behind = [...q.waiting];
    do await nextDraw(); while (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED);
    gl.deleteSync(fence);
    // This fence answers for the shaders too. Else new links in the next step could hold their answer back again and again.
    for (const p of behind) q.waiting.delete(p);
    // three.js reads its ready shaders in the next frame, while the queue is empty.
    await nextDraw();
    q.sent = 0;
    q.rest = null;
  })();
}

/** Adds the question to every WebGL2 context without it. True when it did something. */
export function softCompile(proto: any = globalThis.WebGL2RenderingContext?.prototype, supported?: boolean): boolean {
  if (!proto) return false;
  // After the first call the answer is yes, so a second call does nothing.
  supported ??= !!document.createElement('canvas').getContext('webgl2')?.getExtension(EXT);
  if (supported) return false;
  const { getExtension, linkProgram, getProgramParameter, getParameter } = proto;
  const queue = (gl: object) => queues.get(gl) ?? queues.set(gl, { waiting: new Set(), asked: new Set(), fence: null, sent: 0, rest: null, limits: null, dot: null, mask: [true, true, true, true] }).get(gl)!;
  proto.getExtension = function(name: string) {
    const q = queue(this);
    if (!q.limits) {
      // The queue is still empty here, so the answers come at once.
      getExtension.call(this, 'EXT_texture_filter_anisotropic');
      q.limits = new Map(LIMITS.map(k => [k, getParameter.call(this, k)]));
    }
    return name === EXT ? { COMPLETION_STATUS_KHR: DONE } : getExtension.call(this, name);
  };
  proto.getParameter = function(key: number) {
    return queues.get(this)?.limits?.get(key) ?? getParameter.call(this, key);
  };
  const { colorMask } = proto;
  proto.colorMask = function(...on: boolean[]) {
    queue(this).mask = on;
    colorMask.apply(this, on);
  };
  for (const name of ['shaderSource', 'bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D']) {
    const own = proto[name];
    if (own) proto[name] = function(...a: any[]) {
      queue(this).sent += parcels(a);
      return own.apply(this, a);
    };
  }
  proto.linkProgram = function(p: WebGLProgram) {
    linkProgram.call(this, p);
    queue(this).waiting.add(p);
  };
  proto.getProgramParameter = function(p: WebGLProgram, key: number) {
    if (key !== DONE) return getProgramParameter.call(this, p, key);
    const q = queue(this);
    if (this.isContextLost()) return true;
    // K: three.js asks a ready shader for its link status at once, and Firefox puts that question behind all work sent so far.
    // So no shader is ready until all are. With newer ones behind it, the page stopped for 5 s (Sigma, 2026-12-30).
    // K: only one fence stands at a time. A new fence per link sends a parcel in each frame, and East Van stopped for 14 s on a fast screen (Sigma, 2026-12-30).
    if (q.fence && this.getSyncParameter(q.fence, this.SYNC_STATUS) === this.SIGNALED) {
      this.deleteSync(q.fence);
      q.fence = null;
      for (const done of q.asked) q.waiting.delete(done);
      q.asked.clear();
    }
    if (!q.waiting.size) return true;
    if (!q.fence) { q.fence = fenced(this); q.asked = new Set(q.waiting); }
    return false;
  };
  return true;
}
