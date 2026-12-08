// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Saturn's clouds: the fluid carries a band map, and the material reads it.
// K: gasgiant/map.js: the bands' filaments and the storm's spiral, ported to TSL.
// The map: R moves the latitude, in degrees; G changes brightness; B tints, cool to warm.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, MeshStandardNodeMaterial, NodeMaterial, QuadMesh, RGBAFormat, RenderTarget, RepeatWrapping, type Vector3, type WebGPURenderer } from 'three/webgpu';
import { Fn, abs, asin, cos, float, fract, log, max, mix, modelWorldMatrixInverse, mx_fractal_noise_float, mx_noise_float, normalize, positionLocal, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { PHASE_S, PROFILE_N, profileData } from './bands.ts';
import { bandColat, hexBand, jitter, makeFlow, omega, sph } from './flow.ts';
import { makeRings } from './rings.ts';
import { axisOf, type World } from './bodies.ts';

// The band map's size: longitude by latitude.
const MAP_W = 2048, MAP_H = 1024;
// The polar vortex turns once in about 12 true hours.
const VORTEX = 2 * Math.PI / (12 * 3600);
// The map redraws at most this often, in ms.
const EVERY = 50;
// The fluid moves on in steps of this many true seconds.
// Half floats lose smaller steps, and the eddies stall.
const CHUNK = 1800;
const DEG = 180 / Math.PI;

function profileTexture() {
  const data = profileData(), u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, PROFILE_N, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export type Saturn = ReturnType<typeof makeSaturn>;

// sun: the Sun's direction in the scene.
export function makeSaturn(sun: Vector3, world: World) {
  const rings = makeRings(sun, world.flat);
  const profile = profileTexture();
  const prof = texture(profile);
  const flow = makeFlow(prof);
  // phase: the maps' phase, 0 to 1. spin: the vortex's angle.
  // blend: how far the shown eddies are from the last step to this one.
  const phase = uniform(0), spin = uniform(0), blend = uniform(0);

  // The clouds at a carried point: latitude shift, brightness, tint.
  // lon and lat are where the cloud started; latD is the texel's own latitude.
  // lonX is the texel's own longitude.
  const field = (lon, lat, lonX, latD, seed) => {
    const p = sph(lon, lat);
    // Filaments run east and west, five to one.
    const a = vec3(p.x, p.y.mul(5), p.z).mul(6).add(seed);
    const w = mx_fractal_noise_float(a.mul(0.35), 3, 2, 0.5);
    const fil = mx_fractal_noise_float(a.add(w.mul(1.3)), 5, 2.1, 0.55);
    const fine = mx_noise_float(a.mul(3.3).add(w));
    // The band the cloud came from, with a small wobble.
    // On the hexagon the band keeps its place: the hexagon stands still on the turn.
    const hx = hexBand(latD, 8);
    const amp = mix(float(0.35), float(1), smoothstep(8, 20, abs(lat.mul(DEG)))).mul(float(1).sub(hx.mul(0.85)));
    const from = float(90).sub(mix(bandColat(lon, lat.mul(DEG)), bandColat(lonX, latD), hx));
    const shift = from.sub(latD).add(w.mul(0.5).add(fil.mul(0.3)).mul(amp));
    return vec3(shift, fil.mul(0.06).add(fine.mul(0.035)), w.mul(0.6));
  };

  const pass = Fn(() => {
    const q = uv();
    const lon = q.x.mul(2 * Math.PI), lat = q.y.sub(0.5).mul(Math.PI), latD = lat.mul(DEG);
    // Two carried maps, half a cycle apart, cross-faded.
    // Each map holds its eddies; the jets add their turn times the map's age.
    const dm = mix(flow.last.sample(q), flow.maps.sample(q), blend), j = jitter(sph(lon, lat)), om = omega(prof, lat).mul(PHASE_S);
    const f1 = fract(phase.add(j)), f2 = fract(phase.add(j).add(0.5));
    const m1 = field(lon.sub(dm.x).sub(om.mul(f1)), lat.sub(dm.y), lon, latD, vec3(0));
    const m2 = field(lon.sub(dm.z).sub(om.mul(f2)), lat.sub(dm.w), lon, latD, vec3(17.3, 5.1, 9.7));
    const m = mix(m1, m2, abs(f1.mul(2).sub(1))).toVar();

    // The polar vortex at each pole: spiral arms on angle and log radius.
    const cp = float(90).sub(abs(latD));
    const vq = cp.div(3.5), lr = log(max(vq, 0.02));
    const ar = lon.mul(lat.sign()).add(spin).sub(lr.mul(2.6));
    const sp = vec2(cos(ar).mul(1.8).add(lr.mul(5)), sin(ar).mul(1.8)).toVar();
    // Folds: a warp of the spiral point, so filaments kink.
    sp.addAssign(vec2(mx_noise_float(vec3(sp.mul(0.8), 1.3)), mx_noise_float(vec3(sp.mul(0.8), 6.1))).mul(0.55));
    const st = mx_fractal_noise_float(vec3(sp.mul(1.2), 4.2), 3, 2, 0.5);
    const arm = sin(ar.mul(2).add(st.mul(1.4))).mul(0.5).add(0.5);
    const heart = float(1).sub(smoothstep(0, 0.3, vq));
    const inS = float(1).sub(smoothstep(0.95, 1.6, vq));
    m.y.addAssign(inS.mul(arm.sub(0.5).mul(0.14).add(st.mul(0.08))).sub(heart.mul(0.3)));
    m.z.addAssign(inS.mul(arm.sub(0.5).mul(-0.5)));
    return vec4(m, 1);
  });

  const make = () => {
    const rt = new RenderTarget(MAP_W, MAP_H, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
    rt.texture.wrapS = RepeatWrapping;
    rt.texture.wrapT = ClampToEdgeWrapping;
    return rt;
  };
  // Two maps: the material reads one while the pass writes the other.
  const maps = [make(), make()];
  let front = 0;
  const pm = new NodeMaterial();
  pm.fragmentNode = pass();
  const quad = new QuadMesh(pm);

  // The surface: the profile at the shifted latitude, lit by the Sun.
  const map = texture(maps[0].texture);
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const b = map.sample(uv());
  const lat = asin(normalize(positionLocal).y).mul(DEG).add(b.x);
  const base = prof.sample(vec2(lat.div(180).add(0.5), 0.5)).rgb;
  const tint = mix(vec3(0.95, 0.99, 1.06), vec3(1.05, 1, 0.92), b.z.mul(0.5).add(0.5).clamp(0, 1));
  // The rings' shadow falls on the clouds; the Sun's height over the rings sets its depth.
  const ax = axisOf(world), sunMu = Math.abs(sun.x * ax[0] + sun.y * ax[1] + sun.z * ax[2]);
  const sunL = modelWorldMatrixInverse.mul(vec4(uniform(sun), 0)).xyz;
  material.colorNode = base.mul(b.y.add(1).max(0.2)).mul(tint).mul(rings.shadow(positionLocal, sunL, sunMu));

  const paint = (renderer: WebGPURenderer) => {
    const back = maps[1 - front];
    renderer.setRenderTarget(back);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    front = 1 - front;
    map.value = back.texture;
  };

  let last = -1, lastT = 0, flowT = 0;
  return {
    material, rings, flow, map: () => maps[front], u: { phase, spin, blend },
    // Starts the fluid and paints the first map.
    start(renderer: WebGPURenderer) { flow.init(renderer); paint(renderer); },
    // Moves the clouds on to true time t, in seconds.
    update(renderer: WebGPURenderer, t: number) {
      const now = performance.now();
      if (t === lastT || now - last < EVERY) return;
      const frac = (s: number) => (s / PHASE_S) % 1;
      // Whole steps only: each advance then runs one exact step.
      const k = Math.floor((t - flowT) / CHUNK);
      if (k >= 1) { const to = flowT + k * CHUNK; flow.advance(renderer, to - flowT, to, frac(to), frac(flowT)); flowT = to; }
      // The shown eddies run one step behind, blended, so they never jump.
      blend.value = Math.min(1, (t - flowT) / CHUNK);
      const ph = frac(t);
      last = now; lastT = t;
      phase.value = ph;
      spin.value = (t * VORTEX) % (2 * Math.PI);
      paint(renderer);
    },
    dispose() { for (const m of maps) m.dispose(); flow.dispose(); rings.dispose(); profile.dispose(); pm.dispose(); material.dispose(); },
  };
}
