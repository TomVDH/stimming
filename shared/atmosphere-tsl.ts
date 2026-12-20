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
//   sky.render({ dir, sunE, eyeKm });   c = sky.at(viewDir);

const R = 6371, RA = 6471, PI = Math.PI;
const BR = [5.802e-3, 13.558e-3, 33.1e-3], BMS = 3.996e-3, BME = 4.44e-3, BO = [0.65e-3, 1.881e-3, 0.085e-3], G = 0.76;
// The second bounce reaches 20 km up for its light, and has this strength.
const UP = 20, MS = 1.5;

/** The sky's parts as TSL. T is the three/tsl namespace. */
export function makeAtmosphereTSL(T) {
  const { float, vec2, vec3, dot, cross, length, normalize, max, min, abs, exp, pow, sqrt, sin, acos, clamp, select, smoothstep, Loop } = T;
  const br = vec3(...BR), bo = vec3(...BO);

  // Near and far hits; x > y when the ray misses.
  const sphere = (o, d, r) => {
    const b = dot(o, d), c = dot(o, o).sub(r * r), h = b.mul(b).sub(c), s = sqrt(max(h, 0));
    return select(h.lessThan(0), vec2(-1, -2), vec2(b.negate().sub(s), s.sub(b)));
  };
  // Rayleigh, Mie and ozone density at height h.
  const density = h => vec3(exp(h.div(-8)), exp(h.div(-1.2)), max(0, float(1).sub(abs(h.sub(25)).div(15))));
  const extinction = od => br.mul(od.x).add(od.y.mul(BME)).add(bo.mul(od.z));
  // Sunlight that reaches p; the Earth's shadow has a soft 4 km edge.
  const sunT = (p, sun) => {
    const r = length(p), b = dot(p, sun);
    const rmin = select(b.lessThan(0), sqrt(max(0, r.mul(r).sub(b.mul(b)))), r);
    const vis = smoothstep(-2, 2, rmin.sub(R));
    const ds = max(sphere(p, sun, RA).y, 0).div(6).toVar();
    const od = vec3(0).toVar();
    Loop({ start: 0, end: 6, type: 'int', condition: '<', name: 'j' }, ({ j }) => {
      const q = p.add(sun.mul(float(j).add(0.5).mul(ds)));
      od.addAssign(density(max(length(q).sub(R), 0)).mul(ds));
    });
    return exp(extinction(od).negate()).mul(vis);
  };
  // Light scattered toward the eye (L) and what passes (T) along o + d t.
  const scatter = (o, d, tMax, sun, sunE) => {
    const ta = sphere(o, d, RA).toVar();
    const t0 = max(ta.x, 0).toVar(), span = max(min(ta.y, tMax).sub(t0), 0).toVar();
    const mu = dot(d, sun);
    const pR = mu.mul(mu).add(1).mul(3 / (16 * PI));
    const pM = mu.mul(mu).add(1).mul(3 / (8 * PI) * (1 - G * G) / (2 + G * G)).div(pow(float(1 + G * G).sub(mu.mul(2 * G)), 1.5));
    const phR = br.mul(pR).toVar(), phM = pM.mul(BMS).toVar();
    // Inside the air, samples crowd near the eye, where the air changes fastest.
    const inside = length(o).lessThan(RA);
    const L = vec3(0).toVar(), od = vec3(0).toVar();
    Loop({ start: 0, end: 18, type: 'int', condition: '<', name: 'i' }, ({ i }) => {
      const s0 = float(i).div(18), s1 = float(i).add(1).div(18);
      const a = select(inside, s0.mul(s0), s0), b = select(inside, s1.mul(s1), s1);
      const ds = b.sub(a).mul(span).toVar();
      const p = o.add(d.mul(t0.add(a.add(b).mul(0.5).mul(span)))).toVar();
      const dn = density(max(length(p).sub(R), 0)).toVar();
      const tv = exp(extinction(od).add(extinction(dn).mul(ds).mul(0.5)).negate());
      L.addAssign(tv.mul(sunT(p, sun)).mul(phR.mul(dn.x).add(phM.mul(dn.y))).mul(ds));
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
  // The same light after a second bounce, by a short cut.
  // It fills the day sky and keeps twilight blue: one bounce alone goes pink.
  const second = (dir, eyeKm, light, lightE) => {
    const o = eyeAt(eyeKm).toVar(), g = sphere(o, dir, R).x.toVar();
    const t1 = max(select(g.greaterThan(0), g, sphere(o, dir, RA).y), 0).toVar();
    const od = vec3(0).toVar(), L = vec3(0).toVar();
    Loop({ start: 0, end: 12, type: 'int', condition: '<', name: 'i' }, ({ i }) => {
      const s0 = float(i).div(12), s1 = float(i).add(1).div(12), a = s0.mul(s0), b = s1.mul(s1);
      const ds = b.sub(a).mul(t1).toVar();
      const p = o.add(dir.mul(a.add(b).mul(0.5).mul(t1))).toVar(), r = length(p);
      const dn = density(max(r.sub(R), 0)).toVar();
      const tv = exp(extinction(od).add(extinction(dn).mul(ds).mul(0.5)).negate());
      L.addAssign(tv.mul(sunT(p.mul(float(UP).div(r).add(1)).toVar(), light)).mul(br).mul(dn.x).mul(ds));
      od.addAssign(dn.mul(ds));
    });
    return L.mul(lightE).mul(MS / (4 * PI));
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

  return { sphere, density, extinction, sunT, scatter, one, second, disc, moon, city };
}

/**
 * The sky baked to a half-float map, drawn again only when the light moves.
 * Half of its rows lie within 22 degrees of the horizon, where the colour changes fastest.
 * The two bounces draw in two passes: the Windows shader compiler chokes on both in one.
 */
export function makeSkyBake(G, T, renderer, { width = 384, height = 256 } = {}) {
  const { Fn, float, vec2, vec3, vec4, uniform, uv, sin, cos, asin, atan, sqrt, abs, sign, clamp, normalize, texture } = T;
  const A = makeAtmosphereTSL(T);
  const target = new G.RenderTarget(width, height, { type: G.HalfFloatType, depthBuffer: false, minFilter: G.LinearFilter, magFilter: G.LinearFilter, wrapS: G.RepeatWrapping, generateMipmaps: false });
  const u = { sun: uniform(new G.Vector3(0, 1, 0)), sunE: uniform(20), eye: uniform(0.02) };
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
    /** Draws the map for a light: its direction, its scale, and the eye's height in km. */
    render({ dir, sunE = 20, eyeKm = 0.02 }) {
      u.sun.value.set(dir[0], dir[1], dir[2]);
      u.sunE.value = sunE;
      u.eye.value = eyeKm;
      const was = renderer.getRenderTarget(), clear = renderer.autoClear;
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      for (const q of quads) q.render(renderer);
      renderer.autoClear = clear;
      renderer.setRenderTarget(was);
    },
    dispose() { target.dispose(); for (const q of quads) q.material.dispose(); },
  };
}
