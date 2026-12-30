// The view: the renderer, the camera, the bounce light, Film and the frame loop.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { quality, reduced, whenVisible } from '../../shared/stim.js';
import { detail } from '../../shared/detail.js';
import { forceGL, startRenderer } from '../../shared/backend.js';
import { makeScreenLight } from '../../shared/screenlight-tsl.js';
import { icePaint } from './scene/kit.ts';
import { solidParts } from '../../shared/solidparts-tsl.js';
import { sameShader } from '../../shared/sameshader.js';
import { softCompile } from '../../shared/softcompile.js';
import { panelLoop } from '../../shared/panelloop-tsl.js';
import { lateParts, warmDraw } from '../../shared/warmdraw.js';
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
  /** The eye keeps its place: no pan and no zoom. */
  fixed?: boolean;
  /** Radians that the head tilts to the left. */
  roll?: number;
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
  /** Takes over a view that the camera already stands on. Nothing starts again. */
  take(to: Shot): void;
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
  /** Compiles the shaders, then starts the frames. */
  /** fresh: called before each draw of the warm-up, to ask for new shadows. */
  start(fresh: () => void): Promise<void>;
  /** Call it before a part joins the running street: the part shows when its shader is ready. */
  late(): void;
}

// A still frame builds over this time: the bounce light gathers over frames.
const SETTLE = 1.2;

// A focused embedded pane can stop delivering display ticks for seconds.
// Keep three's frame bookkeeping and all its passes on one clock.
function guardFrames(renderer: GPU.WebGPURenderer, awake: () => boolean) {
  type Clock = Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'>;
  // Three 0.186.1 exposes the clock on its internal animation driver.
  const driver = (renderer as unknown as { _animation?: { setContext(clock: Clock): void } })._animation;
  if (!driver?.setContext) return;
  let timer = 0, recoverUntil = 0;
  const active = () => awake() && !document.hidden && document.hasFocus()
    && !document.documentElement.classList.contains('ax-held');
  driver.setContext({
    requestAnimationFrame(frame) {
      const id = requestAnimationFrame(t => {
        clearTimeout(timer);
        frame(t);
      });
      if (active()) {
        // Give the display first refusal. Only missed ticks use the timer.
        timer = window.setTimeout(() => {
          if (!active()) return;
          cancelAnimationFrame(id);
          const now = performance.now();
          recoverUntil = now + 1500;
          frame(now);
        }, performance.now() < recoverUntil ? 33 : 160);
      }
      return id;
    },
    cancelAnimationFrame(id) {
      clearTimeout(timer);
      cancelAnimationFrame(id);
    },
  });
}

/**
 * False where the browser holds a shader to 8192 bytes of private variables.
 * WGSL allows that limit and Safari checks it. The lit shaders here take up to 15,000 bytes.
 * three.js would then leave out each lit mesh.
 */
async function takesLitShaders(adapter: GPUAdapter): Promise<boolean> {
  let device: GPUDevice | null = null;
  try {
    device = await adapter.requestDevice();
    // Three arrays of 3200 bytes: only their sum is over the limit.
    const module = device.createShaderModule({ code: `
      var<private> a: array<vec4f, 200>; var<private> b: array<vec4f, 200>; var<private> c: array<vec4f, 200>;
      @compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id: vec3u) {
        let i = id.x % 200; a[i] = vec4f(1); b[i] = a[i]; c[i] = b[i];
      }` });
    await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } });
    return true;
  } catch { return false; } finally { device?.destroy(); }
}

