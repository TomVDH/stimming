// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Albedo: a white roof terrace, the bay, and a white city under a physical sky.
// The far layer (20 m to 90 km) draws first, into its own target.
// The terrace draws over it, so one depth buffer never spans both.
import { Color, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, NearestFilter, NodeMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PointLight, QuadMesh, RenderTarget, RepeatWrapping, Scene, SphereGeometry, UnsignedIntType, DepthTexture, Vector3 } from 'three/webgpu';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { atmosphereFor } from '../../shared/atmosphere.js';
import { AIR_KM, hazeSun, makeSkyBake } from '../../shared/atmosphere-tsl.js';
import { dayAt } from '../../shared/daytime.js';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { airTo, makeCity } from './albedo-city.js';
import { makeTerrace } from './albedo-terrace.js';
import { WALL_FOOT } from './island.js';
import type { Knob, MakeScene } from './types.js';

const { Fn, Loop, abs, cos, dot, exp, float, length, max, mix, interleavedGradientNoise, min, mx_noise_float, normalize, positionWorld, pow, reflect, screenCoordinate, screenSize, screenUV, select, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL;

// The deck stands 60 m up; the camera looks 8 degrees right of the fan's axis, as in the toy.
const DECK = 60, LOOK = Math.atan2(AHEAD[0], -AHEAD[1]) + 8 * Math.PI / 180;
const FWD = [Math.sin(LOOK), -Math.cos(LOOK)], SIDE = [Math.cos(LOOK), Math.sin(LOOK)];
// The terrace's metres to the world's.
const world = (x, y, z) => [x * SIDE[0] - z * FWD[0], y + DECK, x * SIDE[1] - z * FWD[1]];
// At 17:10 the sun stands this far left of the view's axis: just out of the wide frame.
const OPEN = 17 + 1 / 6, BEARING = -41, HAZE_KM = 0.6;
const START = (() => { const s = dayAt(OPEN, { moon: 'high' }).sun; return Math.atan2(FWD[1], FWD[0]) - Math.atan2(s[2], s[0]); })();
const turner = deg => { const a = START + deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; };
// The sun stands 6 degrees down, civil dusk, at 18.40. The exposure holds past it.
const DUSK = 18.4007;
const airAt = (hour, turned) => { const d = dayAt(hour, { moon: 'high' }); return atmosphereFor(turned(d.sun), turned(d.moon), { eyeKm: 0.06 }); };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// The night sky's fill on white walls, linear.
const NIGHT = [0.006, 0.011, 0.024];
const KNOBS: Knob[] = [
  ['hour', 'Hour', 0, 24, 0.01, OPEN, 'The time of day.'],
  ['expo', 'Exposure', 0.1, 2, 0.01, 0.64, 'The scene\'s own light level.'],
  ['bearing', 'Sun bearing', -180, 180, 1, BEARING, 'The sun\'s bearing from the wide view\'s axis at 17:10, in degrees.'],
  ['haze', 'Haze distance, km', 3, 80, 0.5, 36, 'The distance at which the haze layer hides 63 percent. It reddens the sun and whitens the horizon.'],
  ['shafts', 'Shadow in haze', 0, 1, 0.01, 1, 'How much the towers\' shadows darken the lit haze.'],
];

export const makeAlbedo: MakeScene = renderer => {
  const v = Object.fromEntries(KNOBS.map(k => [k[0], k[5]]));
  const sky = makeSkyBake(THREE, TSL, renderer), S = makeSkyTSL(TSL), A = sky.A;
  const u = {
    cam: uniform(new Vector3()), keyD: uniform(new Vector3(0, 1, 0)), keyC: uniform(new Vector3()), sunD: uniform(new Vector3(0, 1, 0)), sunC: uniform(new Vector3()),
    sky: uniform(new Vector3()), bounce: uniform(new Vector3()), e: uniform(1), haze: uniform(1 / 18000), shafts: uniform(1), lampK: uniform(0), px: uniform(0.001),
    night: uniform(0), stars: uniform(0), moonD: uniform(new Vector3(0, 1, 0)), t: uniform(0),
    rx: uniform(new Vector3()), ry: uniform(new Vector3()), rz: uniform(new Vector3()),
    shR: uniform(new Vector3()), shU: uniform(new Vector3()), shF: uniform(new Vector3()), shO: uniform(new Vector3()),
  };

  /* ---------- the sky ---------- */
  // The sky along a ray, in the frame's own light.
  const skyAt = dir => sky.at(dir).mul(u.e).add(S.night(dir, u.moonD).mul(u.night));
  // Far air is the sky at the horizon: land and sea meet it with no seam.
  // Near air is thin, so it takes the paler sky above the red band.
  const hazeAt = (dir, clear = null) => skyAt(normalize(vec3(dir.x, clear ? mix(0.003, 0.07, smoothstep(0, 0.9, clear.g)) : 0.003, dir.z)));
  // What the air lets through from P, by channel: blue goes first, so far white walls warm.
  const clear = P => exp(airTo(P, u.cam, HAZE_KM * 1000).mul(u.haze).add(airTo(P, u.cam, 1200).mul(AIR_KM.dust / 1000))
    .add(airTo(P, u.cam, 8000).mul(vec3(...AIR_KM.gas).div(1000))).negate());
  // The sky's light on a face: four looks round its normal and one overhead.
  const fill = N => {
    const k = vec3(N.x, 0, N.z), q = vec3(N.z, 0, N.x.negate());
    const look = (a, b, y) => skyAt(normalize(k.mul(a).add(q.mul(b)).add(vec3(0.001, y, 0))));
    return look(1, 0.8, 0.35).add(look(1, -0.8, 0.35)).add(look(1, 0, 0.9)).add(look(0.4, 0, 1)).add(look(0, 0, 1)).mul(0.2);
  };
  const domeMat = new NodeMaterial();
  domeMat.side = THREE.BackSide;
  domeMat.depthWrite = false;
  domeMat.fragmentNode = Fn(() => {
    const d = normalize(positionWorld.sub(u.cam)).toVar();
    const c = skyAt(normalize(vec3(d.x, max(d.y, 0.003), d.z))).toVar();
    c.addAssign(A.disc(d, u.sunD, 0.00465).mul(u.sunC));
    c.addAssign(S.starField(d, u.t).mul(u.stars).mul(0.12));
    return vec4(c, 65);
  })();
  // The scene's own dome: three keeps a background node's sphere past dispose().
  const dome = new Mesh(new SphereGeometry(50000, 32, 16), domeMat);
  dome.renderOrder = -1;
  dome.frustumCulled = false;

  /* ---------- the sun's shadow on the city ---------- */
  // The city stands still, so its shadow map draws only when the sun moves.
  const SHADE = 4096, HALF = 6200, DEEP = 16000;
  const shDepth = new DepthTexture(SHADE, SHADE, UnsignedIntType);
  shDepth.minFilter = shDepth.magFilter = NearestFilter;
  const shTarget = new RenderTarget(SHADE, SHADE, { depthTexture: shDepth, minFilter: NearestFilter, magFilter: NearestFilter });
  const shCam = new OrthographicCamera(-HALF, HALF, HALF, -HALF, 0, DEEP);
  const shMat = new MeshBasicNodeMaterial({ color: 0 });
  shMat.side = THREE.DoubleSide;
  const texel = 2 * HALF / SHADE;
  const shadeUV = q => vec2(dot(q, u.shR).div(2 * HALF).add(0.5), float(0.5).sub(dot(q, u.shU).div(2 * HALF)));
  const within = c => step(abs(c.x.sub(0.5)), 0.499).mul(step(abs(c.y.sub(0.5)), 0.499));
  // One tap, for a point in the air.
  const shade1 = P => {
    const q = P.sub(u.shO), c = shadeUV(q).toVar();
    return mix(1, step(dot(q, u.shF).div(DEEP), texture(shDepth, c).r), within(c));
  };
  // 1 in the sun, 0 in shadow: four taps, half a texel out.
  const shade = (P, N) => {
    const q = P.add(N.mul(texel * 1.3)).sub(u.shO), d = dot(q, u.shF).div(DEEP).sub(0.00012);
    const c = shadeUV(q).toVar();
    let s = float(0);
    for (const [x, y] of [[-0.7, -0.3], [0.3, -0.7], [0.7, 0.3], [-0.3, 0.7]]) s = s.add(step(d, texture(shDepth, c.add(vec2(x, y).div(SHADE))).r));
    return mix(1, s.mul(0.25), within(c));
  };

  /* ---------- the far layer ---------- */
  const far = new Scene(), farCam = new PerspectiveCamera(40, 1, 20, 90000);
  far.add(dome);
  const farTarget = new RenderTarget(1, 1, { type: HalfFloatType, samples: 4, minFilter: LinearFilter, magFilter: LinearFilter });
  let city = null, gone = false;
  const ready = fetch(new URL('../../albedo/data/singapore.json', import.meta.url)).then(r => r.json()).catch(() => null).then(map => {
    if (gone) return;
    city = makeCity({ cam: u.cam, keyD: u.keyD, keyC: u.keyC, fill, bounce: u.bounce, lampK: u.lampK, px: u.px, skyAt, hazeAt, clear, shade }, map?.roads);
    far.add(city.group);
    lit = false;
  });

  // The bay: the sky's mirror, broken by three sizes of ripple.
  const seaMat = new NodeMaterial();
  seaMat.fragmentNode = Fn(() => {
    const P = positionWorld, toP = P.sub(u.cam).toVar(), dist = length(toP), I = normalize(toP).toVar();
    const near = exp(dist.div(-900)).toVar();
    const wave = (s, k, a) => {
      const q = P.xz.div(s).add(vec2(u.t.mul(k), u.t.mul(k * 0.6))), e = 0.35;
      const h0 = mx_noise_float(q), hx = mx_noise_float(q.add(vec2(e, 0))), hz = mx_noise_float(q.add(vec2(0, e)));
      return vec2(h0.sub(hx), h0.sub(hz)).mul(a / e);
    };
    const slope = wave(2.6, 0.5, 0.05).mul(near).add(wave(11, 0.16, 0.05).mul(near.mul(0.8).add(0.2))).add(wave(70, 0.04, 0.03)).toVar();
    const N = normalize(vec3(slope.x, 1, slope.y)).toVar(), R = reflect(I, N).toVar();
    // Far ripples are smaller than a pixel: they lift the mirror's ray.
    const rough = float(1).sub(near).mul(0.07);
    const Rr = normalize(vec3(R.x, abs(R.y).add(rough), R.z)).toVar();
    const F = pow(float(1).sub(max(dot(N, I.negate()), 0)), 5).mul(0.98).add(0.02);
    // Deep water gives back a little blue-green light of its own.
    const body = u.sky.add(u.keyC.mul(max(u.keyD.y, 0))).mul(vec3(0.012, 0.045, 0.055));
    // The sun's glitter: the mirror's lobe, wide where ripples blur.
    const lobe = exp(float(1).sub(dot(Rr, u.keyD)).mul(mix(-160, -900, near)));
    const c = mix(body, skyAt(Rr).add(u.keyC.mul(lobe).mul(3)), F.mul(0.92));
    const through = clear(P).toVar();
    return vec4(mix(hazeAt(I, through), c, through), dist.div(1000));
  })();
  const sea = new Mesh(new PlaneGeometry(160000, 160000).rotateX(-Math.PI / 2), seaMat);
  sea.position.y = WALL_FOOT / 2;
  far.add(sea);

  /* ---------- the towers' shadows in the haze ---------- */
  // The sky map holds the haze as if nothing shades it.
  // This pass walks each ray and adds up the sunlight the towers keep out of it.
  const REACH = 13000, STEPS = 28;
  const shaft = new RenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  const shaftMat = new NodeMaterial();
  shaftMat.depthTest = shaftMat.depthWrite = false;
  shaftMat.fragmentNode = Fn(() => {
    const s = screenUV, ray = u.rz.add(u.rx.mul(s.x.mul(2).sub(1))).add(u.ry.mul(float(1).sub(s.y.mul(2)))).toVar();
    const d = normalize(ray).toVar(), far1 = min(texture(farTarget.texture, s).a.mul(1000), REACH).toVar();
    const dt = far1.div(STEPS).toVar(), t = interleavedGradientNoise(screenCoordinate).mul(dt).toVar(), lost = float(0).toVar();
    Loop(STEPS, () => {
      const P = u.cam.add(d.mul(t)).toVar();
      const dark = float(1).sub(shade1(P));
      lost.addAssign(dark.mul(exp(max(P.y, 0).div(-HAZE_KM * 1000))).mul(exp(airTo(P, u.cam, HAZE_KM * 1000).mul(u.haze).negate())));
      t.addAssign(dt);
    });
    return vec4(u.keyC.mul(Math.PI * 0.9).mul(A.phaseM(dot(d, u.keyD))).mul(lost).mul(dt).mul(u.haze), 1);
  })();
  const shaftQuad = new QuadMesh(shaftMat);
  const behind = Fn(() => {
    const c = texture(farTarget.texture, screenUV).rgb, px = vec2(1).div(screenSize).mul(1.6);
    let s = vec3(0);
    for (const [x, y] of [[-1, -0.4], [0.4, -1], [1, 0.4], [-0.4, 1]]) s = s.add(texture(shaft.texture, screenUV.add(px.mul(vec2(x, y)))).rgb);
    // The shadow takes no more than half of any channel, so it keeps the hue.
    const cut = s.mul(0.25).mul(u.shafts).toVar(), room = c.mul(0.5).div(max(cut, 1e-5)).toVar();
    return vec4(c.sub(cut.mul(min(1, min(room.r, min(room.g, room.b))))), 1);
  })();

  /* ---------- the near layer ---------- */
  const group = new Group();
  const toLocal = P => vec3(P.x.mul(SIDE[0]).add(P.z.mul(SIDE[1])), P.y.sub(DECK), P.x.mul(FWD[0]).add(P.z.mul(FWD[1])).negate());
  const terrace = makeTerrace({ renderer, toLocal, glow: u.lampK });
  terrace.group.position.y = DECK;
  terrace.group.rotation.y = -LOOK;
  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 60 });
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2;
  sun.target.position.set(...world(1, 0, -4));
  const lamp = new PointLight(new Color(1, 0.62, 0.3), 0, 0, 2);
  lamp.position.set(...world(...terrace.lamp.toArray()));
  group.add(terrace.group, sun, sun.target, lamp);

  // The terrace's fill light: the sky above, the bright water and the deck below.
  const env = new RenderTarget(128, 64, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping });
  env.texture.mapping = EquirectangularReflectionMapping;
  const envMat = new NodeMaterial();
  envMat.depthTest = envMat.depthWrite = false;
  envMat.fragmentNode = Fn(() => {
    const p = uv(), a = p.x.sub(0.5).mul(Math.PI * 2), e = p.y.sub(0.5).mul(Math.PI);
    // three's equirect runs from atan(z, x).
    const d = vec3(cos(a).mul(cos(e)), sin(e), sin(a).mul(cos(e))).toVar();
    const up = skyAt(normalize(vec3(d.x, max(d.y, 0.004), d.z)));
    const down = mix(hazeAt(d).mul(0.6), u.bounce.mul(0.7), smoothstep(0, 0.35, d.y.negate()));
    // Bright haze and cloud round the bay grey the fill: clear shade alone goes cobalt.
    const c = select(d.y.greaterThan(0), up, down).toVar();
    return vec4(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.45), 1);
  })();
  const envQuad = new QuadMesh(envMat);

  /* ---------- the light ---------- */
  let lit = false, duskE = 0, air = null;
  const light = () => {
    const t = dayAt(v.hour, { moon: 'high' }), n = t.night;
    const turned = turner(v.bearing), a = air = airAt(v.hour, turned);
    duskE ||= airAt(DUSK, turned).exposure;
    const E = Math.min(a.exposure, duskE), low = Math.min(1, Math.max(0, (Math.asin(a.sun.dir[1]) * 180 / Math.PI + 4) / 14));
    // The frame darkens as the sun goes: an eye sees dusk, not a second noon.
    const e = E * v.expo * (0.42 + 0.58 * low * low * (3 - 2 * low));
    const moonKey = lum(a.moonLight) > lum(a.sunLight), kd = moonKey ? a.moon.dir : a.sun.dir, pass = hazeSun(kd[1], 1 / v.haze, HAZE_KM), kc = (moonKey ? a.moonLight : a.sunLight).map(c => c * pass);
    u.e.value = e;
    u.night.value = n;
    u.stars.value = t.stars;
    u.moonD.value.set(...turned(t.moon));
    u.sunD.value.set(...a.sun.dir);
    u.sunC.value.set(...a.sunLight.map(c => c * e * 60 * hazeSun(a.sun.dir[1], 1 / v.haze, HAZE_KM)));
    // By day the lamps fade against the sky; they are full from civil dusk.
    u.lampK.value = Math.sqrt(Math.max(0, (E / duskE - 0.02) / 0.98));
    u.keyD.value.set(...kd);
    u.keyC.value.set(...kc.map(c => c * e / Math.PI));
    u.sky.value.set(...a.ambient.map((c, i) => c * e + NIGHT[i] * n));
    // White streets and walls throw a strong bounce onto shaded faces.
    const up = Math.max(kd[1], 0) / Math.PI;
    u.bounce.value.set(...a.ambient.map((c, i) => (kc[i] * up + c) * e * 0.62 + NIGHT[i] * n * 0.5));
    u.haze.value = 1 / (v.haze * 1000);
    u.shafts.value = v.shafts;

    const top = Math.max(...kc, 1e-9);
    sun.color.setRGB(kc[0] / top, kc[1] / top, kc[2] / top);
    sun.intensity = top * e;
    sun.position.copy(sun.target.position).addScaledVector(u.keyD.value, 30);
    lamp.intensity = 9 * u.lampK.value;
    sky.render({ dir: a.sun.dir, sunE: a.sunE, eyeKm: 0.06, haze: 1 / v.haze, hazeKm: HAZE_KM });
    renderer.setRenderTarget(env);
    envQuad.render(renderer);
    env.texture.needsPMREMUpdate = true;

    // The shadow camera looks down the light, at the city's middle.
    const mid = new Vector3(AHEAD[0] * 6000, 200, AHEAD[1] * 6000).add(new Vector3(0.8 * 2600, 0, 0.6 * 2600));
    shCam.position.copy(mid).addScaledVector(u.keyD.value, DEEP / 2);
    shCam.lookAt(mid);
    shCam.updateMatrixWorld();
    shCam.matrixWorld.extractBasis(u.shR.value, u.shU.value, u.shF.value);
    u.shF.value.negate();
    u.shO.value.copy(shCam.position);
    if (city && kd[1] > 0.01) {
      far.overrideMaterial = shMat;
      dome.visible = sea.visible = false;
      renderer.setRenderTarget(shTarget);
      renderer.render(far, shCam);
      far.overrideMaterial = null;
      dome.visible = sea.visible = true;
    }
    renderer.setRenderTarget(null);
    lit = true;
  };

  const limits = { yaw: 24, pitch: 12, zoom: [0.8, 4] };
  const EYE = 1.62;
  return {
    id: 'albedo', group, background: behind, environment: env.texture, near: 0.1, far: 200, knobs: KNOBS,
    views: {
      wide: { eye: world(0, EYE, 0), target: world(0, EYE + 0.2, -10), fov: 42, ...limits },
      // The bare skyline: the lens looks over the rail.
      medium: { eye: world(0.2, EYE + 0.3, -6.4), target: world(-0.6, EYE + 0.9, -16.4), fov: 24, ...limits },
      close: { eye: world(1.75, 1.0, -4.0), target: world(2.6, 0.74, -5.25), fov: 34, ...limits },
    },
    lights: () => ({
      sun: { at: air ? air.sun.dir : [0, 1, 0], far: true, colour: sun.color.toArray(), level: air && air.sun.dir[1] > 0 ? 1 : 0, radius: 0.00465 },
      lamp: { at: lamp.position.toArray(), colour: [1, 0.62, 0.3], level: u.lampK.value, radius: 0.17 },
    }),
    set(next) { for (const [k, x] of Object.entries(next)) if (k in v && v[k] !== x) { v[k] = x; lit = false; } },
    update(dt) { u.t.value += dt; },
    prepare(_r, camera, w, h) {
      if (!lit) light();
      farCam.copy(camera);
      farCam.near = 20;
      farCam.far = 90000;
      farCam.updateProjectionMatrix();
      u.cam.value.copy(camera.position);
      dome.position.copy(camera.position);
      u.px.value = 2 / (farCam.projectionMatrix.elements[5] * h);
      if (farTarget.width !== w || farTarget.height !== h) farTarget.setSize(w, h);
      renderer.setRenderTarget(farTarget);
      renderer.render(far, farCam);
      // The camera's axes, scaled to the frame's edges.
      const ty = 1 / farCam.projectionMatrix.elements[5], tx = 1 / farCam.projectionMatrix.elements[0];
      camera.matrixWorld.extractBasis(u.rx.value, u.ry.value, u.rz.value);
      u.rx.value.multiplyScalar(tx);
      u.ry.value.multiplyScalar(ty);
      u.rz.value.negate();
      const sw = Math.max(1, w >> 1), sh = Math.max(1, h >> 1);
      if (shaft.width !== sw || shaft.height !== sh) shaft.setSize(sw, sh);
      renderer.setRenderTarget(shaft);
      shaftQuad.render(renderer);
      renderer.setRenderTarget(null);
    },
    ready,
    dispose() {
      gone = true;
      city?.dispose();
      terrace.dispose();
      sky.dispose();
      sun.dispose();
      for (const o of [farTarget, shaft, shaftMat, shTarget, shDepth, shMat, domeMat, dome.geometry, seaMat, sea.geometry, env, envMat]) o.dispose();
    },
  };
};
