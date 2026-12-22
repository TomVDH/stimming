// The view: the renderer, the camera, the bounce light, Film and the frame loop.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { reduced, whenVisible } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { forceGL, startRenderer } from '../../shared/backend.js';
import { makeScreenLight } from '../../shared/screenlight-tsl.js';
import { makeToyFilm, type ToyFilm, type ToyFilmLight } from '../../shared/film-tsl.js';
import { filmClock } from '../../shared/film.js';
import { GIV, SSR } from './light.ts';
import type { Fog } from './fog.ts';
import { createRig, type Pose, type Rig } from './camera.ts';

export type Bounce = 'off' | 'gtao' | 'ssgi';
export interface Shot {
  /** The stored name, and the name in the menu. */
  id: string;
  label: string;
  pos: [number, number, number];
  aim: [number, number, number];
  fov: number;
  /** A narrow frame opens the lens until this width fits at the aim. */
  width: number;
  /** A narrow frame's own place and aim. */
  narrow?: { pos: [number, number, number]; aim: [number, number, number] };
  /** The share of the cursor's lean. */
  loose?: number;
  near: number;
  far: number;
}
/** A lamp that lights the dirt on the lens: its place, its colour and its strength. */
export interface Lamp { at: [number, number, number]; col: [number, number, number]; k: number }
export interface View {
  readonly renderer: GPU.WebGPURenderer;
  readonly backend: string;
  readonly scene: GPU.Scene;
  readonly camera: GPU.PerspectiveCamera;
  /** The same camera without the smoothing's small moves. */
  readonly steady: GPU.PerspectiveCamera;
  /** The cursor, the hand and the wheel move the camera here. */
  readonly rig: Rig;
  /** Shared Film, a filter over the finished frame. Off until filming(true). */
  readonly film: ToyFilm;
  filming(on: boolean): void;
  /** The lamp that shows Film's lens dirt. */
  lamp(l: Lamp): void;
  onFrame(fn: (dt: number) => void): void;
  /** Cuts to another view. */
  cut(to: Shot): void;
  /** Moves the camera on by dt seconds. The frame loop does this itself. */
  move(dt: number): void;
  /** Puts the rushing fog over the lit frame, under the top layer. */
  mist(fog: Fog): void;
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
  // SSGI fills the default 32 bytes per sample. Mirror needs one more attachment.
  const adapter = forceGL(location.search, navigator.userAgent) ? null : await navigator.gpu?.requestAdapter().catch(() => null);
  const mirror = (adapter?.limits.maxColorAttachmentBytesPerSample ?? 0) >= 40;
  const requiredLimits = mirror ? { maxColorAttachmentBytesPerSample: 40 } : undefined;
  const { renderer, backend } = await startRenderer(GPU.WebGPURenderer, { canvas, antialias: false, requiredLimits });
  renderer.toneMapping = GPU.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = GPU.PCFShadowMap;
  const lib = RectAreaLightTexturesLib as unknown as { init(): unknown };
  (GPU as unknown as { RectAreaLightNode: { setLTC(l: unknown): void } }).RectAreaLightNode.setLTC(lib.init());

  const scene = new GPU.Scene();
  const camera = new GPU.PerspectiveCamera(shot.fov, 1, shot.near, shot.far);
  // The smoothing moves the camera by a part of a pixel each frame.
  // The top layer gets no smoothing: its own camera stands still.
  const steady = camera.clone();

  // esbuild keeps a path that it cannot read; the importmap resolves it.
  const D = 'three/addons/tsl/display/';
  const part = (n: string) => import(D + n + '.js');
  const [a, b, c, d, e, f, g] = await Promise.all(['SSGINode', 'GTAONode', 'SSRNode', 'TRAANode', 'DenoiseNode', 'TemporalReprojectNode', 'RecurrentDenoiseNode'].map(part));
  // three.js blends only the picture by default; a glint would erase the snow's colour and normal.
  const mrt = (out: Parameters<typeof TSL.mrt>[0]) => {
    const m: any = TSL.mrt(out);
    for (const k of ['normal', 'diffuseColor']) m.setBlendMode(k, m.getBlendMode('output'));
    if ('metalrough' in out) m.setBlendMode('metalrough', m.getBlendMode('output'));
    return m;
  };
  const sl = makeScreenLight({ ...TSL, mrt }, GPU, renderer, scene, camera, {
    ssgi: a.ssgi, ao: b.ao, ssr: c.ssr, traa: d.traa, denoise: e.denoise, temporalReproject: f.temporalReproject, recurrentDenoise: g.recurrentDenoise,
  });

  const rig = createRig(reduced()), pose: Pose = { pos: shot.pos, aim: shot.aim, fov: shot.fov };
  const film = makeToyFilm(TSL, GPU, renderer, { toy: 'depanneur', camera, dist: () => rig.focus, reduced, look: null });
  const beat = filmClock(film.look.fps), spot = new GPU.Vector3();
  let lens: Lamp | null = null;
  const dirt = () => {
    if (!lens) return;
    spot.set(...lens.at).project(camera);
    const seen = Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1;
    film.setLight(seen ? { at: [spot.x / 2 + 0.5, spot.y / 2 + 0.5], k: lens.k, col: lens.col } satisfies ToyFilmLight : null);
  };

