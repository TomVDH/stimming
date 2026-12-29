// The Explosion card on WebGPU: nuclear scenes and manual sources, three 0.186.1.
// The card adds the ground or the sea, the sky and a far camera, as explosionbench.js does for WebGL2.
import { BURSTS, SHOTS, shotClock } from './burstshots.js';
import { atmosphereFor } from '../shared/atmosphere.js';
import { detail } from '../shared/detail.js';
import { quality } from '../shared/stim.js';
import { makeSmokeFire } from '../shared/system-smokefire.js';
import { makeConditions } from '../shared/conditions.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// The box is 4.5 km wide and 6.2 km tall. The knobs' unit is 70 m, whatever the grid.
const UNIT = 70, WIDE = 64 * UNIT, TALL = 88 * UNIT;
/** Cells across and up, and the march's steps. */
const GRIDS = [{ across: 80, up: 110, steps: 72 }, { across: 96, up: 132, steps: 96 }];
/** The smoke's share of the picture's size, from sharp to fast. A slow machine steps down. */
const SHARP = [0.8, 0.66, 0.52, 0.42], STEP = 1 / 30;
/** The kinds that this file draws, with the age at which each goes off again, and its scar: radius and darkness. */
export const NUKES = { desert: [90, 1500, 0.6], ocean: [85, 0, 0], underwater: [70, 0, 0] };
/** The sun's height in degrees by day and at dusk; the night has a plain sky of its own. */
const SUNS = [27, 3.6], NIGHT = { sky: [0.05, 0.062, 0.1], top: [0.004, 0.007, 0.02], foot: [0.016, 0.022, 0.045] };
/** The lens stands far off, as cameras did: the view is flat and the cloud is tall. */
const FAR = 15500, HALF = Math.atan(2994 / FAR);
/** How far light goes through this air before a third is left, in metres: blue goes first. */
const CLEAR = [118000, 86000, 55000];
const CLAY = [0.4, 0.31, 0.215];

/**
 * Builds the card on the frame's canvas, or gives null when the browser has no WebGPU.
 * @param {HTMLCanvasElement} canvas
 * @param {{ view(v: Record<string, number>): void, read?(r: object): void }} ctx
 */
