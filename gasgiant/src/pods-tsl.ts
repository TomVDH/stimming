// The six pods on WebGPU: smoke strips and points of light.
// ship-tsl.ts draws them before the grade.
import type { BufferGeometry, NodeMaterial } from 'three/webgpu';
import { rushPhase } from '../../shared/fogvolume-tsl.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { SM_FIRE } from '../../shared/smoke.js';
import { smokeLight } from '../../shared/smoke-fx.js';
import { fbm, vn } from '../../shared/star/noise.js';
import { FLOOR, NODES, PODS, makeTracks } from './pods.js';

// The deepest smoke in the light table.
const DEEP = 8, STEPS = 128;
// The floor of light, against the shared look. The dive's wakes in probe.ts use the same share.
const SHADE = 0.42;

export function makePods(T: typeof import('three/tsl'), G: typeof import('three/webgpu')) {
  const { attribute, clamp, exp, float, mix, smoothstep, texture, uniform, vec2, vec3, vec4 } = T;
  const tracks = makeTracks(), { trail, head } = tracks;
  // The shared smoke's look, with this toy's own values.
  const look = { ...SM_FIRE, ...fxPreset('gasgiant', 'smoke'), ...fxStored('gasgiant', 'smoke', Object.keys(SM_FIRE)) };
  const share = new Uint16Array(STEPS * 4);
  for (let i = 0; i < STEPS; i++) share.fill(G.DataUtils.toHalfFloat(smokeLight(i / (STEPS - 1) * DEEP, { ...look, ambient: look.ambient * SHADE })), i * 4, i * 4 + 4);
  const table = new G.DataTexture(share, STEPS, 1, G.RGBAFormat, G.HalfFloatType);
  table.minFilter = table.magFilter = G.LinearFilter;
  table.needsUpdate = true;
  // The sun's light on a white thing.
  // Then the cosine between the eye's way and the sun.
  const sun = uniform(new G.Color()), ahead = uniform(0), side = uniform(new G.Vector2());

  const group = new G.Group();
  type Part = { mesh: InstanceType<typeof G.Mesh>; live: InstanceType<typeof G.BufferAttribute>[] };
  // A material whose colour already holds its cover. Light alone has no cover.
  function paint(light: unknown) {
    const material = new G.NodeMaterial();
    material.transparent = true;
    material.depthWrite = false;
    material.side = G.DoubleSide;
    material.blending = G.CustomBlending;
    material.blendSrc = G.OneFactor;
    material.blendDst = G.OneMinusSrcAlphaFactor;
    material.fragmentNode = light as typeof material.fragmentNode;
    return material;
  }
  function add(g: BufferGeometry, material: NodeMaterial, order: number) {
    const mesh = new G.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  }
  function part(arrays: Record<string, [Float32Array, number]>, index: number[], light: unknown, order: number): Part {
    const g = new G.BufferGeometry(), live = Object.entries(arrays).map(([name, [array, size]]) => {
      const a = new G.BufferAttribute(array, size);
      a.setUsage(G.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    g.setIndex(index);
    return { mesh: add(g, paint(light), order), live };
  }

  // The engine's light, as the ship's own burn.
  const BURN = vec3(0.62, 0.8, 1);
  // x is the smoke's cover. y is its lumps. z is its bent place across.
  const puff = () => {
    const way = attribute('way', 'vec4') as any, age = attribute('age', 'vec3') as any, spot = attribute('spot', 'vec3') as any, old = age.x;
    // The lumps belong to the smoke, so they hang with it.
    const curl = fbm(spot.mul(vec3(26, 26, 1))).toVar(), lump = vn(spot.mul(vec3(11, 11, 1)).add(3.7));
    const q = way.x.add(lump.sub(0.5).mul(old).mul(0.9)).toVar();
    const body = exp(q.mul(q).mul(-1.9)).mul(smoothstep(0.45, 1, way.x.abs()).oneMinus());
    // Eddies eat the edges first, then the middle.
    const left = body.mul(1.15).add(curl.sub(0.47).mul(old).mul(3.4)).sub(old.mul(old).mul(0.62).add(old.mul(0.1))).max(0);
    const depth = way.z.mul(left).mul(mix(1, smoothstep(0.12, 0.75, lump).mul(1.5), old)).mul(smoothstep(0.75, 1, way.x.abs()).oneMinus());
    return vec3(exp(depth.negate()).oneMinus(), curl, q);
  };
  const smoke = T.Fn(() => {
    const way = attribute('way', 'vec4') as any, age = attribute('age', 'vec3') as any, spot = attribute('spot', 'vec3') as any, c = way.x;
    const gas = (puff() as any).toVar(), cover = gas.x;
    // The far side from the sun stands in the smoke's own shade.
    const shade = gas.z.mul(way.w).oneMinus().max(0).mul(look.absorb * 1.2);
    const lit = texture(table, vec2(clamp(shade.div(DEEP), 0.004, 0.996), 0.5)).r;
    // A lump between this place and the sun takes its light.
    const toward = fbm(spot.add(vec3((side as any).mul(age.z.mul(0.4).min(0.022)), 0)).mul(vec3(26, 26, 1)));
    const relief = clamp(gas.y.sub(toward).mul(3.2).mul(age.x).add(1), 0.35, 1.5);
    const phase = mix(1, (rushPhase(T, ahead, look.g) as any).mul(4 * Math.PI).min(3.2), 0.4);
    return vec4(sun.mul(lit).mul(relief).mul(phase).mul(cover).add(BURN.mul(age.y).mul(exp(c.mul(c).mul(-6)))), cover);
  });
  const strips: number[] = [];
  for (let i = 0; i < PODS; i++) for (let j = 0; j < NODES - 1; j++) { const v = (i * NODES + j) * 2; strips.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const HOT = vec3(1, 0.72, 0.46);
  const point = T.Fn(() => {
    const ray = attribute('ray', 'vec4') as any, aim = attribute('aim', 'vec3') as any, r2 = ray.x.mul(ray.x).add(ray.y.mul(ray.y)).toVar();
    // The round edge ends the light before the square does.
    const rim = smoothstep(0.6, 1, r2).oneMinus(), glow = exp(r2.mul(-3.5)).mul(rim);
    const light = sun.mul(ray.z).add(BURN.mul(ray.w)).mul(glow);
    // A solid body: dark, with a hot edge at the front.
    const at = ray.xy.mul(2.6), front = at.sub(aim.xy.mul(0.85)), solid = smoothstep(0.7, 1.25, at.length()).oneMinus();
    const heat = HOT.mul(ray.w).mul(exp(front.dot(front).mul(-1.7)).add(exp(front.dot(front).mul(-0.45)).mul(0.1))).mul(rim);
    return mix(vec4(light, float(0)), vec4(sun.mul(ray.z).mul(solid).add(heat), solid.mul(smoothstep(0, 1, ray.w))), aim.z);
  });
  const parts = [
    part({ position: [trail.place, 3], way: [trail.way, 4], age: [trail.age, 3], spot: [trail.spot, 3] }, strips, smoke(), 1),
    part({ position: [head.place, 3], ray: [head.ray, 4], aim: [head.aim, 3] }, [...Array(PODS)].flatMap((_, i) => [0, 1, 2, 1, 3, 2].map(v => i * 4 + v)), point(), 2),
  ];
  // The smoke's shadow on the clouds lies away from the sun.
  // High smoke throws it farther.
  const cast = T.Fn(() => vec4(vec3(0), (puff() as any).x.mul(0.34)));
  const dark = paint(cast()), here = T.positionLocal as any;
  dark.positionNode = here.add(vec3((side as any).mul(here.z.add(FLOOR).max(0).mul(-0.022)), 0));
  const shadow = add(parts[0].mesh.geometry, dark, 0);
  return {
    group, tracks,
    /** Call after the tracks take a frame. `ray`: the sun in the lens's axes. `light`: its light on a white thing.
     *  `clouds`: the smoke has clouds under it. */
    set(ray: number[], light: InstanceType<typeof G.Color>, clouds: boolean) {
      sun.value.copy(light);
      ahead.value = -ray[2];
      side.value.set(ray[0], ray[1]);
      shadow.visible = clouds;
      for (const { live } of parts) for (const a of live) a.needsUpdate = true;
    },
    dispose() {
      table.dispose();
      dark.dispose();
      for (const { mesh } of parts) { mesh.geometry.dispose(); (mesh.material as InstanceType<typeof G.NodeMaterial>).dispose(); }
    },
  };
}
