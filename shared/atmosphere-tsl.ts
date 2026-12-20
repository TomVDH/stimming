// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: the physical sky, air.js and atmosphere.js for WebGPURenderer (stimming-fmf5).
// The names drop the ar and at prefixes: atOne is one. The maths follows the GLSL line for line.
// GLSL's out values come back as fields: one() gives { L, T }.
// Call each part inside Fn() or a node material. Units are kilometres, y up.
// The CPU half stays in atmosphere.js: atmosphereFor() gives the lights and the exposure.
//   const A = makeAtmosphereTSL(TSL);
//   const { L, T } = A.one(dir, eyeKm, sun, sunE);
//   c = L.add(A.second(dir, eyeKm, sun, sunE)).add(A.disc(dir, sun, 0.00465).mul(sunE).mul(T));
// A sky changes slowly: makeSkyBake() draws it to a small target when the hour moves.
//   const sky = makeSkyBake(THREE, TSL, renderer);
//   sky.render({ dir, sunE, eyeKm, haze, hazeKm });   c = sky.at(viewDir);
// haze adds a low layer of town air to the clean air: extinction per km at the ground.
// smoke adds fine grains higher up: its optical depth, 0.05 on a clear day to 0.5 under fire smoke. It reddens a low sun.
// hazeSun() and smokeSun() dim the CPU's sun through that layer. The bake's many-bounce light comes from multiTable().

import { FIT } from './air.js';
import { MULTI_W, MULTI_H, SMOKE, SUN_W, SUN_H, multiTable, sunTable } from './airmulti.js';

const R = 6371, RA = 6471, PI = Math.PI;
/** Extinction per km of the clean air at the ground: air by channel, and dust. */
export const AIR_KM = { gas: FIT.gas, dust: 4.44e-3 };
const BR = FIT.gas, BMS = 3.996e-3, BME = 4.44e-3, BO = FIT.ozone, G = 0.76;
// Kasten and Young's air mass holds to the horizon, where 1 / sin does not.
const airMass = sunY => {
  const deg = Math.asin(Math.min(1, Math.max(-1, sunY))) * 180 / Math.PI;
  return deg < -2 ? Infinity : 1 / (Math.max(sunY, 0) + 0.50572 * Math.pow(Math.max(deg, 0) + 6.07995, -1.6364));
};

/**
 * The share of sunlight that passes a low haze layer, for lights on the CPU.
 * sunY is the sine of its height; haze is per km at the ground; hazeKm is the layer's height.
 */
export const hazeSun = (sunY, haze, hazeKm) => Math.exp(-haze * hazeKm * airMass(sunY));
/** The share of sunlight that passes the smoke, by channel. */
export const smokeSun = (sunY, smoke) => SMOKE.ext.map(k => (smoke ? Math.exp(-smoke * k * airMass(sunY)) : 1));

/**
 * The sky's parts as TSL. T is the three/tsl namespace.
 * multi(p, light) gives the many-bounce light at p; second() needs it.
 * haze and hazeKm are nodes for a low haze layer; fine integrates it with more, shorter steps.
 */
