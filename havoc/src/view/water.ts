// Water from the CPU solver: displaced surface, foam, slab-edge cross-sections, upstream stream.
import * as THREE from 'three/webgpu';
import type { Node } from 'three/webgpu';
import {
  texture, positionGeometry, positionWorld, vec2, vec3, vec4, luminance, float, varying, attribute, mix, smoothstep, color,
  mx_noise_float, mx_worley_noise_float, max, exp, normalize, transformNormalToView, sin, cameraPosition, dot, min,
  nodeObject, screenUV, fwidth, step, interleavedGradientNoise, screenCoordinate, Fn, Loop, length, If, sqrt, uniform,
} from 'three/tsl';
import { swellNode, swellFade } from './swell.ts';
import { FLUID, HALF } from '../sim/grid.ts';
import { DRY, takeDirty } from '../sim/water.ts';
import { packWater } from './waterpack.ts';
import { TICK } from '../sim/clock.ts';
import { createWetTiles } from './wettiles.ts';
import { onlyWhere } from './onlywhere.ts';
import { organicNoise } from './noisetex.ts';
import { heightAt } from '../sim/terrain.ts';
import { sea } from './seapalette.ts';
import { uSimTime } from './simtime.ts';
import { makeFieldTexture, seabedColour } from './terrain.ts';
import { knobs } from './knobs.ts';
import { uSunDir, uDaylight } from './sky.ts';
import { edgeFade } from './edge.ts';
import { prepassTargets } from './prepass.ts';
import { createAquaWater } from './aqua/toywater.ts';
import { qualityFor } from '../engine/quality.ts';
import { disposeGeometry, disposeMaterial } from './internals.ts';
import { rgb } from './tsl.ts';
import type { TierName } from '../engine/quality.ts';
import type { Sky } from './sky.ts';
import type { View } from './view.ts';
import type { F, Tex, V2, V3, V4 } from './tsl.ts';
import type { World } from '../sim/world.ts';
import type { Edge } from './slab.ts';
import type { AquaLook, WaterMode } from './aqua/toylook.ts';
import type { SeaUniforms } from './aqua/sea.ts';
import type { WaveSource } from './aqua/waves.ts';

export interface WaterOpts {
  renderer: THREE.WebGPURenderer;
  tier?: TierName;
  sky?: Sky | null;
  waterMode?: WaterMode | null;
  // The Aqua sea draws its own foam and reads no flow.
  foam?: boolean;
  flow?: boolean;
  // The Aqua sea's settings, live.
  camera?: THREE.Camera;
  tierOf?: () => TierName;
  look?: () => AquaLook;
  lookVersion?: () => number;
  seaState?: string;
}

export interface WaterView extends View {
  group: THREE.Group;
  texNode: Tex;
  // Cells along one side of the solver.
  n: number;
  reset(): void;
  // The rest exists on the Aqua sea only.
  ready?: Promise<void>;
  waves?: WaveSource;
  seaUniforms?: SeaUniforms;
  readonly seaState?: string;
  setSeaState?: (name: string) => Promise<void>;
  setLook?: (look: AquaLook) => void;
}

// Foam decays with this time constant, in seconds.
const FOAM_LIFE = 2.8;
// Glint roll-off, in linear units: full detail below the knee.
// Above it highlights compress toward the ceiling, which the Sun glint knob scales.
const GLINT_KNEE = 0.45, GLINT_CEIL = 1.8;
// Shallow-water waves: crests per metre of depth, cycles per second, height.
// Equal phase moves to shallower water, so crests roll in to the beach.
const SHOAL = { perDepth: 0.55, rate: 0.2, amp: 0.16 };
// Ripples drift toward the shore at these speeds, in metres per second.
const DRIFT = [{ speed: 1.6, ang: 0.12 }, { speed: 1.1, ang: -0.2 }];

// Callers keep this name; the pure pack lives in waterpack.js.
export const waterTextureData = packWater;

// Wobble that bends shoal crests and wash lines alike.
const shoalWob = (x: F, z: F) => mx_noise_float(vec3(x, 0, z).mul(0.04));

// Shoal waves end at this depth, in metres.
const SHOAL_END = 9;

// Height of the shallow-water waves; zero on dry sand and in deep water.
function shoalHeight(depth: F, wob: F) {
  const phase = depth.mul(SHOAL.perDepth).add(uSimTime.mul(SHOAL.rate)).add(wob.mul(0.6));
  const env = smoothstep(0.25, 1.2, depth).mul(smoothstep(SHOAL_END, 3, depth));
  // The crest sits where the wash foam line sits.
  return sin(phase.sub(0.61).mul(2 * Math.PI)).mul(env).mul(knobs.swell).mul(SHOAL.amp);
}

// Swell and shoal waves belong to the sea; a flood over land shows neither.
// Depth bands on sloping flooded land otherwise read as ribs.
const overSea = (wv: V4) => smoothstep(1, -2, wv.x.sub(wv.y));

// Water height at a point: solver surface, deep swell, shallow waves.
function surfaceY(x: F, z: F, wv: V4) {
  return wv.x.add(swellNode(x, z).h.mul(swellFade(wv.y)).add(shoalHeight(wv.y, onlyWhere(wv.y.lessThan(SHOAL_END), () => shoalWob(x, z)))).mul(overSea(wv)));
}

