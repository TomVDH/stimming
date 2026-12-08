// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Phobos: a dark lump 26 km long, its long axis toward Mars.
// The shape is an ellipsoid with its craters cut in, on the CPU.
// Small craters and the grooves are a bump in the shader.
// Longitude 0 faces Mars along +x; the leading apex, 90° west, is +z.
import { BufferAttribute, MeshStandardNodeMaterial, SphereGeometry, type Vector3 } from 'three/webgpu';
import { abs, cross, dFdx, dFdy, dot, float, fract, max, min, modelWorldMatrix, mx_noise_float, mx_worley_noise_float, fwidth, length, normalViewGeometry, normalWorld, normalize, positionLocal, positionView, positionWorld, cameraPosition, sign, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import { WORLDS } from './bodies.ts';

// The radii in km: toward Mars, along the orbit, along the axis.
const A = 12.95, B = 11.3, C = 9.16;
// The globe squeezes its y by this; the geometry stores y stretched back.
const FLAT = WORLDS.phobos.flat;
// Named craters over 1.5 km: [latitude, east longitude, diameter in km].
// Wikipedia's list of Phobos's features, December 2026.
const NAMED: [number, number, number][] = [
  [1, -49, 9], [-11, -54, 2], [-80, 150, 5.4], [62, -163, 5.5], [36.5, -92, 4.2], [60, -91, 3.4],
  [41, -39, 2.9], [81, 165, 2.6], [-9, -153, 2.6], [53, 177, 2.3], [-39, -179, 2.1], [-7, 63, 2],
  [24, 112, 2], [-27.5, -154, 1.8], [-1, -132, 1.7], [60, 10, 1.5], [52.5, 40, 1.5],
];
// Unnamed craters cut in the shape; the shader draws smaller ones.
const MORE = 40;
// Linear albedo: the Moon's map times 0.071 over 0.12, the albedos.
const ROCK = [0.178, 0.166, 0.152];

type V3 = [number, number, number];
const DEG = Math.PI / 180;
const dirOf = (lat: number, lon: number): V3 =>
  [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.sin(lat * DEG), -Math.cos(lat * DEG) * Math.sin(lon * DEG)];
const norm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

// A fixed seed keeps the same moon on every load.
function rand(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A crater's height at x, the distance over its radius, in its depth.
// A bowl inside, a raised rim, a short ejecta apron.
function bowl(x: number): number {
  return Math.min(x, 1) ** 2 - 1 + 0.22 * Math.exp(-(((x - 1) / 0.28) ** 2));
}

// The surface's distance from the centre along a direction, in km.
function shapeOf(): (u: V3) => number {
  const r = rand(1877);
  const craters = NAMED.map(([la, lo, d]) => ({ c: dirOf(la, lo), d }));
  for (let i = 0; i < MORE; i++) {
    const c = norm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]);
    craters.push({ c, d: 0.9 + 1.6 * r() ** 2.5 });
  }
  // Slow swells make the lump: random plane waves round it.
  const waves = Array.from({ length: 7 }, () => ({ w: norm([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]), f: 1.5 + 2.5 * r(), p: r() * 6.3, a: 0.12 + 0.18 * r() }));
  const ell = (u: V3) => 1 / Math.hypot(u[0] / A, u[1] / C, u[2] / B);
  // Past 2.2 radii a crater adds nothing: a dot test skips it.
  const k = craters.map(c => { const R = ell(c.c); return { ...c, R, far: Math.cos(Math.min(Math.PI, 1.1 * c.d / R)) }; });
  return (u: V3) => {
    let h = ell(u);
    for (const s of waves) h += s.a * Math.sin(s.f * (u[0] * s.w[0] + u[1] * s.w[1] + u[2] * s.w[2]) + s.p);
    for (const c of k) {
      const cs = u[0] * c.c[0] + u[1] * c.c[1] + u[2] * c.c[2];
      if (cs < c.far) continue;
      // Distance over the surface, from the angle at the centre.
      const s = Math.acos(Math.min(1, cs)) * c.R;
      const x = s / (c.d / 2);
      // Big craters are shallower for their width.
      if (x < 2.2) h += bowl(x) * c.d * (c.d > 4 ? 0.12 : 0.16);
    }
    return h;
  };
}

