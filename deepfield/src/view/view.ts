// The view: the renderer, the camera and the frame loop.
// K: the start and the loop come from cauldron/src/view.ts.
import { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { forceGL, visibleDeadline } from '../../../shared/backend.js';
import { pixelRatio, whenVisible } from '../../../shared/stim.js';
import { detail } from '../../../shared/detail.js';
import { createPost, type Post } from '../post.ts';
import { filmClock } from '../../../shared/film.js';
import { glFrames, gpuFrames } from './frames.ts';

// The vertical field of view, in degrees.
export const FOV = 30;
// The loop sleeps 60 s after the last input; the turn eases to a stop over 2 s first.
const SLEEP_S = 60, EASE_S = 2;

export type View = {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  post: Post;
  // Pixels per degree of sky, in drawing-buffer pixels.
  pxDeg: number;
  resize(): void;
  onFrame(fn: (dt: number) => void): void;
  // Lively: true draws at the screen's rate; else the drift draws at 30.
  setLively(fn: () => boolean): void;
  // An input wakes the loop and starts the sleep clock again.
  poke(): void;
  // 1 while awake; it eases to 0 before the loop sleeps.
  awake(): number;
  start(): Promise<void>;
};

// Settings > Performance, read live: the battery saver and Detail.
export type Perf = { readonly saver: boolean; readonly detail: string };

export async function createView(canvas: HTMLCanvasElement, perf: Perf): Promise<View> {
  const renderer = new WebGPURenderer({ canvas, antialias: false, forceWebGL: forceGL(location.search, navigator.userAgent) });
  // With no usable context, init() can hang, not throw: it gets eight seconds in view.
  const dl = visibleDeadline(8000, cb => requestAnimationFrame(cb));
  try { await Promise.race([renderer.init(), dl.promise]); } finally { dl.stop(); }
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 1e5);
  const post = createPost(renderer, scene, camera);
  const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => view.resize() });
  const fns: ((dt: number) => void)[] = [];
  let lively = () => false, idle = 0, shown = false, running = false, last = 0;
  // three keeps its own frame clock; it stops too while the stage is hidden.
  const clock = (renderer as unknown as { _animation: { start(): void; stop(): void } })._animation;
  // init() starts the clock; a second start runs two clocks.
  let ticking = true;
  const { device } = renderer.backend as unknown as { device?: GPUDevice };
  const frames = device ? gpuFrames(device.queue) : glFrames(renderer.getContext() as WebGL2RenderingContext);

  // Film holds its own frame rate.
  const beat = filmClock(30);
  const loop = (t: number) => {
    if (t <= last || !frames.ready()) return;
    // 0 follows the screen; the saver draws 30 at most, 15 adrift.
    const fast = lively(), fps = perf.saver ? (fast ? 30 : 15) : (fast ? 0 : 30);
    if (post.film.on) {
      // The slower of the toy's rate and Film's wins.
      beat.fps = Math.min(fps || Infinity, post.film.look.fps);
      if (!beat.due(t)) return;
    // A 2 ms slack absorbs timestamp jitter, so no frame is skipped.
    } else if (fps && last && t - last < 1000 / fps - 2) return;
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
    last = t;
    idle += dt;
    for (const fn of fns) fn(dt);
    // The saver's capped frames are slow by design.
    if (!perf.saver) D.frame(dt);
    post.render();
    frames.submitted();
    if (!fast && idle > SLEEP_S + EASE_S) run(false);
  };
  const run = (on: boolean) => {
    last = 0;
    if (on && !ticking) clock.start();
    if (!on && ticking) clock.stop();
    ticking = on;
    running = on;
    renderer.setAnimationLoop(on ? loop : null);
  };

  let compiling = false;
  const view: View = {
    renderer, scene, camera, post, pxDeg: 30,
    resize() {
      // A resize disposes the targets that the compile reads.
      if (compiling) return;
      const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
      const low = D.rung > 0 || perf.detail === 'low', quality = perf.detail === 'high' ? 'high' : 'standard';
      renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: 2, budget: 2.2e6, low, quality }));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      post.setSize();
      view.pxDeg = h * renderer.getPixelRatio() / FOV;
    },
    onFrame(fn) { fns.push(fn); },
    setLively(fn) { lively = fn; },
    poke() { idle = 0; if (shown && !running) run(true); },
    awake() { return Math.min(1, Math.max(0, 1 - (idle - SLEEP_S) / EASE_S)); },
    // Shaders compile before the first frame; the loop runs only while the stage shows.
    async start() {
      view.resize();
      compiling = true;
      await post.compile();
      compiling = false;
      // Apply a size change that the compile held back.
      view.resize();
      whenVisible(canvas, (on: boolean) => {
        shown = on;
        if (on) idle = 0;
        run(on);
      });
    },
  };
  new ResizeObserver(() => { view.resize(); view.poke(); }).observe(canvas);
  return view;
}
