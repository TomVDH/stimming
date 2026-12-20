// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Albedo: a white roof terrace, the bay, and a white city under a physical sky.
// The far layer (20 m to 90 km) draws first, into its own target.
// The terrace draws over it, so one depth buffer never spans both.
import { Color, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, NearestFilter, NodeMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PointLight, QuadMesh, RenderTarget, RepeatWrapping, Scene, SphereGeometry, UnsignedIntType, DepthTexture, Vector3 } from 'three/webgpu';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { atmosphereFor } from '../../shared/atmosphere.js';
import { makeSkyBake } from '../../shared/atmosphere-tsl.js';
import { dayAt } from '../../shared/daytime.js';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { airTo, makeCity } from './albedo-city.js';
import { makeTerrace } from './albedo-terrace.js';
import { WALL_FOOT } from './island.js';
import type { Knob, MakeScene } from './types.js';

const { Fn, abs, cos, dot, exp, float, length, max, mix, mx_noise_float, normalize, positionWorld, pow, reflect, screenUV, select, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL;

// The deck stands 60 m up; the camera looks 8 degrees right of the fan's axis, as in the toy.
const DECK = 60, LOOK = Math.atan2(AHEAD[0], -AHEAD[1]) + 8 * Math.PI / 180;
const FWD = [Math.sin(LOOK), -Math.cos(LOOK)], SIDE = [Math.cos(LOOK), Math.sin(LOOK)];
// The terrace's metres to the world's.
const world = (x, y, z) => [x * SIDE[0] - z * FWD[0], y + DECK, x * SIDE[1] - z * FWD[1]];
// At 17:10 the sun stands this far left of the view's axis: just out of the wide frame.
const OPEN = 17 + 1 / 6, SUN_OFF = -41 * Math.PI / 180;
const TURN = (() => { const s = dayAt(OPEN, { moon: 'high' }).sun; return Math.atan2(FWD[1], FWD[0]) + SUN_OFF - Math.atan2(s[2], s[0]); })();
const CT = Math.cos(TURN), ST = Math.sin(TURN);
const turned = v => [v[0] * CT - v[2] * ST, v[1], v[0] * ST + v[2] * CT];
// The sun stands 6 degrees down, civil dusk, at 18.40. The exposure holds past it.
const DUSK = 18.4007;
const airAt = hour => { const d = dayAt(hour, { moon: 'high' }); return atmosphereFor(turned(d.sun), turned(d.moon), { eyeKm: 0.06 }); };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// The night sky's fill on white walls, linear.
const NIGHT = [0.006, 0.011, 0.024];
const KNOBS: Knob[] = [
  ['hour', 'Hour', 0, 24, 0.01, OPEN, 'The time of day.'],
  ['expo', 'Exposure', 0.1, 2, 0.01, 0.78, 'The scene\'s own light level.'],
  ['haze', 'Haze distance, km', 2, 40, 0.5, 18, 'The distance at which the haze hides 63 percent.'],
];

export const makeAlbedo: MakeScene = renderer => {
  const v = Object.fromEntries(KNOBS.map(k => [k[0], k[5]]));
  const sky = makeSkyBake(THREE, TSL, renderer), S = makeSkyTSL(TSL), A = sky.A;
  const u = {
    cam: uniform(new Vector3()), keyD: uniform(new Vector3(0, 1, 0)), keyC: uniform(new Vector3()), sunD: uniform(new Vector3(0, 1, 0)), sunC: uniform(new Vector3()),
    sky: uniform(new Vector3()), bounce: uniform(new Vector3()), e: uniform(1), haze: uniform(1 / 9000), lampK: uniform(0), px: uniform(0.001),
    night: uniform(0), stars: uniform(0), moonD: uniform(new Vector3(0, 1, 0)), t: uniform(0),
    shR: uniform(new Vector3()), shU: uniform(new Vector3()), shF: uniform(new Vector3()), shO: uniform(new Vector3()),
  };

  /* ---------- the sky ---------- */
  // The sky along a ray, in the frame's own light.
  const skyAt = dir => sky.at(dir).mul(u.e).add(S.night(dir, u.moonD).mul(u.night));
  // The haze is the sky two degrees up: land and sea meet it with no seam.
  const hazeAt = dir => skyAt(normalize(vec3(dir.x, 0.035, dir.z)));
  const domeMat = new NodeMaterial();
  domeMat.side = THREE.BackSide;
  domeMat.depthWrite = false;
  domeMat.fragmentNode = Fn(() => {
    const d = normalize(positionWorld.sub(u.cam)).toVar();
    const c = skyAt(normalize(vec3(d.x, max(d.y, 0.0), d.z))).toVar();
    c.assign(mix(hazeAt(d), c, smoothstep(0, 0.06, d.y)));
    c.addAssign(A.disc(d, u.sunD, 0.00465).mul(u.sunC));
    c.addAssign(S.starField(d, u.t).mul(u.stars).mul(0.12));
    return vec4(c, 1);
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
  // 1 in the sun, 0 in shadow: four taps, half a texel out.
  const shade = (P, N) => {
    const q = P.add(N.mul(texel * 1.3)).sub(u.shO), d = dot(q, u.shF).div(DEEP).sub(0.00012);
    const c = vec2(dot(q, u.shR).div(2 * HALF).add(0.5), float(0.5).sub(dot(q, u.shU).div(2 * HALF))).toVar();
    let s = float(0);
    for (const [x, y] of [[-0.7, -0.3], [0.3, -0.7], [0.7, 0.3], [-0.3, 0.7]]) s = s.add(step(d, texture(shDepth, c.add(vec2(x, y).div(SHADE))).r));
    const inside = step(abs(c.x.sub(0.5)), 0.499).mul(step(abs(c.y.sub(0.5)), 0.499));
    return mix(1, s.mul(0.25), inside);
  };

  /* ---------- the far layer ---------- */
  const far = new Scene(), farCam = new PerspectiveCamera(40, 1, 20, 90000);
  far.add(dome);
  const farTarget = new RenderTarget(1, 1, { type: HalfFloatType, samples: 4, minFilter: LinearFilter, magFilter: LinearFilter });
  let city = null, gone = false;
  const ready = fetch(new URL('../../albedo/data/singapore.json', import.meta.url)).then(r => r.json()).catch(() => null).then(map => {
    if (gone) return;
    city = makeCity({ cam: u.cam, keyD: u.keyD, keyC: u.keyC, sky: u.sky, bounce: u.bounce, lampK: u.lampK, haze: u.haze, px: u.px, skyAt, hazeAt, shade }, map?.roads);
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
    const fog = float(1).sub(exp(airTo(P, u.cam, 600).mul(u.haze).negate()));
    return vec4(mix(c, hazeAt(I), fog), 1);
  })();
  const sea = new Mesh(new PlaneGeometry(160000, 160000).rotateX(-Math.PI / 2), seaMat);
  sea.position.y = WALL_FOOT / 2;
  far.add(sea);

  /* ---------- the near layer ---------- */
  const group = new Group();
  const toLocal = P => vec3(P.x.mul(SIDE[0]).add(P.z.mul(SIDE[1])), P.y.sub(DECK), P.x.mul(FWD[0]).add(P.z.mul(FWD[1])).negate());
  const terrace = makeTerrace({ toLocal, glow: u.lampK });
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
    const a = air = airAt(v.hour);
    duskE ||= airAt(DUSK).exposure;
    const E = Math.min(a.exposure, duskE), e = E * v.expo;
    const moonKey = lum(a.moonLight) > lum(a.sunLight), kd = moonKey ? a.moon.dir : a.sun.dir, kc = moonKey ? a.moonLight : a.sunLight;
    u.e.value = e;
    u.night.value = n;
    u.stars.value = t.stars;
    u.moonD.value.set(...turned(t.moon));
    u.sunD.value.set(...a.sun.dir);
    u.sunC.value.set(...a.sunLight.map(c => c * e * 60));
    // By day the lamps fade against the sky; they are full from civil dusk.
    u.lampK.value = Math.sqrt(Math.max(0, (E / duskE - 0.02) / 0.98));
    u.keyD.value.set(...kd);
    u.keyC.value.set(...kc.map(c => c * e / Math.PI));
    u.sky.value.set(...a.ambient.map((c, i) => c * e + NIGHT[i] * n));
    // White streets and walls throw a strong bounce onto shaded faces.
    const up = Math.max(kd[1], 0) / Math.PI;
    u.bounce.value.set(...a.ambient.map((c, i) => (kc[i] * up + c) * e * 0.62 + NIGHT[i] * n * 0.5));
    u.haze.value = 1 / (v.haze * 1000);

    const top = Math.max(...kc, 1e-9);
    sun.color.setRGB(kc[0] / top, kc[1] / top, kc[2] / top);
    sun.intensity = top * e;
    sun.position.copy(sun.target.position).addScaledVector(u.keyD.value, 30);
    lamp.intensity = 9 * u.lampK.value;
    sky.render({ dir: a.sun.dir, sunE: a.sunE, eyeKm: 0.06 });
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
    id: 'albedo', group, background: texture(farTarget.texture, screenUV), environment: env.texture, near: 0.1, far: 200, knobs: KNOBS,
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
      renderer.setRenderTarget(null);
    },
    ready,
    dispose() {
      gone = true;
      city?.dispose();
      terrace.dispose();
      sky.dispose();
      sun.dispose();
      for (const o of [farTarget, shTarget, shDepth, shMat, domeMat, dome.geometry, seaMat, sea.geometry, env, envMat]) o.dispose();
    },
  };
};