// One light model for the water body.
// The surface and the cut faces both use it, so they read as one sea.
export function bodyLight() {
  // The body takes the scene's brightness, not its warmth.
  // Warm sun on a slate sea otherwise reads as an olive slab.
  const lum = luminance(uDaylight);
  // A low sun leaves flat ground almost unlit; the floor keeps the water readable.
  // The cap keeps noon from washing the water out.
  const light = max(lum, smoothstep(-0.08, 0.12, uSunDir.y).mul(0.55)).min(1);
  // The sun's hue at unit brightness; black once the sun is down.
  const hue = uDaylight.div(lum.max(1e-3)).min(2).mul(light);
  return { light, hue };
}

// Tuned constants of the water body, live so the look tunes without a rebuild.
// scatter: murk per metre at clarity 1. filter: passes of the colour filter per metre.
// gain: light per unit of gathered scatter. bed: lit sand under unlit water, to match the terrain.
export const waterTune = { scatter: uniform(0.045), filter: uniform(0.33), gain: uniform(1.8), bed: uniform(0.9) };

// The colour that murk scatters back: the palette's own water colour.
const bodyTint = () => mix(sea.shallow, sea.deep, 0.55);
// Scatter per metre of murk; Clarity divides it.
const scatterRate = () => waterTune.scatter.div(knobs.clarity);
// The water is a colour filter in its own colour on what lies beyond it.
// Per metre, each channel loses light by how far the water colour falls short in it.
// The channel the water colour is richest in loses nothing.
function hueLoss() {
  const c = bodyTint();
  const pass = c.div(max(max(c.x, c.y), c.z).max(1e-4)).max(0.02);
  return pass.log().negate().mul(knobs.waterTint).mul(waterTune.filter).div(knobs.clarity);
}
// Mean murk density; the surface uses it so the shallows show no blotches.
const MURK_MEAN = 1.05;

// Murk density at a point, in drifting soft clouds.
// Noise in x and z alone smeared along view rays into radial streaks.
function murk(q: V3, t: F) {
  const at = vec2(q.x.add(q.y.mul(0.8)), q.z.sub(q.y.mul(0.6)));
  return smoothstep(0.3, 0.75, organicNoise(at, 90, vec2(t.mul(0.01), t.mul(-0.007)))).mul(1.6).add(0.25);
}

// Forward scatter: the water shines through when the view faces the sun.
function scatterPhase(dir: V3) {
  const fwd = max(dot(dir, uSunDir), 0);
  return fwd.mul(fwd).mul(fwd).mul(1.6).add(0.35);
}

// Sunlight left at a depth: beams reach Caustic depth, then a fuzzy dark remains.
const rayReach = (depth: F) => exp(depth.div(knobs.causticDepth.mul(-25).min(-1))).mul(0.75).add(0.18);
// The same sunlight per channel, coloured by the water it came down through.
const sunAt = (depth: F, loss: V3) => exp(loss.mul(depth).negate()).mul(rayReach(depth));

// Glass blending over the real seabed.
// Alpha keeps the channel water dims most; the bed estimate adds what the others keep.
function glass(body: V3, keep: V3, bedEst: V3, edge: F) {
  const kMin = min(min(keep.x, keep.y), keep.z);
  const a = float(1).sub(kMin).max(0.02);
  const lit = body.add(bedEst.mul(keep.sub(kMin))).div(a);
  return vec4(lit.max(0), a.mul(edge));
}

// Finite-difference slope of one drifting noise layer, turned by rot radians.
function rippleSlope(scale: number, rot: number, drift: { speed: number; ang: number }, rise: number, cond: Node<'bool'> | null = null) {
  const c = Math.cos(rot), sn = Math.sin(rot);
  // Ripples drift toward the shore, to the north.
  // A fixed drift never jumps when the solver flow changes.
  const wx = positionWorld.x.sub(uSimTime.mul(drift.speed * Math.sin(drift.ang)));
  const wz = positionWorld.z.add(uSimTime.mul(drift.speed * Math.cos(drift.ang)));
  const u = wx.mul(c).add(wz.mul(sn));
  const v = wz.mul(c).sub(wx.mul(sn));
  const rp = vec3(u.mul(scale), uSimTime.mul(rise), v.mul(scale));
  const slope = Fn(() => {
    const d = vec2(0, 0).toVar();
    const take = () => {
      const r0 = mx_noise_float(rp).toVar();
      d.assign(vec2(mx_noise_float(rp.add(vec3(0.06, 0, 0))).sub(r0), mx_noise_float(rp.add(vec3(0, 0, 0.06))).sub(r0)));
    };
    if (cond) If(cond, take); else take();
    return d;
  })();
  const du = slope.x, dv = slope.y;
  return { dx: du.mul(c).sub(dv.mul(sn)), dz: du.mul(sn).add(dv.mul(c)) };
}

