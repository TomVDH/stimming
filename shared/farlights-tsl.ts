// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.
// Shared TSL: far lamps as points of light, for WebGPURenderer and its WebGL2 backend (stimming-snn8).
// Each lamp gives the light it would give in the real scene, whatever its size on the screen.
// Far air makes it twinkle: a few slow swells and a fast shimmer, more with distance.
// This file imports no three.js code.
//
//   const far = makeFarLights(THREE, TSL, { spots, colours, powers, depth, through });
//   far.set({ flicker: 1 });                  // the knobs of FARLIGHTS_FX, at any time
//   far.set({ time: seconds, up: 1, level: 1 }); // each frame: the clock, how far the lamps are up, their light in the scene
//   frame = frame.add(pass(far.scene, camera).rgb);
//
// makeTwinkle() is the part alone: a factor round 1 for any light.
import { FARLIGHTS_FX, twinkleSpread, type FarLightsValues } from './farlights-fx.js';

/** The knobs as uniforms, with the clock. */
export function farLightKnobs(T, values: Partial<FarLightsValues> = {}) {
  const v = { ...FARLIGHTS_FX.defaults, ...values }, u = Object.fromEntries(Object.keys(FARLIGHTS_FX.defaults).map(k => [k, T.uniform(v[k])]));
  u.time = T.uniform(0);
  return { u, set(next) { for (const k in next) if (u[k]) u[k].value = next[k]; } };
}

/** at(seed, metres) gives the brightness of one light round 1, as RGB. seed is 0 to 1, its own for each light. */
export function makeTwinkle(T, knobs = farLightKnobs(T)) {
  const { Fn, Loop, floor, fract, max, min, mix, mx_cell_noise_float, sqrt, step, smoothstep, uniform, uniformArray, vec3, vec4 } = T, { u } = knobs;
  // A smooth random line over time, about -1 to 1.
  const wave = (seed, x) => {
    const i = floor(x).toVar(), f = fract(x), k = f.mul(f).mul(f.mul(-2).add(3)), at = n => mx_cell_noise_float(vec3(seed.mul(977), n, 0.5));
    return mix(at(i), at(i.add(1)), k).mul(2).sub(1);
  };
  // Swells near 2 a second and shimmer near 9, for the light and for its red and blue. The sum of the two has a spread of about 0.6. The last row is the branch.
  // Each row: the shift of the seed, then the speed as a share of the seed and a base.
  const speeds = [0, 0.11, 0.23].flatMap(shift => [[shift, 1.3, 1.5], [shift + 0.37, 4, 7]]).concat([[0.71, 0.9, 0.5]]);
  const shares = [0, 1, 2].flatMap(i => [0.62, 0.78].map(k => [0, 1, 2, 3].map(n => (n === i ? k : 0)))).concat([[0, 0, 0, 1]]);
  const list = rows => uniformArray(rows.map(([x, y, z, w = 0]) => ({ x, y, z, w })), 'vec4'), speed = list(speeds), share = list(shares);
  // K: seven waves in the code cost Windows' compiler most of a second. One loop holds one, and a count in the code would let the compiler write it out again.
  const count = uniform(speeds.length, 'int');
  /** The light, its red, its blue and the branch. */
  const air = Fn(([seed]) => {
    const own = seed.toVar(), sum = vec4(0).toVar();
    Loop({ start: 0, end: min(count, speeds.length), type: 'int' }, ({ i }) => {
      const s = speed.element(i).toVar();
      sum.addAssign(share.element(i).mul(wave(own.add(s.x), u.time.mul(own.mul(s.y).add(s.z)))));
    });
    return sum;
  });
  /** twinkleSpread() in TSL. */
  const spread = metres => {
    const s = u.flicker.mul(0.17).mul(max(metres, 0).div(1000).pow(11 / 12)).toVar();
    return s.div(sqrt(s.div(0.8).pow(2).add(1)));
  };
  const at = (seed, metres) => {
    const s = spread(metres).toVar(), waves = air(seed).toVar(), all = waves.x, own = u.colour.mul(0.7);
    // The exponent keeps the mean at 1.
    const one = k => mix(all, k, own).mul(1.65).mul(s).sub(s.mul(s).mul(0.5)).exp();
    // A branch crosses some lights: a dip about once in two seconds, with light through the leaves.
    const hid = step(u.leaves.oneMinus(), mx_cell_noise_float(vec3(seed.mul(613), 9.5, 2.5))).mul(smoothstep(0.05, 0.55, waves.w));
    return vec3(one(waves.y), all.mul(1.65).mul(s).sub(s.mul(s).mul(0.5)).exp(), one(waves.z)).mul(hid.mul(0.85).oneMinus());
  };
  return { ...knobs, at, wave, spread };
}

