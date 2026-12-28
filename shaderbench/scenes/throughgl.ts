// The effects that are raw GLSL only: the lab's own bench (bench.js) and Three post (postbench.js).
// Both run on the scene's WebGL2 context and read its frame.
import { Matrix4, Matrix3, Quaternion, Vector3 } from 'three/webgpu';
import { makeConditions } from '../../shared/conditions.js';
import { dayAt } from '../../shared/daytime.js';
import { GLASS_FX, WETGLASS_FX } from '../../shared/glass-fx.js';
import { makeSkyWeather } from '../../shared/system-skyweather.js';
import { makeSea } from '../../shared/system-seastate.js';
import { makeWetPane, SIM_RATES } from '../../shared/system-wetpane.js';
import { wetGlassMotion } from '../../shared/wetglass.js';
import type { Kit, Through } from './through.js';
import type { V3 } from './types.js';

// The Smoke card's first camera: 3.2 m from the plume with a tangent of 0.42.
const SMOKE_AT = 3.2 * 0.42;
// The terrace lamp for drops, in the Precip card's own lamp units.
const LAMP_K = 300;
// How much the sun adds to the plume's own light.
const SUN_K = 4;
// The drops' count at a full fall, and their lens: the World precipitation card's own.
const PF_N = 4000, PF_LENS = { focus: 4, aper: 0.008 };
// Rain values that draw no drop.
const NO_RAIN = { scene: 0, call: 'rain', fall: 0, radius: 0, radiusVar: 0, flutter: 0, rate: 0, rateVar: 0, lobe: 0, expo: 0, gain: 0, count: 0 };
// The sky's light on a drop, against the mean of the system's ambient light.
const SKY_K = 12;

/** Where the camera stands, for an effect with a space of its own. */
function sight({ lab, camera, view }: Kit) {
  const home = new Matrix4(), turn = new Matrix3(), q = new Quaternion(), p = new Vector3();
  return () => {
    const { eye, target, fov } = view(), f = camera.projectionMatrix.elements[5];
    home.lookAt(new Vector3(...eye), new Vector3(...target), new Vector3(0, 1, 0));
    q.setFromRotationMatrix(home).invert().multiply(camera.quaternion);
    turn.setFromMatrix4(home.makeRotationFromQuaternion(q));
    const { lamp, sun } = lab.lights();
    p.set(...(lamp?.at ?? [0, 0, 0]) as V3).applyMatrix4(camera.matrixWorldInverse);
    return {
      f, turn: turn.toArray(), tan: 1 / f, far: SMOKE_AT / Math.tan(fov * Math.PI / 360), light: 1 + SUN_K * (sun?.level ?? 0),
      lamp: p.toArray(), lampC: (lamp?.colour ?? [0, 0, 0]).map(c => c * LAMP_K * (lamp?.level ?? 0)),
    };
  };
}