// The shared screen copy, taken in the scene pass only.
// A prepass copy splits that pass in two and feeds only normals.
// The prepass keeps the last copy; its colour output ignores it.
class SceneCopyNode extends THREE.ViewportSharedTextureNode {
  updateBefore(frame: THREE.NodeFrame): undefined {
    const target = frame.renderer?.getRenderTarget();
    if (target && prepassTargets.has(target)) return;
    super.updateBefore(frame);
  }
}
const sceneBehind = (uv: V2) => nodeObject(new SceneCopyNode(uv));

function waterMaterial(texNode: Tex, foamNode: Tex, N: number, CELL: number, { refract = false, envMap = null }: { refract?: boolean; envMap?: THREE.Texture | null } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, roughness: 0.08, metalness: 0 });
  // The scene dims image light to 0.35; water then mirrors a grey sky and reads as tar.
  // Its own env map lifts the sky reflection close to the real sky.
  // three applies envMapIntensity only when the material has its own envMap.
  if (envMap) { mat.envMap = envMap; mat.envMapIntensity = 0.9; }
  const p = positionGeometry;
  const tuv = vec2(p.x.add(HALF).div(2 * HALF), p.z.add(HALF).div(2 * HALF));
  const wv = texNode.sample(tuv);
  mat.positionNode = vec3(p.x, surfaceY(p.x, p.z, wv), p.z);

  const vUv = varying(tuv, 'vWaterUv');
  const w = texNode.sample(vUv);
  const depth = w.y;
  const e = 1 / N;
  const wE = texNode.sample(vUv.add(vec2(e, 0))), wW = texNode.sample(vUv.sub(vec2(e, 0)));
  const wN = texNode.sample(vUv.add(vec2(0, e))), wS = texNode.sample(vUv.sub(vec2(0, e)));
  const sx = wE.x.sub(wW.x).div(2 * CELL), sz = wN.x.sub(wS.x).div(2 * CELL);
  // Shoal slope from the depth gradient, by finite difference.
  const shallowest = min(depth, min(min(wE.y, wW.y), min(wN.y, wS.y)));
  const wob = onlyWhere(shallowest.lessThan(SHOAL_END), () => shoalWob(positionWorld.x, positionWorld.z));
  const shoal = shoalHeight(depth, wob);
  const hx = shoalHeight(wE.y, wob).sub(shoalHeight(wW.y, wob)).div(2 * CELL);
  const hz = shoalHeight(wN.y, wob).sub(shoalHeight(wS.y, wob)).div(2 * CELL);
  const steep = sx.mul(sx).add(sz.mul(sz)).sqrt();
  const onSea = overSea(w);

  const speed = w.z.mul(w.z).add(w.w.mul(w.w)).sqrt();
  // Two rotated ripple layers at unrelated scales hide the noise lattice.
  const r1 = rippleSlope(0.11, 0.0, DRIFT[0], 0.25);
  // Far ripples alias into a woven grain, so they fade with distance.
  const dist = positionWorld.sub(cameraPosition).length();
  const r2 = rippleSlope(0.29, 0.83, DRIFT[1], 0.4, dist.lessThan(700));
  const fine = smoothstep(700, 150, dist), coarse = smoothstep(1600, 300, dist).mul(0.7).add(0.3);
  const rdx = r1.dx.mul(coarse).add(r2.dx.mul(fine).mul(0.5));
  const rdz = r1.dz.mul(coarse).add(r2.dz.mul(fine).mul(0.5));
  const ripple = knobs.ripple.mul(1.2);
  const sw = swellNode(positionWorld.x, positionWorld.z), fade = swellFade(depth).mul(onSea);
  const nx = sx.add(sw.gx.mul(fade)).add(hx.mul(onSea)).add(rdx.mul(ripple)), nz = sz.add(sw.gz.mul(fade)).add(hz.mul(onSea)).add(rdz.mul(ripple));
  mat.normalNode = transformNormalToView(normalize(vec3(nx.negate(), 1, nz.negate())));

  const deep = float(1).sub(exp(depth.div(-4)));
  let c = mix(sea.shallow, sea.deep, deep);
  // Crest foam needs speed and slope together.
  const crest = smoothstep(0.6, 2.5, speed.mul(steep.mul(20).add(0.2)));
  // Shore foam: wash lines roll in to the beach and the waterline laps.
  const t = uSimTime;
  // No shore foam stands deeper than 4 m.
  const lace = onlyWhere(depth.lessThan(4), () => smoothstep(0.08, 0.35, mx_worley_noise_float(positionWorld.mul(0.22).add(vec3(0, t.mul(0.15), 0)))));
  // Equal phase moves to shallower water as time runs, so lines come in.
  const band = depth.mul(SHOAL.perDepth).add(t.mul(SHOAL.rate)).add(wob.mul(0.6)).fract();
  const wash = float(1).sub(band.sub(0.86).abs().div(0.11)).clamp().mul(smoothstep(4, 0.6, depth)).mul(onSea);
  // The lap rides the swell, so each crest pushes foam up the beach.
  const reach = swellNode(positionWorld.x, positionWorld.z).h.mul(2.2).clamp(-1, 1).mul(0.18).add(sin(t.mul(1.25).add(wob.mul(5))).mul(0.06)).add(0.38);
  const edge = smoothstep(reach, reach.mul(0.15), depth);
  const shore = max(wash.mul(0.75), edge).mul(lace);
  // Live foam from the solver, broken into bubbly patches.
  const live = foamNode.sample(vUv).x;
  // Organic mask: two drifting scales of tiling noise. Foam amount sets the threshold,
  // so thin foam shows as lacy islands and thick foam fills in.
  // Octave sums bunch near 0.5, so the grain is stretched to fill 0 to 1.
  const grain = organicNoise(positionWorld.xz, 30, vec2(t.mul(0.004), t.mul(0.003))).sub(0.5).mul(2.8).add(0.5).clamp();
  // Foam is coverage: a patch is white or absent; only a thin edge blends.
  // The edge widens with the pixel footprint, so far grain never aliases into speckle.
  const edgeW = max(fwidth(grain).mul(1.5), 0.04);
  const organic = (amount: F) => { const th = float(1).sub(amount.mul(0.9)); return smoothstep(th.sub(edgeW), th.add(edgeW), grain); };
  // A broad, slow cloud mask thins open-sea foam in soft patches, so no sheet of grain repeats.
  // Shore foam keeps the waterline; Foam breakup sets how much the mask bites.
  const veil = organicNoise(positionWorld.xz, 320, vec2(t.mul(0.0012), t.mul(-0.0009))).sub(0.5).mul(2.2).add(0.5).clamp();
  const breakup = mix(float(1), smoothstep(0.25, 0.75, veil), knobs.foamBreakup);
  // The gate reads foam before the knob, so a high knob never lifts the noise floor.
  const rawBase = max(max(crest.mul(breakup), shore.mul(0.8)), live.mul(breakup));
  // A near-upright front, such as the tsunami's, breaks white all over.
  // The foam pattern lies flat, so on a steep face it would smear into blocks.
  const front = smoothstep(0.35, 0.9, steep).mul(smoothstep(0.02, 0.3, knobs.foam));
  const raw = max(rawBase.mul(knobs.foam).clamp(), front);
  // Even the thickest foam keeps some holes, so it never reads as a flat sheet.
  // Faint foam stays hidden, so calm sea does not speckle.
  // Thin foam shows as fewer patches, never as grey.
  // Far away foam turns to soft cover instead of grain.
  const far = smoothstep(450, 1300, dist);
  const foam = mix(organic(raw), smoothstep(0.1, 0.8, raw), far).mul(smoothstep(0.06, 0.18, rawBase)).max(front);
  // Glass water has no paint of its own: its colour is light from inside, as in the cut faces.
  // Classic water keeps a painted body.
  mat.colorNode = mix(mix(c, vec3(0, 0, 0), sea.glass), color('#ffffff'), foam);
  // Glossy water breaks the sun into crisp ripple facets; foam stays matte.
  mat.roughnessNode = mix(float(0.07), float(0.6), foam);

  // Look down into the water: the scatter the cut faces march, summed in closed form.
  const toCam = cameraPosition.sub(positionWorld).normalize();
  // The view ray bends steeper as it enters the water (n = 1.33).
  const sinIn = sqrt(float(1).sub(toCam.y.mul(toCam.y)).max(0)).div(1.33);
  const path = depth.div(sqrt(float(1).sub(sinIn.mul(sinIn))));
  const { hue } = bodyLight();
  const sigma = scatterRate().mul(MURK_MEAN);
  const loss = hueLoss();
  // Scatter from a uniform column: the palette colour, gathered as the murk hides the bed.
  const up = bodyTint().mul(hue).mul(rayReach(depth.mul(0.5))).mul(scatterPhase(toCam.negate()))
    .mul(knobs.glassGlow).mul(waterTune.gain).mul(float(1).sub(exp(sigma.mul(path).negate())));
  // The real seabed shows through, coloured by the water above it and the water in view.
  const keep = exp(loss.add(sigma).mul(path).negate()).mul(sunAt(depth, loss)).mul(float(1).sub(foam));
  const bedEst = seabedColour(w.x.sub(depth)).mul(hue).mul(waterTune.bed);
  // Foam scatters light every way, so a low sun does not grey it.
  const inner = mix(c.mul(uDaylight).mul(0.22), up, sea.glass);
  mat.emissiveNode = rgb(color('#F4F1EA')).mul(uDaylight).mul(foam.mul(0.32)).add(inner.mul(float(1).sub(foam)));
  // Only the dry edge fades; the glass blend sets how much bed shows.
  // The edge fade thins out inland water; the sea stays whole over its cut faces.
  mat.opacityNode = smoothstep(DRY, 0.15, depth).mul(edgeFade(w.x.sub(depth)));

  // Backlit swell crests glow when the camera looks toward the sun.
  const back = max(dot(toCam.negate(), uSunDir), 0);
  const day = smoothstep(-0.05, 0.25, uSunDir.y);
  const crestLift = smoothstep(-0.2, 0.7, sw.h.mul(fade).add(shoal)).add(steep.mul(4)).clamp();
  const glow = sea.glow.mul(back.mul(back).mul(back).mul(crestLift).mul(day).mul(knobs.waterGlow).mul(sea.glowAmt).mul(0.2));
  const setupOutput = mat.setupOutput.bind(mat);
  mat.setupOutput = (builder, lit) => {
    // The lit output is always RGBA.
    const out = lit as V4;
    // Sun glints roll off softly instead of stopping flat.
    // A hard cap made the sun path one grey sheet; no roll-off grows white bokeh discs.
    // Foam is matte white, so the roll-off leaves it alone.
    const L = luminance(out.rgb);
    const over = max(L.sub(GLINT_KNEE), 0);
    // over * room / (over + room) never divides by zero; a knob of 0 stops at the knee.
    const room = knobs.glint.mul(GLINT_CEIL - GLINT_KNEE);
    const soft = min(L, GLINT_KNEE).add(over.mul(room).div(over.add(room).add(1e-4)));
    const k = mix(soft.div(max(L, 1e-4)), float(1), foam);
    const body = out.rgb.mul(k).add(glow.mul(float(1).sub(foam)));
    // Classic water: one alpha that thickens with depth.
    const classic = vec4(body, out.a.mul(mix(float(0.55), float(0.96), max(deep, foam))));
    let clear: V4 = glass(body, keep, bedEst, out.a);
    if (refract) {
      // The real scene behind shows through, bent by the waves.
      // The bend fades out at the waterline and is clamped, so little leaks in from the foreground.
      const bend = vec2(nx, nz).clamp(-1, 1).mul(knobs.refract.mul(0.035)).mul(smoothstep(0.2, 3, depth));
      const behind = sceneBehind(screenUV.add(bend)).rgb;
      clear = vec4(body.add(behind.mul(keep)), out.a);
    }
    return setupOutput(builder, mix(classic, clear, sea.glass));
  };
  return mat;
}

