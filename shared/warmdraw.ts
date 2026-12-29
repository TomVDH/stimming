// @ts-nocheck: this reads private parts of WebGPURenderer, checked on 0.186.1 and 0.187.0.
// Warm draw: whole frames that compile every shader they need while the page stays alive, for WebGPURenderer.
//
//   await compileTogether(renderer, () => renderer.compileAsync(scene, camera));   // most shaders, with rests between them
//   await warmDraw(renderer, draw, { scene });           // the rest: shadows, passes, hidden parts
//   const late = lateParts(renderer); scene.add(cat);    // a part that loads later comes in when its shader is ready
//   if (late.busy()) return;                             // in the page's loop: draw nothing while Firefox compiles it
//
// compileAsync() of three.js 0.186 waits for each shader before it starts the next. compileTogether() starts them all, then waits once.
// compileAsync() leaves out shadows, full-screen passes and hidden parts. three.js compiles those in the first draw, one by one, and the page stands still.
// Here such a draw starts all compiles at once and leaves out each part that is not ready.
// A browser that has no parallel compile, such as Zen, still compiles one by one.

import { nextDraw } from './breath.js';
import { full, room, soft } from './softcompile.js';

/** The longest time in milliseconds that a late part holds the picture. */
const HOLD = 10000;

/** K: three.js may drop a pipeline while its shader compiles. Its wait then ends in an error, and the promise never settles. A dropped one counts as done here. */
function sturdy(backend) {
  const own = backend?._completeCompile;
  if (!own || Object.hasOwn(backend, '_completeCompile')) return;
  backend._completeCompile = (part, pipeline) => { if (backend.get(pipeline).programGPU) own.call(backend, part, pipeline); };
  // K: a deleted program answers null to 'are you ready?', and three.js asks for ever. Here null is a yes.
  const { gl } = backend, ask = gl?.getProgramParameter;
  if (ask) gl.getProgramParameter = (program, key) => { const answer = ask.call(gl, program, key); return key === 0x91b1 && answer === null ? true : answer; };
}

/** Runs work, a compileAsync(), and lets its shaders compile side by side. Resolves when all are ready. */
export async function compileTogether(renderer, work: () => Promise<unknown>) {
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
  try { await work(); } finally { delete pipes.getForRender; }
  await Promise.all(all);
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
export async function warmDraw(renderer, draw: () => void, { scene = null, slice = 50, rounds = 200 }: { scene?: any; slice?: number; rounds?: number } = {}) {
  const open = openDraws(renderer);
  if (!open) return;
  const pipes = renderer._pipelines, own = renderer._renderObjectDirect;
  const gl = renderer.backend.gl, queued = room(gl, true), style = renderer.domElement.style, was = style?.visibility;
  let end = 0, left = 0, begun = 0;
  // K: three.js builds a part's shader code in its first draw. Past the slice, a part with no shader waits for a later draw.
  if (own) renderer._renderObjectDirect = function(object, material, from, camera, lights, group, clip, pass) {
    if (!pipes.get(renderer._objects.get(object, material, from, camera, lights, renderer._currentRenderContext, clip, pass)).pipeline) {
      // One new part per draw always starts, so the work ends.
      if (begun && (performance.now() > end || full(gl))) { left++; return; }
      begun++;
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
      end = performance.now() + slice;
      try { draw(); } finally { back?.(); }
      if (left) { await (room(gl, true) ?? nextDraw()); continue; }
      if (!open.late.length) break;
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
