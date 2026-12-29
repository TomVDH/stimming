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

/** One context's queue. waiting: linked since the last answer. fence: behind the last link, or null when a link came after it. sent: parcels since the last rest. */
type Queue = { waiting: Set<WebGLProgram>; fence: WebGLSync | null; sent: number; rest: Promise<void> | null; limits: Map<number, unknown> | null };
const queues = new WeakMap<object, Queue>();

/** How many parcels a call sends. An image from the page goes in a parcel of its own. */
function parcels(a: any[]): number {
  for (const x of a) {
    if (typeof x === 'string') return x.length / PARCEL;
    if (x && typeof x === 'object' && !(globalThis.WebGLShader && x instanceof WebGLShader)) return x.byteLength === undefined ? 2 : x.byteLength / PARCEL + (x.byteLength > PARCEL ? 1 : 0);
  }
  return 0;
}

/** True when the group is full. Always false for a context with a parallel compile. */
export const full = (gl: object | undefined): boolean => (gl ? queues.get(gl)?.sent ?? 0 : 0) >= GROUP;

/** Waits until the graphics card has done all work so far: when the group is full, or always with all. Null when there is nothing to wait for. */
export function room(gl: any, all = false): Promise<void> | null {
  const q = gl && queues.get(gl);
  if (!q || !(all || full(gl))) return null;
  return q.rest ??= (async () => {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    do await nextDraw(); while (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED);
    gl.deleteSync(fence);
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
  const queue = (gl: object) => queues.get(gl) ?? queues.set(gl, { waiting: new Set(), fence: null, sent: 0, rest: null, limits: null }).get(gl)!;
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
  for (const name of ['shaderSource', 'bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D']) {
    const own = proto[name];
    if (own) proto[name] = function(...a: any[]) {
      queue(this).sent += parcels(a);
      return own.apply(this, a);
    };
  }
  proto.linkProgram = function(p: WebGLProgram) {
    const q = queue(this);
    linkProgram.call(this, p);
    q.waiting.add(p);
    if (q.fence) this.deleteSync(q.fence);
    q.fence = null;
  };
  proto.getProgramParameter = function(p: WebGLProgram, key: number) {
    if (key !== DONE) return getProgramParameter.call(this, p, key);
    const q = queue(this);
    if (!q.waiting.has(p) || this.isContextLost()) return true;
    // One fence for all: a question about a ready shader also waits for those behind it.
    if (!q.fence) { q.fence = this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE, 0); this.flush(); return false; }
    if (this.getSyncParameter(q.fence, this.SYNC_STATUS) !== this.SIGNALED) return false;
    this.deleteSync(q.fence);
    q.fence = null;
    q.waiting.clear();
    return true;
  };
  return true;
}
