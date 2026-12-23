// The view: the renderer, the camera on its orbit, and the frame loop.
import { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { ok } from './color.ts';
import { forceGL, visibleDeadline } from '../../shared/backend.js';
import { whenVisible, reduced, onReducedChange } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { aim, fitCamera, TARGET, type Fit } from './scene/stage.ts';
import { createPost, type Post } from './scene/post.ts';
import { spikes } from './spikes.ts';

export type View = {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  post: Post;
  resize(): void;
  frame(dt: number): void;
  onFrame(fn: (dt: number) => void): void;
  setGate(fn: () => boolean): void;
  onShow(fn: (on: boolean) => void): void;
  start(): Promise<void>;
};

// The pointer sways the eye a little round the pot.
const SWAY_YAW = 0.07, SWAY_PITCH = 0.04;

export async function createView(canvas: HTMLCanvasElement): Promise<View> {
  const renderer = new WebGPURenderer({ canvas, antialias: false, forceWebGL: forceGL(location.search, navigator.userAgent) });
  // With no usable context, init() can hang, not throw: it gets eight seconds in view.
  const dl = visibleDeadline(8000, cb => requestAnimationFrame(cb));
  try { await Promise.race([renderer.init(), dl.promise]); } finally { dl.stop(); }
  const scene = new Scene();
  scene.background = ok(0.07, 0.01, 40);
  const camera = new PerspectiveCamera(20, 1, 0.1, 60);
  // The final image: bloom, grade, film curve, shimmer and depth blur. Tone mapping stays off.
  const post = createPost(renderer, scene, camera);
  const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => view.resize() });
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const fns: ((dt: number) => void)[] = [];
  const shows: ((on: boolean) => void)[] = [];
  let gate = () => true;
  let fit: Fit = fitCamera(1, 1);
  let macro = spikes.macro;

  const place = () => {
    if (macro) {
      const yaw = look.x * 0.38;
      camera.position.set(1.65 * Math.sin(yaw), 0.61 - look.y * 0.11, 1.65 * Math.cos(yaw));
      camera.up.set(0, 1, 0);
      camera.lookAt(0, 0.055, 0);
      return;
    }
    const e = aim(50, look.x * SWAY_YAW, -look.y * SWAY_PITCH);
    camera.position.set(...e.pos);
    camera.up.set(...e.up);
    camera.lookAt(...TARGET);
  };

  const view: View = {
    renderer, scene, camera, post,
    resize() {
      const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
      const dpr = D.dpr(w, h);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      fit = fitCamera(w, h);
      // The lens: the vertical angle from the focal length, the centre shifted to the fit's point.
      camera.fov = 2 * Math.atan(h / 2 / fit.focal) * 180 / Math.PI;
      camera.aspect = w / h;
      camera.setViewOffset(w, h, w / 2 - fit.ppx, h / 2 - fit.ppy, w, h);
      if (macro) {
        camera.clearViewOffset();
        const lens = spikes.ingredient ? 22 : 33;
        camera.fov = Math.min(62, lens / Math.min(1, w / h));
      }
      post.setMacro(macro);
      camera.updateProjectionMatrix();
      post.setSize(w, h, dpr);
      place();
    },
    frame(dt) {
      if (reduced()) look.tx = look.ty = 0;
      const k = 1 - Math.exp(-dt * 3);
      look.x += (look.tx - look.x) * k;
      look.y += (look.ty - look.y) * k;
      place();
      for (const fn of fns) fn(dt);
      D.frame(dt);
      post.render();
    },
    onFrame(fn) { fns.push(fn); },
    // gate: true while the pot is busy, for 60 fps; else the simmer runs at 30.
    setGate(fn) { gate = fn; },
    onShow(fn) { shows.push(fn); },
    // Shaders compile before the first frame; the loop runs only while the stage shows.
    async start() {
      view.resize();
      await post.compile();
      let last = 0;
      // A pot at work draws at up to 60 fps; the simmer draws at 30.
      // A 2 ms slack absorbs timestamp jitter, so no frame is skipped.
      const loop = (t: number) => {
        if (last && t - last < (gate() ? 1000 / 60 - 2 : 1000 / 30 - 2)) return;
        const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
        last = t;
        view.frame(dt);
      };
      // three keeps its own frame clock; it stops too while the stage is hidden.
      const clock = (renderer as unknown as { _animation: { start(): void; stop(): void } })._animation;
      // init() starts the clock; a second start runs two clocks.
      let ticking = true;
      whenVisible(canvas, (on: boolean) => {
        last = 0;
        if (on && !ticking) clock.start();
        if (!on && ticking) clock.stop();
        ticking = on;
        renderer.setAnimationLoop(on ? loop : null);
        for (const fn of shows) fn(on);
      });
    },
  };

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    look.tx = Math.min(1, Math.max(-1, (e.clientX - r.left) / r.width * 2 - 1));
    look.ty = Math.min(1, Math.max(-1, (e.clientY - r.top) / r.height * 2 - 1));
  });
  canvas.addEventListener('pointerleave', () => { look.tx = look.ty = 0; });
  onReducedChange((on: boolean) => { if (on) look.tx = look.ty = look.x = look.y = 0; });
  new ResizeObserver(() => view.resize()).observe(canvas);
  if (spikes.lens) addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'v' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if ((e.target as Element)?.closest?.('input, textarea, select, [contenteditable]')) return;
    macro = !macro;
    view.resize();
  });
  return view;
}
