// The six pods on WebGPU: smoke strips and points of light.
// ship-tsl.ts draws them before the grade.
import { rushPhase } from '../../shared/fogvolume-tsl.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { SM_FIRE } from '../../shared/smoke.js';
import { smokeLight } from '../../shared/smoke-fx.js';
import { fbm } from '../../shared/star/noise.js';
import { NODES, PODS, makeTracks } from './pods.js';

// The deepest smoke in the light table.
const DEEP = 8, STEPS = 128;

export function makePods(T: typeof import('three/tsl'), G: typeof import('three/webgpu')) {
  const { attribute, clamp, exp, float, mix, smoothstep, texture, uniform, vec2, vec3, vec4 } = T;
  const tracks = makeTracks(), { trail, head } = tracks;
  // The shared smoke's look, with this toy's own values.
  const look = { ...SM_FIRE, ...fxPreset('gasgiant', 'smoke'), ...fxStored('gasgiant', 'smoke', Object.keys(SM_FIRE)) };
  const share = new Uint16Array(STEPS * 4);
  for (let i = 0; i < STEPS; i++) share.fill(G.DataUtils.toHalfFloat(smokeLight(i / (STEPS - 1) * DEEP, look)), i * 4, i * 4 + 4);
  const table = new G.DataTexture(share, STEPS, 1, G.RGBAFormat, G.HalfFloatType);
  table.minFilter = table.magFilter = G.LinearFilter;
  table.needsUpdate = true;
  // The sun's light on a white thing.
  // Then the cosine between the eye's way and the sun.
  const sun = uniform(new G.Color()), ahead = uniform(0);

  const group = new G.Group();
  type Part = { mesh: InstanceType<typeof G.Mesh>; live: InstanceType<typeof G.BufferAttribute>[] };
  function part(arrays: Record<string, [Float32Array, number]>, index: number[], light: unknown): Part {
    const g = new G.BufferGeometry(), live = Object.entries(arrays).map(([name, [array, size]]) => {
      const a = new G.BufferAttribute(array, size);
      a.setUsage(G.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    g.setIndex(index);
    const material = new G.NodeMaterial();
    material.transparent = true;
    material.depthWrite = false;
    material.side = G.DoubleSide;
    // The colour already holds its cover. Light alone has no cover.
    material.blending = G.CustomBlending;
    material.blendSrc = G.OneFactor;
    material.blendDst = G.OneMinusSrcAlphaFactor;
    material.fragmentNode = light as typeof material.fragmentNode;
    const mesh = new G.Mesh(g, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, live };
  }

  // The engine's light, as the ship's own burn.
  const BURN = vec3(0.62, 0.8, 1);
  const smoke = T.Fn(() => {
    const way = attribute('way', 'vec4') as any, age = attribute('age', 'vec3') as any, c = way.x, old = age.x;
    // The eddies belong to the smoke, so they hang with it.
    const curl = fbm(vec3(way.y.mul(6), c.mul(1.2), age.z)).toVar();
    const q = c.add(curl.sub(0.47).mul(old).mul(1.3)).toVar();
    const body = exp(q.mul(q).mul(-3.6)).mul(smoothstep(0.7, 1, c.abs()).oneMinus());
    const depth = way.z.mul(body).mul(mix(1, smoothstep(0.2, 0.72, curl).mul(1.5), old));
    const cover = exp(depth.negate()).oneMinus().toVar();
    // The far side from the sun stands in the smoke's own shade.
    const shade = way.z.mul(look.absorb).mul(q.mul(way.w).oneMinus().max(0));
    const lit = texture(table, vec2(clamp(shade.div(DEEP), 0.004, 0.996), 0.5)).r;
    const phase = mix(1, (rushPhase(T, ahead, look.g) as any).mul(4 * Math.PI).min(3.2), 0.4);
    return vec4(sun.mul(lit).mul(phase).mul(cover).add(BURN.mul(age.y).mul(exp(c.mul(c).mul(-6)))), cover);
  });
  const strips: number[] = [];
  for (let i = 0; i < PODS; i++) for (let j = 0; j < NODES - 1; j++) { const v = (i * NODES + j) * 2; strips.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const point = T.Fn(() => {
    const ray = attribute('ray', 'vec4') as any, r2 = ray.x.mul(ray.x).add(ray.y.mul(ray.y));
    // The round edge ends the light before the square does.
    const glow = exp(r2.mul(-3.5)).mul(smoothstep(0.6, 1, r2).oneMinus());
    return vec4(sun.mul(ray.z).add(BURN.mul(ray.w)).mul(glow), float(0));
  });
  const parts = [
    part({ position: [trail.place, 3], way: [trail.way, 4], age: [trail.age, 3] }, strips, smoke()),
    part({ position: [head.place, 3], ray: [head.ray, 4] }, [...Array(PODS)].flatMap((_, i) => [0, 1, 2, 1, 3, 2].map(v => i * 4 + v)), point()),
  ];
  return {
    group, tracks,
    /** Call after the tracks take a frame. `ray`: the sun in the lens's axes. `light`: its light on a white thing. */
    set(ray: number[], light: InstanceType<typeof G.Color>) {
      sun.value.copy(light);
      ahead.value = -ray[2];
      for (const { live } of parts) for (const a of live) a.needsUpdate = true;
    },
    dispose() {
      table.dispose();
      for (const { mesh } of parts) { mesh.geometry.dispose(); (mesh.material as InstanceType<typeof G.NodeMaterial>).dispose(); }
    },
  };
}