export function makeAtmosphereTSL(T, { haze = null, hazeKm = null, smoke = null, fine = false, multi = null } = {}) {
  const { float, vec2, vec3, vec4, dot, cross, length, normalize, max, min, abs, exp, pow, sqrt, sin, acos, clamp, select, smoothstep, Loop } = T;
  const br = vec3(...BR), bo = vec3(...BO), se = vec3(...SMOKE.ext), sb = vec3(...SMOKE.back);

  // Near and far hits; x > y when the ray misses.
  const sphere = (o, d, r) => {
    const b = dot(o, d), c = dot(o, o).sub(r * r), h = b.mul(b).sub(c), s = sqrt(max(h, 0));
    return select(h.lessThan(0), vec2(-1, -2), vec2(b.negate().sub(s), s.sub(b)));
  };
  // Rayleigh, Mie, ozone and smoke density at height h.
  const dust = h => (haze ? exp(h.div(-1.2)).add(haze.div(BME).mul(exp(h.negate().div(hazeKm)))) : exp(h.div(-1.2)));
  const fume = h => (smoke ? smoke.div(SMOKE.km).mul(exp(h.div(-SMOKE.km))) : float(0));
  const density = h => vec4(exp(h.div(-8)), dust(h), max(0, float(1).sub(abs(h.sub(25)).div(15))), fume(h));
  const extinction = od => br.mul(od.x).add(od.y.mul(BME)).add(bo.mul(od.z)).add(se.mul(od.w));
  // What a step lets through to the eye. A dense step needs its mean, not its middle.
  const past = (od, dn, ds) => {
    if (!fine) return exp(extinction(od).add(extinction(dn).mul(ds).mul(0.5)).negate());
    const t = max(extinction(dn).mul(ds), 1e-5);
    return exp(extinction(od).negate()).mul(vec3(1).sub(exp(t.negate())).div(t));
  };
  // Sunlight that reaches p; the Earth's shadow has a soft 4 km edge.
  const sunT = (p, sun) => {
    const r = length(p), b = dot(p, sun);
    const rmin = select(b.lessThan(0), sqrt(max(0, r.mul(r).sub(b.mul(b)))), r);
    const vis = smoothstep(-2, 2, rmin.sub(R));
    const out = max(sphere(p, sun, RA).y, 0).toVar(), od = vec4(0).toVar(), N = fine ? 12 : 6;
    Loop({ start: 0, end: N, type: 'int', condition: '<', name: 'j' }, ({ j }) => {
      // Town haze lies low: its steps crowd toward p.
      const s0 = float(j).div(N), s1 = float(j).add(1).div(N), a = fine ? s0.mul(s0) : s0, b = fine ? s1.mul(s1) : s1;
      od.addAssign(density(max(length(p.add(sun.mul(a.add(b).mul(0.5).mul(out)))).sub(R), 0)).mul(b.sub(a)).mul(out));
    });
    return exp(extinction(od).negate()).mul(vis);
  };
  // Dust's phase, by Cornette and Shanks. Town haze adds a narrow forward peak: the glow round the sun.
  const lobe = (mu, g) => mu.mul(mu).add(1).mul(3 / (8 * PI) * (1 - g * g) / (2 + g * g)).div(pow(float(1 + g * g).sub(mu.mul(2 * g)), 1.5));
  const phaseM = mu => (haze ? lobe(mu, G).mul(0.8).add(lobe(mu, 0.94).mul(0.2)) : lobe(mu, G));
  // Light scattered toward the eye (L) and what passes (T) along o + d t.
  const scatter = (o, d, tMax, sun, sunE) => {
    const ta = sphere(o, d, RA).toVar();
    const t0 = max(ta.x, 0).toVar(), span = max(min(ta.y, tMax).sub(t0), 0).toVar();
    const mu = dot(d, sun);
    const pR = mu.mul(mu).add(1).mul(3 / (16 * PI));
    const pM = phaseM(mu);
    const phR = br.mul(pR).toVar(), phM = pM.mul(BMS).toVar(), phS = sb.mul(lobe(mu, SMOKE.g)).toVar();
    // Inside the air, samples crowd near the eye, where the air changes fastest.
    const inside = length(o).lessThan(RA);
    const L = vec3(0).toVar(), od = vec4(0).toVar();
    const N = fine ? 44 : 18, crowd = s => (fine ? s.mul(s).mul(s) : s.mul(s));
    Loop({ start: 0, end: N, type: 'int', condition: '<', name: 'i' }, ({ i }) => {
      const s0 = float(i).div(N), s1 = float(i).add(1).div(N);
      const a = select(inside, crowd(s0), s0), b = select(inside, crowd(s1), s1);
      const ds = b.sub(a).mul(span).toVar();
      const p = o.add(d.mul(t0.add(a.add(b).mul(0.5).mul(span)))).toVar();
      const dn = density(max(length(p).sub(R), 0)).toVar();
      const tv = past(od, dn, ds);
      L.addAssign(tv.mul(sunT(p, sun)).mul(phR.mul(dn.x).add(phM.mul(dn.y)).add(phS.mul(dn.w))).mul(ds));
      od.addAssign(dn.mul(ds));
    });
    return { L: L.mul(sunE), T: exp(extinction(od).negate()) };
  };

  const eyeAt = eyeKm => vec3(0, max(eyeKm, 0.001).add(R), 0);
  // One light, scattered once, along dir for an eye eyeKm above the ground.
  const one = (dir, eyeKm, light, lightE) => {
    const o = eyeAt(eyeKm).toVar(), g = sphere(o, dir, R).x.toVar();
    // A ray under the horizon stops at the ground.
    const { L, T: t } = scatter(o, dir, select(g.greaterThan(0), g, 1e9), light, lightE);
    return { L, T: select(g.greaterThan(0), vec3(0), t) };
  };
  // The same light after two bounces or more.
  const second = (dir, eyeKm, light, lightE) => {
    const o = eyeAt(eyeKm).toVar(), g = sphere(o, dir, R).x.toVar();
    const t1 = max(select(g.greaterThan(0), g, sphere(o, dir, RA).y), 0).toVar();
    const od = vec4(0).toVar(), L = vec3(0).toVar();
    const N = fine ? 32 : 12, crowd = s => (fine ? s.mul(s).mul(s) : s.mul(s));
    Loop({ start: 0, end: N, type: 'int', condition: '<', name: 'i' }, ({ i }) => {
      const s0 = float(i).div(N), s1 = float(i).add(1).div(N), a = crowd(s0), b = crowd(s1);
      const ds = b.sub(a).mul(t1).toVar();
      const p = o.add(dir.mul(a.add(b).mul(0.5).mul(t1))).toVar(), r = length(p);
      const dn = density(max(r.sub(R), 0)).toVar();
      const tv = past(od, dn, ds);
      const back = br.mul(dn.x).add(dn.y.mul(BMS)).add(sb.mul(dn.w));
      L.addAssign(tv.mul(multi(p, light)).mul(back).mul(ds));
      od.addAssign(dn.mul(ds));
    });
    return L.mul(lightE);
  };
  // The sun's disc: 1 inside, with a darker limb. size is its radius in radians.
  const disc = (dir, sun, size) => {
    const a = acos(clamp(dot(dir, sun), -1, 1)).div(size), mu = sqrt(max(float(1).sub(a.mul(a)), 0));
    return mu.mul(0.6).add(0.4).mul(float(1).sub(smoothstep(0.97, 1, a)));
  };
  // The moon's disc, 0 to 1: a ball lit from where the sun really stands.
  const moon = (dir, at, sun, size) => {
    const right = normalize(cross(vec3(0, 1, 0), at)), up = cross(at, right);
    const px = dot(dir, right).div(sin(size)), py = dot(dir, up).div(sin(size)), r2 = px.mul(px).add(py.mul(py));
    const n = right.mul(px).add(up.mul(py)).sub(at.mul(sqrt(max(float(1).sub(r2), 0))));
    const sea = sin(px.mul(7).add(1.3)).mul(sin(py.mul(5).sub(0.7))).mul(sin(px.sub(py).mul(3.1))).mul(0.18).add(0.82);
    const lit = pow(max(dot(n, sun), 0), 0.75).mul(sea).add(0.012).mul(float(1).sub(smoothstep(0.96, 1, r2)));
    return select(dot(dir, at).lessThan(0), 0, lit);
  };
  // Light from a city, low in the sky and thin overhead. k sets how much.
  const city = (dir, glow, k) => glow.mul(k).mul(exp(max(dir.y, 0).mul(-5.5)).mul(0.88).add(0.12));

  return { sphere, density, extinction, phaseM, sunT, scatter, one, second, disc, moon, city };
}

