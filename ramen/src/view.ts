// The view: the renderer, the camera on its orbit, and the frame loop.
// A cut-down copy of the cauldron's view: no post chain in the blockout.
import { PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { ok } from './color.ts';
import { forceGL, visibleDeadline } from '../../shared/backend.js';
import { whenVisible, reduced, onReducedChange } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { aim, fitCamera, TARGET, type Fit } from './scene/stage.ts';

export type View = {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  resize(): void;
  onFrame(fn: (dt: number) => void): void;
  setGate(fn: () => boolean): void;
  start(): Promise<void>;
};

// The pointer sways the eye a little round the bowl.
const SWAY_YAW = 0.07, SWAY_PITCH = 0.04, EL = 52;

export async function createView(canvas: HTMLCanvasElement): Promise<View> {
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL: forceGL(location.search, navigator.userAgent) });
  // With no usable context, init() can hang, not throw: it gets eight seconds in view.
  const dl = visibleDeadline(8000, cb => requestAnimationFrame(cb));
  try { await Promise.race([renderer.init(), dl.promise]); } finally { dl.stop(); }
  const scene = new Scene();
  scene.background = ok(0.1, 0.03, 285);
  const camera = new PerspectiveCamera(20, 1, 0.1, 60);
  const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => view.resize() });
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const fns: ((dt: number) => void)[] = [];
  let gate = () => true;
  let fit: Fit = fitCamera(1, 1, EL);

  const place = () => {
    const e = aim(EL, look.x * SWAY_YAW, -look.y * SWAY_PITCH);
    camera.position.set(...e.pos);
    camera.up.set(...e.up);
    camera.lookAt(...TARGET);
  };
  const frame = (dt: number) => {
    if (reduced()) look.tx = look.ty = 0;
    const k = 1 - Math.exp(-dt * 3);
    look.x += (look.tx - look.x) * k;
    look.y += (look.ty - look.y) * k;
    place();
    for (const fn of fns) fn(dt);
    D.frame(dt);
    renderer.render(scene, camera);
  };

  const view: View = {
    renderer, scene, camera,
    resize() {
      const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
      const dpr = D.dpr(w, h);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      fit = fitCamera(w, h, EL);
      // The lens: the vertical angle from the focal length, the centre shifted to the fit's point.
      camera.fov = 2 * Math.atan(h / 2 / fit.focal) * 180 / Math.PI;
      camera.aspect = w / h;
      camera.setViewOffset(w, h, w / 2 - fit.ppx, h / 2 - fit.ppy, w, h);
      camera.updateProjectionMatrix();
      place();
    },
    onFrame(fn) { fns.push(fn); },
    // gate: true while the bowl is busy, for 60 fps; else it draws at 30.
    setGate(fn) { gate = fn; },
    async start() {
      view.resize();
      let last = 0;
      // A 2 ms slack absorbs timestamp jitter, so no frame is skipped.
      const loop = (t: number) => {
        if (last && t - last < (gate() ? 1000 / 60 - 2 : 1000 / 30 - 2)) return;
        const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
        last = t;
        frame(dt);
      };
      whenVisible(canvas, (on: boolean) => {
        last = 0;
        renderer.setAnimationLoop(on ? loop : null);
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
  return view;
}
