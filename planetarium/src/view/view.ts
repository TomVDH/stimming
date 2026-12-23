// The renderer, the scene, the Sun's light and the camera.
// The rig decides where the camera stands; the view only places it.
import { Color, DirectionalLight, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { oklchLinear, pixelRatio } from '../../../shared/stim.js';
import { detail } from '../../../shared/detail.js';
import { forceGL, visibleDeadline } from '../../../shared/backend.js';
import { makePost, type Post } from './post.ts';
import { state } from '../state.ts';
import type { WorldId } from '../world/bodies.ts';

// The Sun stands to the left: a 60 degree phase angle on the full view.
export const PHASE = 60;
const P = PHASE * Math.PI / 180;
export const SUN = new Vector3(-Math.sin(P), 0, Math.cos(P));

// The box round each world that the full view holds, in its radii.
// Saturn's box leaves room for the rings.
const FRAME: Record<WorldId, [number, number]> = { mercury: [1, 1], venus: [1, 1], earth: [1, 1], mars: [1, 1], jupiter: [1, 1], saturn: [2.35, 1.05], uranus: [1, 1], neptune: [1, 1], pluto: [1, 1], moon: [1, 1], titan: [1, 1], phobos: [1, 1], io: [1, 1], europa: [1, 1], ganymede: [1, 1], callisto: [1, 1], rhea: [1, 1], dione: [1, 1], enceladus: [1, 1], triton: [1, 1], mimas: [1, 1], charon: [1, 1], kelt9b: [1, 1], tres2b: [1, 1], ltt9779b: [1, 1], wasp12b: [1, 1] };
// The box fills this share of the open stage.
const FILL = 0.66;
// The full view's lens, in degrees: 50 mm on a 35 mm frame.
// Tom, 2026-12-07: "keep focal length at 50mm".
export const FULL_LENS = 27;
// The near plane's room before the shown world, in its radii: past Saturn's Iapetus, at 59.
const NEAR_GAP = 100;

export type Cover = () => { top: number; bottom: number };
// eye: the camera's place in radii; lens in degrees; shift moves the world's centre, in pixels, right and up.
// roll turns the picture about the view axis, in radians.
export type Pose = { eye: [number, number, number]; lens: number; shift: [number, number]; roll?: number };
export type View = {
  renderer: WebGPURenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  // The final image: the scene, then the film grain.
  post: Post;
  resize(): void;
  frameOn(id: WorldId): void;
  // The canvas and the open stage, in CSS pixels; offset lifts the centre into the open stage.
  frame(): { w: number; h: number; open: number; offset: number };
  // The picked world's radius in pixels on the full view.
  fullRadius(): number;
  // The full view's globe radius without a wide box, in pixels.
  globeRadius(): number;
  place(p: Pose): void;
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
  const camera = new PerspectiveCamera(FULL_LENS, 1, 0.05, 2000);
  const post = makePost(renderer, scene, camera);
  const D = detail({ maxDpr: 2, budget: 2.6e6, onChange: () => view.resize() });
  let box = FRAME.earth, shown = '';
  const size = { w: 1, h: 1 };

  const view: View = {
    renderer, scene, camera, post,
    resize() {
      const r = canvas.getBoundingClientRect();
      size.w = Math.max(1, r.width); size.h = Math.max(1, r.height);
      // Settings > Detail: Low draws at ratio 1, High at the screen's own ratio.
      shown = state.detail;
      renderer.setPixelRatio(pixelRatio(size.w, size.h, { maxDpr: 2, budget: 2.6e6, low: D.rung > 0 || shown === 'low', quality: shown === 'high' ? 'high' : 'standard' }));
      renderer.setSize(size.w, size.h, false);
      camera.aspect = size.w / size.h;
    },
    frameOn(id) { box = FRAME[id]; },
    frame() {
      const c = cover();
      return { w: size.w, h: size.h, open: Math.max(1, size.h - c.top - c.bottom), offset: (c.bottom - c.top) / 2 };
    },
    fullRadius() {
      const { w, open } = view.frame();
      return Math.min(FILL * open / (2 * box[1]), FILL * w / (2 * box[0]));
    },
    globeRadius() {
      const { w, open } = view.frame();
      return FILL * Math.min(open, w) / 2;
    },
    place({ eye, lens, shift, roll }) {
      camera.fov = lens;
      // A far eye moves the clip planes out with it.
      // The near plane stops NEAR_GAP radii short of the world, so a long lens keeps the depth
      // to part the air shell from the clouds (Jupiter's First light).
      const d = Math.hypot(...eye);
      camera.near = Math.max(0.02, d / 50, d - NEAR_GAP); camera.far = Math.max(2000, 2 * d);
      // The view window moves opposite to where the world should go.
      camera.setViewOffset(size.w, size.h, -shift[0], shift[1], size.w, size.h);
      camera.updateProjectionMatrix();
      camera.position.set(...eye);
      camera.lookAt(0, 0, 0);
      if (roll) camera.rotateZ(roll);
      camera.updateMatrixWorld();
    },
    watch(dt) {
      D.frame(dt);
      // A new Detail pick resizes before the next draw.
      if (state.detail !== shown) view.resize();
    },
    render() { post.render(); },
  };
  return view;
}
