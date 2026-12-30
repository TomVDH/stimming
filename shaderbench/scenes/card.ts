// A lab scene as a Shader bench card: the frame (frame.js) owns the canvas, this file draws on it.
// The knobs go to the scene; view and move go to the camera.
// It draws on change, and until the scene has settled. Play runs the scene's clock.
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, WebGPURenderer } from 'three/webgpu';
import { startRenderer } from '../../shared/backend.js';
import { makeCamera, makeShoot, SCENES } from './index.js';
import { makeOperate } from './operate.js';
import type { Move, ViewName } from './camera.js';
import type { MakeThrough } from './through.js';
import type { MakeScene, Values } from './types.js';

/** The camera's choices, in the order of the card's view and move knobs. */
const VIEWS: ViewName[] = ['wide', 'medium', 'close'], MOVES: Move[] = ['still', 'sweep', 'pan', 'track', 'orbit'];

type Ctx = { read(r: Record<string, any>): void; view?(v: Record<string, number>): void; backend?: 'webgpu' | 'webgl2' };
type Opts = {
  scene: string;
  /** A scene variant that adds a part at shader build time. */
  make?: MakeScene;
  /** The values with the effect switched off. */
  off: Values;
  /** The knobs that go to the scene; absent, all of them. */
  sceneKeys?: string[];
  /** The operator camera holds the camera, and a click keys it in on a point. */
  operator?: boolean;
  /** The effect that draws the scene; it splits the picture itself. */
  through?: MakeThrough;
  /** The effect is raw GLSL: it needs WebGL2, whatever the card asks for. */
  gl?: boolean;
  /** The page's query, on a card with no backend of its own. */
  search?: string;
};