/** The state a raw pass starts from; three leaves its own. */
function clean(gl: WebGL2RenderingContext) {
  for (const c of [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c);
  gl.colorMask(true, true, true, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
}

type Post = (id: string, v: Record<string, any>) => Record<string, any>;

/** One card of bench.js, on the scene's frame. */
export async function throughBench(kit: Kit, id: string, post: Post): Promise<Through> {
  const { renderer, shoot, raw, ask, read } = kit, gl = raw!, look = sight(kit);
  const make = (await import('../bench.js' as string)).bench;
  clean(gl);
  const b = await make(gl, {
    stage: () => { const h = shoot.handles()!; return { tex: h.color, depthTex: h.depth, w: shoot.frame.width, h: shoot.frame.height, ...look() }; },
    // The bench may touch GL between two frames.
    poke: () => { shoot.reset(); ask(); },
  });
  b.open = true;
  shoot.reset();
  let now: Record<string, any> = {}, left: Record<string, any> | null = null, split = 0, t = 0;
  return {
    after: true, splits: ['values'],
    set(v, other = null, at = 0) { now = v; left = other; split = at; },
    tick(dt) { t += Math.min(0.05, dt); },
    grabs: () => b.wipes,
    show() {
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      if (left) b.draw(id, left, w, h, t, post(id, left));
      b.draw(id, now, w, h, t, post(id, now), undefined, left ? Math.round(split * w) : 0);
      shoot.reset();
      // A toy's rows move the knobs, so the panel follows.
      read({});
    },
    dispose() { b.open = false; },
  };
}

/** Three post: the three 0.170 chain of three-post.ts, on the scene's frame. */
export async function throughPost({ renderer, camera, shoot, raw }: Kit): Promise<Through> {
  const gl = raw!, chain = (await import('../postbench.js' as string)).onFrame(gl, camera);
  shoot.reset();
  let now: Record<string, any> = {}, left: Record<string, any> | null = null, split = 0;
  return {
    after: true, splits: ['values'],
    set(v, other = null, at = 0) { now = v; left = other; split = at; },
    show() {
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      chain.draw(shoot.handles(), w, h, now, left, split);
      shoot.reset();
    },
    dispose() { chain.dispose(); },
  };
}

/**
 * Sky and weather on the scene's frame (shared/system-skyweather.ts).
 * The scene holds the hour, the clouds and the fog; the system gives each joined module its signals.
 * A module joins when its switch is on: its files load then.
 */
export async function throughSkyWeather(kit: Kit, post: Post, weather: ReturnType<typeof import('../../shared/bay-light.js').bayConditions>, controls: ReturnType<typeof import('../../shared/weather-tuning.js').weatherTuning>): Promise<Through> {
  const { renderer, shoot, raw, ask, read } = kit, gl = raw!, look = sight(kit);
  // The drops add to the scene's light, and the picture keeps the scene's own tone curve.
  const out = { ...post('precip', {}), glow: false, grade: false, vig: 0, grain: 0, curve: 'ouFilmAces' };
  let v: Record<string, any> = { hour: 12 }, tune: Record<string, number> = {}, t = weather.time, gone = false, lastWet = -1;
  const env = makeSkyWeather({ day: { at: () => dayAt(v.hour) }, weather });
  const sample = controls.sequence();
  let nextReading = 0;
  const report = () => {
    lastWet = Math.round(weather.wet * 100);
    nextReading = t + 0.2;
    read({ sky: v.sequence ? { storm: weather.storm, fog: weather.fog } : null,
      rain: env.now.rain ?? 0, wet: weather.wet, wind: Math.hypot(env.now.wind?.x ?? 0, env.now.wind?.z ?? 0), joined: env.joined.length });
  };
  const sea = makeSea({ from: env });
  kit.lab.joinWeather?.(env, sea);
  /** The bench that draws the drops, and the drops' values for this rain. */
  let b: any = null, rain: Record<string, number | string> | null = null, loading = false;
  let profile: typeof import('../../shared/precipfield.js').pfProfile, move: ReturnType<typeof import('../../shared/precipfield.js').pfMotion>;
  /** The pane's values for this weather; null when the pane is not joined. */
  let pane: Record<string, any> | null = null;
  const motion = wetGlassMotion();
  const takePane = (now: { paneRain?: number; paneMist?: number; wind?: { x: number; z: number } }, dt: number) => {
    const m = motion.step(dt, Math.hypot(now.wind?.x ?? 0, now.wind?.z ?? 0));
    pane = { ...GLASS_FX.defaults, scene: 0, call: 'system', pmodel: 0, hour: v.hour, wet: now.paneRain ?? 0, fog: now.paneMist ?? 0, flow: m.flow, mx: m.m[0], my: m.m[1] };
    for (const k of ['strip', 'dens', 'tl0', 'stick', 'grow', 'scale']) pane[k] = v[`glass_${k}`];
  };
  const wants = () => !!(v.rainOn || v.paneOn);
  const takeRain = (now: { rain?: number; wind?: { x: number; z: number } }, dt: number) => {
    const r = profile(now.rain ?? 0, tune), wind = now.wind ?? { x: 0, z: 0 }, m = kit.camera.matrixWorld.elements;
    const at = move(dt, { x: wind.x * m[0] + wind.z * m[2], z: wind.x * m[8] + wind.z * m[10] }, r);
    rain = r.count > 0 ? { scene: 0, call: 'rain', ...PF_LENS, ...r, ...at, gone: at.fall, fall: r.fall, count: Math.round(PF_N * r.count) } : null;
  };
  /** Joins and leaves the modules by their switches. */
  const sync = () => {
    for (const [id, on, take] of [['precip', v.rainOn, takeRain], ['glass', v.paneOn, takePane]] as const) {
      const joined = env.joined.includes(id);
      if (on && !joined) env.join({ [id]: take });
      else if (!on && joined) { env.leave(id); if (id === 'precip') rain = null; else pane = null; }
    }
  };
  const loadRain = async () => {
    loading = true;
    const [{ bench }, field] = await Promise.all([import('../bench.js' as string), import('../../shared/precipfield.js' as string)]);
    profile = field.pfProfile;
    move = field.pfMotion();
    if (gone) return;
    clean(gl);
    b = await bench(gl, {
      stage: () => {
        const h = shoot.handles()!, a = env.now.ambient ?? [0, 0, 0];
        return { tex: h.color, depthTex: h.depth, w: shoot.frame.width, h: shoot.frame.height, ...look(), sky: Array(3).fill((a[0] + a[1] + a[2]) / 3 * SKY_K) };
      },
      poke: () => { shoot.reset(); ask(); },
    });
    b.open = true;
    shoot.reset();
    sync();
    ask();
  };
  return {
    after: true, splits: [],
    set(next) {
      v = next;
      tune = controls.tune(v);
      const target = sample(v, 0);
      if (target) weather.set(target);
      if (wants() && !loading) loadRain();
      else if (b) sync();
      env.to(t);
      sea.to(t);
      report();
    },
    tick(dt) {
      t += dt;
      const target = sample(v, dt);
      if (target && (weather.storm !== target.storm || weather.fog !== target.fog)) weather.set(target);
      env.to(t);
      sea.to(t);
      if (target ? t >= nextReading : Math.round(weather.wet * 100) !== lastWet) report();
    },
    show() {
      if (!b || (!rain && !pane)) { shoot.show(); return; }
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      if (pane) b.draw('glass', { ...pane, rain }, w, h, t, out);
      else b.draw('precip', rain, w, h, t, out);
      shoot.reset();
    },
    dispose() { gone = true; if (b) b.open = false; },
  };
}

// Which pane a card's Pane value joins.
const PANE_IDS = [null, 'glass', 'wetglass'] as const;
type SimDrive = { rain: number; mist: number; wind: number; fog: number; side: number };

/**
 * The Wet pane on the scene's frame (shared/system-wetpane.ts).
 * The scene holds the hour and the weather; the system gives the joined pane its water and its air speed.
 * One pane joins at a time: the bench draws one.
 */
export async function throughWetPane(kit: Kit, post: Post): Promise<Through> {
  const { renderer, shoot, raw, ask, read } = kit, gl = raw!, look = sight(kit);
  // The picture keeps the scene's own tone curve.
  const out = { ...post('precip', {}), glow: false, grade: false, vig: 0, grain: 0, curve: 'ouFilmAces' };
  const weather = makeConditions({ storm: 0, fog: 0 });
  let v: Record<string, any> = { hour: 12 }, left: Record<string, any> | null = null, split = 0, t = 0, gone = false;
  const sys = makeWetPane({
    weather,
    // A roof or a tunnel stops a share of the rain.
    rain: now => (now.paneRain ?? 0) * (1 - (v.shelter ?? 0)),
    // A vehicle's speed replaces the wind's.
    speed: now => (v.ride > 0 ? v.ride : Math.hypot(now.wind?.x ?? 0, now.wind?.z ?? 0)),
    reduce: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  const motion = wetGlassMotion();
  // The bench owns the simulated pane; this takes the system's drive for it.
  let drive: SimDrive | null = null;
  const sim = { advance(_dt: number, d: SimDrive) { drive = d; } };
  const parts = { glass: motion, wetglass: sim };
  let b: any = null;
  /** Joins the pane of the card's Pane value; the other leaves. */
  const sync = () => {
    for (const id of ['glass', 'wetglass'] as const) {
      const on = PANE_IDS[v.pane ?? 0] === id, joined = sys.joined.includes(id);
      if (on && !joined) sys.join({ [id]: parts[id] });
      else if (!on && joined) { sys.leave(id); if (id === 'wetglass') drive = null; }
    }
  };
  /** The bench's values for the joined pane; null when the pane has none yet. */
  const paneOf = () => {
    const base = { ...GLASS_FX.defaults, ...WETGLASS_FX.defaults, scene: 0, call: 'system', hour: v.hour, rain: null };
    if (v.pane === 1) return { ...base, pmodel: 0, wet: sys.now.paneWet ?? 0, fog: sys.now.paneMist ?? 0, flow: motion.flow, mx: motion.m[0], my: motion.m[1] };
    // Side -1: the air comes from the right, so the drops go left.
    return drive ? { ...base, pmodel: 1, simRain: drive.rain / SIM_RATES.rain, simMist: drive.mist / SIM_RATES.mist, simWind: drive.wind, simDir: drive.side < 0 ? 180 : 0, simFog: drive.fog } : null;
  };
  const tell = () => read({ rain: sys.now.paneRain ?? 0, wet: sys.now.paneWet ?? 0, speed: sys.now.paneSpeed ?? 0, joined: sys.joined.length });
  (async () => {
    const { bench } = await import('../bench.js' as string);
    if (gone) return;
    clean(gl);
    b = await bench(gl, {
      stage: () => { const h = shoot.handles()!; return { tex: h.color, depthTex: h.depth, w: shoot.frame.width, h: shoot.frame.height, ...look() }; },
      poke: () => { shoot.reset(); ask(); },
    });
    b.open = true;
    shoot.reset();
    ask();
  })();
  return {
    after: true, splits: ['values'],
    set(next, other = null, at = 0) {
      v = next; left = other; split = at;
      weather.set({ storm: next.storm ?? 0, fog: next.fog ?? 0 });
      sync();
      sys.to(t);
      tell();
    },
    tick(dt) { t += Math.min(0.05, dt); sys.to(t); },
    grabs: () => !!b?.wipes,
    show() {
      const pane = v.pane ? paneOf() : null;
      if (!b || !pane) { shoot.show(); tell(); return; }
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      // The left side shows the same pane, or the bare scene.
      if (left) b.draw(left.pane ? 'glass' : 'precip', left.pane ? pane : { ...NO_RAIN, ...PF_LENS }, w, h, t, out);
      b.draw('glass', pane, w, h, t, out, undefined, left ? Math.round(split * w) : 0);
      shoot.reset();
      tell();
    },
    dispose() { gone = true; if (b) b.open = false; },
  };
}