// The lumpy globe, in the globe's frame: radius 1 is the long radius.
function shape(): SphereGeometry {
  const g = new SphereGeometry(1, 256, 128), at = g.attributes.position, nm = g.attributes.normal;
  const h = shapeOf(), e = 0.003;
  const P = (u: V3): V3 => { const r = h(u); return [u[0] * r, u[1] * r, u[2] * r]; };
  for (let i = 0; i < at.count; i++) {
    const u = norm([at.getX(i), at.getY(i), at.getZ(i)]);
    // Two tangents at u; central differences give the normal.
    const t1 = norm(Math.abs(u[1]) < 0.9 ? [u[2], 0, -u[0]] : [0, -u[2], u[1]]);
    const t2: V3 = [u[1] * t1[2] - u[2] * t1[1], u[2] * t1[0] - u[0] * t1[2], u[0] * t1[1] - u[1] * t1[0]];
    const step = (t: V3, s: number) => P(norm([u[0] + t[0] * s, u[1] + t[1] * s, u[2] + t[2] * s]));
    const a1 = step(t1, e), b1 = step(t1, -e), a2 = step(t2, e), b2 = step(t2, -e);
    const d1: V3 = [a1[0] - b1[0], a1[1] - b1[1], a1[2] - b1[2]], d2: V3 = [a2[0] - b2[0], a2[1] - b2[1], a2[2] - b2[2]];
    let n = norm([d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]]);
    if (n[0] * u[0] + n[1] * u[1] + n[2] * u[2] < 0) n = [-n[0], -n[1], -n[2]];
    const p = P(u);
    // The globe's y squeeze then restores the true shape and normal.
    at.setXYZ(i, p[0] / A, p[1] / A / FLAT, p[2] / A);
    const m = norm([n[0], n[1] * FLAT, n[2]]);
    nm.setXYZ(i, ...m);
  }
  g.computeBoundingSphere();
  return g;
}

// One small bowl per noise cell, of radius r cells.
const pits = (q, r: number) => {
  const x = min(mx_worley_noise_float(q, 0.9).div(r), 1);
  return x.mul(x).sub(1);
};

// Groove families: [plane normal, spacing in km, width in km].
// Chains of pits, a few metres deep, fading toward the trailing apex.
const GROOVES: [V3, number, number][] = [
  [[0.15, 0.97, 0.2], 0.9, 0.16], [[-0.3, 0.92, -0.25], 1.3, 0.14], [[0.5, 0.82, 0.28], 1.1, 0.12],
  [[0.05, 0.85, -0.53], 1.6, 0.18], [[-0.55, 0.8, 0.22], 0.8, 0.12],
];

export function makePhobos(sun: Vector3) {
  const geometry = shape();
  const material = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const bump = uniform(1), groove = uniform(1);
  // The true place on Phobos, in km, and its direction.
  const p = vec3(positionLocal.x, positionLocal.y.mul(FLAT), positionLocal.z).mul(A);
  const dir = normalize(p);
  // The ground one pixel spans, in km: detail finer than that fades.
  const px = length(fwidth(p));
  const fine = (km: number) => float(1).sub(smoothstep(km * 0.08, km * 0.25, px));
  // Small craters in three sizes: about 900, 350 and 150 m across.
  let h = pits(p.div(1.2), 0.38).mul(0.12).mul(fine(1.2))
    .add(pits(p.div(0.5).add(7.3), 0.35).mul(0.05).mul(fine(0.5)))
    .add(pits(p.div(0.22).add(3.1), 0.33).mul(0.02).mul(fine(0.22)));
  // Grooves vanish round the trailing apex, 90° east, along -z.
  const keep = float(1).sub(smoothstep(0.35, 0.85, dir.z.negate()));
  for (const [i, [n, s, w]] of GROOVES.entries()) {
    const nn = norm(n);
    const e = abs(fract(dot(p, vec3(...nn)).div(s)).sub(0.5)).mul(s);
    // Each family runs in patches; the pits bead along it.
    const patch = smoothstep(-0.1, 0.35, mx_noise_float(p.mul(0.09).add(i * 13.7)));
    const bead = mx_noise_float(p.div(w * 0.9).add(i * 5.1)).mul(0.45).add(0.7);
    h = h.sub(float(1).sub(smoothstep(0, w, e)).mul(bead).mul(patch).mul(keep).mul(groove).mul(fine(w * 3)).mul(0.035));
  }
  // The height in view units: the model's scale over the long radius.
  const perKm = modelWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz.length().div(A);
  const hv = h.mul(perKm).mul(bump);
  // Mikkelsen's bump: the height's screen slopes tilt the normal.
  const dx = dFdx(positionView), dy = dFdy(positionView), n = normalViewGeometry;
  const r1 = cross(dy, n), r2 = cross(n, dx), det = dot(dx, r1);
  const grad = sign(det).mul(dFdx(hv).mul(r1).add(dFdy(hv).mul(r2)));
  material.normalNode = normalize(abs(det).mul(n).sub(grad));
  // Dust scatters as Lommel-Seeliger, as on the Moon.
  // The cosines use the lit normal, so the law stays bounded.
  const mu0 = max(dot(normalWorld, uniform(sun)), 0.02);
  const mu = max(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))), 0.02);
  // Faint mottling; the ground round Stickney is less red.
  const mottle = mx_noise_float(p.mul(0.25)).mul(0.08).add(1);
  const blue = smoothstep(0.55, 0.9, dot(dir, vec3(...dirOf(1, -49))));
  const tint = vec3(...ROCK).mul(vec3(1, 1, 1).sub(vec3(0.06, 0.02, -0.04).mul(blue)));
  material.colorNode = tint.mul(mottle).mul(float(2).div(mu0.add(mu)));
  // QA reaches the uniforms through the material.
  material.userData.u = { bump, groove };
  return {
    material, geometry, u: { bump, groove },
    dispose: () => { material.dispose(); geometry.dispose(); },
  };
}

export type Phobos = ReturnType<typeof makePhobos>;