export async function makeSceneCard(host: HTMLCanvasElement, ctx: Ctx, { scene: id, make, off, operator = false, sceneKeys, through, gl = false, search = '' }: Opts) {
  const want = gl ? 'webgl2' : ctx.backend;
  // A raw GLSL pass needs the context before three takes it.
  const raw = through && want === 'webgl2' ? host.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }) : null;
  const { renderer, backend } = await startRenderer(WebGPURenderer, { canvas: host, antialias: false, search: want === 'webgl2' ? '?gl' : search, ...(raw && { context: raw, forceWebGL: true }) } as any);
  const canvas = renderer.domElement;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const lab = (make ?? await SCENES[id].load())(renderer), camera = new PerspectiveCamera(40, 1, lab.near, lab.far);
  const cam = makeCamera(camera, lab), shoot = makeShoot(renderer, lab, camera);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hand = operator ? makeOperate(renderer, lab, camera, shoot.frame, still, () => ctx.view?.({ tele: 0 }), () => ask()) : null;
  await lab.ready;
  const fx = await through?.({ renderer, lab, camera, shoot, raw, view: () => lab.views[VIEWS[view] ?? 'wide'], ask: () => ask(), read: r => ctx.read(r) }) ?? null;

  let shown = false, playing = false, raf = 0, last = 0, owed = 0, view = -1, drawn = 0, since = 0, speed = 1, cut = 0, stale = true, sceneNow = '', stepped = 0;
  const shootNow = () => { cam.pose(); if (!fx?.own) shoot.draw(canvas.width, canvas.height); fx?.fresh?.(); };
  /** A held frame shows the blend and the blur: a short run leads up to it. */
  const still1 = (now: number) => {
    const { n, dt } = fx!.lead?.() ?? { n: 1, dt: 0 };
    fx!.reset?.();
    cam.advance(-dt * (n - 1), speed);
    for (let i = n - 1; i >= 0; i--) {
      if (stale || i || n > 1) shootNow();
      fx!.show(now - i * dt * 1000, cut);
      if (i) cam.advance(dt, speed);
    }
    stepped = now;
  };
  const loop = (now: number) => {
    raf = 0;
    if (!shown || document.hidden) { last = 0; return; }
    // The film's frame rate drops the screen frames between two of its own.
    if (playing && (hand && !hand.due(now) || fx?.due && !fx.due(now))) { raf = requestAnimationFrame(loop); return; }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (playing) { lab.update(dt); cam.advance(dt, speed); fx?.tick?.(dt); }
    const settled = lab.settled?.() ?? true;
    let moving = false;
    if (fx) {
      // The scene's first frames compile, and its clouds build up over several.
      stale ||= playing || !settled || !fx.after;
      if (playing) { shootNow(); fx.show(now, cut); } else still1(now);
      stale = false;
    } else {
      cam.pose();
      moving = !!hand?.step(dt, playing);
      shoot.draw(canvas.width, canvas.height);
      if (hand) hand.show(now); else shoot.show();
    }
    if (owed) owed--;
    if (playing) {
      drawn++;
      if (now - since > 1000) { if (since) ctx.read({ drawn: drawn * 1000 / (now - since) }); since = now; drawn = 0; }
    }
    if (playing || owed || moving || !(lab.settled?.() ?? true)) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  // Two draws: the first one compiles.
  const ask = () => { owed = 2; if (!raf && shown) raf = requestAnimationFrame(loop); };

  const off1 = new AbortController(), on = { signal: off1.signal };
  canvas.style.touchAction = 'none';
  let travel = 0;
  canvas.addEventListener('pointerdown', e => { travel = 0; canvas.setPointerCapture(e.pointerId); }, on);
  canvas.addEventListener('pointerup', e => {
    if (!hand || travel >= 5) return;
    const r = canvas.getBoundingClientRect();
    ctx.view?.(hand.tap((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2));
    ask();
  }, on);
  canvas.addEventListener('pointermove', e => { if (canvas.hasPointerCapture(e.pointerId)) { travel += Math.abs(e.movementX) + Math.abs(e.movementY); if (!fx?.grabs?.() && !hand?.drag(e.movementX, e.movementY, canvas.clientHeight)) cam.drag(e.movementX, e.movementY, canvas.clientHeight); stale = true; ask(); } }, on);
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom(Math.exp(-e.deltaY * 0.001)); stale = true; ask(); }, { ...on, passive: false });
  canvas.addEventListener('dblclick', () => { if (hand) ctx.view?.(hand.out()); cam.home(); stale = true; ask(); }, on);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); }, on);

  return {
    canvas, backend,
    ...(fx && { splits: fx.splits ?? ['off'] }),
    /** The focal length in mm and the focus in dioptres. */
    optics: () => hand?.optics(),
    size(w: number, h: number) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / Math.max(1, w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      stale = true;
      ask();
    },
    set(values: Record<string, any>, left: Record<string, any> | 'off' | null, split = 0) {
      const now = left === 'off' && !fx ? { ...values, ...off } : values;
      lab.set(sceneKeys ? Object.fromEntries(sceneKeys.map(k => [k, now[k]])) : now);
      hand?.set(now);
      if (fx) {
        cut = left === 'off' ? split : 0;
        speed = values.speed ?? 1;
        const key = JSON.stringify([sceneKeys ? sceneKeys.map(k => now[k]) : now, values.view]);
        if (key !== sceneNow) { sceneNow = key; stale = true; }
        fx.set(now, left && left !== 'off' ? left : null, split);
      }
      if ((values.view ?? 0) !== view) { view = values.view ?? 0; cam.view(VIEWS[view] ?? 'wide'); }
      // On some cards the call is a toy, not a move.
      cam.move((fx ? MOVES.find(m => m === values.call) : MOVES[values.move]) ?? 'still');
      ask();
    },
    show(is: boolean) { shown = is; if (is) ask(); },
    /** One film frame on, while paused. */
    ...(fx?.lead && { step() {
      if (playing || !shown) return;
      const { dt } = fx.lead!();
      lab.update(dt);
      cam.advance(dt, speed);
      stepped += dt * 1000;
      shootNow();
      fx.show(stepped, cut);
    } }),
    play(is: boolean) { playing = is; since = drawn = 0; if (is) ask(); },
    dispose() {
      shown = false;
      cancelAnimationFrame(raf);
      off1.abort();
      hand?.dispose();
      fx?.dispose();
      shoot.dispose();
      lab.dispose();
      renderer.dispose();
    },
  };
}
