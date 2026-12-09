// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final image: the scene, depth of field on a moon, three's own output step, colour split, halation, lens dirt, film grain.
// K: Star Chart's colour split, halation, lens dirt and grain, ported from starchart/render.js (the final pass).
// With every part at 0 the scene renders straight to the screen, as before.
import { Fn, clamp, cos, dot, exp, float, floor, fract, getScreenPosition, getViewPosition, length, log, max, min, mix, pass, renderOutput, screenCoordinate, screenSize, screenUV, smoothstep, sqrt, step, texture, uint, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { AmbientLight, Frustum, HalfFloatType, Matrix4, NodeMaterial, QuadMesh, RenderPipeline, RenderTarget, Sphere, Vector2, Vector3, type Object3D, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import * as GPU from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { makeBand, makeProbeCam } from '../../../shared/probecam-tsl.js';
import type { BandNumbers, ProbeNumbers } from '../../../shared/probecam.js';
import { makeGlow } from './glow.ts';
import { makeDof } from './dof.ts';

// Star Chart's film grain, 0.018, times 0.9 in its final pass.
const GRAIN = 0.018 * 0.9;
// A new frame of grain 24 times a second.
const FPS = 24;
// Star Chart's colour split on the full view: 0.0025 of the frame per half frame.
// Planetarium has no long lens weight, so the long lens's extra 0.0015 stays out.
const SPLIT = 0.0025;
// Star Chart's halation for the Sun: its tint, at 0.45.
const HAL = new Vector3(1, 0.42, 0.12), HAL_K = 0.45;
// The light's luminance stands in for Star Chart's hot plus cool light.
const LUMA = vec3(0.2126, 0.7152, 0.0722);
// Star Chart's lens dirt: film 0.35, times 0.35 in its final pass.
const DIRT = 0.35 * 0.35;
// Star Chart's highlight roll-off: 0.35 toward a warm white.
const ROLL_K = 0.35;
// The light on the glass falls over 0.12 frame heights from the Sun.
// Star Chart's falls over 240 of 696 star units: 0.12 frame heights on its full view.
const FALL = 0.12;
// The Sun's light in the lens: white with a warm cast, as the flare's.
const WARM = new Vector3(1, 0.93, 0.82);
// Star Chart's rows reach further above 1: k times as far.
const reach = (v: number, k: number) => v <= 1 ? v : 1 + (v - 1) * k;
// The widest blur at Depth of field 1: 3 CSS pixels.
const BLUR = 3;
// A flat band lights the night side faintly, so its colour reads there.
// 0.15 is 5 % of the Sun's 3: the day side keeps its look.
const NIGHT = 0.15;
// Rings reach 2.5 radii: the frame test takes the world that wide.
const RING = 2.5;
// Settings > Motion > Film: Star Chart's frame blend and shutter.
const FILM_BLEND = 0.15, SHUTTER = 0.55;
// A gap this long drops the last frame, in ms.
const GAP = 250;
// The blur's taps along each pixel's move.
const TAPS = 12;

// PCG3D (Jarzynski and Olano 2020): three independent 32-bit draws.
// The last z step is left out: only x and y are read.
const pcg3 = (a, b, c) => {
  const M = uint(1664525), A = uint(1013904223), S = uint(16);
  const x = a.mul(M).add(A).toVar(), y = b.mul(M).add(A).toVar(), z = c.mul(M).add(A).toVar();
  x.addAssign(y.mul(z)); y.addAssign(z.mul(x)); z.addAssign(x.mul(y));
  x.assign(x.bitXor(x.shiftRight(S))); y.assign(y.bitXor(y.shiftRight(S))); z.assign(z.bitXor(z.shiftRight(S)));
  x.addAssign(y.mul(z)); y.addAssign(z.mul(x));
  return [x, y];
};

// Star Chart's value noise and its four-octave fbm.
const h13 = p0 => {
  const p = fract(p0.mul(0.1031)).toVar();
  p.addAssign(dot(p, p.zyx.add(31.32)));
  return fract(p.x.add(p.y).mul(p.z));
};
const vn = p => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => h13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
};
const fbm = p0 => {
  let s = float(0), p = p0, a = 0.5;
  for (let k = 0; k < 4; k++) { s = s.add(vn(p).mul(a)); p = p.mul(2.03).add(7.1); a *= 0.5; }
  return s;
};

// The Sun's flare: its place, gain, light past the world and tint.
type SunLike = { mesh: Object3D; u: { src: { value: Vector3 }; gain: { value: number }; light: { value: Vector3 }; tint: { value: Vector3 } } };
// On a moon: the moon and its world, each a unit globe scaled; else null.
type Focus = () => { moon: Object3D; world: Object3D } | null;
export type Post = {
  grain: { value: number }; split: { value: number }; hal: { value: number }; dirt: { value: number }; roll: { value: number }; dof: { value: number };
  setSplit(v: number): void; setDirt(v: number): void; useSun(sun: SunLike): void; useFocus(f: Focus): void; render(): void;
  // The Dev Frames rows; Film overrides both.
  frames: { blend: number; blur: number };
  // A probe camera's look over the final image; null is off.
  probe(n: ProbeNumbers | null): void;
  // The wavelength filter; null is off.
  band(n: BandNumbers | null): void;
  // The camera's and the band's share of the frame, 0 to 1.
  fade(k: number): void;
};

export function makePost(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Post {
  const grain = uniform(1), split = uniform(1), hal = uniform(1), dirt = uniform(1), roll = uniform(1), time = uniform(0), dpr = uniform(1);
  const sunAt = uniform(new Vector2(-9, -9)), sunK = uniform(0), sunCol = uniform(new Vector3());
  let sun: SunLike | null = null, focusOf: Focus | null = null;
  const dof = uniform(1), deep = uniform(0);
  // The probe camera builds on first use.
  let cam: ReturnType<typeof makeProbeCam> | null = null, look: ProbeNumbers | null = null;
  const buf = new Vector2(), camSize = new Vector2();
  // The wavelength filter sits before the grain, as a filter before film.
  const band = makeBand(TSL, GPU);
  const night = new AmbientLight(0xffffff, 0);
  scene.add(night);
  // The dirt bakes once at 512 x 512: smudges in red, fine specks in green.
  const dirtRT = new RenderTarget(512, 512, { depthBuffer: false });
  const bake = new NodeMaterial();
  bake.fragmentNode = Fn(() => {
    const u = uv();
    const lo = smoothstep(0.5, 0.8, fbm(vec3(u.mul(vec2(6, 3)), 11))).mul(0.7);
    const hi = smoothstep(0.78, 0.95, fbm(vec3(u.mul(18), 13)));
    return vec4(lo, hi, 0, 1);
  })();
  const bakeQ = new QuadMesh(bake);
  let baked = false;
  // The scene's pass matches three's own frame buffer: half floats, the same samples.
  const scenePass = pass(scene, camera, { samples: renderer.samples });
  // The bloom chain runs only while the halation shows.
  const glow = makeGlow(scenePass.getTextureNode(), () => hal.value > 0);
  // The depth of field runs only on a moon with its world in frame.
  const lens = makeDof(scenePass.getTextureNode(), scenePass.getTextureNode('depth'), () => deep.value > 0);
  // The parts below find the world in frame and the moon's far side.
  const frustum = new Frustum(), pm = new Matrix4(), ball = new Sphere(), at = new Vector3(), ahead = new Vector3(), eye = new Vector3();
  const aim = () => {
    const f = focusOf?.();
    if (!f) return false;
    camera.updateMatrixWorld();
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pm, camera.coordinateSystem, camera.reversedDepth);
    f.world.getWorldPosition(ball.center);
    ball.radius = f.world.getWorldScale(at).x * RING;
    if (!frustum.intersectsSphere(ball)) return false;
    // The sharp band ends at the moon's far side, along the view axis.
    camera.getWorldPosition(eye);
    camera.getWorldDirection(ahead);
    lens.focus.value = f.moon.getWorldPosition(at).sub(eye).dot(ahead) + f.moon.getWorldScale(at).x;
    lens.near.value = camera.near;
    lens.far.value = camera.far;
    lens.blur.value = dof.value * BLUR * renderer.getPixelRatio();
    return true;
  };
  const out = Fn(() => {
    // The lens splits colour toward the frame's edge: red out, blue in, 1.4 times as far.
    const t = scenePass.getTextureNode(), u = uv();
    const src = p => deep.greaterThan(0.5).select(lens.out.sample(p), t.sample(p));
    const ca = u.sub(0.5).mul(split.mul(SPLIT));
    const r = renderOutput(src(u.add(ca))), g = renderOutput(src(u)), b = renderOutput(src(u.sub(ca.mul(1.4))));
    // Halation: the film's red glow round bright light.
    const bll = dot(glow.out.sample(u).rgb, LUMA);
    const ch = vec3(r.r, g.g, b.b).add(uniform(HAL).mul(float(1).sub(exp(bll.mul(-0.8)))).mul(hal.mul(HAL_K)));
    // Lens dirt: smudges on the glass catch the Sun's light near it.
    const s = screenUV, asp = screenSize.x.div(screenSize.y), d = texture(dirtRT.texture);
    const smudge = d.sample(vec2(s.x.mul(min(asp, 2)).mul(0.5), s.y)).r.add(d.sample(s).g);
    const sl = exp(length(s.sub(sunAt).mul(vec2(asp, 1))).div(-FALL)).mul(0.8).add(0.05).mul(sunK);
    // A disc band reads the globes from the scene's depth: space is 1.
    const depth = scenePass.getTextureNode('depth');
    const maskAt = d => float(1).sub(step(1, depth.sample(u.add(d)).r));
    const c = band.node(ch.add(sunCol.mul(smudge).mul(float(1).sub(exp(sl.mul(-0.8)))).mul(dirt.mul(DIRT))), maskAt);
    // Highlights roll off to white, as on film.
    const lum = dot(c, vec3(0.3, 0.55, 0.15));
    const cw = mix(c, vec3(1, 0.98, 0.94), smoothstep(0.75, 1.02, lum).mul(ROLL_K).mul(roll));
    // One CSS pixel a grain; an integer hash per grain and frame never repeats.
    const gi = floor(screenCoordinate.xy.div(max(dpr, 1)));
    const [gx, gy] = pcg3(uint(gi.x), uint(gi.y), uint(floor(time.mul(FPS))));
    // Box-Muller turns two uniform draws into one gaussian of unit spread.
    const S = uint(8);
    const ux = float(gx.shiftRight(S)).add(0.5).div(16777216), uy = float(gy.shiftRight(S)).add(0.5).div(16777216);
    const gr = clamp(sqrt(log(ux).mul(-2)).mul(cos(uy.mul(6.2831853))), -4, 4);
    return vec4(clamp(cw.add(gr.mul(GRAIN).mul(grain)), 0, 1), g.a);
  })();
  const pipe = new RenderPipeline(renderer, out);
  // The pass applies three's output step itself, before the grain.
  pipe.outputColorTransform = false;
  // The finished frame blurs along the camera's move, then blends back.
  const frames = { blend: 0, blur: 0 };
  const rt = () => new RenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType });
  const filmSrc = rt(), filmRT = [rt(), rt()];
  let filmK = 0, filmOn = false, filmAt = 0;
  const src = texture(filmSrc.texture), prev = texture(filmRT[1].texture), shown = texture(filmRT[0].texture);
  const projInv = uniform(new Matrix4()), camWorld = uniform(new Matrix4()), prevView = uniform(new Matrix4()), prevProj = uniform(new Matrix4());
  const blend = uniform(0), shutter = uniform(0);
  const filmNode = Fn(() => {
    const u = uv();
    // Each pixel's place a frame ago, from the depth and the last camera.
    const vp = getViewPosition(u, scenePass.getTextureNode('depth').sample(u).r, projInv);
    const was = getScreenPosition(prevView.mul(camWorld.mul(vec4(vp, 1))).xyz, prevProj);
    const move = u.sub(was).mul(shutter);
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    const j = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)).mul(52.9829189));
    let sum = vec3(0);
    for (let k = 0; k < TAPS; k++) sum = sum.add(src.sample(u.sub(move.mul(j.add(k).div(TAPS)))).rgb);
    return vec4(mix(sum.div(TAPS), prev.sample(u).rgb, blend), 1);
  })();
  const filmPipe = new RenderPipeline(renderer, filmNode);
  filmPipe.outputColorTransform = false;
  const showPipe = new RenderPipeline(renderer, vec4(shown.sample(uv()).rgb, 1));
  showPipe.outputColorTransform = false;
  const keepCamera = () => { prevView.value.copy(camera.matrixWorldInverse); prevProj.value.copy(camera.projectionMatrix); };
  const film = (keep: number, open: number) => {
    renderer.getDrawingBufferSize(buf);
    if (filmSrc.width !== buf.x || filmSrc.height !== buf.y) { for (const t of [filmSrc, ...filmRT]) t.setSize(buf.x, buf.y); filmOn = false; }
    // A held frame must not trail into the next one.
    const now = performance.now();
    if (now - filmAt > GAP) filmOn = false;
    filmAt = now;
    // The first frame has no last frame: no blend, no blur.
    if (!filmOn) keepCamera();
    blend.value = filmOn ? keep : 0;
    shutter.value = open;
    projInv.value.copy(camera.projectionMatrixInverse);
    camWorld.value.copy(camera.matrixWorld);
    renderer.setRenderTarget(filmSrc);
    pipe.render();
    prev.value = filmRT[filmK ^ 1].texture;
    renderer.setRenderTarget(filmRT[filmK]);
    filmPipe.render();
    renderer.setRenderTarget(null);
    shown.value = filmRT[filmK].texture;
    showPipe.render();
    filmK ^= 1;
    filmOn = true;
    keepCamera();
  };

  return {
    grain, split, hal, dirt, roll, dof, frames,
    setSplit(v) { split.value = reach(v, 3); },
    setDirt(v) { dirt.value = reach(v, 4); },
    useSun(s) { sun = s; },
    useFocus(f) { focusOf = f; },
    band(n) {
      band.set(n);
      night.intensity = n && n.disc > 0 ? NIGHT * n.flat : 0;
    },
    fade(k) {
      band.strength(k);
      if (look && cam) cam.setMix(look.mix * k);
    },
    probe(next) {
      look = next;
      if (!next) return;
      cam ??= makeProbeCam(TSL, GPU, renderer);
      cam.set(next);
    },
    render() {
      deep.value = dof.value > 0 && aim() ? 1 : 0;
      // Look Film locks the blend and the shutter over the Dev rows.
      const locked = state.look === 'film';
      const keep = locked ? FILM_BLEND : frames.blend, open = locked ? SHUTTER : frames.blur;
      // A probe camera keeps its own frames: both step aside.
      const filming = !look && (keep > 0 || open > 0);
      if (!filming) filmOn = false;
      if (!filming && !look && !band.on && !deep.value && grain.value <= 0 && split.value <= 0 && hal.value <= 0 && dirt.value <= 0 && roll.value <= 0) { renderer.render(scene, camera); return; }
      if (!baked) {
        renderer.setRenderTarget(dirtRT);
        bakeQ.render(renderer);
        renderer.setRenderTarget(null);
        baked = true;
      }
      // The Sun lights the dirt only while its flare shows.
      if (sun) {
        const L = sun.u.light.value;
        sunK.value = sun.mesh.visible ? sun.u.gain.value * Math.max(L.x, L.y, L.z) : 0;
        sunAt.value.set(sun.u.src.value.x, sun.u.src.value.y);
        sunCol.value.copy(sun.u.tint.value).multiply(WARM);
      }
      // Reduced motion stills the grain.
      time.value = reduced() ? 0 : performance.now() / 1000;
      dpr.value = renderer.getPixelRatio();
      if (filming) { film(keep, open); return; }
      if (!look || !cam) { pipe.render(); return; }
      // The probe camera looks at the finished frame.
      renderer.getDrawingBufferSize(buf);
      if (!buf.equals(camSize)) { camSize.copy(buf); cam.setSize(buf.x, buf.y); }
      // Between the camera's frames the scene does not draw: the held frame shows.
      const now = performance.now() / 1000;
      const shot = cam.due(now);
      if (!shot) { cam.present(); return; }
      renderer.setRenderTarget(cam.input);
      pipe.render();
      renderer.setRenderTarget(null);
      cam.render(now, reduced());
    },
  };
}
