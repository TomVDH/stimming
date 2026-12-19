// The view: the renderer, the camera, the bounce light and the frame loop.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { whenVisible } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { startRenderer } from '../../shared/backend.js';
import { makeScreenLight } from '../../shared/screenlight-tsl.js';
import { ok } from './color.ts';

export type Bounce = 'off' | 'gtao' | 'ssgi';
export interface Shot {
  pos: [number, number, number];
  aim: [number, number, number];
  fov: number;
  /** A narrow frame opens the lens until this width fits at the aim. */
  width: number;
  /** A narrow frame's own place and aim. */
  narrow?: { pos: [number, number, number]; aim: [number, number, number] };
  near: number;
  far: number;
  /** Lightness, chroma and hue of the sky and the fog. */
  sky: [number, number, number];
  /** Where the fog starts and ends. */
  fog: [number, number];
}
export interface View {
  readonly renderer: GPU.WebGPURenderer;
  readonly backend: string;
  readonly scene: GPU.Scene;
  readonly camera: GPU.PerspectiveCamera;
  onFrame(fn: (dt: number) => void): void;
  /** Draws a scene of lights over the finished frame: the bounce light and the smoothing skip it. */
  over(scene: GPU.Scene, size: (w: number, h: number) => void): void;
  /** Keeps frames coming for this many seconds. */
  wake(seconds?: number): void;
  light(mode: Bounce): void;
  render(): void;
  start(): void;
}

// A still frame builds over this time: the bounce light gathers over frames.
const SETTLE = 1.2;

export async function createView(canvas: HTMLCanvasElement, shot: Shot): Promise<View> {
  const { renderer, backend } = await startRenderer(GPU.WebGPURenderer, { canvas, antialias: false });
  renderer.toneMapping = GPU.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = GPU.PCFShadowMap;
  const lib = RectAreaLightTexturesLib as unknown as { init(): unknown };
  (GPU as unknown as { RectAreaLightNode: { setLTC(l: unknown): void } }).RectAreaLightNode.setLTC(lib.init());

  const scene = new GPU.Scene();
  // Snow cloud over a city: the street's light comes back down, warm and dim.
  const sky = ok(...shot.sky);
  scene.background = sky;
  scene.fog = new GPU.Fog(sky, ...shot.fog);
  scene.add(new GPU.HemisphereLight(ok(0.64, 0.03, 30), ok(0.58, 0.03, 265), 0.85));
  const camera = new GPU.PerspectiveCamera(shot.fov, 1, shot.near, shot.far);

  // esbuild keeps a path that it cannot read; the importmap resolves it.
  const D = 'three/addons/tsl/display/';
  const part = (n: string) => import(D + n + '.js');
  const [a, b, c, d, e, f, g] = await Promise.all(['SSGINode', 'GTAONode', 'SSRNode', 'TRAANode', 'DenoiseNode', 'TemporalReprojectNode', 'RecurrentDenoiseNode'].map(part));
  const sl = makeScreenLight(TSL, GPU, renderer, scene, camera, {
    ssgi: a.ssgi, ao: b.ao, ssr: c.ssr, traa: d.traa, denoise: e.denoise, temporalReproject: f.temporalReproject, recurrentDenoise: g.recurrentDenoise,
  });

  const el = () => renderer.domElement;
  const fns: ((dt: number) => void)[] = [];
  let awake = SETTLE, visible = false;
  const size = () => {
    const r = el().getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setPixelRatio(watch.dpr(w, h));
    renderer.setSize(w, h, false);
    topSize?.(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    const narrow = camera.aspect < 1, at = narrow && shot.narrow || shot;
    const way = Math.hypot(at.aim[0] - at.pos[0], at.aim[1] - at.pos[1], at.aim[2] - at.pos[2]);
    const need = 2 * Math.atan(shot.width / 2 / way / camera.aspect) * 180 / Math.PI;
    camera.fov = Math.max(shot.fov, need);
    camera.position.set(...at.pos);
    camera.lookAt(...at.aim);
    camera.updateProjectionMatrix();
    view.wake();
  };
  const watch = detail({ maxDpr: 1.5, budget: 1.4e6, onChange: () => size() });

  let last = 0;
  const loop = (t: number) => {
    const raw = last ? (t - last) / 1000 : 1 / 60, dt = Math.min(raw, 0.1);
    last = t;
    awake -= dt;
    for (const fn of fns) fn(dt);
    // The raw time: the watch skips the long gaps of a hidden pane.
    watch.frame(raw);
    sl.render();
    if (awake <= 0) { renderer.setAnimationLoop(null); last = 0; }
  };
  let top: unknown = null, topSize: ((w: number, h: number) => void) | null = null, joined: unknown = null;
  // The light pass builds its graph again on a change: the top layer joins it again.
  const join = () => {
    const pipe = sl.pipe as { outputNode: { add(n: unknown): unknown }; needsUpdate: boolean };
    if (!top || pipe.outputNode === joined) return;
    joined = pipe.outputNode = pipe.outputNode.add(top) as typeof pipe.outputNode;
    pipe.needsUpdate = true;
  };
  const view: View = {
    renderer, backend, scene, camera,
    onFrame(fn) { fns.push(fn); },
    over(layer, fit) {
      const p = TSL.pass(layer, camera) as unknown as { rgb: unknown };
      top = TSL.vec4(p.rgb as never, 0);
      topSize = fit;
      join();
    },
    wake(seconds = SETTLE) {
      const asleep = awake <= 0;
      awake = Math.max(awake, seconds);
      if (visible && asleep) renderer.setAnimationLoop(loop);
    },
    light(mode) {
      sl.set({ gi: mode, ssr: 'off', view: 'lit', cut: 0 }, {}, {});
      join();
      view.wake();
    },
    render() { sl.render(); },
    start() {
      size();
      new ResizeObserver(size).observe(el());
      whenVisible(el(), (on: boolean) => {
        visible = on; last = 0;
        awake = on ? Math.max(awake, SETTLE) : awake;
        renderer.setAnimationLoop(on ? loop : null);
      });
    },
  };
  // On WebGL2 the bounce light leaves grain: it stays off there.
  view.light(backend === 'webgpu' ? 'ssgi' : 'off');
  return view;
}
