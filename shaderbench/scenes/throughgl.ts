// The effects that are raw GLSL only: the lab's own bench (bench.js) and Three post (postbench.js).
// Both run on the scene's WebGL2 context and read its frame.
import { Matrix4, Matrix3, Quaternion, Vector3 } from 'three/webgpu';
import { makeConditions } from '../../shared/conditions.js';
import { dayAt } from '../../shared/daytime.js';
import { makeSkyWeather } from '../../shared/system-skyweather.js';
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
export async function throughSkyWeather(kit: Kit, post: Post): Promise<Through> {
  const { renderer, shoot, raw, ask, read } = kit, gl = raw!, look = sight(kit);
  // The drops add to the scene's light, and the picture keeps the scene's own tone curve.
  const out = { ...post('precip', {}), glow: false, grade: false, vig: 0, grain: 0, curve: 'ouFilmAces' };
  const weather = makeConditions({ storm: 0, fog: 0 });
  let v: Record<string, any> = { hour: 12 }, left: Record<string, any> | null = null, split = 0, t = 0, gone = false;
  const env = makeSkyWeather({ day: { at: () => dayAt(v.hour) }, weather });
  /** The bench that draws the drops, and the drops' values for this rain. */
  let b: any = null, rain: Record<string, number> | null = null, loading = false, pfRain: (air: number) => Record<string, number>;
  const takeRain = (now: { rain?: number }) => {
    const r = pfRain(now.rain ?? 0);
    rain = r.count > 0 ? { scene: 0, call: 'rain', flutter: 0, rate: 0, rateVar: 0, ...PF_LENS, ...r, count: Math.round(PF_N * r.count) } : null;
  };
  const loadRain = async () => {
    loading = true;
    const [{ bench }, field] = await Promise.all([import('../bench.js' as string), import('../../shared/precipfield.js' as string)]);
    pfRain = field.pfRain;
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
    if (v.rainOn) env.join({ precip: takeRain });
    ask();
  };
  return {
    after: true, splits: ['values'],
    set(next, other = null, at = 0) {
      v = next; left = other; split = at;
      weather.set({ storm: next.storm ?? 0, fog: next.fog ?? 0 });
      const joined = env.joined.includes('precip');
      if (next.rainOn && !loading) loadRain();
      else if (next.rainOn && b && !joined) env.join({ precip: takeRain });
      else if (!next.rainOn && joined) { env.leave('precip'); rain = null; }
      env.to(t);
      read({ rain: env.now.rain ?? 0, wet: env.now.wet ?? 0, wind: Math.hypot(env.now.wind?.x ?? 0, env.now.wind?.z ?? 0), joined: env.joined.length });
    },
    tick(dt) { t += Math.min(0.05, dt); env.to(t); },
    show() {
      if (!b || !rain) { shoot.show(); return; }
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      // The left side of a compare: the same weather, with or without the rain.
      if (left) b.draw('precip', left.rainOn ? rain : { ...rain, count: 0 }, w, h, t, out);
      b.draw('precip', rain, w, h, t, out, undefined, left ? Math.round(split * w) : 0);
      shoot.reset();
    },
    dispose() { gone = true; if (b) b.open = false; },
  };
}
