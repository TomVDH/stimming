// @ts-nocheck: this reads private parts of WebGPURenderer, checked on 0.186.1 and 0.187.0.
// Warm draw: whole frames that compile every shader they need while the page stays alive, for WebGPURenderer.
//
//   await compileTogether(renderer, () => renderer.compileAsync(scene, camera));   // most shaders, with rests between them
//   await warmDraw(renderer, draw, { scene });           // the rest: shadows, passes, hidden parts
//   const done = lateParts(renderer); scene.add(cat);    // a part that loads later comes in when its shader is ready
//
// compileAsync() of three.js 0.186 waits for each shader before it starts the next. compileTogether() starts them all, then waits once.
// compileAsync() leaves out shadows, full-screen passes and hidden parts. three.js compiles those in the first draw, one by one, and the page stands still.
// Here such a draw starts all compiles at once and leaves out each part that is not ready.
// A browser that has no parallel compile, such as Zen, still compiles one by one.

/** Runs work, a compileAsync(), and lets its shaders compile side by side. Resolves when all are ready. */
export async function compileTogether(renderer, work: () => Promise<unknown>) {
  const pipes = renderer._pipelines, own = pipes?.getForRender;
  if (!own || Object.hasOwn(pipes, 'getForRender')) { await work(); return; }
  const all = [];
  // A call with a list is a compile. Its list stays empty, so three.js goes on to the next part.
  pipes.getForRender = (part, list = null) => own.call(pipes, part, list && all);
  try { await work(); } finally { delete pipes.getForRender; }
  await Promise.all(all);
}

/** From now on a draw starts its missing shaders and does not wait for them. late takes the promises. stop() ends it. */
function openDraws(renderer) {
  const pipes = renderer._pipelines, late = [];
  if (!pipes?.getForRender || !pipes.updateForRender) return null;
  if (Object.hasOwn(pipes, 'updateForRender')) return null;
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

/** Draws until all shaders of the frame are ready. draw is the page's own draw. scene: its hidden parts compile too. Shadows that update on demand need a new update after it. */
export async function warmDraw(renderer, draw: () => void, { scene = null, rounds = 4 }: { scene?: any; rounds?: number } = {}) {
  const open = openDraws(renderer);
  if (!open) return;
  try {
    for (let i = 0; i < rounds; i++) {
      const back = scene && showAll(scene);
      try { draw(); } finally { back?.(); }
      if (!open.late.length) break;
      await Promise.all(open.late.splice(0));
    }
  } finally { open.stop(); }
}

/** For parts that join a running page. Call it before they join. The page's own frames go on, and each part shows when its shader is ready. */
export function lateParts(renderer, ms = 2000) {
  const open = openDraws(renderer);
  if (!open) return;
  let last = performance.now();
  const look = () => {
    const wait = open.late.splice(0);
    // A film look draws less often than the screen, so the end is a time and not a count.
    if (wait.length) last = performance.now();
    else if (performance.now() - last > ms) { open.stop(); return; }
    Promise.all(wait).then(() => requestAnimationFrame(look));
  };
  requestAnimationFrame(look);
}