export async function make(canvas, ctx) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, { createExplosion }, { gasNoise }, { hazeSun, makeSkyBake, smokeSun }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/explosion-tsl.js'), import('../shared/fluid3d-tsl.js'), import('../shared/atmosphere-tsl.js'),
  ]);
  const renderer = new THREE.WebGPURenderer({ canvas });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  // The last pass tone-maps and encodes the picture itself.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { Fn, If, Loop, abs, atan, clamp, cos, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, reflect, screenCoordinate, screenUV, sin, smoothstep, sqrt, step: edge, texture, textureBicubicLevel, uniform, vec2, vec3, vec4, mat3 } = TSL;
  const fine = quality() === 'high' ? 1 : 0, grid = GRIDS[fine], noise = gasNoise(TSL);
  const ex = createExplosion({ THREE, TSL, renderer, cells: [grid.across, grid.up, grid.across], cell: WIDE / grid.across, unit: UNIT, boxMin: [-WIDE / 2, 0, -WIDE / 2] });
  const clock = shotClock(ex);

  /* ---------- the view and the light ---------- */
  const V3 = () => uniform(new THREE.Vector3());
  const U = {
    cam: V3(), right: V3(), up: V3(), back: V3(), aspect: uniform(1), tan: uniform(Math.tan(HALF)), px: uniform(1 / 900),
    sun: V3(), sunDir: V3(), sky: V3(), top: V3(), foot: V3(), phys: uniform(0), sea: uniform(0), time: uniform(0), haze: uniform(1), dim: uniform(1),
    fireAt: V3(), fire: V3(), flash: V3(), scar: uniform(new THREE.Vector2()),
  };
  const bake = makeSkyBake(THREE, TSL, renderer), fade = (a, b, x) => smoothstep(a, b, x).oneMinus();
  const rayAt = uv => normalize(U.right.mul(uv.x.mul(2).sub(1).mul(U.aspect).mul(U.tan)).add(U.up.mul(uv.y.mul(-2).add(1).mul(U.tan))).sub(U.back));
  const n3 = (x, y, z) => noise(vec3(x, y, z));
  const airAt = Fn(([dir]) => {
    const c = vec3(0).toVar();
    If(U.phys.greaterThan(0), () => { c.assign(bake.at(dir).mul(U.phys)); }).Else(() => {
      // Night: a plain sky with stars.
      const q = dir.mul(420).toVar(), h = fract(sin(dot(floor(q), vec3(127.1, 311.7, 74.7))).mul(43758.5453)).toVar();
      c.assign(mix(U.foot, U.top, pow(clamp(dir.y.mul(1.9), 0, 1), 0.55)).add(vec3(0.8, 0.88, 1).mul(edge(0.9965, h)).mul(fade(0.05, 0.32, length(fract(q).sub(0.5)))).mul(fract(h.mul(7919))).mul(0.35).mul(smoothstep(0.02, 0.2, dir.y))));
    });
    return c;
  });
  // High ice cloud, drawn out by the wind.
  const iceAt = dir => {
    const sky = airAt(normalize(vec3(dir.x, max(dir.y, 0.0005), dir.z))).toVar();
    If(dir.y.greaterThan(0.02), () => {
      const w = dir.xz.div(dir.y.add(0.06)).toVar();
      const c = n3(w.x.mul(1.1).add(w.y.mul(0.5)), w.y.mul(0.35), 2).mul(0.55).add(n3(w.x.mul(4.3).add(w.y), w.y.mul(1.1), 5).mul(0.3)).add(n3(w.x.mul(13), w.y.mul(3), 8).mul(0.15));
      sky.addAssign(U.sky.mul(0.75).add(U.sun.mul(0.16)).mul(smoothstep(0.5, 0.86, c)).mul(smoothstep(0.02, 0.14, dir.y)).mul(0.55));
    });
    return sky;
  };
  const fbm = Fn(([p]) => n3(p.x, p.y, 0).mul(0.5).add(n3(p.x.mul(2.07), p.y.mul(2.07), 3).mul(0.26)).add(n3(p.x.mul(4.3), p.y.mul(4.3), 7).mul(0.14)).add(n3(p.x.mul(8.9), p.y.mul(8.9), 11).mul(0.1)));
  const ridgeAt = (x, f) => pow(abs(n3(x.mul(0.55), f, 0).mul(2).sub(1)).oneMinus(), 1.5).mul(0.0125).mul(n3(x.mul(0.21), f, 4).add(0.45)).add(0.004).add(n3(x.mul(2.7), f, 8).mul(0.0022)).add(n3(x.mul(9), f, 9).mul(0.0009));
  // Bare hills beyond the plain, three ranges deep; each is paler with distance.
  const hills = (dir, sky, air) => {
    If(U.sea.lessThan(0.5).and(dir.y.lessThan(0.06)).and(dir.y.greaterThan(-0.03)), () => {
      const az = atan(dir.x, dir.z.negate()).toVar();
      for (const i of [2, 1, 0]) {
        const x = az.mul(26 + i * 7).add(i * 31.7).toVar(), top = ridgeAt(x, float(i)).mul(1 + i * 0.22).toVar(), inside = fade(top.sub(U.px), top.add(U.px), dir.y).toVar();
        If(inside.greaterThan(0), () => {
          // Gullies run down the slopes and catch the low sun on one side.
          const g = n3(x.mul(5).add(dir.y.mul(260)), dir.y.mul(420), float(i)).sub(n3(x.mul(5).add(0.35).add(dir.y.mul(260)), dir.y.mul(420), float(i)));
          const rock = vec3(0.23, 0.17, 0.13).mul(U.sky.mul(1.1).add(U.sun.mul(clamp(g.mul(1.5).add(0.32), 0.02, 1)).mul(1.6)));
          sky.assign(mix(sky, mix(air, rock, vec3(...CLEAR.map(k => Math.exp(-(26 + i * 17) * 1000 / k)))), inside));
        });
      }
    });
  };
  // The fire's and the flash's light in the air, most of all round the fire and low down.
  const lightInAir = dir => {
    const near = max(dot(dir, normalize(U.fireAt.sub(U.cam))), 0).toVar();
    return U.fire.mul(0.012).mul(pow(near, 400)).add(U.flash.mul(exp(max(dir.y, 0).mul(-5)).mul(0.16).add(0.05).add(pow(near, 45).mul(0.5)).add(pow(near, 700).mul(1.2))));
  };
  // The sea's slope: long swell and small waves, each smoothed where a pixel covers it.
  const slope = Fn(([p0, t]) => {
    const s = vec2(0).toVar(), p = p0.add(vec2(n3(p0.x.mul(0.0021), p0.y.mul(0.0021), 1), n3(p0.x.mul(0.0021), p0.y.mul(0.0021), 9)).sub(0.5).mul(160)).toVar(), px = t.mul(U.px).toVar();
    let k = 6.2832 / 310;
    for (let i = 0; i < 9; i++) {
      // The waves run with the wind, spread to both sides.
      const a = 0.6 + Math.sin(i * 2.4) * 1.15, d = vec2(Math.cos(a), Math.sin(a)), keep = exp(px.mul(px).mul(-k * k * 1.4));
      s.addAssign(d.mul(cos(dot(d, p).mul(k).add(U.time.mul(Math.sqrt(9.81 * k))).add(i * 1.7).add(sin(dot(p, vec2(Math.sin(a), Math.cos(a))).mul(k * 0.31)).mul(1.3)))).mul(0.05).mul(keep));
      k *= 1.71;
    }
    return s;
  });

  /* ---------- passes ---------- */
  const rt = o => new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const smoke = rt(), mirror = rt(), glow = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const quad = node => { const m = new THREE.NodeMaterial(); m.depthTest = m.depthWrite = false; m.fog = false; m.fragmentNode = Fn(node)(); return new THREE.QuadMesh(m); };
  const flatEnd = dir => dir.y.lessThan(-1e-4).select(U.cam.y.div(min(dir.y, -1e-4)).negate(), float(1e6));
  const qSmoke = quad(() => { const dir = rayAt(screenUV).toVar(); return ex.march(U.cam, dir, flatEnd(dir)); });
  // The cloud from under the sea, for its reflection.
  const qMirror = quad(() => {
    const dir = rayAt(screenUV).toVar(), o = vec4(0).toVar();
    If(dir.y.lessThan(-1e-4), () => { o.assign(ex.march(U.cam.add(dir.mul(U.cam.y.div(dir.y).negate())), vec3(dir.x, dir.y.negate(), dir.z), float(1e6))); });
    return o;
  });
  const tSmoke = texture(smoke.texture), tMirror = texture(mirror.texture), tGlow = texture(glow.texture);
  // The light over white, small, for the glow round the fire. Its mips are the blur.
  const qGlow = quad(() => { const c = tSmoke.sample(screenUV).rgb.toVar(), l = max(c.r, max(c.g, c.b)); return vec4(min(c, vec3(9)).mul(smoothstep(0.9, 2.4, l)), 1); });
  // TSL's mat3() takes rows; GLSL's takes columns.
  const acesIn = mat3(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777), acesOut = mat3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
  const qShow = quad(() => {
    const eyeDir = rayAt(screenUV).toVar(), cam = vec3(U.cam).toVar(), shell = ex.wave.shell(cam, eyeDir), grazes = shell.edge.toVar();
    const clay = vec3(...CLAY), high = max(U.sunDir.y, 0).toVar();
    // The ground hides the part of the shell that lies beyond it.
    grazes.mulAssign(edge(dot(ex.wave.u.at.sub(cam), eyeDir), flatEnd(eyeDir)));
    // The shell bends the view behind it.
    const dir = normalize(eyeDir.sub(shell.bend.mul(0.012))).toVar();
    const air = airAt(normalize(vec3(eyeDir.x, 0.004, eyeDir.z))).add(U.flash.mul(0.21)).toVar(), bg = iceAt(dir).toVar(), tEnd = flatEnd(eyeDir).toVar();
    hills(dir, bg, air);
    bg.addAssign(lightInAir(dir));
    If(dir.y.lessThan(-1e-4), () => {
      const t = U.cam.y.div(dir.y).negate().toVar(), p = cam.add(dir.mul(t)).toVar(), L = U.fireAt.sub(p).toVar(), d2 = dot(L, L).toVar(), up = L.y.div(sqrt(d2)).toVar();
      const lit = ex.shade(p, 0.2).toVar(), fire = U.fire.mul(2e6).div(d2.add(1e6)).add(U.flash.mul(2.4e7).div(d2.add(4e6))).toVar(), c = vec3(0).toVar();
      If(U.sea.greaterThan(0.5), () => {
        const g = slope(p.xz, t).toVar(), n = normalize(vec3(g.x.negate(), 1, g.y.negate())).toVar(), r = reflect(dir, n).toVar();
        r.y.assign(abs(r.y));
        const fres = pow(clamp(dot(dir.negate(), n), 0, 1).oneMinus(), 5).mul(0.98).add(0.02);
        // The waves smear the cloud's reflection up and down.
        const m = vec4(0).toVar();
        for (let i = 0; i < 5; i++) m.addAssign(tMirror.sample(screenUV.add(vec2(g.x.mul(0.12), g.y.mul(-0.25).add((i - 1) * 0.012)))).level(0).mul(0.2));
        const sky = airAt(normalize(vec3(r.x, max(r.y, 0.0005), r.z))).add(lightInAir(r)).mul(m.a.oneMinus()).add(m.rgb).toVar();
        // The sun's and the fire's glitter, wide where waves are smaller than a pixel.
        sky.addAssign(U.sun.mul(lit).mul(5).mul(pow(max(dot(n, normalize(U.sunDir.sub(dir))), 0), 260)));
        sky.addAssign(U.fire.mul(0.25).add(U.flash.mul(0.8)).mul(pow(max(dot(n, normalize(normalize(L).sub(dir))), 0), 90)).mul(4e6).div(d2.add(3e6)));
        const deep = vec3(0.012, 0.045, 0.06).mul(U.sky.mul(1.6).add(U.sun.mul(high).mul(1.4).mul(lit)).add(fire.mul(up.mul(0.35).add(0.15))));
        c.assign(mix(deep, sky, fres));
      }).Else(() => {
        // A dry lake bed: washes of pale clay, gravel and low scrub. Detail melts where a pixel covers it.
        const q = p.xz.toVar(), px = t.mul(U.px).div(max(dir.y.negate(), 0.02)).toVar(), wash = fbm(q.mul(0.00042).add(5)).toVar(), mid = fbm(q.mul(0.0031)).toVar(), e = max(px.mul(0.6), 8).toVar();
        const h0 = fbm(q.mul(0.012)).toVar(), hx = fbm(q.add(vec2(e, 0)).mul(0.012)).sub(h0), hz = fbm(q.add(vec2(0, e)).mul(0.012)).sub(h0), n = normalize(vec3(hx.mul(-9).div(e), 1, hz.mul(-9).div(e)));
        const bush = smoothstep(0.6, 0.72, n3(q.x.mul(0.06), q.y.mul(0.06), 1)).mul(smoothstep(0.35, 0.6, mid)).mul(fade(0.45, 0.6, wash)).mul(mix(float(0.35), float(0.8), exp(px.mul(-0.02))));
        const out = length(q).toVar(), way = q.div(max(out, 1e-3)).mul(7), sr = out.mul(n3(way.x, way.y, out.mul(0.0006)).mul(0.5).add(0.75));
        // Burnt and blown clean round the blast.
        const burnt = U.scar.y.mul(fade(U.scar.x.mul(0.25), U.scar.x.add(1), sr)).toVar();
        const soil = mix(vec3(...CLAY), vec3(0.56, 0.47, 0.35), smoothstep(0.42, 0.62, wash)).mul(mid.mul(0.55).add(0.72));
        const col = mix(soil.mul(burnt.mul(0.72).oneMinus()), vec3(0.085, 0.08, 0.05), bush.mul(burnt.oneMinus()));
        c.assign(col.mul(U.sky.mul(1.15).add(U.sun.mul(max(dot(n, U.sunDir), 0)).mul(2).mul(lit)).add(fire.mul(up.mul(0.7).add(0.3)))));
      });
      bg.assign(mix(air, c, exp(vec3(...CLEAR.map(k => -1 / k)).mul(t).mul(U.haze))));
    });
    // The shell catches a little light.
    bg.assign(bg.mul(grazes.mul(0.09).add(1)).add(air.mul(0.045).add(U.flash.mul(0.08)).mul(grazes)));
    const dustLit = mix(clay.mul(U.sky.mul(1.2).add(U.sun.mul(high.add(0.3)))), vec3(0.8).mul(U.sky.mul(1.2).add(U.sun.mul(high.add(0.35)))), U.sea).mul(1.1).add(clay.mul(U.fire.mul(0.4).add(U.flash.mul(1.5)))).toVar();
    const ring = ex.wave.dust(cam, eyeDir, tEnd, dustLit);
    bg.assign(ring.back.rgb.add(bg.mul(ring.back.a.oneMinus())));
    // A small tent filter softens the march's grain.
    const e = vec2(1).div(vec2(tSmoke.size(0))).toVar(), at = (x, y) => tSmoke.sample(screenUV.add(vec2(e.x.mul(x), e.y.mul(y)))).level(0);
    const s = at(0, 0).mul(0.4).add(at(1, 0).add(at(-1, 0)).add(at(0, 1)).add(at(0, -1)).mul(0.15)).toVar();
    // The cloud stands in the same air.
    const there = exp(vec3(...CLEAR.map(k => -1 / (k * 1.3))).mul(length(cam.sub(vec3(0, 2000, 0)))).mul(U.haze)).toVar();
    const c = s.rgb.mul(there).add(air.mul(s.a).mul(there.oneMinus())).add(bg.mul(s.a.oneMinus())).toVar();
    c.assign(ring.front.rgb.add(c.mul(ring.front.a.oneMinus())));
    [0.04, 0.05, 0.055, 0.06].forEach((k, i) => c.addAssign(textureBicubicLevel(tGlow.sample(screenUV), float(i + 1)).rgb.mul(k)));
    c.addAssign(textureBicubicLevel(tGlow.sample(screenUV), float(5)).rgb.mul(vec3(0.07, 0.055, 0.045)));
    // The eye closes down for the flash.
    c.mulAssign(pow(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4).div(0.35), 0.16));
    // output.js's fitted ACES curve, then sRGB with half a step of noise.
    const x = acesIn.mul(c.mul(U.dim).mul(0.72 / 0.6)).toVar();
    const y = clamp(acesOut.mul(x.mul(x.add(0.0245786)).sub(0.000090537).div(x.mul(x.mul(0.983729).add(0.432951)).add(0.238081))), 0, 1).toVar();
    const grain = fract(sin(dot(screenCoordinate, vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5).div(255);
    return vec4(mix(y.mul(12.92), pow(y, vec3(1 / 2.4)).mul(1.055).sub(0.055), edge(0.0031308, y)).add(grain), 1);
  });
  // One part of the gas alone: what the ray crosses, in false colour.
  const part = uniform(1), low = vec3(-WIDE / 2, 0, -WIDE / 2), span = vec3(WIDE, TALL, WIDE);
  const qPart = quad(() => {
    const dir = rayAt(screenUV).toVar(), inv = vec3(1).div(dir).toVar(), a = low.sub(U.cam).mul(inv), b = low.add(span).sub(U.cam).mul(inv), lo = min(a, b).toVar(), hi = max(a, b).toVar();
    const t0 = max(max(lo.x, lo.y), max(lo.z, 0)).toVar(), t1 = min(hi.x, min(hi.y, hi.z)).toVar(), sum = vec4(0).toVar(), hot = float(0).toVar();
    If(t1.greaterThan(t0), () => {
      const ds = t1.sub(t0).div(96).toVar(), t = t0.add(ds.mul(0.5)).toVar();
      Loop(96, () => { const s = ex.gas.dye.sample(U.cam.add(dir.mul(t)).sub(low).div(span)).level(0).toVar(); sum.addAssign(s.mul(ds).div(900)); hot.assign(max(hot, s.g)); t.addAssign(ds); });
    });
    const thick = x => exp(x.negate()).oneMinus(), one = vec3(thick(sum.r)), two = clamp(vec3(hot.mul(0.45), hot.mul(0.3).sub(0.5), hot.mul(0.25).sub(1.2)), 0, 1), three = vec3(1, 0.45, 0.1).mul(thick(sum.a)).add(vec3(0.2, 0.55, 1).mul(thick(sum.b)));
    return vec4(mix(vec3(0.03, 0.032, 0.04), vec3(1), mix(mix(one, two, edge(1.5, part)), three, edge(2.5, part))), 1);
  });

  /* ---------- the card ---------- */
  let v = { kind: 'desert', power: 0.7, yaw: 25, pitch: 1, zoom: 1, light: 0, rate: 1, wind: 0.1, show: 0, go: 0, goes: 0, version: 2 }, calm = 1, lit = -1;
  const cam = new THREE.PerspectiveCamera(), eye = cam.position;
  // The scene's own drivers: its three suns, and a steady wind from the Wind knob.
  const BLOW = Math.hypot(30, 6), HOURS = [13, 19, 0];
  const place = { dir: [0, 1, 0], sun: [0, 0, 0], sky: [0, 0, 0] };
  // The hour is a label: SUNS holds where the sun stands.
  const sunNow = { hour: 13, sun: place.dir, moon: [0, -1, 0], key: place.dir, light: [1, 1, 1], level: 1, ambient: place.sky, day: 1, night: 0, stars: 0, lamps: 0 };
  const wx = makeConditions({ storm: v.wind, direction: { x: -30 / BLOW, z: -6 / BLOW }, mean: k => BLOW * k, gust: () => 1 });
  // Smoke, gas and fire hands the light and the wind to the explosion.
  const air = makeSmokeFire({ day: sunNow, weather: wx, light: () => place });
  /** Bakes the sky for the picked time of day, and takes the sun's and the sky's light from the same air. */
  const light = () => {
    lit = v.light;
    const el = (SUNS[Math.round(v.light)] ?? -90) * Math.PI / 180, day = el > 0;
    // By day the sun stands over the left shoulder; at dusk it is ahead on the left, so the cloud has a lit rim.
    const [x, z] = el < 0.2 ? [-0.93, -0.37] : [-0.84, 0.54];
    U.sunDir.value.set(Math.cos(el) * x, Math.sin(el), Math.cos(el) * z);
    U.phys.value = 0;
    if (day) {
      const dir = U.sunDir.value.toArray(), air = { haze: 1 / 90, hazeKm: 1.1, smoke: el < 0.2 ? 0.14 : 0.03 }, a = atmosphereFor(dir, [0, -1, 0], { multi: true, eyeKm: 0.3 });
      bake.render({ dir, eyeKm: 0.3, ...air });
      const dim = hazeSun(dir[1], air.haze, air.hazeKm), red = smokeSun(dir[1], air.smoke);
      U.phys.value = a.exposure;
      U.sun.value.set(...a.sunLight.map((c, i) => c * a.exposure * 0.19 * dim * red[i]));
      U.sky.value.set(...a.ambient.map(c => c * a.exposure * 1.05));
    } else { U.sun.value.set(0, 0, 0); U.sky.value.set(...NIGHT.sky); U.top.value.set(...NIGHT.top); U.foot.value.set(...NIGHT.foot); }
    // The smoke takes a little less sky by day and a little more sun than the ground does.
    place.dir = sunNow.key = sunNow.sun = U.sunDir.value.toArray();
    place.sun = U.sun.value.toArray().map(c => c * 1.12);
    place.sky = sunNow.ambient = U.sky.value.toArray().map(c => c * (day ? 0.72 : 1));
    Object.assign(sunNow, { hour: HOURS[Math.round(v.light)] ?? 0, day: +day, night: +!day });
  };
  const look = () => {
    const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180, d = FAR / v.zoom, kind = SHOTS[v.kind];
    eye.set(Math.sin(y) * Math.cos(p) * d, Math.max(60, 180 + Math.sin(p) * d), Math.cos(y) * Math.cos(p) * d);
    cam.lookAt(0, TALL * 0.365 / (BURSTS[v.kind] ? Math.max(1, v.zoom) : 1), 0); cam.updateMatrixWorld();
    cam.matrixWorld.extractBasis(U.right.value, U.up.value, U.back.value);
    U.cam.value.copy(eye);
    U.sea.value = kind.ground === 'sea' ? 1 : 0;
    U.haze.value = Math.min(kind.scale, 2.6);
    if (v.light !== lit) light();
    // Pale clay throws more light back up than the sea does.
    ex.bounce.copy(U.sun.value).multiplyScalar(Math.max(U.sunDir.value.y, 0) * (U.sea.value ? 0.1 : 0.5)).addScaledVector(U.sky.value, U.sea.value ? 0.12 : 0.3);
    wx.set({ storm: v.wind });
    air.to(U.time.value);
  };
  const pass = (q, to) => { renderer.setRenderTarget(to); q.render(renderer); };
  const steps = ex.billows.u.steps;
  const draw = () => {
    if (v.show > 0) { part.value = v.show; pass(qPart, null); return; }
    const { at, heat, flash } = ex.light, [, scar, dark] = NUKES[v.kind] ?? [32, 0, 0];
    U.fireAt.value.set(at[0], Math.max(at[1], 60), at[2]);
    U.fire.value.set(1, 0.42, 0.14).multiplyScalar(heat * 1.5);
    U.flash.value.set(1, 0.84, 0.62).multiplyScalar(flash * 5 * calm);
    U.scar.value.set(scar * (0.8 + 0.3 * v.power), dark * Math.min(1, Math.max(0, clock.age) / 0.6));
    U.dim.value = 1 / (1 + 1.6 * flash * calm);
    ex.sync();
    steps.value = grid.steps; pass(qSmoke, smoke);
    if (U.sea.value) { steps.value = 40; pass(qMirror, mirror); }
    pass(qGlow, glow);
    pass(qShow, null);
  };
  const fire = () => { clock.fire(v); look(); };
  const step = dt => { if (clock.age < 0 || clock.age > (NUKES[v.kind]?.[0] ?? 32)) fire(); U.time.value += dt; clock.tick(dt); };

  await ex.compile();
  air.join({ explosion: ex });
  look();
  const full = new THREE.Vector2(1, 1);
  const sizes = () => { const k = SHARP[D.rung]; smoke.setSize(Math.ceil(full.x * k), Math.ceil(full.y * k)); };
  const D = detail({ steps: 3, settle: 2, onChange: () => sizes() });
  let raf = 0, playing = false, shown = false, last = 0, target = 0, told = 0, frames = 0;
  /** Tells the panel the shot's age, the shock front and the frame rate, twice a second. */
  const tell = now => {
    frames++;
    if ((playing || target > 0) && now - told < 500) return;
    const f = ex.shock;
    ctx.read?.({ age: clock.age, front: f.uExFrontK.value.x > 0.002 ? f.uExFront.value.w * SHOTS[v.kind].scale : 0, fps: Math.min(999, Math.round(frames * 1000 / (now - told))) });
    told = now; frames = 0;
  };
  const run = now => {
    raf = 0;
    if (!(playing || target > 0) || !shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // A jump runs the gas fast, in coarse steps, until the picked moment.
    if (target > 0) {
      for (let i = 0; i < 6 && clock.age < target; i++) clock.step(Math.min(1 / 15, Math.max(0.01, target - clock.age)));
      if (clock.age >= target) target = 0;
    } else { if (dt > 0) step(dt * v.rate); D.frame(dt); }
    draw(); tell(now);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && (playing || target > 0) && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.4 + 540) % 360) - 180, pitch = Math.max(0, Math.min(60, v.pitch + e.movementY * 0.25));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    look();
    if (shown && !playing) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  // Reduced motion dims the flash.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = () => { calm = still.matches ? 0.2 : 1; };
  still.addEventListener('change', ease); ease();
  // ?dev hands the gas to a test script.
  if (new URLSearchParams(location.search).has('dev')) globalThis.__nuke = { ex, step, draw, renderer, U };
  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The smoke draws smaller (SHARP). */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(full);
      U.aspect.value = full.x / full.y; U.px.value = U.tan.value * 2 / full.y;
      mirror.setSize(Math.ceil(full.x / 4), Math.ceil(full.y / 4)); glow.setSize(Math.ceil(full.x / 4), Math.ceil(full.y / 4));
      sizes();
      if (shown) draw();
    },
    set(next) {
      const was = v;
      v = { ...v, ...next };
      clock.set(v);
      look();
      if (v.goes !== was.goes) { fire(); target = v.go; kick(); }
      else if (v.kind !== was.kind || v.power !== was.power || v.version !== was.version) { target = 0; fire(); }
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) { if (clock.age < 0) fire(); clock.step(STEP); } draw(); },
    /** One step on, while paused. */
    step() { step(STEP); draw(); told = 0; tell(performance.now()); },
    /** Sets the shot off again. */
    again() { target = 0; fire(); draw(); },
    clear() { this.again(); },
    dispose() {
      document.removeEventListener('visibilitychange', kick);
      still.removeEventListener('change', ease);
      ex.dispose(); for (const t of [smoke, mirror, glow]) t.dispose(); for (const q of [qSmoke, qMirror, qGlow, qShow, qPart]) q.material.dispose(); renderer.dispose();
    },
  };
}
