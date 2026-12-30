// Runs one blast: its gas, its light, its camera and its film, on three's WebGL2 renderer.
// A shot (shots.js) gives the numbers and the scene; this file owns the frame.
import * as THREE from 'three';
import { volTex } from '../../shared/volnoise.js';
import { atmosphereFor } from '../../shared/atmosphere.js';
import { makeSkyBakeGL } from '../../shared/atmosphere-gl.js';
import { makeFilm } from '../../shared/film-gl.js';
import { filmClock } from '../../shared/film.js';
import { detail } from '../../shared/detail.js';
import { makeGas, makePasses } from './gas.js';
import { MARCH, show } from './cloud.js';
import { ease, fireballAt, peakTime, planck, shockOf } from './physics.js';

/** The sun's own brightness in the sky bake's units: its light above the air over the solid angle of its disc. */
const SUN_RADIANCE = 20 / 6.8e-5;
/** The cloud's share of the picture's size, from sharp to fast. Slow frames step down. */
const SHARP = [0.66, 0.55, 0.46, 0.38];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
const V4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });

/**
 * Makes the engine on a canvas. Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} canvas
 */
export function makeEngine(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.autoClear = false;
  const P = makePasses(THREE, renderer), sky = makeSkyBakeGL(THREE, renderer), film = makeFilm(renderer.getContext(), { look: null });
  const clock = filmClock(24);
  // How many shots were picked, and whether this one waits for its shaders and its film.
  let picks = 0, waiting = false, ready = Promise.resolve();
  const cloud = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  // A scene's own cloud layer: its light, and the numbers the scene keeps with it.
  const under = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, count: 2 });
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), basis = new THREE.Matrix4();
  const full = new THREE.Vector2(1, 1), small = new THREE.Vector2(1, 1), half = new THREE.Vector2(1, 1);
  /** What the march and the picture read. */
  const U = {
    uCam: { value: eye }, uBasis: { value: new THREE.Matrix3() }, uTan: { value: 0.1 }, uPlanet: { value: 0 },
    uDye: { value: null }, uOffA: { value: null }, uOffB: { value: null }, uVol: { value: volTex(THREE, renderer, 96) },
    uGasN: { value: new THREE.Vector2(1, 1) }, uPhase: { value: new THREE.Vector2(1, 0) }, uGasCell: { value: 1 }, uGain: { value: 1 }, uCap: V3(0, 1, 2.4),
    uLobe: V4(220, 0.62, 0.3, 0.12), uLean: V4(), uWarp: V3(0, 5000, 400), uDens: V4(0.02, 0.22, 0.14, 0), uSoft: { value: new THREE.Vector2(0.8, 0.45) }, uSpike: V3(0, 14, 120), uHeave: { value: new THREE.Vector2(0, 700) }, uWide: V3(0, 100, 300), uGirth: V4(1, 1, 1, 1), uSkirt: { value: new THREE.Vector2(0, 100) },
    uSm: V4(2, 1, 0.59, 0.5), uSmG: { value: 0.55 },
    uSunE: V3(), uSunD: V3(0, 1, 0), uAmb: V3(), uBounce: V3(), uEyeKm: { value: 0.1 }, uSkyK: { value: 1 },
    uFireAt: V3(), uFireE: V3(), uFireR: { value: 1 }, uTemp: { value: 0 }, uGlow: { value: 0 }, uHot: V3(0.8, 0.5, 0),
    uTintSmoke: V3(0.8, 0.78, 0.74), uTintDust: V3(0.5, 0.4, 0.3), uTintMist: V3(0.95, 0.96, 0.98), uNitro: { value: 0 },
    uExpo: { value: 1 }, uBound: V3(1, 1, 96), uCloud: { value: cloud.texture }, uLayer: { value: under.textures[0] }, uLayerB: { value: under.textures[1] }, uAge: { value: 0 }, uTime: { value: 0 },
    uGlare: { value: new THREE.Vector2() }, uFront: V3(), uClear: V3(118000, 86000, 55000), uFar: { value: 10000 },
    ...sky.u,
  };
  const marchU = { ...U, uRes: { value: small } }, showU = { ...U, uRes: { value: full } };
  // A shot's look changes these; the next shot starts from the first values again.
  const first = Object.entries(U).filter(([, u]) => typeof u.value === 'number' || u.value?.isVector2 || u.value?.isVector3 || u.value?.isVector4).map(([k, u]) => [k, typeof u.value === 'number' ? u.value : u.value.clone()]);
  const fresh = () => { for (const [k, v] of first) { if (typeof v === 'number') U[k].value = v; else U[k].value.copy(v); } };

  /** @type {any} */ let def = null;
  /** @type {ReturnType<typeof makeGas> | null} */ let gas = null;
  let mMarch = null, mLayer = null, mShow = null, shock = null, extra = {};
  let age = 0, acc = 0, time = 0, expo = 1, expo0 = 1, ambient = 0.1, calm = 1;
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => { calm = still.matches ? 0.2 : 1; };
  still.addEventListener('change', quiet); quiet();

  const sizes = () => {
    small.copy(full).multiplyScalar(SHARP[D.rung] * (def?.sharp ?? 1)).ceil();
    cloud.setSize(small.x, small.y);
    if (def?.layer) { half.copy(small).multiplyScalar(0.8).ceil(); under.setSize(half.x, half.y); }
  };
  const D = detail({ steps: 3, settle: 2, onChange: () => { sizes(); } });

  /** Bakes the sky and reads the sun's and the sky's light from the same air. */
  function light() {
    const L = def.light, el = (L.sunDeg * Math.PI) / 180, az = (L.sunAz * Math.PI) / 180;
    const dir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
    U.uSunD.value.set(...dir); U.uEyeKm.value = L.eyeKm ?? 0.1;
    if (L.night) {
      // Starlight only: the sun's map is black, and the scene draws its own sky.
      sky.render({ dir: [0, -1, 0], eyeKm: U.uEyeKm.value });
      U.uSunE.value.set(0, 0, 0); U.uAmb.value.set(...L.night.ambient);
      expo0 = L.expo; ambient = lum(L.night.ambient);
    } else {
      const air = { haze: 1 / 90, hazeKm: 1.1, smoke: 0.03, ...L.air }, a = atmosphereFor(dir, [0, -1, 0], { multi: true, eyeKm: U.uEyeKm.value });
      sky.render({ dir, eyeKm: U.uEyeKm.value, ...air });
      U.uSunE.value.set(20, 20, 20); U.uAmb.value.set(...a.ambient);
      expo0 = a.exposure * (L.expo ?? 1); ambient = lum(a.ambient) + (L.sunDeg > 0 ? 0.3 * lum(a.sunLight) : 0);
    }
    const g = L.ground ?? [0.3, 0.26, 0.2];
    U.uBounce.value.set(...U.uAmb.value.toArray().map((x, i) => x * g[i] * 1.2));
    renderer.setRenderTarget(null);
  }

  /** Picks a shot and starts it. */
  function pick(next) {
    // The last shot goes after this one is made: what they share is not compiled again.
    const old = [gas, mMarch, mLayer, mShow];
    def = next; gas = null; mMarch = null;
    fresh();
    extra = Object.fromEntries(Object.entries(def.uniforms ?? {}).map(([k, v]) => [k, { value: v }]));
    if (def.gas) {
      gas = makeGas(THREE, P, def.gas);
      U.uGasN.value.set(gas.nr, gas.ny); U.uGasCell.value = gas.cell;
      mMarch = P.material(MARCH, marchU);
      shock = shockOf(def.kt);
    }
    mShow = P.material(def.gas ? (def.show ?? show)(def.scene) : def.scene, { ...showU, ...extra });
    mLayer = def.layer ? P.material(def.layer, { ...U, uRes: { value: half }, ...extra }) : null;
    U.uPlanet.value = def.planet ? 1 : 0;
    Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 });
    light();
    film.set(def.film?.look ?? null);
    if (def.film) { film.setMedium({ body: 0, ...def.film.medium }); film.setFinish({ grain: 1, split: 1, hal: 1, dirt: 0, roll: 1, ...def.film.finish }); clock.fps = film.look.fps; }
    sizes();
    reset();
    // The shaders build aside, and the film's camera loads late. The shot waits, so the page does not freeze and no frame shows without its film.
    const mine = ++picks;
    waiting = true;
    const built = P.compile([mMarch, mLayer, mShow, ...(gas?.materials ?? [])].filter(Boolean));
    for (const o of old) o?.dispose();
    ready = Promise.allSettled([built, def.film ? film.ready : null]).then(() => { if (mine === picks) { waiting = false; reset(); if (!playing) draw(); } });
  }

  /** Starts the shot again, a moment before the burst. */
  function reset() {
    gas?.clear();
    age = -(def.lead ?? 2); acc = 0; expo = expo0;
    film.reset();
    def.start?.(api);
  }

  /** The fireball's light now: its radius, its heat, its brightness, and its light at the eye. */
  function fire(t) {
    const f = fireballAt(t, def.kt), gain = def.glow ?? 1;
    const col = planck(f.temp).map(x => x * SUN_RADIANCE * gain);
    const at = [0, def.height + (def.riseOf?.(t) ?? 0), 0];
    const far = Math.hypot(eye.x - at[0], eye.y - at[1], eye.z - at[2]);
    // Its radiance over its disc: the light that reaches a point d away is this over d squared.
    const power = col.map(x => x * Math.PI * f.radius * f.radius * (def.fade?.(t) ?? 1));
    return { ...f, at, col, power, far, atEye: lum(power) / (far * far) };
  }

  /** Writes the blast's sources into the gas for the step at age t. */
  function sources(t) {
    const g = gas.u, f = fireballAt(t, def.kt), s = def.sources, on = t < 8 * peakTime(def.kt) * (s.hold ?? 1);
    g.uBall.value.set(def.height, f.radius, s.smoke ?? 1.6, s.heat ?? 1.2);
    g.uBallOn.value = on ? 1 : 0;
    g.uSwell.value = on ? Math.min(s.swell ?? 8, (3 * f.grow) / Math.max(f.radius, 1)) : 0;
    const R = shock.radius(t), reach = s.dustReach ?? 1500, k = 1 / (1 + (R / reach) ** 2);
    g.uShock.value.set(R, 30 + R * 0.05, (s.kick ?? 3) * k, (s.push ?? 60) * k);
    const feed = 1 - ease(s.feed?.[0] ?? 20, s.feed?.[1] ?? 90, t);
    g.uScour.value.set(s.scour ?? 700, gas.cell * (s.layer ?? 2.5), (s.byWind ?? 0.6) * feed, (s.steady ?? 0.05) * feed);
    def.drive?.(api, t);
  }

  function step(dt) {
    age += dt; time += dt;
    if (gas && age > 0) { sources(age); gas.step(dt, def.life ?? 9); }
  }
  /** Banks dt seconds and takes fixed steps, a few at once at most. */
  function tick(dt) {
    const fixed = def.step ?? 1 / 30;
    acc = Math.min(acc + dt, fixed * 5);
    while (acc >= fixed) { step(fixed); acc -= fixed; }
  }

  /** The iris: the fireball's light over the frame against the scene's own light. */
  function iris(f, dt) {
    const frame = 4 * U.uTan.value * U.uTan.value * (full.x / Math.max(full.y, 1));
    const want = expo0 / (1 + ((def.iris?.k ?? 0.5) * f.atEye) / frame / ambient) ** (def.iris?.p ?? 0.85);
    // It closes fast and opens slowly. Reduced motion closes it at once: no white frame.
    const rate = want < expo ? (calm < 1 ? 1e9 : 1 / (def.iris?.close ?? 0.07)) : 1 / (def.iris?.open ?? 1.4);
    expo *= Math.exp(Math.log(want / expo) * (1 - Math.exp(-dt * rate)));
  }

  /** Draws one frame. frameDt paces the camera's iris. */
  function draw(now = performance.now(), frameDt = 1 / 30) {
    const c = def.camera, t = Math.max(age, 0);
    const y = ((c.yaw + (c.yawOf?.(age) ?? 0) + view.yaw) * Math.PI) / 180, p = ((c.pitch + view.pitch) * Math.PI) / 180;
    const at = c.aim(t);
    aim.set(at[0], at[1], at[2]);
    eye.set(aim.x + Math.sin(y) * Math.cos(p) * c.dist, Math.max(c.floor ?? 2, c.height + Math.sin(p) * c.dist), aim.z + Math.cos(y) * Math.cos(p) * c.dist);
    U.uBasis.value.setFromMatrix4(basis.lookAt(eye, aim, up));
    U.uTan.value = Math.tan((c.fov(t) * Math.PI) / 360) / view.zoom;
    U.uAge.value = age; U.uTime.value = time;
    const f = fire(age);
    U.uFireAt.value.set(...f.at); U.uFireR.value = Math.max(f.radius, 1); U.uTemp.value = f.temp;
    U.uFireE.value.set(...f.power); U.uGlow.value = SUN_RADIANCE * (def.glow ?? 1) * (def.fade?.(age) ?? 1);
    U.uFar.value = f.far;
    iris(f, frameDt);
    const out = def.out?.(age) ?? 1;
    U.uExpo.value = expo * out;
    const glare = Math.min(f.atEye * expo, 40) * calm * out;
    U.uGlare.value.set(glare * (def.glare?.[0] ?? 0.5), glare * (def.glare?.[1] ?? 0.012));
    if (gas) {
      U.uDye.value = gas.dye; U.uOffA.value = gas.offA; U.uOffB.value = gas.offB;
      U.uPhase.value.set(...gas.phase);
      const R = shock.radius(t), fade = 1 / (1 + (R / (def.shell?.reach ?? 6000)) ** 2);
      U.uFront.value.set(R, age > 0 ? (def.shell?.k ?? 1) * fade * Math.min(1, age * 4) : 0, 0);
      def.look?.(api, t);
      P.draw(mMarch, cloud);
    } else def.look?.(api, t);
    if (mLayer) P.draw(mLayer, under);
    P.draw(mShow, null);
    if (film.live) { film.render(now); renderer.resetState(); }
  }

  let raf = 0, playing = true, shown = true, last = 0, rate = 1, fps = 60;
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (waiting) { raf = requestAnimationFrame(run); return; }
    if (dt > 0) { tick(dt * rate); fps += (1 / dt - fps) * 0.05; D.frame(dt); }
    if (age > def.length) reset();
    // Film holds its own frame rate; a skipped frame leaves the canvas alone.
    if (!film.on || clock.due(now)) draw(now, film.on ? 1 / film.look.fps : dt);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);

  const api = {
    U, view, THREE, renderer, passes: P,
    get gas() { return gas; }, get def() { return def; }, get age() { return age; }, get fps() { return fps; }, get rung() { return D.rung; }, get calm() { return calm; }, get extra() { return extra; },
    get shock() { return shock; }, get playing() { return playing; }, get film() { return film; },
    pick, reset, step, tick, draw, fire,
    /** Settles when the picked shot can start. */
    get ready() { return ready; },
    /** Moves the iris by dt seconds with no frame drawn, for a test that steps by hand. */
    settle(dt) { iris(fire(age), dt); },
    /** Sizes the canvas to w x h CSS pixels. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(full);
      if (def) { sizes(); film.reset(); if (!playing) draw(); }
    },
    play(on) { playing = on; kick(); },
    show(on) { shown = on; kick(); },
    speed(x) { rate = x; },
    /** Turns the camera, in degrees, and zooms. A paused shot draws again. */
    turn(dYaw, dPitch, zoom = 1) {
      view.yaw += dYaw;
      view.pitch = Math.max(-def.camera.pitch - 2, Math.min(60 - def.camera.pitch, view.pitch + dPitch));
      view.zoom = Math.max(0.5, Math.min(4, view.zoom * zoom));
      if (!playing) draw(performance.now(), 0);
    },
    dispose() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', kick);
      still.removeEventListener('change', quiet);
      gas?.dispose(); mMarch?.dispose(); mLayer?.dispose(); mShow?.dispose(); cloud.dispose(); under.dispose(); sky.dispose(); film.dispose(); P.dispose(); renderer.dispose();
    },
  };
  return api;
}
