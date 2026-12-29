// The harbour water: the shared water surface, and the face where the cut goes through it.
import { type BufferGeometry, Color, Mesh, PlaneGeometry } from 'three';
import { MeshPhysicalNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import { fxPreset } from '../../../shared/fx-presets.js';
import { WATER_FX } from '../../../shared/water-fx.js';
import { makeWaterTSL } from '../../../shared/water-tsl.js';
import { type N, T } from '../gpu.ts';
import { shines } from '../scene/env.ts';
import { weld } from '../scene/steel.ts';
import { fill, scene } from '../scene/world.ts';
import { BACK, BED, BOTTOM, CUT, HALF, LAND, QUAY, WATER } from './dims.ts';
import { toHull } from './hull.ts';

/** The shared module's own values for this toy. */
export const WATERV: Record<string, number> = { ...WATER_FX.defaults, ...fxPreset('carpark', 'water') };
const W = (makeWaterTSL as N)(T), uTime = T.uniform(0), U = Object.fromEntries(Object.keys(WATER_FX.defaults).map(k => [k, T.uniform(WATERV[k])]));
export const setWater = () => { for (const k of Object.keys(U)) U[k].value = WATERV[k]; };
/** Moves the water on by dt seconds. */
export const flow = (dt: number) => { uTime.value += dt; };

const uFill = T.uniform(0).onRenderUpdate(() => fill.intensity);
const { abs, float, Fn, If, max, mix, positionWorld, smoothstep, vec2, vec3 } = T;
// No water stands inside the hull.
const dry = Fn(() => { const q = toHull(positionWorld).toVar(); return abs(q.x).lessThan(HALF - 0.02).and(q.z.greaterThan(BACK - 0.1)).and(q.y.greaterThan(BOTTOM + 0.02)); })();

// The harbour walls keep most of the swell out, and the wind has little room, so the waves are short.
const SHELTER = 0.2, SHORT = 3.2;
// The key light is far brighter than a moon, so the water mirrors less of it.
const top = new MeshPhysicalNodeMaterial({ color: new Color(0x05171e), roughness: 0.2, specularIntensity: 0.4 });
const waves = Fn(() => {
  const p = positionWorld, to = p.sub(T.cameraPosition).toVar(), dist = to.length().toVar();
  const foot = W.foot(dist, to.y.div(dist).negate(), 1500).toVar();
  const { slope, sig2 } = W.waves(p.xz.mul(SHORT), uTime.mul(Math.sqrt(SHORT)), foot.mul(SHORT), U.swell.mul(SHELTER), U.chop, U.sets, 6);
  const g = vec2(slope).toVar(), rough = float(sig2).toVar();
  If(U.rain.greaterThan(0), () => {
    const r = W.rings(p.xz, uTime, foot, U.rain, U.ringSize, 2, vec2(0), float(0));
    g.addAssign(r.slope);
    rough.addAssign(r.sig2);
  });
  return vec3(g, rough);
})().toVar();
top.normalNode = W.normal(waves.xy).transformDirection(T.cameraViewMatrix);
// The waves that no pixel shows make the surface rough.
top.roughnessNode = max(waves.z.mul(2), 0.004).sqrt().sqrt().clamp(0.12, 0.8);
(top as N).maskNode = dry.not();
shines(top, 0.1);

const FAR = 100, flatten = (w: number, d: number, x: number, z: number): BufferGeometry => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, WATER, z);
const sea = weld([flatten(2 * QUAY, CUT - LAND.back, 0, (CUT + LAND.back) / 2), flatten(260, FAR, 0, LAND.back - FAR / 2)], top);
sea.castShadow = false;

// The face of the cut: green near the surface, dark at the bed.
const side = new MeshStandardNodeMaterial({ roughness: 1 });
const face = Fn(() => {
  const p = positionWorld, deep = float(WATER).sub(p.y).toVar();
  const c = mix(T.color(0x4d978c), T.color(0x1b4249), smoothstep(0, 11, deep)).toVar();
  // Soft light moves under the surface.
  const wave = W.noised(vec2(p.x.mul(0.8).add(uTime.mul(0.25)), p.y.mul(0.22).sub(uTime.mul(0.12)))).x;
  c.mulAssign(mix(1, wave.mul(0.7).add(0.65), smoothstep(7, 0.4, deep)));
  // The surface itself is a thin bright line.
  return c.add(T.color(0x9cc4bc).mul(smoothstep(0.07, 0.03, deep)));
})().toVar();
side.colorNode = face;
// The water takes light from all round, so it never goes black.
side.emissiveNode = face.mul(T.uniform(fill.color)).mul(uFill).mul(0.12);
(side as N).maskNode = dry.not();
// Light spreads in water, so the quay's shadow is soft and weak there.
(side as N).receivedShadowNode = Fn(([lit]: N[]) => mix(lit, 1, 0.65));
scene.add(new Mesh(new PlaneGeometry(2 * QUAY, WATER - BED).translate(0, (WATER + BED) / 2, CUT - 0.03), side));
