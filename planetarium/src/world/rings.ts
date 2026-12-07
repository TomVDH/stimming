// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Saturn's rings: an annulus in the equator plane, lit from the radial profile.
// K: gasgiant/sky.js: light through a ring, forward scatter by dust, the planet's shadow on the rings.
// A classical slab: single scatter, reflected on the lit face, passed through on the unlit face.
import { ClampToEdgeWrapping, CustomBlending, DataTexture, DataUtils, DoubleSide, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, RingGeometry, type Vector3 } from 'three/webgpu';
import { abs, atan, cameraPosition, clamp, cos, dot, exp, float, fract, fwidth, length, max, min, mix, modelWorldMatrixInverse, mx_noise_float, normalize, positionLocal, select, sin, smoothstep, sqrt, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { RING_N, RING_R0, RING_R1, ringData } from './ringdata.ts';
import { R_KM } from './bands.ts';

// The Sun's light: the scene's light intensity over pi.
const SUNK = 3 / Math.PI;
// Multiple scatter in a dense ring: single scatter alone leaves the B ring a quarter as bright as seen.
const MULTI = 4;
// The Keeler gap's edges and the ring just inside it, in km (ringdata.ts GAPS).
const KEELER = [136485, 136527], KEELER_EDGE = 136400;
// Daphnis's orbit, in km (daphnis.ts).
const DAPH_KM = 136505;
// The edge waves: their height and their fade downstream, in km, after Weiss and others (2009).
const WAVE_KM = 1.5, WAVE_FADE = 600;
// The ridges: the edge waves rise out of the plane too, about as high.
// Their height and their reach into the ring, in km.
const RIDGE_KM = 1.5, RIDGE_W = 3;
// The march toward the Sun for the ridges' shadows: its step in km, its steps.
const STEP_KM = 2.5, STEPS = 8;
// Light the ring scatters into a shadow.
const FILL = 0.15;

function ringTexture() {
  const data = ringData(), u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, RING_N, 2, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Henyey-Greenstein, 1 for an even scatter; c is the cosine of the scatter angle.
const hg = (c, g) => float(1 - g * g).div(max(float(1 + g * g).sub(c.mul(2 * g)), 1e-4).pow(1.5));

export type Rings = ReturnType<typeof makeRings>;

// flat: the planet's polar over equatorial radius.
export function makeRings(sunDir: Vector3, flat: number) {
  const map = ringTexture(), prof = texture(map);
  // on: 1 shows the rings and their shadow.
  const strength = uniform(1), on = uniform(0);
  // Daphnis's angle in the mesh's plane (daphnis.ts sets it).
  const daphnis = uniform(0);
  // The profile at radius r, in planet radii: albedo and depth, then dust.
  const at = r => r.sub(RING_R0).div(RING_R1 - RING_R0);
  const look = r => prof.sample(vec2(at(r), 0.25));
  const dustAt = r => prof.sample(vec2(at(r), 0.75)).r;

  // The mesh lies in its own xy plane; its z is the planet's axis.
  const p = positionLocal;
  const r = length(p.xy);
  const sun = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sunDir), 0)).xyz);
  const eye = normalize(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(p));
  const m0 = sun.z, m1 = eye.z;
  const mu0 = max(abs(m0), 1e-3), mu = max(abs(m1), 1e-3);
  const ring = look(r), dust = dustAt(r);

  // Ringlets finer than a texel, faded out where a pixel spans them.
  const km = r.mul(R_KM), px = fwidth(km);
  const fine = mx_noise_float(vec3(km.div(9), 0, 0)).mul(0.35).add(mx_noise_float(vec3(km.div(2.5), 3, 0)).mul(0.2));
  // Clumps along the orbit: wakes in the dense rings.
  const ang = vec2(p.x, p.y).div(max(r, 1e-3));
  const wake = mx_noise_float(vec3(ang.mul(r.mul(900)), km.div(40))).mul(0.25);
  const grain = float(1).add(fine.mul(float(1).sub(smoothstep(2, 9, px)))).add(wake.mul(float(1).sub(smoothstep(20, 90, px))));
  // The Keeler gap, drawn sharp: Daphnis raises waves on its edges (Weiss and others, 2009).
  // Inner particles pass Daphnis ahead of it, outer ones behind: each edge waves downstream.
  // A wave's length is 3 pi times the edge's distance from Daphnis.
  const ahead = atan(p.y, p.x).sub(daphnis).add(Math.PI).mod(2 * Math.PI).sub(Math.PI).mul(DAPH_KM);
  const edge = (s, da) => select(s.greaterThan(0), sin(s.mul(2 / (3 * da))).mul(exp(s.div(-WAVE_FADE))).mul(WAVE_KM).mul(smoothstep(0, 3 * Math.PI * da * 0.25, s)), float(0));
  const kIn = edge(ahead, DAPH_KM - KEELER[0]).add(KEELER[0]), kOut = edge(ahead.negate(), KEELER[1] - DAPH_KM).negate().add(KEELER[1]);
  // Far off: the gap's share of the pixel's span. Near: soft edges a pixel wide.
  // km holds about 15 m, so the share is noisy below a few km a pixel.
  const span = max(px, 1e-3), lo = km.sub(span.mul(0.5)), hi = km.add(span.mul(0.5));
  const share = clamp(min(hi, kOut).sub(max(lo, kIn)).div(span), 0, 1);
  const soft = max(px, 0.03);
  const edges = smoothstep(kIn.sub(soft), kIn.add(soft), km).mul(float(1).sub(smoothstep(kOut.sub(soft), kOut.add(soft), km)));
  const gap = select(px.greaterThan(4), share, edges);
  const band = km.greaterThan(KEELER[0] - 200).and(km.lessThan(KEELER[1] + 200));
  const keel = look(float(KEELER_EDGE / R_KM));
  const tau = select(band, keel.a.mul(grain).mul(float(1).sub(gap)), ring.a.mul(grain)).max(0);

  // The ridges' height at q, in km, and its slopes across and along the orbit.
  const dIn = DAPH_KM - KEELER[0], dOut = KEELER[1] - DAPH_KM, cIn = 2 / (3 * dIn), cOut = 2 / (3 * dOut);
  const wave = (s, da) => select(s.greaterThan(0), exp(s.div(-WAVE_FADE)).mul(smoothstep(0, 3 * Math.PI * da * 0.25, s)), float(0));
  const ridge = q => {
    const k = length(q).mul(R_KM);
    const s = atan(q.y, q.x).sub(daphnis).add(Math.PI).mod(2 * Math.PI).sub(Math.PI).mul(DAPH_KM), so = s.negate();
    const aIn = wave(s, dIn).mul(exp(max(float(KEELER[0]).sub(k), 0).div(-RIDGE_W)));
    const aOut = wave(so, dOut).mul(exp(max(k.sub(KEELER[1]), 0).div(-RIDGE_W)));
    const hIn = aIn.mul(cos(s.mul(cIn))), hOut = aOut.mul(cos(so.mul(cOut)));
    const dk = select(k.lessThan(KEELER[0]), hIn, float(0)).sub(select(k.greaterThan(KEELER[1]), hOut, float(0))).div(RIDGE_W);
    const ds = aIn.mul(sin(s.mul(cIn))).mul(-cIn).add(aOut.mul(sin(so.mul(cOut))).mul(cOut));
    return vec3(hIn.add(hOut), dk, ds).mul(RIDGE_KM);
  };
  const here = ridge(p.xy);
  // The tilted face: across is the way out, along is the way of the orbit.
  const ur = p.xy.div(max(r, 1e-3)), ut = vec2(ur.y.negate(), ur.x);
  const n = normalize(vec3(ur.mul(here.y).add(ut.mul(here.z)).negate(), 1));
  const s0 = m0.sign(), s1 = m1.sign();
  const mu0t = dot(n, sun).mul(s0), mut = max(dot(n, eye).mul(s1), 1e-3);
  const reflT = mu0t.max(1e-3).div(mu0t.max(1e-3).add(mut)).mul(float(1).sub(exp(tau.mul(float(1).div(mu0t.max(1e-3)).add(float(1).div(mut))).negate()))).mul(select(mu0t.greaterThan(0), float(1), float(0)));
  // A ridge between this point and the Sun shades it.
  const flatS = max(length(sun.xy), 1e-3), toward = sun.xy.div(flatS), rise = mu0.div(flatS);
  const h0 = here.x.mul(s0);
  let occ = float(0);
  for (let i = 1; i <= STEPS; i++) {
    const over = ridge(p.xy.add(toward.mul(i * STEP_KM / R_KM))).x.mul(s0).sub(h0).sub(rise.mul(i * STEP_KM));
    occ = max(occ, smoothstep(0, 0.15, over));
  }
  // Only in the Keeler band, and only where a pixel is under a few km.
  const ridged = select(band, float(1).sub(smoothstep(1, 4, px)), float(0));

  // The scatter angle: 0 is light straight on, out the far side.
  const cs = dot(sun, eye).negate();
  const phase = mix(hg(cs, -0.3), hg(cs, 0.75), dust);
  const lit = m0.mul(m1).greaterThan(0);
  // Lit face: I/F = A P / 4 * mu0 / (mu0 + mu) * (1 - exp(-tau (1/mu0 + 1/mu))).
  const refl = mu0.div(mu0.add(mu)).mul(float(1).sub(exp(tau.mul(float(1).div(mu0).add(float(1).div(mu))).negate())));
  // Unlit face: I/F = A P / 4 * mu0 / (mu - mu0) * (exp(-tau/mu) - exp(-tau/mu0)); the limit where they meet.
  const tmu = exp(tau.div(mu).negate()), tmu0 = exp(tau.div(mu0).negate());
  const near = abs(mu.sub(mu0)).lessThan(1e-3);
  const pass = select(near, tau.mul(mu0).div(mu.mul(mu)).mul(tmu), mu0.div(mu.sub(mu0)).mul(tmu.sub(tmu0)));
  const reflW = mix(refl, reflT.mul(mix(float(1), float(FILL), occ)), ridged);
  const iof = ring.rgb.mul(phase).mul(0.25 * MULTI).mul(select(lit, reflW, pass.max(0)));

  // The planet's shadow: does the ray to the Sun meet the oblate planet?
  // Its axis is the mesh's z; scale z by 1 / flat to make it a unit sphere.
  const o = vec3(p.x, p.y, p.z.div(flat)), d = vec3(sun.x, sun.y, sun.z.div(flat));
  const a = dot(d, d), b = dot(o, d);
  const miss = sqrt(max(dot(o, o).sub(b.mul(b).div(a)), 0));
  const shade = select(b.lessThan(0), smoothstep(0.996, 1.004, miss), float(1));

  // Glitter: a few grains flash as the eye moves; only where a grain spans pixels.
  const cell = p.xy.mul(400).floor();
  const h = fract(sin(dot(cell, vec2(12.9898, 78.233))).mul(43758.5453));
  const tw = sin(dot(eye, vec3(311.7, 183.3, 271.9)).add(h.mul(40))).mul(0.5).add(0.5);
  const spark = smoothstep(0.985, 1, h).mul(tw.pow(8)).mul(float(1).sub(smoothstep(0.0006, 0.0012, fwidth(p.x)))).mul(select(lit, float(1), float(0)));

  const inside = smoothstep(RING_R0, RING_R0 + 0.002, r).mul(float(1).sub(smoothstep(RING_R1 - 0.002, RING_R1, r)));
  const alpha = float(1).sub(tmu).mul(inside);
  const light = iof.mul(SUNK).add(vec3(spark.mul(tau.min(1)).mul(0.6))).mul(shade).mul(strength).mul(inside);

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  // Premultiplied: the ring adds its light and hides what lies behind it.
  material.colorNode = vec4(light, alpha);
  Object.assign(material, { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor });
  const geometry = new RingGeometry(RING_R0, RING_R1, 720, 1);
  const mesh = new Mesh(geometry, material);
  // The ring plane is the planet's equator plane.
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;

  // The rings' shadow on the clouds, for the planet's material.
  // p: the point in the planet's own space; sun: the Sun there; mu0: the Sun's height over the rings.
  const shadow = (q, s, sunMu) => {
    const t = q.y.negate().div(s.y);
    const hit = q.xz.add(s.xz.mul(t));
    const rr = length(hit);
    const inRing = smoothstep(RING_R0, RING_R0 + 0.002, rr).mul(float(1).sub(smoothstep(RING_R1 - 0.002, RING_R1, rr)));
    const T = exp(look(rr).a.div(max(sunMu, 0.02)).negate());
    // Light the rings scatter fills their shadow a little.
    return select(t.greaterThan(0), mix(float(1), mix(T, float(1), 0.08), inRing.mul(on)), float(1));
  };

  // Shows or hides the rings and their shadow.
  const show = (v: boolean) => { on.value = v ? 1 : 0; mesh.visible = v; };
  show(false);
  return { mesh, strength, show, shadow, daphnis, dispose: () => { material.dispose(); geometry.dispose(); map.dispose(); } };
}
