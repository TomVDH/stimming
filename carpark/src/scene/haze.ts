// Light haze in the air: the shared rushing fog, lit by the strips and the beacon.
// Each frame marches the haze at half size, against its own depth picture.
// picture.ts lays the haze over the frame before the tone map.
import * as THREE from 'three';
import { RUSH } from '../../../shared/fogvolume.js';
import { makeRushFogTSL, rushPhase } from '../../../shared/fogvolume-tsl.js';
import { makeVolNoise } from '../../../shared/volnoise-tsl.js';
import { reduced } from '../../../shared/stim.js';
import { G, type N, T } from '../gpu.ts';
import { renderer } from '../setup.ts';
import { B, F } from '../park.ts';
import { beam } from './beacon.ts';
import { BAY, rowZ, STREET, tall, X0, zf } from './dims.ts';
import { lampLevel, STRIP, stripZ } from './lampmap.ts';
import { strip } from './lamps.ts';
import { camera, key, scene } from './world.ts';

/** The haze: its light, its drift in metres a second, and the shared fog's own values. */
export const HAZE = { light: 1.25, drift: 0.12 };
export const RUSHV: typeof RUSH = { ...RUSH, puff: 0.045, drift: 0, curtain: 0, bank: 0, gust: 0, size: 0.4, near: 0, far: 60, tail: 0, steps: 14, tailSteps: 0 };

const { abs, clamp, dot, exp, float, Fn, floor, If, int, ivec2, length, max, min, mix, smoothstep, step, textureLoad, uniform, vec2, vec3, vec4 } = T;
const picture = () => new G.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
const solid = new G.RenderTarget(1, 1, { depthTexture: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), raw = picture(), soft = picture();
/** The depth of the frame, at the haze's size. Film blurs a turn by it. */
export const depthMap = T.texture(depth);

const uUnproject = uniform(new THREE.Matrix4()), uWorld = uniform(new THREE.Matrix4()), uEye = uniform(new THREE.Vector3());
const uNear = uniform(camera.near), uFar = uniform(camera.far), uSize = uniform(new THREE.Vector2(1, 1));
const uLamp = uniform(new THREE.Color()), uBeam = uniform(new THREE.Color()), uAt = uniform(beam.at), uWay = uniform(beam.way);

const noise = makeVolNoise(T, G, renderer);
noise.bake();
const fog = makeRushFogTSL(T, {
  flow: new THREE.Vector3(-1, 0, 0.25),
  noise: (s: N) => noise.read(s),
  gust: () => float(0),
  light: (p: N, d: N) => {
    const out = vec3(0).toVar();
    If(p.x.lessThan(X0 - 0.19), () => {
      // Outside: the lens throws a core beam, far brighter than its light on the ground.
      const r = p.sub(uAt).toVar(), far = length(r).toVar(), flat = length(r.xz).add(1e-4).toVar();
      const fan = smoothstep(0.9, 0.995, dot(r.xz.div(flat), uWay.xz));
      const level = exp(r.y.div(flat.mul(0.22).add(0.16)).pow2().negate());
      const edge = smoothstep(6, 11, far).oneMinus();
      out.assign(uBeam.mul(fan.mul(level).mul(2.8).add(0.02)).mul(edge).div(max(far, 0.3).pow(1.2)).mul(rushPhase(T, dot(d.negate(), r.div(far)), 0.35)));
    }).Else(() => {
      // Inside: the strip of this bay, floor and row.
      const f = clamp(floor(p.y.div(BAY.H)), 0, F - 1), bay = clamp(floor(p.x.sub(X0).div(BAY.L)), 0, B - 1), c = bay.add(0.5).mul(BAY.L).add(X0).toVar();
      const q = vec3(clamp(p.x, c.sub(STRIP.half), c.add(STRIP.half)), f.mul(BAY.H).add(STRIP.high), stripZ(p.z)).sub(p).toVar(), away = length(q).toVar();
      const down = mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1));
      // The light dies out in front of each open face.
      const z = abs(p.z).toVar(), front = smoothstep(zf, zf + 1.5, z).oneMinus();
      const side = mix(smoothstep(-X0 - 0.6, -X0 + 0.1, abs(p.x)).oneMinus(), 1, step(z, zf));
      out.assign(uLamp.mul(lampLevel(p)).mul(down).mul(front).mul(side).div(max(away, 0.3)).mul(0.079577));
    });
    return out;
  },
});

