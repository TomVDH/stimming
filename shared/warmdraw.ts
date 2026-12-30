// @ts-nocheck: this reads private parts of WebGPURenderer, checked on 0.186.1 and 0.187.0.
// Warm draw: whole frames that compile every shader they need while the page stays alive, for WebGPURenderer.
//
//   await sendPictures(renderer, scene);                 // Firefox and Zen: the pictures go before the shaders
//   await compileTogether(renderer, () => renderer.compileAsync(scene, camera));   // most shaders, with rests between them
//   await warmDraw(renderer, draw, { scene });           // the rest: shadows, passes, hidden parts
//   const late = lateParts(renderer); scene.add(cat);    // a part that loads later comes in when its shader is ready
//   if (late.busy()) return;                             // in the page's loop: draw nothing while Firefox compiles it
//
// compileAsync() of three.js 0.186 waits for each shader before it starts the next. compileTogether() starts them all, then waits once.
// compileAsync() leaves out shadows, full-screen passes and hidden parts. three.js compiles those in the first draw, one by one, and the page stands still.
// Here such a draw starts all compiles at once and leaves out each part that is not ready.
// A browser that has no parallel compile, such as Zen, still compiles one by one.

import { breath, nextDraw } from './breath.js';
import { full, room, soft, spend } from './softcompile.js';

/** The longest time in milliseconds that a late part holds the picture. */
const HOLD = 10000;
/** What a part's first draw counts for, in parcels: about 50 parts go in a group. */
const FIRST = .5;

/** K: three.js may drop a pipeline while its shader compiles. Its wait then ends in an error, and the promise never settles. A dropped one counts as done here. */
function sturdy(backend) {
  const own = backend?._completeCompile;
  if (!own || Object.hasOwn(backend, '_completeCompile')) return;
  backend._completeCompile = (part, pipeline) => { if (backend.get(pipeline).programGPU) own.call(backend, part, pipeline); };
  // K: a deleted program answers null to 'are you ready?', and three.js asks for ever. Here null is a yes.
  const { gl } = backend, ask = gl?.getProgramParameter;
  if (ask) gl.getProgramParameter = (program, key) => { const answer = ask.call(gl, program, key); return key === 0x91b1 && answer === null ? true : answer; };
}

/**
 * Runs work, a compileAsync(), and lets its shaders compile side by side. Resolves when all are ready.
 * depth: how deep the real draw stands. A scene drawn by a pass inside a full-screen draw stands at 1.
 * K: three.js keeps shader code per depth, and compileAsync() takes 0. With the wrong depth it writes all code a second time in the first draw.
 */
export async function compileTogether(renderer, work: () => Promise<unknown>, { depth = 0 }: { depth?: number } = {}) {
  const contexts = renderer._renderContexts, get = contexts?.get;
  if (depth && get && !Object.hasOwn(contexts, 'get')) {
    contexts.get = (target, mrt, at = depth) => get.call(contexts, target, mrt, at);
    try { await together(renderer, work); } finally { delete contexts.get; }
  } else await together(renderer, work);
}

async function together(renderer, work: () => Promise<unknown>) {
  const pipes = renderer._pipelines, own = pipes?.getForRender;
  if (!own || Object.hasOwn(pipes, 'getForRender')) { await work(); return; }
  sturdy(renderer.backend);
  const all = [];
  // A call with a list is a compile. Its list stays empty, so three.js goes on to the next part.
  // K: Firefox stops the page when too much work waits. There a full group goes in the list, and three.js waits for it.
  pipes.getForRender = (part, list = null) => {
    const done = own.call(pipes, part, list && all), wait = list && room(renderer.backend.gl);
    if (wait) list.push(wait);
    return done;
  };
  // K: 0.187 does not wait for that list before the next part. There the wait stands before a part sends its shape and pictures.
  const nodes = renderer._nodes, code = nodes?.getForRenderAsync, gl = renderer.backend.gl;
  if (soft(gl) && code && renderer._finishPreCompile) nodes.getForRenderAsync = async function(part, pause) {
    const built = await code.call(nodes, part, pause), wait = room(gl);
    if (wait) {
      // The renderer holds this part's settings, and a draw in the wait must not see them.
      const state = renderer._precompilationState;
      renderer._finishPreCompile();
      await wait;
      renderer._beginPreCompile(state);
    }
    return built;
  };
  try { await work(); } finally { delete pipes.getForRender; if (nodes && Object.hasOwn(nodes, 'getForRenderAsync')) delete nodes.getForRenderAsync; }
  await Promise.all(all);
}

/**
 * Sends the pictures of every material in the scene to the graphics card, in groups. For Firefox and Zen only; elsewhere it does nothing.
 * K: a picture that goes up while a shader compiles stops the page there. So call it before the first compile. Returns how many went.
 */
export async function sendPictures(renderer, scene): Promise<number> {
  const gl = renderer.backend.gl;
  if (!soft(gl)) return 0;
  const seen = new Set(), pictures = new Set();
  const take = t => { if (t?.isTexture && t.version > 0 && t.image && !t.isRenderTargetTexture && !t.isDepthTexture && !t.isVideoTexture && !t.isStorageTexture) pictures.add(t); };
  // A node can stand in many places, so each one is read once.
  const read = top => {
    const todo = [top];
    for (let n; (n = todo.pop());) {
      if (seen.has(n)) continue;
      seen.add(n);
      if (n.isTextureNode) take(n.value);
      for (const child of n.getChildren?.() ?? []) todo.push(child);
    }
  };
  scene.traverse(o => {
    for (const m of [o.material].flat()) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      for (const v of Object.values(m)) { if (v?.isNode) read(v); else take(v); }
    }
  });
  for (const t of pictures) { renderer.initTexture(t); await room(gl); await breath(); }
  await room(gl, true);
  return pictures.size;
}

