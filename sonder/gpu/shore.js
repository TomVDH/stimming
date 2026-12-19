// @ts-check
// Sonder on WebGPU: the ground, the North Shore and the inlet, the TSL twin of ../northshore.js.
// The geometry comes from makeNorthShore in the WebGL file: its meshes give the vertices, never the shaders.
// The maths is shared/water-tsl.js and shared/sky-tsl.js. The page passes THREE and TSL.
import { makeNorthShore } from '../northshore.js';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { makeWaterTSL } from '../../shared/water-tsl.js';

/**
 * The shore: land with the inlet, the lights on the slopes, and the city ground.
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {Record<string, any>} U The page's uniforms: uFogC, uAmb, uHazeD, uHazeH, uRoomT.
 * @param {{ hero?: { x: number, z: number }, reach?: number, px?: number }} [opts]
 *   hero: the hero's place. reach: how far south the ground runs. px: the light's size in pixels.
 */
export function makeShore(THREE, TSL, U, opts = {}) {
  const { uniform, Fn, If, vec2, vec3, vec4, float, attribute, varying, normalWorld, positionWorld, positionGeometry, cameraPosition, cameraProjectionMatrix, modelViewMatrix, screenSize, uv,
    normalize, length, abs, floor, fract, mix, smoothstep, step, exp, atan, reflect, sin, dot, clamp, max, fwidth } = TSL;
  const S = makeSkyTSL(TSL), W = makeWaterTSL(TSL);
  const hero = opts.hero ?? { x: 0, z: -60 }, reach = opts.reach ?? 7000;

  // The WebGL builder gives the geometry. Its own materials are never drawn.
  const shore = makeNorthShore({ uFogC: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Vector3() }, uHazeD: { value: 0 }, uHazeH: { value: 0 }, uRoomT: { value: 0 } }, o => o, hero);
  const wu = shore.land.material.uniforms;
  const u = {
    uLandHaze: uniform(wu.uLandHaze.value), uSnow: uniform(wu.uSnow.value),
    uSwell: uniform(0), uChop: uniform(0), uSets: uniform(0), uRings: uniform(0), uRingSize: uniform(0),
    uPx: uniform(opts.px ?? 4),
  };
  const haze = (P, k = 1) => S.haze(cameraPosition, P, U.uHazeD.mul(k), U.uHazeH);

  const lnHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
  const lnNoise = Fn(([p]) => {
    const i = floor(p), f0 = fract(p);
    const f = f0.mul(f0).mul(float(3).sub(f0.mul(2)));
    return mix(mix(lnHash(i), lnHash(i.add(vec2(1, 0))), f.x), mix(lnHash(i.add(vec2(0, 1))), lnHash(i.add(1)), f.x), f.y);
  });

  /* ---------- the land and the inlet ---------- */
  const land = new THREE.Mesh(shore.land.geometry, new THREE.MeshBasicNodeMaterial({ fog: false }));
  land.name = 'northshore';
  land.matrixAutoUpdate = false;
  const vH = attribute('aH', 'float'), vWet = attribute('aWet', 'float');
  land.material.fragmentNode = Fn(() => {
    const n = normalize(normalWorld), vW = positionWorld;
    // Forest is near black; the city glow lifts the faces that look south.
    const c = vec3(0.010, 0.013, 0.016).add(U.uAmb.mul(0.05).mul(n.y.mul(0.4).add(0.6))).toVar();
    // Snow holds on gentle slopes above the line; trees break it up.
    const line = u.uSnow.add(lnNoise(vW.xz.mul(0.004)).sub(0.5).mul(120));
    const snow = smoothstep(line, line.add(140), vH).mul(smoothstep(0.55, 0.85, n.y)).mul(lnNoise(vW.xz.mul(0.03)).mul(0.45).add(0.55));
    // The city glow lights the snow a pale, warm grey.
    c.assign(mix(c, U.uFogC.mul(2.6).add(U.uAmb.mul(0.7)), snow.mul(0.7)));
    // The inlet: calm water that mirrors the haze and the shore lights.
    If(vWet.greaterThan(0.01), () => {
      const dist = length(vW.sub(cameraPosition)), d = vW.sub(cameraPosition).div(dist);
      const ft = W.foot(dist, d.y.negate(), 1500);
      let { slope, sig2 } = W.waves(vW.xz, U.uRoomT, ft, u.uSwell, u.uChop, u.uSets, 7);
      ({ slope, sig2 } = W.rings(vW.xz, U.uRoomT, ft, u.uRings, u.uRingSize, 2, slope, sig2));
      const wn = W.normal(slope);
      const r0 = reflect(d, wn), r = vec3(r0.x, abs(r0.y), r0.z);
      const F = W.fresnel(d, wn);
      // Shore lights stand in columns; rough water draws each into a streak.
      const az = atan(r.x, r.z.negate()).mul(500), col = floor(az);
      const lamp = step(0.9, lnHash(vec2(col, 3))).mul(S.fall(0, 0.35, abs(fract(az).sub(0.5)))).mul(lnHash(vec2(col, 7)));
      const streak = lamp.mul(exp(r.y.mul(r.y).negate().div(sig2.mul(6).add(0.0002))));
      const water = mix(vec3(0.004, 0.006, 0.008), U.uFogC.mul(1.3), F).add(vec3(1, 0.7, 0.42).mul(streak).mul(0.25).mul(F.add(0.3)));
      c.assign(mix(c, water, smoothstep(0, 0.6, vWet)));
    });
    // Less haze than the city: the land shows as layers, not one wall.
    c.assign(mix(c, U.uFogC, haze(vW, u.uLandHaze)));
    return vec4(c, 1);
  })();

  /* ---------- the lights: one quad each, as WebGPU draws no sized points ---------- */
  const pg = shore.lights.geometry, quad = new THREE.PlaneGeometry(1, 1);
  const lg = new THREE.InstancedBufferGeometry();
  lg.index = quad.index;
  lg.setAttribute('position', quad.getAttribute('position'));
  lg.setAttribute('uv', quad.getAttribute('uv'));
  lg.setAttribute('aP', new THREE.InstancedBufferAttribute(pg.getAttribute('position').array, 3));
  lg.setAttribute('aK', new THREE.InstancedBufferAttribute(pg.getAttribute('aK').array, 1));
  lg.setAttribute('aTint', new THREE.InstancedBufferAttribute(pg.getAttribute('aTint').array, 3));
  lg.instanceCount = pg.getAttribute('aK').count;
  const aP = attribute('aP', 'vec3'), aK = attribute('aK', 'float'), aTint = attribute('aTint', 'vec3');
  const lightMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const mv = modelViewMatrix.mul(vec4(aP, 1)), clip = cameraProjectionMatrix.mul(mv);
  // The quad's side is the point's size in pixels.
  const off = positionGeometry.xy.mul(u.uPx.mul(aK.mul(0.6).add(0.8))).mul(2).div(screenSize);
  lightMat.vertexNode = vec4(clip.xy.add(off.mul(clip.w)), clip.z, clip.w);
  const vC = varying(aTint.mul(aK).mul(exp(mv.z.mul(U.uHazeD).mul(u.uLandHaze).mul(0.7))), 'vC');
  lightMat.fragmentNode = vec4(vC.mul(max(float(1).sub(length(uv().sub(0.5)).mul(2)), 0).pow(1.6)), 1);
  const lights = new THREE.Mesh(lg, lightMat);
  lights.name = 'northshore-lights';
  lights.matrixAutoUpdate = false;
  lights.frustumCulled = false;

  /* ---------- the city ground ---------- */
  const edge = shore.shoreZ - hero.z;
  const groundMat = new THREE.MeshBasicNodeMaterial({ fog: false });
  groundMat.fragmentNode = Fn(() => {
    const vW = positionWorld;
    const c = vec3(0.012, 0.013, 0.015).add(U.uAmb.mul(0.08)).toVar();
    // Streets every 90 m; a line under a pixel fades, so it never shimmers.
    const q = vW.xz.div(90), fw = fwidth(q);
    const g = float(1).sub(smoothstep(vec2(0), fw.mul(3).add(0.04), float(1).sub(abs(fract(q).sub(0.5)).mul(2))));
    const street = max(g.x, g.y).mul(clamp(float(0.06).div(max(fw.x, fw.y)), 0, 1));
    // The streets show only past the field, under the far city.
    const far = street.mul(smoothstep(400, 900, length(vW.xz.sub(cameraPosition.xz))));
    c.addAssign(vec3(1, 0.62, 0.3).mul(far).mul(0.05));
    c.assign(mix(c, U.uFogC, haze(vW)));
    return vec4(c, 1);
  })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14000, reach - edge), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = hero.z + (reach + edge) / 2;
  ground.name = 'ground';

  const object = new THREE.Group();
  object.add(land, lights, ground);
  shore.land.material.dispose();
  shore.lights.material.dispose();
  return {
    object, land, lights, ground, shoreZ: shore.shoreZ, uniforms: u,
    /**
     * Sets the water from the Water rows and the weather.
     * @param {any} w The result of weather().
     */
    water(w) {
      shore.water(w);
      u.uSwell.value = wu.uSwell.value; u.uChop.value = wu.uChop.value; u.uSets.value = wu.uSets.value;
      u.uRings.value = wu.uRings.value; u.uRingSize.value = wu.uRingSize.value;
    },
    dispose() {
      for (const m of [land, lights, ground]) { m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
