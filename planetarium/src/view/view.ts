// The renderer, the scene, the Sun's light and the camera on the full view.
import { Color, DirectionalLight, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { oklchLinear } from '../../../shared/stim.js';
import { detail } from '../../../shared/detail.js';
import { forceGL, visibleDeadline } from '../backend.ts';
import type { WorldId } from '../world/bodies.ts';

// The Sun stands to the left: a 60 degree phase angle on the full view.
const PHASE = 60 * Math.PI / 180;
export const SUN = new Vector3(-Math.sin(PHASE), 0, Math.cos(PHASE));

// The box round each world that the full view holds, in its radii.
// Saturn's box leaves room for the rings.
const FRAME: Record<WorldId, [number, number]> = { earth: [1, 1], saturn: [2.35, 1.05] };
// The box fills this share of the open stage.
const FILL = 0.66;
const FOV = 25;

export type Cover = () => { top: number; bottom: number };
export type View = {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  resize(): void;
  frameOn(id: WorldId): void;
  // Feeds the slow-frame watch; dt in seconds.
  watch(dt: number): void;
  render(): void;
};

export async function createView(canvas: HTMLCanvasElement, cover: Cover): Promise<View> {
  const renderer = new WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL: forceGL(location.search, navigator.userAgent) });
  // With no usable context, init() can hang, not throw: it gets 20 seconds in view.
  const dl = visibleDeadline(20000, cb => requestAnimationFrame(cb));
  try { await Promise.race([renderer.init(), dl.promise]); } finally { dl.stop(); }
  const scene = new Scene();
  scene.background = new Color().setRGB(...(oklchLinear(0.07, 0.008, 265) as [number, number, number]), LinearSRGBColorSpace);
  const sun = new DirectionalLight(0xffffff, 3);
  sun.position.copy(SUN).multiplyScalar(10);
  scene.add(sun);
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 400);
  const D = detail({ maxDpr: 2, budget: 2.6e6, onChange: () => view.resize() });
  let box = FRAME.earth;

  const view: View = {
    renderer, scene, camera,
    resize() {
      const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
      renderer.setPixelRatio(D.dpr(w, h));
      renderer.setSize(w, h, false);
      // The world sits in the stage the bar leaves open.
      const c = cover(), open = Math.max(1, h - c.top - c.bottom);
      const ppu = Math.min(FILL * open / (2 * box[1]), FILL * w / (2 * box[0]));
      const dist = h / (2 * Math.tan(FOV * Math.PI / 360) * ppu);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, 0, (c.bottom - c.top) / 2, w, h);
      camera.updateProjectionMatrix();
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);
    },
    frameOn(id) { box = FRAME[id]; view.resize(); },
    watch(dt) { D.frame(dt); },
    render() { renderer.render(scene, camera); },
  };
  return view;
}