/**
 * The sky baked to a half-float map, drawn again only when the light moves.
 * Half of its rows lie within 22 degrees of the horizon, where the colour changes fastest.
 * The two bounces draw in two passes: the Windows shader compiler chokes on both in one.
 */
export function makeSkyBake(G, T, renderer, { width = 384, height = 256 } = {}) {
  const { Fn, dot, length, vec2, vec3, vec4, uniform, uv, sin, cos, asin, atan, sqrt, abs, sign, clamp, texture } = T;
  const target = new G.RenderTarget(width, height, { type: G.HalfFloatType, depthBuffer: false, minFilter: G.LinearFilter, magFilter: G.LinearFilter, wrapS: G.RepeatWrapping, generateMipmaps: false });
  const u = { sun: uniform(new G.Vector3(0, 1, 0)), sunE: uniform(20), eye: uniform(0.02), haze: uniform(0), hazeKm: uniform(0.6), smoke: uniform(0) };
  // The many-bounce table; it changes with the haze only.
  const MW = MULTI_W, MH = MULTI_H, half = new Uint16Array(MW * MH * 4);
  const table = new G.DataTexture(half, MW, MH, G.RGBAFormat, G.HalfFloatType);
  table.minFilter = table.magFilter = G.LinearFilter;
  // Direct sunlight at each height; clouds take their light from it.
  const sunHalf = new Uint16Array(SUN_W * SUN_H * 4), sunMap = new G.DataTexture(sunHalf, SUN_W, SUN_H, G.RGBAFormat, G.HalfFloatType);
  sunMap.minFilter = sunMap.magFilter = G.LinearFilter;
  let tabled = '';
  const spot = (h, mu, w, rows) => {
    const x = sign(mu).mul(sqrt(abs(mu))).mul(0.5).add(0.5), y = sqrt(clamp(h.div(RA - R), 0, 1));
    return vec2(x.mul(w - 1).add(0.5).div(w), y.mul(rows - 1).add(0.5).div(rows));
  };
  const multi = (p, light) => {
    const r = length(p);
    return texture(table, spot(r.sub(R), dot(p, light).div(r), MW, MH)).level(0).rgb.exp();
  };
  const A = makeAtmosphereTSL(T, { haze: u.haze, hazeKm: u.hazeKm, smoke: u.smoke, fine: true, multi });
  // The map's own layout: u runs round the compass, v is the root of the elevation.
  const dirAt = p => {
    const a = p.x.sub(0.5).mul(2 * PI), s = p.y.mul(2).sub(1), e = s.mul(abs(s)).mul(PI / 2);
    return vec3(sin(a).mul(cos(e)), sin(e), cos(a).mul(cos(e)).negate());
  };
  const uvAt = d => {
    const e = asin(clamp(d.y, -1, 1)).div(PI / 2);
    return vec2(atan(d.x, d.z.negate()).div(2 * PI).add(0.5), sign(e).mul(sqrt(abs(e))).mul(0.5).add(0.5));
  };
  const pass = (f, add) => {
    const m = new G.NodeMaterial();
    m.depthTest = m.depthWrite = false;
    if (add) { m.blending = G.AdditiveBlending; m.transparent = true; }
    m.fragmentNode = Fn(() => vec4(f(dirAt(uv()).toVar()), 1))();
    return new G.QuadMesh(m);
  };
  const quads = [
    pass(d => A.one(d, u.eye, u.sun, u.sunE).L, false),
    pass(d => A.second(d, u.eye, u.sun, u.sunE), true),
  ];
  return {
    A, texture: target.texture,
    /** The sky's light along a unit view ray, as a node. */
    at: dir => texture(target.texture, uvAt(dir)).rgb,
    /** The share of sunlight that reaches h km up, under a sun of sine mu there, as a node. */
    sunAt: (h, mu) => texture(sunMap, spot(h, mu, SUN_W, SUN_H)).level(0).rgb,
    /** The same at the ground for the CPU, as linear RGB. */
    sunShare: mu => smokeSun(mu, u.smoke.value).map((s, c) => s * hazeSun(mu, u.haze.value, u.hazeKm.value) * Math.exp(-(BR[c] * 8 + BME * 1.2) * airMass(mu))),
    /** Draws the map for a light: its direction, its scale, the eye's height in km, the haze layer and the smoke. */
    render({ dir, sunE = 20, eyeKm = 0.02, haze = 0, hazeKm = 0.6, smoke = 0 }) {
      u.sun.value.set(dir[0], dir[1], dir[2]);
      u.sunE.value = sunE;
      u.eye.value = eyeKm;
      u.haze.value = haze;
      u.hazeKm.value = hazeKm;
      u.smoke.value = smoke;
      const key = `${haze}:${hazeKm}:${smoke}`;
      if (key !== tabled) {
        tabled = key;
        const sunlit = sunTable({ haze, hazeKm, smoke }), put = to => (x, i) => { to[Math.floor(i / 3) * 4 + i % 3] = G.DataUtils.toHalfFloat(x); };
        sunlit.forEach(put(sunHalf));
        multiTable({ haze, hazeKm, smoke, sunlit }).forEach(put(half));
        table.needsUpdate = sunMap.needsUpdate = true;
      }
      const was = renderer.getRenderTarget(), clear = renderer.autoClear;
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      for (const q of quads) q.render(renderer);
      renderer.autoClear = clear;
      renderer.setRenderTarget(was);
    },
    dispose() { target.dispose(); table.dispose(); sunMap.dispose(); for (const q of quads) q.material.dispose(); },
  };
}