export async function createView(canvas: HTMLCanvasElement, shot: Shot): Promise<View> {
  // SSGI fills the default 32 bytes per sample. Mirror needs one more attachment.
  const adapter = forceGL(location.search, navigator.userAgent) ? null : await navigator.gpu?.requestAdapter().catch(() => null);
  // ?gpu keeps WebGPU, to see the fault.
  const forceWebGL = adapter && !new URLSearchParams(location.search).has('gpu') && !await takesLitShaders(adapter) ? true : undefined;
  const mirror = (adapter?.limits.maxColorAttachmentBytesPerSample ?? 0) >= 40;
  const requiredLimits = mirror ? { maxColorAttachmentBytesPerSample: 40 } : undefined;
  softCompile();
  const { renderer, backend } = await startRenderer(GPU.WebGPURenderer, { canvas, antialias: false, requiredLimits, forceWebGL });
  renderer.toneMapping = GPU.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = GPU.PCFShadowMap;
  const lib = RectAreaLightTexturesLib as unknown as { init(): unknown };
  (GPU as unknown as { RectAreaLightNode: { setLTC(l: unknown): void } }).RectAreaLightNode.setLTC(lib.init());
  panelLoop(GPU, TSL, renderer);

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
  // A moving frame can open its lens as it goes.
  const open = () => {
    const { pos, aim } = pose, way = Math.hypot(aim[0] - pos[0], aim[1] - pos[1], aim[2] - pos[2]);
    pose.fov = Math.max(shot.fov, 2 * Math.atan(shot.width / 2 / way / camera.aspect) * 180 / Math.PI);
  };
  const place = (dt: number) => {
    open();
    const moves = rig.place(camera, pose, dt);
    steady.position.copy(camera.position);
    steady.quaternion.copy(camera.quaternion);
    steady.fov = camera.fov; steady.aspect = camera.aspect;
    steady.updateProjectionMatrix();
    steady.updateMatrixWorld();
    dirt();
    if (moves) view.wake();
  };
  // WebGL2 gets one smaller frame if the street still stalls.
  const budgets = [Infinity, Infinity, 1e6, .74e6];
  if (backend === 'webgl2') budgets.push(.48e6);
  const size = () => {
    const { width: w, height: h } = el().getBoundingClientRect();
    if (!w || !h) return;
    // High first drops to Standard. Keep the full effect stack.
    const budget = budgets[watch.rung];
    renderer.setPixelRatio(Math.min(watch.dpr(w, h), Math.sqrt(budget / (w * h))));
    renderer.setSize(w, h, false);
    topSize?.(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    const narrow = camera.aspect < 1, at = narrow && shot.narrow || shot;
    Object.assign(pose, { pos: at.pos, aim: at.aim, loose: shot.loose, fixed: shot.fixed, roll: shot.roll });
    place(0);
    film.reset();
    fog?.reset();
    view.wake();
  };
  // Reuse a measured budget only on a comparable screen.
  const key = () => `depanneur.detail.${backend}.${quality()}.${Math.round(el().clientWidth * el().clientHeight * devicePixelRatio ** 2 / 1e6)}`;
  let restoring = false, fast = 0;
  const remember = (rung: number) => {
    try { localStorage.setItem(key(), String(rung)); } catch { /* Storage is optional. */ }
  };
  const watch = detail({ maxDpr: 1.5, budget: 1.4e6, steps: budgets.length - 1, settle: 2, onChange: (_, rung) => {
    if (restoring) return;
    fast = 0;
    remember(rung);
    size();
  } });
  const restore = () => {
    let rung = 0;
    try { rung = Number(localStorage.getItem(key())); } catch { /* Use the selected quality. */ }
    restoring = true;
    for (let i = 0; i < Math.min(budgets.length - 1, rung); i++) watch.drop();
    restoring = false;
  };

  let last = 0, warm = false, coming: { busy(): boolean } | null = null;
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
  let pending = 0, gpuTime = 0, gpuMean = 1;
  const loop = (t: number) => {
    if (pending >= 2 || t <= last) return;
    // A late part's shader compiles: the picture rests and the page stays free.
    if (coming?.busy()) { last = t; return; }
    if (film.on) { beat.fps = film.look.fps; if (!beat.due(t)) return; }
    const raw = last ? (t - last) / 1000 : 1 / 60;
    const dt = Math.min(raw, 0.1);
    last = t;
    step = dt;
    awake -= dt;
    place(dt);
    for (const fn of fns) fn(dt);
    // Count missed Film frames, not its intentional gaps.
    const target = film.on ? Math.min(38, film.look.fps * .9) : 38;
    // A suspended compositor can deliver one callback per second.
    const elapsed = raw > .5 ? Math.min(gpuTime, .5) : raw;
    const threshold = backend === 'webgl2' && watch.rung >= 3 ? Math.min(22, target) : target;
    watch.frame(elapsed * threshold / 38);
    // A faster device tries one step up on its next visit.
    if (watch.rung && fast < 12) {
      // Film's cap hides a fast frame: there the graphics chip's own time counts.
      // One step up costs about 1.4 times more, which still fits Film's 33 ms.
      const quick = film.on ? !!queue && gpuMean < 1 / 45 : watch.frameTime < 1 / 54;
      fast = raw <= .5 && quick ? fast + dt : 0;
      if (fast >= 12) remember(watch.rung - 1);
    }
    draw(t);
    if (queue) {
      pending++;
      const done = () => {
        pending--;
        gpuTime = (performance.now() - t) / 1000;
        gpuMean += (gpuTime - gpuMean) * .06;
      };
      queue.onSubmittedWorkDone().then(done, done);
    }
    if (awake <= 0) { renderer.setAnimationLoop(null); last = 0; }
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
    // Opaque parts leave their picture's alpha in the frame: sameShader() with clear. The page must not show through.
    joined = pipe.outputNode = TSL.vec4((out as unknown as { rgb: unknown }).rgb as never, 1) as unknown as typeof out;
    pipe.needsUpdate = true;
  };
  const view: View = {
    renderer, backend, scene, camera, steady, film, rig,
    filming(on) { film.set(on ? film.look : null); beat.reset(); view.wake(); },
    lamp(l) { lens = l; dirt(); },
    onFrame(fn) { fns.push(fn); },
    cut(to) { shot = to; rig.cut(); size(); },
    take(to) { shot = to; pose.loose = to.loose; pose.fixed = to.fixed; pose.roll = to.roll; view.wake(); },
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
    late() { if (warm) coming = lateParts(renderer); },
    async start(fresh) {
      guardFrames(renderer, () => visible && awake > 0);
      // Only the main camera needs lights and their shadow maps.
      scene.traverse(o => { if (o instanceof GPU.Light) o.layers.set(2); });
      restore();
      size();
      // All shaders compile at the same time before the first frame. In the frame they compile one by one and the page stands still.
      solidParts(TSL, scene);
      icePaint(scene);
      sameShader(GPU, TSL, scene, { clear: true });
      await sl.ready();
      // The rest of the frame: the shadows, the fog, the film and the parts that hide at first.
      // The parts take their first step, so the fog and the shadows are on.
      for (const fn of fns) fn(0);
      await warmDraw(renderer, () => { fresh(); draw(performance.now()); }, { scene });
      film.reset();
      fog?.reset();
      warm = true;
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
