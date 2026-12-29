// What hangs in the alley's air: the rain, and the fog on the inlet.
// The drops are shared/precipfield-tsl.js and the fog is shared/fogvolume-tsl.js.
// This file places the crowd of drops, and gives both this place's light.
import { makeRushFog, rushPhase } from '../shared/fogvolume-tsl.js';
import { makePrecipFieldTSL } from '../shared/precipfield-tsl.js';
import { pfMotion, pfProfile } from '../shared/precipfield.js';

// A drop is far under one pixel: this gain keeps its light in view.
const GAIN = 90;
// Boxes of drops along the line of sight: metres from the eye, edge, count.
const BOXES = [[3.2, 5, 260], [9, 12, 1500], [22, 26, 4200], [48, 54, 7000]];

/**
 * The falling rain, as a scene of its own that goes over the finished picture.
 * lamp is the nearest street lamp: { at, color }.
 */
export function makeRain(THREE, TSL, lamp) {
  const { uniform, vec3, vec4, float, attribute, varying, positionGeometry, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, viewportSize, normalize, max, min, abs, smoothstep, inverseSqrt, dot, select, objectGroup } = TSL;
  const P = makePrecipFieldTSL(TSL), scene = new THREE.Scene(), move = pfMotion();
  const u = { radius: uniform(0.001), radiusVar: uniform(0.001), lobe: uniform(0.8), expo: uniform(0.03), vel: uniform(new THREE.Vector3(0, -8, 0)), gone: uniform(new THREE.Vector3()), sky: uniform(new THREE.Vector3()), lamp: uniform(new THREE.Vector3()) };
  const own = (v, key) => uniform(v).setGroup(objectGroup).onObjectUpdate(({ object }, self) => { self.value = object.userData[key]; });
  const mid = own(new THREE.Vector3(), 'mid'), edge = own(1, 'edge');

  Object.assign(u, { t: uniform(0), gain: uniform(1), flutter: uniform(0), rate: uniform(0), rateVar: uniform(0) });
  const seed = attribute('aSeed', 'vec3'), rate = u.rate.add(seed.y.mul(u.rateVar)), phase = seed.z.mul(Math.PI * 2);
  const p = P.place(seed, mid.sub(edge.mul(0.5)), vec3(edge), u.gone.xz, u.gone.y, P.flutter(u.t, rate, phase, u.flutter)).toVar();
  const velocity = u.vel.add(P.flutterVel(u.t, rate, phase, u.flutter));
  const pv = cameraProjectionMatrix.mul(cameraViewMatrix), c1 = pv.mul(vec4(p, 1)).toVar(), c0 = pv.mul(vec4(p.sub(velocity.mul(u.expo)), 1)).toVar();
  const out = c1.w.lessThan(0.9).or(c0.w.lessThan(0.9));
  // A drop fades at the faces of its box, so none pops.
  const e = abs(p.sub(mid)).div(edge.mul(0.5)), fade = float(1).sub(smoothstep(0.75, 1, max(e.x, max(e.y, e.z))));
  // The sky fills each drop, and the street lamp shines through the ones in front of it.
  const d = p.sub(vec3(...lamp.at)), d2 = dot(d, d), way = d.mul(inverseSqrt(max(d2, 0.01)));
  const cone = smoothstep(0.35, 0.75, way.y.negate());
  const light = u.sky.add(u.lamp.mul(P.point(cone, d2, 0.8, 0.02)).mul(P.phase(dot(way, normalize(cameraPosition.sub(p))), u.lobe)));
  const perM = viewportSize.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(c1.w.mul(2));
  const rad = u.radius.add(u.radiusVar.mul(seed.x)).mul(perM), wide = P.width(rad, P.coc(c1.w, float(16), float(0.0022), viewportSize.y), 4);
  const s = P.streak(P.px(c0, viewportSize), P.px(c1, viewportSize), wide, P.planeCorner(positionGeometry.xy), viewportSize, float(0.5));
  const q = varying(s.q, 'vRainQ'), len = varying(s.len, 'vRainL'), w = varying(s.w, 'vRainW'), col = varying(light.mul(fade).mul(P.spread(rad, s.len, s.w)).mul(u.gain.mul(GAIN)), 'vRainC');
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
  mat.vertexNode = select(out, P.off, s.pos);
  mat.fragmentNode = vec4(min(col.mul(P.cover(q, len, w)), 4), 1);

  const boxes = BOXES.map(([far, size, count]) => {
    const g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), a = new Float32Array(count * 3).map(() => Math.random());
    g.index = plane.index;
    g.setAttribute('position', plane.getAttribute('position'));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 3));
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData = { mid: new THREE.Vector3(), edge: size };
    scene.add(mesh);
    return { g, mesh, far, count };
  });
  const ahead = new THREE.Vector3();
  return {
    scene, u,
    /** Moves the drops by dt seconds. rain is 0 to 1; wind is in m/s. */
    take({ rain = 0, wind = { x: 0, z: 0 } }, dt, tune) {
      const k = pfProfile(rain, tune), at = move(dt, wind, k);
      u.t.value += dt;
      for (const key of ['radius', 'radiusVar', 'lobe', 'expo', 'flutter', 'rate', 'rateVar', 'gain']) u[key].value = k[key];
      u.gone.value.set(at.x, at.fall, at.z);
      u.vel.value.set(at.vx, -k.fall, at.vz);
      for (const b of boxes) { b.mesh.visible = rain > 0.01; b.g.instanceCount = Math.max(1, Math.min(b.count, Math.round(b.count * k.count / 2.2))); }
    },
    /** The boxes follow the eye; the drops hold their place in the world. */
    view(camera) {
      camera.getWorldDirection(ahead);
      for (const b of boxes) b.mesh.userData.mid.copy(camera.position).addScaledVector(ahead, b.far);
    },
  };
}

/** The fog on the inlet, under the shared march. above(dir) is the soft sky; u holds the key light. */
export function makeInletFog(THREE, TSL, renderer, scene, camera, above, u) {
  const { dot, mix, normalize, vec3, max } = TSL;
  const light = (p, d) => above(normalize(vec3(d.x, 0.10, d.z))).mul(0.62).add(above(vec3(0, 1, 0)).mul(0.38))
    // Water drops throw the sun forward, so fog under a low sun glows.
    .add(u.keyC.mul(rushPhase(TSL, dot(u.key, d), 0.62).mul(0.55).add(0.03)).mul(max(u.key.y.mul(6), 0).min(1)).mul(mix(1, 0.3, u.night.greaterThan(0).toFloat())));
  return makeRushFog(TSL, THREE, renderer, scene, camera, { light, scale: 0.5 });
}