/** From now on a draw starts its missing shaders and does not wait for them. late takes the promises. stop() ends it. */
function openDraws(renderer) {
  const pipes = renderer._pipelines, late = [];
  if (!pipes?.getForRender || !pipes.updateForRender) return null;
  if (Object.hasOwn(pipes, 'updateForRender')) return null;
  sturdy(renderer.backend);
  pipes.updateForRender = part => { pipes.getForRender(part, late); };
  return { late, stop: () => { delete pipes.updateForRender; } };
}

/** Shows each hidden part and turns off the culling. Lights under a hidden part stay out: another light count is another shader. Returns the way back. */
function showAll(scene) {
  const back = [];
  const set = (o, key, value) => { const was = o[key]; if (was !== value) { o[key] = value; back.push(() => { o[key] = was; }); } };
  const walk = (o, hidden) => {
    if (o.isLight) { if (hidden) set(o, 'visible', false); return; }
    const off = hidden || !o.visible;
    set(o, 'visible', true);
    if (o.isMesh) set(o, 'frustumCulled', false);
    for (const child of o.children) walk(child, off);
  };
  for (const o of scene.children) walk(o, false);
  return () => { for (const f of back.reverse()) f(); };
}

/**
 * Draws until all shaders of the frame are ready. draw is the page's own draw; it must ask for new shadows where they update on demand.
 * scene: its hidden parts compile too. slice: the milliseconds of new shader code per draw, so the page keeps moving.
 */
export async function warmDraw(renderer, draw: () => void, { scene = null, slice = 50, rounds = 400 }: { scene?: any; slice?: number; rounds?: number } = {}) {
  const open = openDraws(renderer);
  if (!open) return;
  const pipes = renderer._pipelines, own = renderer._renderObjectDirect;
  const gl = renderer.backend.gl, queued = room(gl, true), style = renderer.domElement.style, was = style?.visibility, drawn = new WeakSet();
  let end = 0, left = 0, begun = 0, last = !queued;
  // K: three.js builds a part's shader code in its first draw. Past the slice, a part with no shader waits for a later draw.
  if (own) renderer._renderObjectDirect = function(object, material, from, camera, lights, group, clip, pass) {
    const part = renderer._objects.get(object, material, from, camera, lights, renderer._currentRenderContext, clip, pass);
    if (!pipes.get(part).pipeline) {
      // One new part per draw always starts, so the work ends.
      if (begun && (performance.now() > end || full(gl))) { left++; return; }
      // The slice counts new code only, not the draw around it.
      if (!begun++) end = performance.now() + slice;
    } else if (queued && !last && !object.isQuadMesh && renderer.backend.get(pipes.get(part).pipeline).pipeline) {
      // K: Firefox counts every parcel of work. A part that was drawn once stays out until the last draw.
      // K: the draw of a full-screen pass draws the scene for it, so passes stay in.
      if (drawn.has(part)) return;
      // K: the driver works at a part's first draw too, and too many at once stop the page.
      if (begun && (performance.now() > end || full(gl))) { left++; return; }
      if (!begun++) end = performance.now() + slice;
      drawn.add(part);
      spend(gl, FIRST);
    }
    own.call(renderer, object, material, from, camera, lights, group, clip, pass);
  };
  // K: Firefox stops the page to show a canvas while its work waits. A hidden canvas shows nothing.
  if (queued && style) style.visibility = 'hidden';
  try {
    await queued;
    for (let i = 0; i < rounds; i++) {
      const back = scene && showAll(scene);
      left = begun = 0;
      try { draw(); } finally { back?.(); }
      // The next shader's code is built while the card compiles the last ones. The page waits only for a full group.
      if (left) { await (room(gl) ?? nextDraw()); continue; }
      if (!open.late.length) {
        if (last) break;
        // The last draw holds all parts, so shadows and other kept pictures are whole.
        await room(gl, true);
        last = true;
        continue;
      }
      await Promise.all(open.late.splice(0));
    }
    await room(gl, true);
  } finally {
    delete renderer._renderObjectDirect;
    if (queued && style) style.visibility = was;
    open.stop();
  }
}

/** For parts that join a running page. Call it before they join. The page's own frames go on, and each part shows when its shader is ready. */
export function lateParts(renderer, ms = 2000) {
  const open = openDraws(renderer), slow = soft(renderer.backend.gl);
  if (!open) return { busy: () => false };
  let last = performance.now(), since = 0;
  const look = () => {
    const wait = open.late.splice(0), now = performance.now();
    // A film look draws less often than the screen, so the end is a time and not a count.
    if (wait.length) last = since = now;
    else if (now - last > ms) { open.stop(); return; }
    Promise.all(wait).then(() => { since = 0; requestAnimationFrame(look); });
  };
  requestAnimationFrame(look);
  // K: Firefox stops the page when frames pile up behind a compile. A shader that never answers holds the picture for HOLD at most.
  return { busy: () => slow && (open.late.length > 0 || (since > 0 && performance.now() - since < HOLD)) };
}
