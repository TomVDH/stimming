// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Albedo: a white roof terrace, the bay, and a white city under a physical sky.
// The far layer (20 m to 90 km) draws first, into its own target.
// The terrace draws over it, so one depth buffer never spans both.
import { Color, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, NearestFilter, NodeMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PointLight, QuadMesh, RenderTarget, RepeatWrapping, Scene, SphereGeometry, UnsignedIntType, DepthTexture, Vector3 } from 'three/webgpu';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { BAY, bayAxis, bayConditions, bayWeather, makeBayLight } from '../../shared/bay-light.js';
import { AIR_KM, hazeSun, makeSkyBake, smokeSun } from '../../shared/atmosphere-tsl.js';
import { SMOKE } from '../../shared/airmulti.js';
import { makeCloudDeckTSL } from '../../shared/clouddeck-tsl.js';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { makeAirliner } from './airliner.js';
import { airTo, makeCity } from './albedo-city.js';
import { makeTerrace } from './albedo-terrace.js';
import { WALL_FOOT } from './island.js';
import { ALBEDO_DECK, ALBEDO_KNOBS, DECK_KNOBS, LOOKS, SUN_PATHS } from './albedo-knobs.js';
import type { MakeScene } from './types.js';

const { Fn, Loop, abs, cos, dot, exp, float, length, max, mix, interleavedGradientNoise, min, mx_noise_float, normalize, positionWorld, pow, reflect, screenCoordinate, screenSize, screenUV, select, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL;

// The deck stands 60 m up; the camera looks 8 degrees right of the fan's axis, as in the toy.
const DECK = BAY.deck, LOOK = bayAxis(AHEAD);
const FWD = [Math.sin(LOOK), -Math.cos(LOOK)], SIDE = [Math.cos(LOOK), Math.sin(LOOK)];
// The terrace's metres to the world's.
const world = (x, y, z) => [x * SIDE[0] - z * FWD[0], y + DECK, x * SIDE[1] - z * FWD[1]];
const HAZE_KM = BAY.hazeKm;

export const makeAlbedo = (renderer, base = null, system = null): ReturnType<MakeScene> => {
  const v = { ...ALBEDO_DECK, ...base?.defaults, storm: BAY.storm, fog: BAY.fog, ...Object.fromEntries(ALBEDO_KNOBS.map(k => [k[0], k[5]])) } as Record<string, number>;
  const sky = makeSkyBake(THREE, TSL, renderer), S = makeSkyTSL(TSL), A = sky.A;
  const illuminate = makeBayLight(AHEAD, sky, hazeSun, smokeSun);
  const u = {
    cam: uniform(new Vector3()), keyD: uniform(new Vector3(0, 1, 0)), keyC: uniform(new Vector3()), sunD: uniform(new Vector3(0, 1, 0)), sunC: uniform(new Vector3()),
    sky: uniform(new Vector3()), bounce: uniform(new Vector3()), e: uniform(1), haze: uniform(1 / 18000), shafts: uniform(1), lampK: uniform(0), px: uniform(0.001),
    smoke: uniform(0), keyT: uniform(new Vector3()), night: uniform(0), stars: uniform(0), planeM: uniform(-99), planeBy: uniform(new Vector3()), moonD: uniform(new Vector3(0, 1, 0)), t: uniform(0),
    fogD: uniform(0), fogH: uniform(200), fogLight: uniform(new Vector3()),
    rx: uniform(new Vector3()), ry: uniform(new Vector3()), rz: uniform(new Vector3()),
    shR: uniform(new Vector3()), shU: uniform(new Vector3()), shF: uniform(new Vector3()), shO: uniform(new Vector3()),
  };

  const W = system?.water(TSL);
  const water = system && { swell: uniform(0), chop: uniform(0), sets: uniform(0), rain: uniform(0), ringSize: uniform(0.6) };
  const ground = system && { wet: uniform(0), rain: uniform(0), puddles: uniform(0), dark: uniform(0), film: uniform(0), still: uniform(0), rings: uniform(0) };
  /* ---------- the sky ---------- */
  // The sky along a ray, in the frame's own light.
  // The moon's glow in the air: a tight ring and a wide veil.
  const halo = dir => {
    const m = max(dot(dir, u.moonD), 0);
    return vec3(0.55, 0.62, 0.75).mul(pow(m, 9000).mul(0.16).add(pow(m, 700).mul(0.05)).add(pow(m, 14).mul(0.02)));
  };
  // S.night() paints a wide white blob for a moon; a moon underfoot keeps it off the sky.
  const skyAt = dir => sky.at(dir).mul(u.e).add(S.night(dir, vec3(0, -1, 0)).add(halo(dir)).mul(u.night));
  const stormBase = base?.make(TSL, { centre: FWD.map(x => x * 4.6), radius: 1.8 });
  const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt, stormBase });
  // The sky with its clouds, for mirrors and for fill light.
  const cloudy = dir => deck.mirror(skyAt(dir), dir);
  // Far air is the sky at the horizon: land and sea meet it with no seam.
  // Near air is thin, so it takes the paler sky above the red band.
  const hazeAt = (dir, clear = null) => skyAt(normalize(vec3(dir.x, clear ? mix(0.003, 0.07, smoothstep(0, 0.9, clear.g)) : 0.003, dir.z)));
  // What the air lets through from P, by channel: blue goes first, so far white walls warm.
  const clear = P => exp(airTo(P, u.cam, HAZE_KM * 1000).mul(u.haze).add(airTo(P, u.cam, 1200).mul(AIR_KM.dust / 1000))
    .add(airTo(P, u.cam, SMOKE.km * 1000).mul(u.smoke).mul(vec3(...SMOKE.ext).div(SMOKE.km * 1000)))
    .add(airTo(P, u.cam, 8000).mul(vec3(...AIR_KM.gas).div(1000))).negate());
  // The sky's light on a face: four looks round its normal and one overhead.
  const fill = N => {
    const k = vec3(N.x, 0, N.z), q = vec3(N.z, 0, N.x.negate());
    const look = (a, b, y) => cloudy(normalize(k.mul(a).add(q.mul(b)).add(vec3(0.001, y, 0))));
    return look(1, 0.8, 0.35).add(look(1, -0.8, 0.35)).add(look(1, 0, 0.9)).add(look(0.4, 0, 1)).add(look(0, 0, 1)).mul(0.2);
  };
  const domeMat = new NodeMaterial();
  domeMat.side = THREE.BackSide;
  domeMat.depthWrite = false;
  domeMat.fragmentNode = Fn(() => {
    const d = normalize(positionWorld.sub(u.cam)).toVar();
    const c = skyAt(normalize(vec3(d.x, max(d.y, 0.003), d.z))).toVar();
    c.addAssign(A.disc(d, u.sunD, 0.00465).mul(u.sunC));
    // Half as large again as the real moon, as the eye remembers it.
    c.addAssign(vec3(1, 0.96, 0.88).mul(A.moon(d, u.moonD, u.sunD, 0.0068)).mul(u.night).mul(2.2));
    c.addAssign(S.starField(d, u.t.add(BAY.time)).mul(u.stars).mul(0.12));
    return vec4(deck.over(c, screenUV, d), 65);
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
  const plane = makeAirliner({ cam: u.cam, keyD: u.keyD, keyC: u.keyC, fill, bounce: u.bounce, sky: cloudy, hazeAt, clear, lampK: u.lampK, px: u.px, t: u.t }, world);
  far.add(plane.group);
  let city = null, gone = false;
  const ready = fetch(new URL('../../albedo/data/singapore.json', import.meta.url)).then(r => r.json()).catch(() => null).then(map => {
    if (gone) return;
    city = makeCity({ cam: u.cam, keyD: u.keyD, keyC: u.keyC, fill, bounce: u.bounce, lampK: u.lampK, px: u.px, skyAt: cloudy, hazeAt, clear, shade: (P, N) => shade(P, N).mul(deck.shade(P)) }, map?.roads);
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
    const bay = () => {
      const ft = dist.mul(u.px).div(max(abs(I.y), 0.02));
      const waves = W.waves(P.xz, u.t, ft, water.swell, water.chop, water.sets, 4);
      return W.rings(P.xz, u.t, ft, water.rain, water.ringSize, 1, waves.slope, waves.sig2);
    };
    const surface = system && bay();
    const slope = surface ? surface.slope.toVar() : wave(2.6, 0.5, 0.05).mul(near).add(wave(11, 0.16, 0.05).mul(near.mul(0.8).add(0.2))).add(wave(70, 0.04, 0.03)).toVar();
    const N = normalize(vec3(slope.x, 1, slope.y)).toVar(), R = reflect(I, N).toVar();
    // Far ripples are smaller than a pixel: they lift the mirror's ray.
    const rough = surface ? surface.sig2.sqrt() : float(1).sub(near).mul(0.07);
    const Rr = normalize(vec3(R.x, abs(R.y).add(rough), R.z)).toVar();
    const F = pow(float(1).sub(max(dot(N, I.negate()), 0)), 5).mul(0.98).add(0.02);
    // Deep water gives back a little blue-green light of its own.
    const body = u.sky.add(u.keyC.mul(max(u.keyD.y, 0))).mul(vec3(0.012, 0.045, 0.055));
    // The sun's glitter: the mirror's lobe, wide where ripples blur.
    const lobe = exp(float(1).sub(dot(Rr, u.keyD)).mul(mix(-160, -900, near)));
    const moonlit = vec3(0.55, 0.62, 0.75).mul(exp(float(1).sub(dot(Rr, u.moonD)).mul(mix(-160, -900, near)))).mul(u.night).mul(1.2);
    const c = mix(body, cloudy(Rr).add(u.keyC.mul(lobe).mul(3).mul(deck.shade(P))).add(moonlit), F.mul(0.92));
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
      const dark = float(1).sub(shade1(P).mul(deck.shade(P).mul(0.5).add(0.5)));
      lost.addAssign(dark.mul(exp(max(P.y, 0).div(-HAZE_KM * 1000))).mul(exp(airTo(P, u.cam, HAZE_KM * 1000).mul(u.haze).negate())));
      t.addAssign(dt);
    });
    return vec4(u.keyC.mul(Math.PI * 0.9).mul(A.phaseM(dot(d, u.keyD))).mul(lost).mul(dt).mul(u.haze), 1);
  })();
  const shaftQuad = new QuadMesh(shaftMat);
  const behind = Fn(() => {
    const farPixel = texture(farTarget.texture, screenUV).toVar(), c = farPixel.rgb.toVar(), px = vec2(1).div(screenSize).mul(1.6);
    // Alpha holds kilometres to the surface. The dome writes 65.
    TSL.If(u.fogD.greaterThan(0), () => {
      const d = normalize(u.rz.add(u.rx.mul(screenUV.x.mul(2).sub(1))).add(u.ry.mul(float(1).sub(screenUV.y.mul(2))))).toVar();
      const P = u.cam.add(d.mul(farPixel.a.mul(1000))).toVar();
      const skyPath = u.fogH.mul(exp(u.cam.y.negate().div(u.fogH))).div(max(d.y, 0.004));
      const path = select(farPixel.a.greaterThanEqual(65), skyPath, airTo(P, u.cam, u.fogH));
      c.assign(mix(u.fogLight, c, exp(path.mul(u.fogD).negate())));
    });
    let s = vec3(0);
    for (const [x, y] of [[-1, -0.4], [0.4, -1], [1, 0.4], [-0.4, 1]]) s = s.add(texture(shaft.texture, screenUV.add(px.mul(vec2(x, y)))).rgb);
    // The shadow takes no more than half of any channel, so it keeps the hue.
    const cut = s.mul(0.25).mul(u.shafts).toVar(), room = c.mul(0.5).div(max(cut, 1e-5)).toVar();
    return vec4(c.sub(cut.mul(min(1, min(room.r, min(room.g, room.b))))), 1);
  })();

  /* ---------- the near layer ---------- */
  const group = new Group();
  const toLocal = P => vec3(P.x.mul(SIDE[0]).add(P.z.mul(SIDE[1])), P.y.sub(DECK), P.x.mul(FWD[0]).add(P.z.mul(FWD[1])).negate());
  const terrace = makeTerrace({ renderer, toLocal, glow: u.lampK, wet: system && ((surface, p) => system.wet(TSL, W, surface, p, u.t, ground)) });
  terrace.group.position.y = DECK;
  terrace.group.rotation.y = -LOOK;
  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 60 });
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2;
  sun.target.position.set(...world(1, 0, -4));
  sun.colorNode = u.keyT.mul(deck.shade(vec3(...world(1, 1, -4))));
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
    const up = cloudy(normalize(vec3(d.x, max(d.y, 0.004), d.z)));
    const down = mix(hazeAt(d).mul(0.6), u.bounce.mul(0.7), smoothstep(0, 0.35, d.y.negate()));
    // Bright haze and cloud round the bay grey the fill: clear shade alone goes cobalt.
    const c = select(d.y.greaterThan(0), up, down).toVar();
    return vec4(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.45), 1);
  })();
  const envQuad = new QuadMesh(envMat);

  /* ---------- the light ---------- */
  plane.set(v.plane);
  let lit = false, envDue = true, air = null;
  let shadowDir = null;
  const light = () => {
    if (!system) now.set(v);
    const w = now.air;
    const thick = system ? w.haze / bayWeather().haze : w.thick;
    const l = air = illuminate(v, { ...w, thick, cover: v.cover }), { kd, kc, e } = l;
    u.e.value = e;
    u.night.value = l.night;
    u.stars.value = l.stars;
    u.moonD.value.set(...l.moon);
    u.sunD.value.set(...l.sun);
    u.sunC.value.set(...l.sunC);
    u.lampK.value = l.lamp;
    u.keyD.value.set(...kd);
    u.keyC.value.set(...l.key);
    u.sky.value.set(...l.sky);
    u.bounce.value.set(...l.bounce);
    u.haze.value = l.cloud.haze / 1000;
    u.fogD.value = w.fogD;
    u.fogH.value = w.fogH;
    u.fogLight.value.set(...l.fogLight);
    u.shafts.value = v.shafts;
    u.smoke.value = v.smoke;
    u.keyT.value.set(...kc.map(c => c * e));

    const top = Math.max(...kc, 1e-9);
    sun.color.setRGB(kc[0] / top, kc[1] / top, kc[2] / top);
    sun.intensity = top * e;
    sun.position.copy(sun.target.position).addScaledVector(u.keyD.value, 30);
    lamp.intensity = 9 * u.lampK.value;
    deck.light(l.cloud);
    deck.set(v);
    envDue = true;

    // The shadow camera looks down the light, at the city's middle.
    const mid = new Vector3(AHEAD[0] * 6000, 200, AHEAD[1] * 6000).add(new Vector3(0.8 * 2600, 0, 0.6 * 2600));
    shCam.position.copy(mid).addScaledVector(u.keyD.value, DEEP / 2);
    shCam.lookAt(mid);
    shCam.updateMatrixWorld();
    shCam.matrixWorld.extractBasis(u.shR.value, u.shU.value, u.shF.value);
    u.shF.value.negate();
    u.shO.value.copy(shCam.position);
    if (city && kd[1] > 0.01 && (!system || !shadowDir || kd.some((x, i) => x !== shadowDir[i]))) {
      shadowDir = kd;
      far.overrideMaterial = shMat;
      const flying = plane.group.visible;
      dome.visible = sea.visible = plane.group.visible = false;
      renderer.setRenderTarget(shTarget);
      renderer.render(far, shCam);
      far.overrideMaterial = null;
      dome.visible = sea.visible = true;
      plane.group.visible = flying;
    }
    deck.shadeBox(...l.shadeBox);
    renderer.setRenderTarget(null);
    lit = true;
  };

  // How much of a far lamp's light the fog lets through.
  const fogThrough = ([x, y, z]) => {
    const c = u.cam.value, H = u.fogH.value, e0 = Math.exp(-c.y / H), dh = y - c.y;
    return Math.exp(-u.fogD.value * Math.hypot(x - c.x, dh, z - c.z) * (Math.abs(dh) < 1 ? e0 : H * (e0 - Math.exp(-y / H)) / dh));
  };

  let drift = 0;
  // The toy's own state: one wind for the clouds and the sea.
  const now = system?.weather ?? bayConditions(v.storm, v.fog);
  const planeAt = new Vector3();
  const limits = { yaw: 24, pitch: 12, zoom: [0.8, 4] };
  const EYE = BAY.eye;
  return {
    id: 'albedo', group, background: behind, environment: env.texture, near: 0.1, far: 200, knobs: [...ALBEDO_KNOBS, ...DECK_KNOBS], looks: LOOKS, loads: SUN_PATHS,
    views: {
      get wide() { const z = v.rail - 7.5; return { eye: world(0, EYE, z), target: world(0, EYE + 0.2, z - 10), fov: 42, ...limits }; },
      // The bare skyline: the lens looks over the rail.
      medium: { eye: world(0.2, EYE + 0.3, -6.4), target: world(-0.6, EYE + 0.9, -16.4), fov: 24, ...limits },
      close: { eye: world(1.75, 1.0, -4.0), target: world(2.6, 0.74, -5.25), fov: 34, ...limits },
    },
    lights: () => ({
      sun: { at: air ? air.sun : [0, 1, 0], far: true, colour: sun.color.toArray(), level: air && air.sun[1] > 0 ? 1 - v.cover ** 3 : 0, radius: 0.00465 },
      lamp: { at: lamp.position.toArray(), colour: [1, 0.62, 0.3], level: u.lampK.value, radius: 0.17 },
      // The lantern on the big tower, across the bay: a far light draws a small flare.
      ...(city?.lantern && { lantern: { at: city.lantern, colour: [1, 0.76, 0.46], level: 0.05 * u.lampK.value * fogThrough(city.lantern), radius: 4.5 } }),
      ...(landing => landing && { landing: { at: landing.at, colour: [1, 0.97, 0.9], level: landing.level * (0.25 + 0.75 * u.lampK.value), radius: 0.3 } })(plane.landing(u.cam.value)),
    }),
    subjects: () => ({
      // The tall slab with the open square, from the terrace.
      tower: { at: [0, 1, 2].map(i => world(0.231, 0.15, -1)[i] - world(0, 0, 0)[i]), far: true },
      lamp: { at: lamp.position.toArray() },
      pipe: { at: world(2.72, 1.3, -5.25) },
      ...(plane.on && { plane: { at: plane.at.toArray() } }),
    }),
    was: (p, at) => {
      // A far pixel's depth ends at the near layer's far plane; the far target holds its true distance.
      const dir = normalize(at.sub(u.cam)).toVar(), m = texture(farTarget.texture, p).a.mul(1000).toVar();
      const own = step(abs(m.sub(u.planeM)), 24);
      return select(length(at.sub(u.cam)).greaterThan(150), u.cam.add(dir.mul(m)).sub(u.planeBy.mul(own)), at);
    },
    joinWeather(env, sea) {
      env.join({
        clouddeck: now => {
          if (v.storm !== now.storm || v.fog !== now.fog) {
            v.storm = now.storm;
            v.fog = now.fog;
            lit = false;
          }
          v.cover = now.cover;
          deck.move(now.time, now.cloudTravel);
        },
        wetground: now => { ground.wet.value = now.wet; ground.rain.value = now.rain; },
      });
      sea.join({ water: now => {
        water.swell.value = now.lakeSwell;
        water.chop.value = now.lakeChop;
        water.sets.value = now.lakeSets;
        water.rain.value = now.rings;
      } });
    },
    set(next) {
      if (system) {
        const tune = system.controls.tune(next);
        now.set({ storm: next.storm, fog: next.fog, tune });
        const deck = system.controls.part(next, 'clouddeck');
        water.ringSize.value = next.water_ringSize;
        for (const k of ['puddles', 'dark', 'film', 'still', 'rings']) ground[k].value = next[`wetground_${k}`];
        next = { ...deck, storm: next.storm, fog: next.fog, summer: next.summer, hour: next.hour };
        lit = false;
      }
      // Weather drives coverage. Clouds can still tune it independently.
      if ('storm' in next) next = { cover: bayWeather(next.storm, next.fog).cover, ...next };
      if ('summer' in next) next = { ...SUN_PATHS.summer[next.summer], ...next };
      for (const [k, x] of Object.entries(next)) if (k in v && v[k] !== x) {
        v[k] = x;
        if (k === 'plane') plane.set(x);
        else if (k !== 'rail' && k !== 'wind') lit = false;
      }
    },
    update(dt) { u.t.value += dt; drift += dt * v.wind; plane.move(dt); },
    settled: () => deck.settled(),
    prepare(_r, camera, w, h) {
      if (!lit) light();
      farCam.copy(camera);
      farCam.near = 20;
      farCam.far = 90000;
      farCam.updateProjectionMatrix();
      u.cam.value.copy(camera.position);
      dome.position.copy(camera.position);
      // The airplane's move since the last frame; a new trip is a cut.
      u.planeBy.value.copy(plane.at).sub(planeAt);
      if (!plane.on || u.planeBy.value.length() > 60) u.planeBy.value.set(0, 0, 0);
      planeAt.copy(plane.at);
      u.planeM.value = plane.on ? plane.at.distanceTo(camera.position) : -99;
      u.px.value = 2 / (farCam.projectionMatrix.elements[5] * h);
      if (farTarget.width !== w || farTarget.height !== h) farTarget.setSize(w, h);
      if (!system) {
        now.to(BAY.time + drift);
        deck.move(now.time, now.travel);
      }
      deck.view(farCam, w, h);
      // The fill light waits for the clouds' map to stand still, then takes it once more.
      if (envDue) {
        renderer.setRenderTarget(env);
        envQuad.render(renderer);
        env.texture.needsPMREMUpdate = true;
        envDue = !deck.domeSettled() && drift === 0;
      }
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
      plane.dispose();
      terrace.dispose();
      sky.dispose();
      deck.dispose();
      sun.dispose();
      for (const o of [farTarget, shaft, shaftMat, shTarget, shDepth, shMat, domeMat, dome.geometry, seaMat, sea.geometry, env, envMat]) o.dispose();
    },
  };
};