/**
 * The lamps, as a scene of their own that adds to the finished light.
 * spots is x, y, z for each lamp, in metres. colours is linear RGB for each. powers is 1 for a street lamp. pulses is 1 for a beacon that pulses.
 * knobs is a farLightKnobs() to share with a makeTwinkle(); else values start a new one.
 * gain is the light of a street lamp, seen from the side; poolGain is the light that its street sends back.
 * peek is metres: a lamp shows while a point this far over it does, so a tree crown lets it through and a building does not.
 * depth is the frame's depth texture node: what stands before a lamp hides it. through(p) is the share of light that the air lets by.
 */
export function makeFarLights(G, T, { spots, colours, powers, pulses = null, values, knobs = farLightKnobs(T, values), depth = null, through = null, peek = 0, gain = 1, poolGain = gain * 0.002 }) {
  const { attribute, cameraFar, cameraNear, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, dot, float, length, max, mix, perspectiveDepthToViewZ, positionGeometry, smoothstep, step, uniform, varying, vec2, vec3, vec4, viewportSize } = T;
  const W = makeTwinkle(T, knobs), { u } = knobs, level = uniform(1), up = uniform(0), n = spots.length / 3;
  const g = new G.InstancedBufferGeometry(), plane = new G.PlaneGeometry(2, 2);
  g.index = plane.index;
  g.setAttribute('position', plane.getAttribute('position'));
  g.setAttribute('lampAt', new G.InstancedBufferAttribute(new Float32Array(spots), 3));
  g.setAttribute('lampOf', new G.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 < 3 ? colours[(i >> 2) * 3 + i % 4] : powers?.[i >> 2] ?? 1)), 4));
  // The golden ratio spreads the seeds, so neighbours never twinkle as one.
  g.setAttribute('lampSeed', new G.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => ((i + 1) * 0.6180339887) % 1), 1));
  g.setAttribute('lampPulse', new G.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => pulses?.[i] ?? 0), 1));
  g.instanceCount = n;

  const p = attribute('lampAt', 'vec3'), of = attribute('lampOf', 'vec4'), seed = attribute('lampSeed', 'float');
  const eye = cameraViewMatrix.mul(vec4(p, 1)).toVar(), mid = cameraProjectionMatrix.mul(eye).toVar(), far = length(p.sub(cameraPosition)).toVar();
  const over = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p.add(vec3(0, peek, 0)), 1)).toVar();
  // One metre at the lamp's distance, in pixels.
  const perM = viewportSize.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).mul(0.5).div(eye.z.negate().max(0.1)).toVar();
  // A lamp head is about 0.3 m across. Smaller than a point, it keeps its light and spreads it over the point.
  const radius = max(perM.mul(0.15), u.size).toVar();
  const jump = vec2(W.wave(seed.add(0.53), u.time.mul(5)), W.wave(seed.add(0.91), u.time.mul(5))).mul(u.dance).mul(far.div(10000));
  // The quad holds the point and its halo.
  const WIDE = 11, out = positionGeometry.xy.mul(radius.mul(WIDE)).add(jump).mul(2).div(viewportSize);
  // Lamps come on one after another at dusk.
  const on = smoothstep(seed.mul(0.6), seed.mul(0.6).add(0.15), up);
  // Light at the eye falls with distance squared, and one pixel's share of it grows as the point shrinks.
  const bright = of.w.mul(perM.div(radius).pow(2)).mul(level).mul(on).mul(u.intensity).mul(gain);
  // A beacon swells and fades about thirty times a minute.
  const beat = mix(1, smoothstep(0.25, 0.85, u.time.mul(0.52).add(seed).mul(6.2832).sin().mul(0.5).add(0.5)).mul(0.93).add(0.07), attribute('lampPulse', 'float').mul(u.pulse));
  const light = varying(of.xyz.mul(W.at(seed, far)).mul(bright).mul(beat).mul(through ? through(p) : float(1)), 'vLampLight');
  const at = varying(positionGeometry.xy.mul(WIDE), 'vLampAt'), z = varying(eye.z.negate(), 'vLampFar'), place = varying(over.xy.div(over.w).mul(vec2(0.5, -0.5)).add(0.5), 'vLampUv'), grain = varying(vec2(1).div(viewportSize), 'vLampPx');
  const mat = new G.MeshBasicNodeMaterial({ transparent: true, blending: G.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  mat.vertexNode = vec4(mid.xy.add(out.mul(mid.w)), mid.zw);
  // Five looks at the depth round the lamp: an edge covers it softly.
  const own = varying(mid.xy.div(mid.w).mul(vec2(0.5, -0.5)).add(0.5), 'vLampOwn'), reach = at => perspectiveDepthToViewZ(depth.sample(at).r, cameraNear, cameraFar).negate();
  // A thing much nearer than the lamp hides it whole: peek is for the crowns beside it.
  const clear = depth ? step(z.mul(0.35), reach(own)).mul([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].reduce((s, [x, y]) => s.add(step(z.mul(0.985).sub(1), reach(place.add(grain.mul(vec2(x, y)))))), float(0)).div(5)) : float(1);
  // The core stays small. The halo falls with the square of the distance, as glare does, and ends at the quad's side.
  const r2 = dot(at, at), core = r2.mul(-1.1).exp(), edge = float(1).sub(r2.div(WIDE * WIDE)).max(0), halo = edge.mul(edge).div(r2.mul(0.55).add(1)).mul(0.030).mul(u.glare);
  // A strong core keeps its colour: the tone curve turns very bright light white.
  const top = max(light.x, max(light.y, light.z)).max(1e-5), kept = light.mul(top.div(top.mul(0.09).add(1)).div(top));
  mat.fragmentNode = vec4(kept.mul(core).add(light.min(60).mul(halo)).mul(clear), 1);
  const scene = new G.Scene(), mesh = new G.Mesh(g, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  // The street under each lamp, and the leaves round it, as a low soft pool in the lamp's colour.
  const wideM = 11, foot = p.sub(vec3(0, 5, 0)), eye2 = cameraViewMatrix.mul(vec4(foot, 1)).toVar(), mid2 = cameraProjectionMatrix.mul(eye2).toVar();
  const size2 = positionGeometry.xy.mul(vec2(wideM, wideM * 0.42)).mul(perM).add(positionGeometry.xy.mul(0.7)).mul(2).div(viewportSize);
  const pool = new G.MeshBasicNodeMaterial({ transparent: true, blending: G.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  pool.vertexNode = vec4(mid2.xy.add(size2.mul(mid2.w)), mid2.zw);
  // What a lit surface sends back does not change with distance.
  const spill = varying(of.xyz.mul(of.w.min(3)).mul(level).mul(on).mul(u.intensity).mul(u.pool).mul(poolGain).mul(attribute('lampPulse', 'float').oneMinus()).mul(through ? through(p) : float(1)), 'vPoolLight');
  const at2 = varying(positionGeometry.xy, 'vPoolAt');
  // It lies on what the frame shows there: only surfaces near the lamp take it.
  const here = varying(mid2.xy.div(mid2.w).add(size2).mul(vec2(0.5, -0.5)).add(0.5), 'vPoolUv');
  const by = depth ? smoothstep(60, 12, reach(here).sub(z).abs()) : float(1);
  pool.fragmentNode = vec4(spill.mul(dot(at2, at2).mul(-3.2).exp().sub(Math.exp(-3.2)).max(0)).mul(by), 1);
  const pools = new G.Mesh(g, pool);
  pools.frustumCulled = false;
  pools.renderOrder = -0.5;
  scene.add(pools);
  return {
    scene, mesh, count: n,
    /** Knobs of FARLIGHTS_FX, plus time in seconds, up from 0 by day to 1 at night, and level, the light of a lamp in the scene. */
    set(next) { knobs.set(next); if (next.level != null) level.value = next.level; if (next.up != null) { up.value = next.up; mesh.visible = pools.visible = next.up > 0.001; } },
    dispose() { g.dispose(); plane.dispose(); mat.dispose(); pool.dispose(); },
  };
}
export { twinkleSpread };