// The four cut faces, just outside the slab.
export const EDGES: Edge[] = [
  { at: (s: number) => [s, HALF + 0.05], normal: [0, 0, 1], flip: false },
  { at: (s: number) => [s, -HALF - 0.05], normal: [0, 0, -1], flip: true },
  { at: (s: number) => [-HALF - 0.05, s], normal: [-1, 0, 0], flip: false },
  { at: (s: number) => [HALF + 0.05, s], normal: [1, 0, 0], flip: true },
];

// One strip per edge, s0 to s1, from the bed to the water surface.
export function sectionStrip(world: World, edge: Edge, s0 = -HALF, s1 = HALF, step = world.fluid.dx) {
  const steps = Math.max(1, Math.round((s1 - s0) / step));
  const pos = [], top = [], bed = [], idx = [];
  for (let k = 0; k <= steps; k++) {
    const s = s0 + ((s1 - s0) * k) / steps;
    const [x, z] = edge.at(s);
    const b = heightAt(world.terrain, x, z);
    pos.push(x, b, z, x, b, z);
    top.push(1, 0);
    bed.push(b, b);
  }
  for (let k = 0; k < steps; k++) {
    const a = 2 * k, c = a + 1, b = a + 2, d = a + 3;
    if (edge.flip) idx.push(a, b, c, b, d, c);
    else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(edge.normal).flat(), 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  g.setAttribute('aBed', new THREE.Float32BufferAttribute(bed, 1));
  g.setIndex(idx);
  return g;
}

// Ray march behind a cut face: steps and spacing in metres per tier.
// XP takes fine steps; other tiers take a few coarse ones, a cheap fake of the same look.
export const VOLUME = { fine: { steps: 16, len: 7 }, coarse: { steps: 5, len: 18 } };

export function sectionMaterial(texNode: Tex, N = FLUID.n, { volume = VOLUME.coarse } = {}) {
  // Aquarium glass: unlit, so no glare or sheen sits on the face.
  // All its light comes from the water behind it.
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  // The face sits under the low haze layer, which turns it brown at golden hour.
  mat.fog = false;
  const p = positionGeometry;
  const tuv = vec2(p.x.add(HALF).div(2 * HALF), p.z.add(HALF).div(2 * HALF)).clamp(0.5 / N, 1 - 0.5 / N);
  const w = texNode.sample(tuv);
  const isTop = attribute('aTop', 'float');
  const bedY = attribute('aBed', 'float');
  // The top row rises to the surface where water stands.
  const surf = max(surfaceY(p.x, p.z, w), bedY);
  mat.positionNode = vec3(p.x, mix(bedY, surf, isTop), p.z);
  // Depth below the surface: zero on the top row, full depth on the bed row.
  const below = varying(mix(surf.sub(bedY), float(0), isTop), 'vBelow');
  const toCam = cameraPosition.sub(positionWorld).normalize();
  const { hue } = bodyLight();
  // Look into the water: a ray steps from the face into the volume behind it.
  // Each step adds sunlight scattered by drifting murk, dimmed by depth and by the water before it.
  // The seabed stops the ray and shows lit, as the terrain draws it.
  // Whatever the ray does not gather fades out, so the volume clouds into nothing.
  const t = uSimTime;
  const dir = toCam.negate();
  const phase = scatterPhase(dir);
  // The surface uses the same tint, scatter and loss, so the cut and the sea read as one body.
  const tint = bodyTint(), sigma = scatterRate(), loss = hueLoss();
  // Sun beams enter at the surface and bend steeper underwater (Snell, n = 1.33).
  // Tracing a point back up its beam, toward the sun, finds where the beam entered.
  const sinAir = length(uSunDir.xz).min(0.999);
  const sinWater = sinAir.div(1.33);
  const beamRun = uSunDir.xz.div(sinAir.max(1e-3)).mul(sinWater.div(float(1).sub(sinWater.mul(sinWater)).sqrt()));
  // Rays need a sun in the sky.
  const sunUp = smoothstep(-0.02, 0.2, uSunDir.y);
  const jitter = interleavedGradientNoise(screenCoordinate.xy);
  const fieldAt = (q: V3) => texNode.sample(q.xz.add(HALF).div(2 * HALF).clamp(0, 1)).level(float(0));
  // One compact loop, not unrolled steps: the shader stays small and compiles fast.
  // Texture noise only; gradient noise per step made the compile slow.
  const march = Fn(() => {
    // Grey light left for scatter and opacity; coloured light left for the bed beyond.
    const T = float(1).toVar(), Tc = vec3(1, 1, 1).toVar(), alive = float(1).toVar(), acc = vec3(0, 0, 0).toVar();
    // The steps on either side of the seabed crossing, and the light left there.
    const prevQ = positionWorld.toVar(), prevGap = float(1).toVar();
    const lo = positionWorld.toVar(), hi = positionWorld.toVar(), gLo = float(1).toVar(), gHi = float(-1).toVar();
    const hitT = vec3(0, 0, 0).toVar();
    Loop(volume.steps, ({ i }) => {
      const q = positionWorld.add(dir.mul(jitter.add(float(i)).mul(volume.len)));
      const fw = fieldAt(q);
      const bed = fw.x.sub(fw.y);
      const inSlab = step(q.x.abs(), HALF).mul(step(q.z.abs(), HALF));
      const wet = inSlab.mul(step(q.y, fw.x)).mul(step(bed, q.y)).mul(alive);
      const depthQ = fw.x.sub(q.y).max(0);
      // The whole volume glows; a few thin rays add light here and there.
      // Each ray runs down the refracted sun direction, so rays tilt with the time of day.
      // Caustic patch sets how bright the rays are.
      const rayLight = exp(depthQ.div(knobs.causticDepth.mul(-25).min(-1)));
      const beam = organicNoise(q.xz.add(beamRun.mul(depthQ)), 45, vec2(t.mul(0.01), t.mul(0.007)));
      const shaft = smoothstep(0.74, 0.84, beam).mul(knobs.causticPatch).mul(rayLight).mul(sunUp).mul(2.2).add(1);
      const dens = sigma.mul(murk(q, t));
      // Murk scatters even over short paths, so a corner reads misty, not empty.
      acc.addAssign(tint.mul(hue).mul(rayReach(depthQ)).mul(shaft).mul(phase).mul(knobs.glassGlow).mul(waterTune.gain).mul(dens).mul(T).mul(wet).mul(volume.len));
      const hit = inSlab.mul(step(q.y, bed)).mul(alive);
      const gap = q.y.sub(bed);
      lo.assign(mix(lo, prevQ, hit));
      gLo.assign(mix(gLo, prevGap, hit));
      hi.assign(mix(hi, q, hit));
      gHi.assign(mix(gHi, gap, hit));
      hitT.assign(mix(hitT, Tc, hit));
      prevQ.assign(q);
      prevGap.assign(gap);
      T.assign(T.mul(exp(dens.mul(volume.len).mul(wet).negate())).mul(float(1).sub(hit)));
      Tc.assign(Tc.mul(exp(loss.add(dens).mul(volume.len).mul(wet).negate())));
      alive.assign(alive.mul(float(1).sub(hit)));
    });
    // Two secant steps find the crossing, so the bed outline and texture hold still.
    Loop(2, () => {
      const m = mix(lo, hi, gLo.div(gLo.sub(gHi).max(1e-3)).clamp(0, 1));
      const fm = fieldAt(m);
      const gm = m.y.sub(fm.x.sub(fm.y));
      const above = step(0, gm);
      lo.assign(mix(lo, m, above));
      gLo.assign(mix(gLo, gm, above));
      hi.assign(mix(m, hi, above));
      gHi.assign(mix(gm, gHi, above));
    });
    const qh = mix(lo, hi, gLo.div(gLo.sub(gHi).max(1e-3)).clamp(0, 1));
    const depthH = fieldAt(qh).x.sub(qh.y).max(0);
    // The seabed: the terrain's own sand, lit by the sunlight left at its depth.
    // Caustics ripple in a broad web and fade where one pixel spans metres of bed.
    const ripple = organicNoise(qh.xz.add(vec2(t.mul(0.5), t.mul(0.35))), 16).sub(0.5).abs().mul(2);
    const foot = fwidth(qh.x).add(fwidth(qh.z));
    const caustic = float(1).sub(ripple).max(0).pow(4).mul(knobs.caustics).mul(exp(depthH.div(-12))).mul(smoothstep(6, 1.5, foot));
    acc.addAssign(seabedColour(qh.y).mul(hue).mul(waterTune.bed).mul(sunAt(depthH, loss)).mul(caustic.add(1)).mul(hitT));
    return vec4(acc, T);
  });
  // Caustics: a slow web of light just under the surface, in both looks.
  // Worley distance can pass 1; pow of a negative base is NaN in WGSL.
  const along = positionWorld.x.add(positionWorld.z);
  const cp = vec3(along.mul(0.065), below.mul(0.09).add(t.mul(0.06)), t.mul(0.04));
  const web = float(1).sub(mx_worley_noise_float(cp)).max(0).pow(7).add(float(1).sub(mx_worley_noise_float(cp.mul(1.9).add(4.1))).max(0).pow(9).mul(0.6));
  const caustic = hue.mul(web).mul(exp(below.div(-6))).mul(knobs.caustics).mul(0.22);

  // Glass: the same scatter over a long level path, dimming with depth.
  const dens = sigma.mul(murk(positionWorld, t));
  const glow = tint.mul(hue).mul(phase).mul(knobs.glassGlow).mul(waterTune.gain).mul(float(1).sub(exp(dens.mul(-80))));
  const onX = smoothstep(HALF - 2, HALF, positionWorld.x.abs());
  const slope = mix(uSunDir.x, uSunDir.z, onX).div(uSunDir.y.max(0.2));
  const rays = mx_noise_float(vec3(along.add(below.mul(slope)).mul(0.03), t.mul(0.02), 0)).mul(0.5).add(0.5);
  const shafts = rgb(sea.glow).mul(hue).mul(smoothstep(0.68, 0.88, rays)).mul(exp(below.div(-25))).mul(knobs.glassGlow).mul(0.12);
  const glassColor = glow.mul(rayReach(below)).add(shafts);
  const glassAlpha = mix(float(0.86), float(0.97), smoothstep(0, 25, below));

  // The Cut faces setting picks the look; a uniform branch skips the march when Glass is on.
  const face = Fn(() => {
    const out = vec4(glassColor, glassAlpha).toVar();
    If(knobs.volumeOn.greaterThan(0.5), () => {
      const marched = march();
      // What the ray never gathered: more of the same water, or nothing as Volume fade rises.
      const rest = glow.mul(rayReach(below)).mul(marched.w).mul(float(1).sub(knobs.volumeFade));
      out.assign(vec4(marched.xyz.add(rest), float(1).sub(marched.w.mul(knobs.volumeFade))));
    });
    return out;
  })();
  mat.colorNode = face.xyz.add(caustic);
  // Classic water stays an opaque face.
  mat.opacityNode = mix(float(1), face.w, sea.glass);
  return mat;
}

function streamRibbon(world: World) {
  const { river, estuaryStart } = world.skeleton;
  const pos = [], idx = [];
  for (let i = 0; i <= estuaryStart; i++) {
    const p = river[i], q = river[Math.min(i + 1, river.length - 1)], o = river[Math.max(i - 1, 0)];
    const tx = q.x - o.x, tz = q.z - o.z, len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len, nz = tx / len, half = p.w / 2;
    const y = heightAt(world.terrain, p.x, p.z) + 0.6;
    pos.push(p.x + nx * half, y, p.z + nz * half, p.x - nx * half, y, p.z - nz * half);
    if (i > 0) {
      const a = 2 * (i - 1);
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.1, metalness: 0, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const r = mx_noise_float(vec3(positionWorld.x.mul(0.3), uSimTime.mul(0.6), positionWorld.z.mul(0.3)));
  mat.colorNode = mix(sea.shallow, color('#ffffff'), smoothstep(0.55, 0.9, r).mul(0.35));
  // The stream runs inland, so it fades with the land.
  mat.opacityNode = float(0.85).mul(edgeFade());
  return new THREE.Mesh(g, mat);
}

export function createWaterView(scene: THREE.Object3D, world: World, opts: WaterOpts): WaterView {
  // New and New Lite lay the Aqua sea on this water.
  if (opts.waterMode === 'new' || opts.waterMode === 'lite') return createAquaWater(scene, world, opts);
  const { renderer, tier = 'high', sky = null } = opts;
  const filterable = renderer.hasFeature('float32-filterable');
  const f = world.fluid, N = f.n, CELL = f.dx;
  const data = waterTextureData(f);
  let tex = makeFieldTexture(data, N, filterable);
  const texNode = texture(tex);
  // Live foam: R channel, built from surface change, flow and shore break.
  // foam false skips this work; the Aqua sea draws its own.
  const foamOn = opts.foam !== false, FN = foamOn ? N : 1;
  // flow false skips velocity; the Aqua sea reads none.
  const flowOn = opts.flow !== false;
  const foam = new Uint8Array(FN * FN * 4), prevEta = new Float32Array(FN * FN);
  if (foamOn) for (let i = 0; i < N * N; i++) prevEta[i] = data[i * 4];
  const foamTex = new THREE.DataTexture(foam, FN, FN, THREE.RGBAFormat, THREE.UnsignedByteType);
  foamTex.magFilter = foamTex.minFilter = THREE.LinearFilter;
  foamTex.generateMipmaps = false;
  foamTex.needsUpdate = true;
  // Rows that still hold foam; z1 < z0 is none.
  let foamZ0 = N, foamZ1 = -1;
  // Froths fresh rows z0 to z1 and fades every row that holds foam.
  function updateFoam(dt: number, z0: number, z1: number) {
    if (!foamOn) return;
    const keep = Math.exp(-dt / FOAM_LIFE);
    const a = Math.min(z0, foamZ0), b = Math.max(z1, foamZ1);
    let lo = N, hi = -1;
    for (let i = a * N, e = (b + 1) * N; i < e; i++) {
      const o = i * 4, row = (i / N) | 0;
      let v = (foam[o] / 255) * keep;
      if (row >= z0 && row <= z1 && data[o + 1] > DRY) {
        const eta = data[o], rise = Math.abs(eta - prevEta[i]) / dt, speed = Math.sqrt(data[o + 2] ** 2 + data[o + 3] ** 2);
        prevEta[i] = eta;
        // Fast surface change, fast flow, and flow breaking in the shallows all froth.
        // Dead-bands keep the sea's small leftover motion from frothing.
        // Fast water running over land churns white: the head of a flood.
        const overLand = eta - data[o + 1] > 0.3 ? Math.max(0, speed - 1.5) * 0.5 : 0;
        const src = Math.max(0, rise - 0.06) * 0.6 + Math.max(0, speed - 0.8) * 0.35 + (data[o + 1] < 1.2 && speed > 0.4 ? 0.3 : 0) + overLand;
        v = Math.max(v, Math.min(1, src));
      }
      foam[o] = Math.round(v * 255);
      if (foam[o] > 0) {
        if (row < lo) lo = row;
        hi = row;
      }
    }
    if (b >= a) foamTex.needsUpdate = true;
    foamZ0 = lo;
    foamZ1 = hi;
  }

  const geo = new THREE.PlaneGeometry(2 * HALF, 2 * HALF, N - 1, N - 1);
  geo.rotateX(-Math.PI / 2);
  // The refraction tier also takes the fine cut-face march.
  const fine = Boolean(qualityFor('toy', tier).refract);
  const surface = new THREE.Mesh(geo, waterMaterial(texNode, texture(foamTex), N, CELL, { refract: fine, envMap: sky?.envMap }));
  surface.frustumCulled = false;
  surface.receiveShadow = true;
  // Only tiles that hold water draw; the rest of the sheet lies under dry land.
  const index = geo.index as THREE.BufferAttribute;
  const tiles = createWetTiles(N, index.array.slice(), DRY);
  function drawWet(z0: number, z1: number) {
    if (!tiles.update(data, z0, z1)) return;
    const count = tiles.write(index.array);
    geo.setDrawRange(0, count);
    index.clearUpdateRanges();
    if (count) index.addUpdateRange(0, count);
    index.needsUpdate = true;
  }
  drawWet(0, N - 1);

  const secMat = sectionMaterial(texNode, N, { volume: fine ? VOLUME.fine : VOLUME.coarse });
  const group = new THREE.Group();
  group.add(surface);
  for (const e of EDGES) {
    // Faces sit just outside the slab and run to its corners, so two faces meet with no seam.
    const m = new THREE.Mesh(sectionStrip(world, e, -HALF - 0.05, HALF + 0.05), secMat);
    m.frustumCulled = false;
    group.add(m);
  }
  group.add(streamRibbon(world));
  scene.add(group);

  let uploadedTick = -1;
  return {
    group,
    texNode,
    n: N,
    // Reset restored the fluid; upload it again and drop the old foam.
    reset() {
      uploadedTick = -1;
      foam.fill(0);
      foamZ0 = N;
      foamZ1 = -1;
      foamTex.needsUpdate = true;
      waterTextureData(world.fluid, data);
      drawWet(0, N - 1);
      if (foamOn) for (let i = 0; i < N * N; i++) prevEta[i] = data[i * 4];
    },
    sync() {
      // Upload only after ticks that changed water, and once at load.
      if (uploadedTick === world.tick) return;
      const dt = Math.max(TICK, (world.tick - uploadedTick) * TICK);
      const span = takeDirty(world.fluid);
      if (uploadedTick >= 0 && !span) {
        // Sleeping water still lets its foam fade.
        if (foamZ1 >= foamZ0) updateFoam(dt, N, -1);
        uploadedTick = world.tick;
        return;
      }
      // Only changed rows repack; three r186 still uploads the whole texture.
      const z0 = span ? span.z0 : 0, z1 = span ? span.z1 : N - 1;
      packWater(world.fluid, data, z0, z1, flowOn);
      drawWet(z0, z1);
      if (uploadedTick >= 0) updateFoam(dt, z0, z1);
      if (filterable) {
        // A float texture wraps this array, so one flag uploads it.
        tex.needsUpdate = true;
      } else {
        const fresh = makeFieldTexture(data, N, filterable);
        texNode.value = fresh;
        tex.dispose();
        tex = fresh;
      }
      uploadedTick = world.tick;
    },
    dispose() {
      scene.remove(group);
      group.traverse((o) => { disposeGeometry(o); disposeMaterial(o); });
      tex.dispose();
      foamTex.dispose();
    },
  };
}
