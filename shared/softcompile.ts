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

const EXT = 'KHR_parallel_shader_compile', DONE = 0x91b1;

/** One context's queue. waiting: linked since the last answer. fence: behind the last link, or null when a link came after it. */
type Queue = { waiting: Set<WebGLProgram>; fence: WebGLSync | null };

/** Adds the question to every WebGL2 context without it. True when it did something. */
export function softCompile(proto: any = globalThis.WebGL2RenderingContext?.prototype, supported?: boolean): boolean {
  if (!proto) return false;
  // After the first call the answer is yes, so a second call does nothing.
  supported ??= !!document.createElement('canvas').getContext('webgl2')?.getExtension(EXT);
  if (supported) return false;
  const { getExtension, linkProgram, getProgramParameter } = proto, queues = new WeakMap<object, Queue>();
  const queue = (gl: object) => queues.get(gl) ?? queues.set(gl, { waiting: new Set(), fence: null }).get(gl)!;
  proto.getExtension = function(name: string) {
    return name === EXT ? { COMPLETION_STATUS_KHR: DONE } : getExtension.call(this, name);
  };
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