  const el = () => renderer.domElement;
  const fns: ((dt: number) => void)[] = [];
  let awake = SETTLE, visible = false, fog: Fog | null = null, step = 1 / 60;
  const place = (dt: number) => {
    const moves = rig.place(camera, pose, dt);
    steady.position.copy(camera.position);
    steady.quaternion.copy(camera.quaternion);
    steady.fov = camera.fov; steady.aspect = camera.aspect;
    steady.updateProjectionMatrix();
    steady.updateMatrixWorld();
    dirt();
    if (moves) view.wake();
  };
  const size = () => {
    const { width: w, height: h } = el().getBoundingClientRect();
    if (!w || !h) return;
    // High first drops to Standard. Keep the full effect stack.
    const budget = watch.rung === 2 ? 1e6 : watch.rung >= 3 ? .74e6 : Infinity;
    renderer.setPixelRatio(Math.min(watch.dpr(w, h), Math.sqrt(budget / (w * h))));
    renderer.setSize(w, h, false);
    topSize?.(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    const narrow = camera.aspect < 1, at = narrow && shot.narrow || shot;
    const way = Math.hypot(at.aim[0] - at.pos[0], at.aim[1] - at.pos[1], at.aim[2] - at.pos[2]);
    const need = 2 * Math.atan(shot.width / 2 / way / camera.aspect) * 180 / Math.PI;
    Object.assign(pose, { pos: at.pos, aim: at.aim, fov: Math.max(shot.fov, need), loose: shot.loose });
    place(0);
    film.reset();
    fog?.reset();
    view.wake();
  };
  const watch = detail({ maxDpr: 1.5, budget: 1.4e6, steps: 3, settle: 2, onChange: () => size() });

  // last is the last drawn frame; tick is the last screen frame.
  let last = 0, tick = 0;
  const draw = (now: number) => {
    fog?.render(step);
    const to = film.frame(now) as GPU.RenderTarget | null;
    if (!to) { sl.render(); return; }
    renderer.setRenderTarget(to);
    sl.render();
    film.render(now);
  };
  // Bound the queue so input cannot trail seconds behind the picture.
  const queue = backend === 'webgpu' ? (renderer.backend as unknown as { device: GPUDevice }).device.queue : null;
  let pending = 0;
  const done = () => { pending--; };
  const loop = (t: number) => {
    if (pending >= 2) return;
    const raw = tick ? (t - tick) / 1000 : 1 / 60;
    tick = t;
    if (film.on) { beat.fps = film.look.fps; if (!beat.due(t)) return; }
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 1 / 60;
    last = t;
    step = dt;
    awake -= dt;
    place(dt);
    for (const fn of fns) fn(dt);
    // Visibility resets tick. Long visible stalls still count as slow.
    watch.frame(Math.min(raw, .5));
    draw(t);
    if (queue) {
      pending++;
      queue.onSubmittedWorkDone().then(done, done);
    }
    if (awake <= 0) { renderer.setAnimationLoop(null); last = tick = 0; }
  };
  let top: unknown = null, topSize: ((w: number, h: number) => void) | null = null, joined: unknown = null, bare: { add(n: unknown): unknown } | null = null;
  // The light pass builds its graph again on a change: the fog and the top layer join it again.
  const join = () => {
    const pipe = sl.pipe as { outputNode: { add(n: unknown): unknown }; needsUpdate: boolean };
    if (pipe.outputNode !== joined) bare = pipe.outputNode;
    if (!(top || fog) || !bare) return;
    let out = bare as typeof pipe.outputNode;
    if (fog) out = fog.over(out) as typeof out;
    if (top) out = out.add(top) as typeof out;
    joined = pipe.outputNode = out;
    pipe.needsUpdate = true;
  };
  const view: View = {
    renderer, backend, scene, camera, steady, film, rig,
    filming(on) { film.set(on ? film.look : null); beat.reset(); view.wake(); },
    lamp(l) { lens = l; dirt(); },
    onFrame(fn) { fns.push(fn); },
    cut(to) { shot = to; rig.cut(); size(); },
    move: dt => place(dt),
    mist(f) { fog = f; join(); },
    over(layer, fit) {
      const p = TSL.pass(layer, steady) as unknown as { rgb: unknown };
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
      const ssr = backend === 'webgpu' && mirror && SSR.amount > 0 ? 'mirror' : 'off';
      sl.set({ gi: mode, ssr, view: 'lit', cut: 0 }, GIV, SSR);
      // A new value alone keeps the graph, so nothing compiles again.
      if ((sl.pipe as { outputNode: unknown }).outputNode !== joined) join();
      view.wake();
    },
    render() { draw(performance.now()); },
    start() {
      // Only the main camera needs lights and their shadow maps.
      scene.traverse(o => { if (o instanceof GPU.Light) o.layers.set(2); });
      size();
      new ResizeObserver(size).observe(el());
      whenVisible(el(), (on: boolean) => {
        visible = on; last = tick = 0;
        awake = on ? Math.max(awake, SETTLE) : awake;
        renderer.setAnimationLoop(on ? loop : null);
      });
    },
  };
  // On WebGL2 the bounce light leaves grain: it stays off there.
  view.light(backend === 'webgpu' ? 'ssgi' : 'off');
  return view;
}