// The part of the ray inside a box, up to the first surface.
type V3 = [number, number, number];
const span = (o: N, d: N, lo: V3, hi: V3, end: N) => {
  const a = vec3(...lo).sub(o).div(d).toVar(), b = vec3(...hi).sub(o).div(d).toVar(), s = min(a, b).toVar(), e = max(a, b).toVar();
  return vec2(max(max(s.x, s.y), max(s.z, 0)), min(min(e.x, e.y), min(e.z, end))).toVar();
};
const quad = (node: N) => {
  const m = new G.NodeMaterial();
  m.depthTest = m.depthWrite = false;
  m.fragmentNode = node;
  return new G.QuadMesh(m);
};
const pixel = () => ivec2(T.screenCoordinate.xy.floor());
const march = quad(Fn(() => {
  const u = T.uv(), view = T.getViewPosition(u, depthMap.sample(u).r, uUnproject);
  const ray = uWorld.mul(vec4(view, 1)).xyz.sub(uEye).toVar(), end = length(ray).toVar(), d = ray.div(end).add(1e-6).toVar();
  // An ordered 4 x 4 jitter; the blur averages one full set.
  const k = pixel().bitAnd(ivec2(3)).toVar(), m = k.x.bitXor(k.y).toVar();
  const order = m.bitAnd(int(1)).mul(8).add(k.y.bitAnd(int(1)).mul(4)).add(m.bitAnd(int(2))).add(k.y.bitAnd(int(2)).div(2));
  const jitter = float(order).add(0.5).div(16).toVar();
  const f = vec4(0, 0, 0, 1).toVar();
  If(uBeam.r.greaterThan(0), () => {
    const s = span(uEye, d, [X0 - 11, STREET, rowZ(0) - 10.5], [X0 - 0.2, 7, rowZ(0) + 9.5], end);
    // Only the light counts here, so the haze has no edge when the beacon is out.
    If(s.y.greaterThan(s.x), () => { f.rgb.assign(fog.march(uEye.add(d.mul(s.x)), d, s.y.sub(s.x), jitter).rgb); });
  });
  const s = span(uEye, d, [X0 - 0.19, 0, -zf - 1.5], [-X0 + 0.1, tall, zf + 1.5], end);
  If(s.y.greaterThan(s.x), () => {
    const t = fog.march(uEye.add(d.mul(s.x)), d, s.y.sub(s.x), jitter).toVar();
    f.assign(vec4(f.rgb.add(t.rgb), t.a));
  });
  return f;
})());
const blur = quad(Fn(() => {
  const p = pixel().toVar(), top = ivec2(uSize).sub(1).toVar();
  const away = (q: N) => T.perspectiveDepthToViewZ(textureLoad(depth, q).r, uNear, uFar).negate();
  const z = away(p).toVar(), sum = float(0).toVar(), f = vec4(0).toVar();
  for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) {
    const q = clamp(p.add(ivec2(x, y)), ivec2(0), top).toVar();
    // Haze in front of a near surface stays off a far one.
    const k = exp(min(abs(away(q).sub(z)), 8).negate()).toVar();
    f.addAssign(textureLoad(raw.texture, q).mul(k));
    sum.addAssign(k);
  }
  return f.div(sum);
})());

/** Lays the haze over a frame in linear light. */
export const overHaze = (frame: N) => Fn(() => {
  const c = vec4(frame).toVar(), h = T.texture(soft.texture).sample(T.uv()).toVar();
  return vec4(c.rgb.mul(h.a).add(h.rgb), c.a);
})();

export const setHaze = () => fog.set(RUSHV as N);
setHaze();

/** Drifts the haze by dt seconds. */
export function stepHaze(dt: number) {
  if (!reduced()) fog.U.uRfTravel.value += dt * HAZE.drift;
}

// The haze picture is this many times smaller than the screen.
let coarse = 2;
export const setCoarse = (k: number) => { coarse = k; };

const depthOnly = new G.MeshBasicNodeMaterial({ colorWrite: false }), size = new THREE.Vector2();
depthOnly.fog = false;
/** Marches the haze for the frame that comes next. shade: that frame redraws the shadows. */
export function drawHaze(shade: boolean) {
  key.shadow.autoUpdate = shade;
  renderer.getDrawingBufferSize(size);
  const w = Math.max(1, Math.floor(size.x / coarse)), h = Math.max(1, Math.floor(size.y / coarse));
  for (const t of [solid, raw, soft]) t.setSize(w, h);
  uSize.value.set(w, h);
  uLamp.value.copy(strip).multiplyScalar(HAZE.light);
  uBeam.value.copy(beam.color).multiplyScalar(HAZE.light);
  scene.overrideMaterial = depthOnly;
  try {
    renderer.setRenderTarget(solid);
    renderer.render(scene, camera);
    // The renderer turns the camera's depth to its own range on the first draw.
    uUnproject.value.copy(camera.projectionMatrixInverse);
    uWorld.value.copy(camera.matrixWorld);
    uEye.value.setFromMatrixPosition(camera.matrixWorld);
    renderer.setRenderTarget(raw);
    march.render(renderer);
    renderer.setRenderTarget(soft);
    blur.render(renderer);
  } finally {
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
  }
}
