// Jet hover scene: the sky, the far ranges, the apron, the craft and its lights.
// Units are metres. The pad centre is the origin; y points up.
// three.js 0.186 WebGPU; every shader is TSL.
import * as THREE from 'three/webgpu';
import { HOURS } from '../shared/daytime.js';
import {
  Fn, vec2, vec3, float, uniform, positionWorld, positionLocal, positionWorldDirection, cameraPosition,
  normalize, mix, smoothstep, exp, max, min, abs, fract, floor, sin, cos, dot, atan, fwidth, mx_noise_float, reflect, texture,
} from 'three/tsl';

// The dusk sun lies behind the craft, low in the west (-z).
export const SUN = new THREE.Vector3(0.18, -0.05, -1).normalize();

/* ---------- four times of day ---------- */
// Each key sets the sky, the ranges, the apron light, the lights, the grade and the gas.
// sun: the key light's direction; at night it is the moon.
// zen, hor, low: the sky from zenith to the horizon. glow, wide, halo: light round the sun.
// flank, crest: a range's foot and top. lights: far lights. E, sunE: apron sky and sun light.
// pGain, pTint, pHaze: the photo plate's grade: exposure, colour, haze.
const TOD = {
  dawn: {
    sun: [-0.12, 0.03, -1], zen: [0.025, 0.04, 0.085], hor: [0.09, 0.08, 0.1], low: [0.04, 0.045, 0.07],
    glow: [0.5, 0.22, 0.08], glowW: 0.03, wide: [0.08, 0.05, 0.06], halo: 0.9, stars: 0,
    flank: [0.015, 0.018, 0.03], crest: [0.06, 0.045, 0.05], lights: 0.35,
    E: [0.06, 0.065, 0.09], sunE: [2.0, 1.2, 0.7], haze: 0.0045,
    hemiSky: [0.54, 0.56, 0.69], hemiGround: [0.13, 0.11, 0.11], hemiI: 1.1, rimCol: [1.0, 0.72, 0.56], rimI: 2.0,
    expo: 0.85, key: [0.95, 0.92, 1.0], pull: 0.25, smoke: [0.1, 0.1, 0.13], plume: 0.9,
    pGain: 0.9, pTint: [1.15, 0.95, 0.9], pHaze: 0.35,
  },
  day: {
    sun: [-0.45, 0.62, -0.65], zen: [0.22, 0.32, 0.5], hor: [0.62, 0.56, 0.48], low: [0.1, 0.09, 0.07],
    glow: [0.25, 0.2, 0.12], glowW: 0.08, wide: [0.15, 0.12, 0.08], halo: 0, stars: 0,
    flank: [0.18, 0.17, 0.17], crest: [0.32, 0.29, 0.26], lights: 0,
    E: [0.55, 0.6, 0.7], sunE: [1.6, 1.45, 1.2], haze: 0.004,
    hemiSky: [0.72, 0.77, 0.85], hemiGround: [0.35, 0.31, 0.28], hemiI: 1.4, rimCol: [1.0, 0.94, 0.86], rimI: 3.0,
    expo: 0.75, key: [1.04, 0.99, 0.9], pull: 0.22, smoke: [0.5, 0.49, 0.47], plume: 0.75,
    pGain: 2.2, pTint: [1.2, 1.1, 0.95], pHaze: 0.55,
  },
  dusk: {
    sun: [0.18, -0.05, -1], zen: [0.003, 0.006, 0.02], hor: [0.016, 0.026, 0.052], low: [0.012, 0.02, 0.036],
    glow: [0.16, 0.06, 0.02], glowW: 0.02, wide: [0.03, 0.026, 0.04], halo: 0, stars: 0,
    flank: [0.006, 0.008, 0.014], crest: [0.03, 0.022, 0.03], lights: 1,
    E: [0.02, 0.028, 0.052], sunE: [0, 0, 0], haze: 0.0026,
    hemiSky: [0.23, 0.3, 0.47], hemiGround: [0.05, 0.04, 0.04], hemiI: 0.95, rimCol: [1.0, 0.71, 0.54], rimI: 1.4,
    expo: 0.9, key: [0.8, 0.9, 1.06], pull: 0.3, smoke: [0.035, 0.05, 0.09], plume: 1,
    pGain: 0.3, pTint: [0.85, 0.9, 1.05], pHaze: 0.3,
  },
  night: {
    sun: [0.5, 0.45, -0.75], zen: [0.001, 0.0015, 0.004], hor: [0.006, 0.008, 0.014], low: [0.006, 0.007, 0.01],
    glow: [0.02, 0.014, 0.01], glowW: 0.03, wide: [0.004, 0.005, 0.008], halo: 0, stars: 1,
    flank: [0.002, 0.0025, 0.004], crest: [0.006, 0.007, 0.011], lights: 1.6,
    E: [0.006, 0.008, 0.014], sunE: [0.03, 0.035, 0.05], haze: 0.0022,
    hemiSky: [0.11, 0.15, 0.25], hemiGround: [0.02, 0.02, 0.02], hemiI: 0.5, rimCol: [0.62, 0.7, 0.88], rimI: 0.6,
    expo: 1.0, key: [0.75, 0.88, 1.1], pull: 0.4, smoke: [0.01, 0.014, 0.024], plume: 1.1,
    pGain: 0.06, pTint: [0.7, 0.8, 1.1], pHaze: 0.1,
  },
};
export const TIMES = /** @type {const} */ (['dawn', 'day', 'dusk', 'night']);
const KEYS = TIMES.map(n => ({ h: HOURS[n], ...TOD[n] }));
const v3 = a => new THREE.Vector3(...a);
const c3 = a => new THREE.Color(...a);
// The shaders read these; tod() writes them.
const T = {
  sun: uniform(SUN.clone()), zen: uniform(c3(TOD.dusk.zen)), hor: uniform(c3(TOD.dusk.hor)), low: uniform(c3(TOD.dusk.low)),
  glow: uniform(c3(TOD.dusk.glow)), glowW: uniform(TOD.dusk.glowW), wide: uniform(c3(TOD.dusk.wide)), halo: uniform(0), stars: uniform(0),
  flank: uniform(c3(TOD.dusk.flank)), crest: uniform(c3(TOD.dusk.crest)), lights: uniform(1),
  E: uniform(c3(TOD.dusk.E)), sunE: uniform(c3(TOD.dusk.sunE)),
  pGain: uniform(TOD.dusk.pGain), pTint: uniform(c3(TOD.dusk.pTint)), pHaze: uniform(TOD.dusk.pHaze),
};
// Blends the two keys round the hour, on the 24-hour circle.
export function blendTod(hour) {
  let i = KEYS.length - 1;
  for (let k = 0; k < KEYS.length; k++) if (KEYS[k].h <= hour) i = k;
  const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length];
  const span = (b.h - a.h + 24) % 24 || 24;
  const t = ((hour - a.h + 24) % 24) / span;
  const f = t * t * (3 - 2 * t);
  const out = {};
  for (const k of Object.keys(a)) {
    const x = a[k], y = b[k];
    out[k] = Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * f) : x + (y - x) * f;
  }
  return out;
}
// The apron: dry concrete slabs round the pad, out to this radius.
export const APRON_R = 260;

/* ---------- the sky, shared by the background and the apron ---------- */
const h11 = p => fract(sin(p.mul(127.1)).mul(43758.5453));
const h21 = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const n2 = p => mx_noise_float(p).mul(0.5).add(0.5);

// The sky: a zenith over a horizon, a warm band toward the sun, stars at night.
export const skyCol = Fn(([d]) => {
  const el = d.y;
  const ca = dot(normalize(d.xz.add(1e-5)), normalize(T.sun.xz.add(1e-5))).mul(0.5).add(0.5);
  const e0 = max(el, 0.0);
  const c = mix(T.hor, T.zen, e0.clamp(0.0, 1.0).sqrt()).toVar();
  // A thin band toward the sun under a wide glow.
  c.addAssign(T.glow.mul(exp(e0.div(T.glowW).negate())).mul(ca.pow(6.0)));
  c.addAssign(T.wide.mul(exp(e0.div(-0.12))).mul(ca.pow(2.0)));
  c.addAssign(T.low.mul(exp(e0.div(-0.06))));
  // A halo round a sun below the ranges.
  const cs = dot(d, T.sun);
  c.addAssign(T.glow.mul(exp(float(1.0).sub(cs).mul(-300.0)).mul(2.0).add(exp(float(1.0).sub(cs).mul(-30.0)).mul(0.5))).mul(T.halo));
  // Stars: one point in a few cells, faint near the horizon.
  const sc = vec2(atan(d.x, d.z.negate()), el).mul(900.0);
  const ci = floor(sc), fp = fract(sc).sub(0.5);
  const star = smoothstep(0.99, 0.993, h21(ci)).mul(exp(dot(fp, fp).mul(-30.0))).mul(h21(ci.add(3.0)).mul(0.5).add(0.1));
  c.addAssign(vec3(0.8, 0.85, 1.0).mul(star).mul(T.stars).mul(smoothstep(0.02, 0.12, el)));
  return c;
});
// The haze colour at the horizon in a direction.
export const hazeCol = Fn(([d]) => skyCol(normalize(vec3(d.x, 0.004, d.z))).mul(0.78));

// A ridge line along the azimuth, 0 to 1: broad masses, a few crests, fine wear.
// mesa flattens the tops into tables, as wind-cut desert rock.
const ridge = (az, f, seed, mesa) => {
  const a = n2(vec2(az.mul(f), seed));
  const b = float(1.0).sub(abs(mx_noise_float(vec2(az.mul(f * 3.1), seed + 7.1))));
  const c = n2(vec2(az.mul(f * 11.0), seed + 3.3));
  const mass = mesa ? smoothstep(0.42, 0.58, a) : a;
  return mass.mul(0.8).add(b.mul(b).mul(0.14)).add(c.mul(0.06));
};

// Far country: three ranges at true scale, each sunk in its own depth of haze.
// [distance m, base height m, relief m, frequency per radian, seed, haze per km, mesa]
const RANGES = [
  [18000, 250, 700, 7, 1.7, 0.19, false],
  [7000, 20, 240, 16, 9.3, 0.17, true],
  [2600, 4, 30, 34, 4.1, 0.17, false],
];
/* ---------- the photo plate: a real range behind the drawn country ---------- */
// Cadiz Wilderness, BLM California (Bob Wick), public domain; 200 mm at blue hour.
// The sky is masked out; alpha holds the land.
let plateLoaded;
// The first frame waits for the plate, 8 s at most.
export const plateReady = new Promise(res => { plateLoaded = res; setTimeout(res, 8000); });
const plateTex = new THREE.TextureLoader().load(new URL('./plate.webp', import.meta.url).href, () => plateLoaded(), undefined, () => plateLoaded());
plateTex.colorSpace = THREE.SRGBColorSpace;
plateTex.anisotropy = 8;
// The plate spans 19 degrees, about twice the photo's own field, centred where the lens looks.
const P_W = (19 * Math.PI) / 180, P_H = (P_W * 818) / 3840;
const P_AZ = (-2.6 * Math.PI) / 180, P_EL = -0.0006;

// Eye height, metres: the camera stands as a person on the apron.
export const EYE = 1.7;
export const farCountry = Fn(([d]) => {
  const az = atan(d.x, d.z.negate());
  const el = d.y;
  const px = max(fwidth(el), 1e-6);
  const c = skyCol(d).toVar();
  const hz = hazeCol(d);
  // The plain below the ranges: dark, and the haze takes it at the horizon.
  const plainOn = float(1.0).sub(smoothstep(px.negate(), px, el));
  c.assign(mix(c, hz.mul(0.9), plainOn));
  // Where the plate lies, the drawn ranges give way; its side edges fade.
  const pu = az.sub(P_AZ - P_W / 2).div(P_W), pv = el.sub(P_EL).div(P_H);
  const inPlate = smoothstep(0.0, 0.07, pu).mul(smoothstep(0.0, 0.07, float(1.0).sub(pu)));
  for (const [D, base, amp, f, seed, k, mesa] of RANGES) {
    // Earth curvature sinks a far range a little.
    const top = ridge(az, f, seed, mesa).mul(amp).add(base).sub(EYE).div(D).sub(D / 12.74e6);
    const on = float(1.0).sub(smoothstep(px.negate(), px, el.sub(top))).mul(float(1.0).sub(inPlate));
    const haze = 1 - Math.exp((-D / 1000) * k);
    // The flank darkens toward its foot; the crest takes the last light.
    const flank = smoothstep(top.sub(0.004), top, el);
    const col = mix(T.flank, T.crest, flank).mul(1 - haze).add(hz.mul(haze));
    c.assign(mix(c, col, on));
  }
  // The plate: the photo graded for the hour and sunk in the haze.
  const ps = texture(plateTex, vec2(pu, pv));
  const pOn = ps.a.mul(inPlate).mul(smoothstep(-0.002, 0.0, pv)).mul(float(1.0).sub(smoothstep(1.0, 1.002, pv)));
  const pCol = mix(ps.rgb.mul(T.pTint).mul(T.pGain), hz, T.pHaze);
  c.assign(mix(c, pCol, pOn));
  // Far lights at the foot of the near range: a sparse row of sodium and white.
  const cell = az.div(0.0035), ci = floor(cell);
  const has = smoothstep(0.66, 0.67, h11(ci.add(7.0)));
  const lx = fract(cell).sub(0.5).sub(h11(ci.add(3.0)).sub(0.5).mul(0.6)).mul(0.0035);
  const ly = el.sub(h11(ci.add(11.0)).mul(2.2).add(0.6).sub(EYE).div(2600));
  const pa = max(fwidth(az), 1e-6);
  const dd = lx.mul(lx).div(pa.mul(pa)).add(ly.mul(ly).div(px.mul(px)));
  const lc = mix(vec3(1.0, 0.6, 0.26), vec3(0.85, 0.9, 1.0), smoothstep(0.69, 0.71, h11(ci.add(5.0))));
  c.addAssign(lc.mul(has).mul(exp(dd.mul(-0.8))).mul(h11(ci.add(9.0)).mul(2.5).add(1.2)).mul(T.lights));
  return c;
});

/* ---------- the apron: dry concrete and glow pools ---------- */
function apronMaterial(U) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  m.colorNode = Fn(() => {
    const P = positionWorld;
    const p = P.xz.add(U.scroll);
    const r = P.xz.length();
    const Vr = P.sub(cameraPosition);
    const dist = Vr.length();
    const V = Vr.div(dist);
    const apron = float(1.0).sub(smoothstep(APRON_R - 20, APRON_R, r));
    // Slabs: joints every five metres; they fade where a pixel spans a slab.
    const g = abs(fract(p.div(5.0).add(0.5)).sub(0.5)).mul(5.0);
    const fw = fwidth(p);
    const jw = max(fw.x.add(fw.y), 0.02);
    const joint = float(1.0).sub(smoothstep(0.0, jw, min(g.x, g.y))).mul(apron).mul(float(1.0).sub(smoothstep(0.4, 1.6, jw)));
    const grain = n2(p.mul(3.1)).mul(0.5).add(n2(p.mul(0.7)).mul(0.5));
    const slab = h21(floor(p.div(5.0))).mul(0.25).add(0.85);
    const alb = mix(vec3(0.045, 0.045, 0.04).mul(n2(p.mul(0.05)).mul(0.6).add(0.7)), vec3(0.15, 0.148, 0.14).mul(grain.mul(0.3).add(0.85)).mul(slab), apron).toVar();
    alb.mulAssign(float(1.0).sub(joint.mul(0.55)));
    // Scorch and soot under the nozzles.
    const soot = float(0.0).toVar();
    // Only a hot jet soots the pad.
    for (let i = 0; i < 4; i++) { const q = p.sub(U.hot[i].xz); soot.addAssign(exp(dot(q, q).div(-2.4)).mul(smoothstep(0.0, 0.05, U.hot[i].w))); }
    alb.mulAssign(float(1.0).sub(soot.clamp(0.0, 1.0).mul(0.6).mul(apron)));
    // Light: the sky above, then the nozzles and the hot pools.
    const E = T.E.add(T.sunE.mul(max(T.sun.y, 0.0))).toVar();
    const hot = vec3(0.0).toVar();
    for (let i = 0; i < 4; i++) {
      const L = U.noz[i].xyz.sub(P);
      const d2 = dot(L, L);
      E.addAssign(U.hotCol.mul(U.noz[i].w).mul(L.y.div(d2.sqrt())).div(d2));
      const q = p.sub(U.hot[i].xz);
      const q2 = dot(q, q);
      hot.addAssign(U.hotCol.mul(U.hot[i].w).mul(exp(q2.div(-0.5)).mul(2.2).add(float(0.5).div(q2.div(2.0).add(1.0)))));
    }
    const c = alb.mul(E).add(hot.mul(apron.mul(0.65).add(0.35)).mul(alb.mul(4.0).add(0.25))).toVar();
    // Dry ground: a faint, blurred sheen at grazing angles, no mirror.
    // The view is near grazing, so a smooth floor would read as water.
    const cosv = max(V.y.negate(), 0.0);
    const fres = float(1.0).sub(cosv).pow(5.0).mul(0.98).add(0.02);
    const R = reflect(V, vec3(0, 1, 0));
    const refl = farCountry(normalize(R.add(vec3(0, 0.08, 0)))).mul(fres).mul(0.05);
    c.addAssign(refl);
    // Haze thickens with distance toward the horizon colour.
    const f = float(1.0).sub(exp(dist.mul(U.haze).negate()));
    return mix(c, hazeCol(V), f);
  })();
  return m;
}

/* ---------- the craft ---------- */
// A loft through superellipse rings: [x, half width, top, bottom, centre y].
function loft(rings, seg = 28, n = 2.6) {
  const pos = [], idx = [];
  for (const [x, w, ht, hb, yc] of rings) {
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const z = w * Math.sign(c) * Math.abs(c) ** (2 / n);
      const y = yc + (s >= 0 ? ht : hb) * Math.sign(s) * Math.abs(s) ** (2 / n);
      pos.push(x, y, z);
    }
  }
  const row = seg + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * row + j, b = a + row;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A flat plate from a planform in (x, z), with a soft bevel.
function plate(pts, thick, y = 0) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: 0.07, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(Math.PI / 2);
  g.translate(0, y + thick / 2, 0);
  return g;
}

// Nozzle and lift-fan places in the craft's frame.
export const NOZ = [new THREE.Vector3(-3.25, -1.62, 0.8), new THREE.Vector3(-3.25, -1.62, -0.8)];
export const FAN = new THREE.Vector3(2.1, -0.78, 0);
export const NOZ_R = 0.4;

export function buildCraft() {
  const grp = new THREE.Group();
  // Paint: a darker top, a paler belly, a dark radome, panel lines and wear.
  const paint = new THREE.MeshStandardNodeMaterial({ roughness: 0.48, metalness: 0.3 });
  const wear = mx_noise_float(positionLocal.mul(1.7)).mul(0.5).add(mx_noise_float(vec3(positionLocal.x.mul(0.4), positionLocal.y.mul(6.0), positionLocal.z.mul(6.0))).mul(0.5));
  paint.colorNode = Fn(() => {
    const q = positionLocal;
    const base = mix(vec3(0.115, 0.125, 0.14), vec3(0.062, 0.07, 0.082), smoothstep(-0.25, 0.15, q.y));
    const radome = mix(base, vec3(0.03, 0.033, 0.038), smoothstep(5.85, 5.95, q.x));
    // Panel lines show only where the lens resolves them.
    const u = vec2(q.x.div(1.1), q.z.div(0.9));
    const d = min(abs(fract(u.x).sub(0.5)), abs(fract(u.y).sub(0.5)));
    const w = max(fwidth(u.x), fwidth(u.y));
    const line = float(1.0).sub(smoothstep(w.mul(0.6), w.mul(1.6), float(0.5).sub(d))).mul(float(1.0).sub(smoothstep(0.004, 0.02, w)));
    return radome.mul(wear.mul(0.16).add(1.0)).mul(float(1.0).sub(line.mul(0.35)));
  })();
  paint.roughnessNode = wear.mul(0.14).add(0.46);
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7, metalness: 0.2 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.32, metalness: 0.85 });
  const store = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.5, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.08, metalness: 0.7 });
  const body = loft([
    [7.2, 0.01, 0.01, 0.01, 0.02],
    [6.4, 0.24, 0.22, 0.2, 0.04],
    [5.2, 0.55, 0.45, 0.42, 0.08],
    [3.8, 0.85, 0.62, 0.55, 0.12],
    [2.4, 1.25, 0.66, 0.66, 0.1],
    [1.0, 1.62, 0.66, 0.74, 0.06],
    [-1.0, 1.72, 0.6, 0.76, 0.04],
    [-3.0, 1.66, 0.52, 0.74, 0.02],
    [-5.0, 1.42, 0.44, 0.62, 0.02],
    [-6.6, 1.18, 0.36, 0.46, 0.04],
    [-7.0, 0.95, 0.28, 0.34, 0.06],
    [-7.05, 0.01, 0.01, 0.01, 0.06],
  ]);
  grp.add(new THREE.Mesh(body, paint));
  // The canopy: a low dark bubble.
  const canopy = loft([
    [5.0, 0.01, 0.01, 0.01, 0.42],
    [4.3, 0.36, 0.3, 0.05, 0.48],
    [3.2, 0.52, 0.5, 0.05, 0.5],
    [2.0, 0.5, 0.42, 0.05, 0.5],
    [1.0, 0.3, 0.18, 0.05, 0.5],
    [0.6, 0.01, 0.01, 0.01, 0.5],
  ], 20, 2.2);
  grp.add(new THREE.Mesh(canopy, glass));
  // The wing: one delta plate through the body.
  grp.add(new THREE.Mesh(plate([[1.9, 1.2], [-3.3, 5.7], [-4.5, 5.7], [-5.4, 1.4], [-5.4, -1.4], [-4.5, -5.7], [-3.3, -5.7], [1.9, -1.2]], 0.12, -0.1), paint));
  // Tailplanes.
  grp.add(new THREE.Mesh(plate([[-5.0, 1.0], [-6.5, 3.3], [-7.25, 3.3], [-7.3, 1.0], [-7.3, -1.0], [-7.25, -3.3], [-6.5, -3.3], [-5.0, -1.0]], 0.08, 0.0), paint));
  // Two canted fins.
  for (const side of [1, -1]) {
    const s = new THREE.Shape([[-3.7, 0], [-5.9, 2.4], [-6.75, 2.4], [-7.05, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.05, bevelSegments: 2 });
    g.translate(0, 0, -0.04);
    const m = new THREE.Mesh(g, paint);
    m.position.set(0, 0.3, side * 1.0);
    m.rotation.x = side * 0.36;
    grp.add(m);
  }
  // Intakes: dark mouths beside the canopy.
  for (const side of [1, -1]) {
    // A trunk runs back from each mouth along the body side.
    const trunk = loft([[2.75, 0.24, 0.36, 0.36, 0], [2.2, 0.3, 0.4, 0.4, 0], [0.6, 0.34, 0.38, 0.38, -0.02], [-0.8, 0.2, 0.2, 0.2, -0.04], [-1.4, 0.01, 0.01, 0.01, -0.04]], 18, 3.2);
    trunk.translate(0, 0, side * 1.42);
    grp.add(new THREE.Mesh(trunk, paint));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.4), dark);
    m.position.set(2.74, 0.0, side * 1.42);
    grp.add(m);
  }
  // The swivel nozzles: short ducts that turn on a pivot at the duct top.
  const SWIVEL = 1.07;
  const duct = new THREE.CylinderGeometry(NOZ_R * 1.12, NOZ_R * 1.3, 0.9, 28, 1, true);
  const petals = new THREE.CylinderGeometry(NOZ_R, NOZ_R * 1.1, 0.4, 28, 1, true);
  // The hot throat: petals glow round a white-hot centre.
  const uGlow = uniform(1.0);
  const glowMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  glowMat.colorNode = Fn(() => {
    const q = positionLocal.xz.div(NOZ_R * 0.97);
    const r = q.length(), a = atan(q.y, q.x);
    const pet = cos(a.mul(14.0)).mul(0.25).add(0.75);
    const c = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.78, 0.45), float(1.0).sub(smoothstep(0.2, 0.85, r)));
    return c.mul(exp(r.mul(r).mul(-3.0)).mul(2.4).add(0.6)).mul(mix(pet, 1.0, float(1.0).sub(smoothstep(0.4, 0.7, r)))).mul(uGlow);
  })();
  const mouth = new THREE.CircleGeometry(NOZ_R * 0.97, 32);
  mouth.rotateX(Math.PI / 2);
  const nozzles = [];
  for (const n of NOZ) {
    const pivot = new THREE.Group();
    pivot.position.set(n.x, n.y + SWIVEL, n.z);
    grp.add(pivot);
    const d = new THREE.Mesh(duct, dark);
    d.position.y = 0.62 - SWIVEL;
    pivot.add(d);
    const p = new THREE.Mesh(petals, dark);
    p.position.y = 0.2 - SWIVEL;
    pivot.add(p);
    const g = new THREE.Mesh(mouth, glowMat);
    g.position.y = 0.3 - SWIVEL;
    pivot.add(g);
    // The exit sits at the petal rim, in the pivot's frame.
    nozzles.push({ at: n, pivot, exit: new THREE.Vector3(0, -SWIVEL, 0) });
  }
  // Gear: a nose leg and two mains, plain and dark.
  // The gear is one group, so the flight scene can raise it.
  const gear = new THREE.Group();
  grp.add(gear);
  const leg = new THREE.CylinderGeometry(0.09, 0.09, 1.4, 12);
  const oleo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10);
  const wheel = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 20);
  wheel.rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12);
  hub.rotateX(Math.PI / 2);
  const gearDoor = new THREE.BoxGeometry(0.95, 0.55, 0.03);
  for (const [x, z, h] of [[4.3, 0, 1.25], [-1.5, 1.35, 1.35], [-1.5, -1.35, 1.35]]) {
    const l = new THREE.Mesh(leg, dark);
    l.scale.y = (h - 0.4) / 1.4;
    l.position.set(x, -0.5 - (h - 0.4) / 2, z);
    gear.add(l);
    // The bright oleo strut runs from the leg to the axle.
    const o = new THREE.Mesh(oleo, steel);
    o.position.set(x, -0.5 - h + 0.25, z);
    gear.add(o);
    // A drag brace leans back from the leg to the body.
    const b = new THREE.Mesh(oleo, dark);
    b.scale.y = 1.5;
    b.position.set(x - 0.28, -0.82, z);
    b.rotation.z = -0.75;
    gear.add(b);
    const w = new THREE.Mesh(wheel, dark);
    w.position.set(x, -0.5 - h, z);
    gear.add(w);
    const hb = new THREE.Mesh(hub, steel);
    hb.position.copy(w.position);
    gear.add(hb);
    // An open door hangs beside each leg.
    const gd = new THREE.Mesh(gearDoor, paint);
    gd.position.set(x + 0.1, -0.78, z + (z < 0 ? -0.22 : 0.22));
    gd.rotation.x = z === 0 ? 0 : (z < 0 ? 0.25 : -0.25);
    gear.add(gd);
  }
  // The landing light on the nose leg.
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.92, 0.78).multiplyScalar(5.0), fog: false }));
  lamp.position.set(4.42, -1.05, 0);
  gear.add(lamp);
  // Wingtip lights: red to port, green to starboard.
  const dot3 = new THREE.SphereGeometry(0.06, 8, 6);
  for (const [z, col] of [[-5.72, 0xff2a1a], [5.72, 0x2aff6a]]) {
    const m = new THREE.Mesh(dot3, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.0), fog: false }));
    m.position.set(-3.9, -0.04, z);
    grp.add(m);
  }
  // The lift-fan door stands open behind the canopy.
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.0), paint);
  door.position.set(0.3, 1.05, 0);
  door.rotation.z = -1.05;
  grp.add(door);
  // The canopy sill and one bow frame.
  const sill = loft([[5.05, 0.01, 0.01, 0.01, 0.42], [4.3, 0.4, 0.07, 0.05, 0.46], [3.2, 0.57, 0.08, 0.05, 0.48], [2.0, 0.55, 0.08, 0.05, 0.48], [1.0, 0.34, 0.07, 0.05, 0.48], [0.5, 0.01, 0.01, 0.01, 0.5]], 20, 2.2);
  grp.add(new THREE.Mesh(sill, paint));
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.03, 6, 20, Math.PI), paint);
  bow.rotation.y = Math.PI / 2;
  bow.position.set(3.75, 0.5, 0);
  grp.add(bow);
  // A dorsal spine from the fan door to the tail.
  grp.add(new THREE.Mesh(loft([[0.2, 0.01, 0.01, 0.01, 0.6], [-0.6, 0.36, 0.22, 0.05, 0.58], [-3.0, 0.32, 0.2, 0.05, 0.5], [-6.0, 0.14, 0.08, 0.03, 0.38], [-6.6, 0.01, 0.01, 0.01, 0.36]], 16, 2.4), paint));
  // Two engine fairings end in dark cones at the tail.
  for (const side of [1, -1]) {
    const fair = loft([[-4.4, 0.01, 0.01, 0.01, 0.02], [-5.3, 0.5, 0.42, 0.42, 0.02], [-6.9, 0.47, 0.4, 0.4, 0.03], [-7.35, 0.38, 0.32, 0.32, 0.04]], 20, 2.2);
    fair.translate(0, 0, side * 0.8);
    grp.add(new THREE.Mesh(fair, paint));
    const cone = loft([[-7.33, 0.36, 0.3, 0.3, 0.04], [-7.7, 0.2, 0.17, 0.17, 0.04], [-7.72, 0.01, 0.01, 0.01, 0.04]], 20, 2.0);
    cone.translate(0, 0, side * 0.8);
    grp.add(new THREE.Mesh(cone, steel));
  }
  // The pitot probe on the nose.
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.9, 6), steel);
  pitot.rotation.z = -Math.PI / 2;
  pitot.position.set(7.6, 0.02, 0);
  grp.add(pitot);
  // Wingtip rails with a pale store each, and a tank under each wing.
  const rail = new THREE.BoxGeometry(2.3, 0.07, 0.08);
  const dart = new THREE.CapsuleGeometry(0.065, 2.3, 4, 10);
  dart.rotateZ(Math.PI / 2);
  const tank = new THREE.CapsuleGeometry(0.24, 2.6, 6, 16);
  tank.rotateZ(Math.PI / 2);
  const pylon = new THREE.BoxGeometry(1.3, 0.3, 0.07);
  for (const side of [1, -1]) {
    const r = new THREE.Mesh(rail, dark);
    r.position.set(-3.9, -0.02, side * 5.76);
    grp.add(r);
    const d = new THREE.Mesh(dart, store);
    d.position.set(-3.75, -0.02, side * 5.9);
    grp.add(d);
    const py = new THREE.Mesh(pylon, paint);
    py.position.set(-2.5, -0.27, side * 3.3);
    grp.add(py);
    const t = new THREE.Mesh(tank, paint);
    t.position.set(-2.4, -0.62, side * 3.3);
    grp.add(t);
  }
  // Steel rings round each swivel nozzle.
  const ring = new THREE.TorusGeometry(NOZ_R * 1.24, 0.035, 6, 28);
  ring.rotateX(Math.PI / 2);
  for (const { pivot } of nozzles) {
    for (const dy of [0.42, 0.72, 1.02]) {
      const r = new THREE.Mesh(ring, steel);
      r.position.y = dy - SWIVEL;
      pivot.add(r);
    }
  }
  // The lift fan's duct under the body.
  const fanDuct = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.24, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7, metalness: 0.2, side: THREE.DoubleSide }));
  fanDuct.position.set(FAN.x, FAN.y + 0.16, FAN.z);
  grp.add(fanDuct);
  // Formation strips on the nose and the fins; a white light on the tail.
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.95, 0.45).multiplyScalar(0.9), fog: false });
  for (const side of [1, -1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.02), strip);
    a.position.set(4.3, 0.12, side * 0.74);
    grp.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.12), strip);
    b.position.set(-6.0, 1.66, side * 1.51);
    b.rotation.x = side * 0.36;
    grp.add(b);
  }
  const tail = new THREE.Mesh(dot3, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.98, 0.94).multiplyScalar(2.0), fog: false }));
  tail.position.set(-7.75, 0.2, 0);
  grp.add(tail);
  return { grp, uGlow, nozzles, gear };
}


/* ---------- the carryall ---------- */
// Four ducted engines at the corners of a broad hull, in the craft's frame.
const CARRY_R = 1.3;
const CARRY_NOZ = [[8.5, 8.5], [8.5, -8.5], [-8.5, 8.5], [-8.5, -8.5]].map(([x, z]) => new THREE.Vector3(x, -4.3, z));

// A heavy carryall of my own design (Tom, 2026-12-06: "ducted jets", "dirty massive engines"):
// a broad armoured hull, a cab at the nose, a load clamped under the belly,
// and four massive ducted engines that turn on trunnions.
export function buildCarryall() {
  const grp = new THREE.Group();
  // Filthy paint: rust blotches, soot that runs down, grime in every hollow.
  const grime = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, metalness: 0.25 });
  const blot = mx_noise_float(positionLocal.mul(0.55)).mul(0.5).add(0.5);
  const run = mx_noise_float(vec3(positionLocal.x.mul(1.6), positionLocal.y.mul(0.22), positionLocal.z.mul(1.6))).mul(0.5).add(0.5);
  grime.colorNode = Fn(() => {
    const base = mix(vec3(0.085, 0.08, 0.07), vec3(0.11, 0.1, 0.085), blot);
    const rust = mix(base, vec3(0.13, 0.06, 0.03), smoothstep(0.58, 0.8, blot).mul(0.7));
    const soot = smoothstep(0.35, 0.8, run).mul(0.75);
    return rust.mul(float(1.0).sub(soot));
  })();
  grime.roughnessNode = run.mul(0.25).add(0.6);
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.9, metalness: 0.2 });
  const scorched = new THREE.MeshStandardMaterial({ color: 0x1c1a1b, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
  // The load wears oxide red, so it reads apart from the hull.
  const cargo = new THREE.MeshStandardMaterial({ color: 0x3a140b, roughness: 0.85, metalness: 0.3 });
  const box = (w, h, d, x, y, z, mat = grime, to = grp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); to.add(m); return m; };
  // A strut runs straight from a to b, t metres thick.
  const UP = new THREE.Vector3(0, 1, 0);
  const strut = (a, b, t, mat = grime) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, A.distanceTo(B), t), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    grp.add(m);
    return m;
  };
  // The hull: a broad flat slab with a raised back and a wedge nose.
  grp.add(new THREE.Mesh(loft([[15.5, 0.01, 0.01, 0.01, 0.9], [14.0, 2.6, 0.7, 0.8, 0.9], [10.0, 4.4, 1.3, 1.3, 1.1], [-9.0, 4.6, 1.4, 1.3, 1.2], [-13.0, 3.4, 1.0, 1.0, 1.4], [-14.5, 0.01, 0.01, 0.01, 1.5]], 24, 6.0), grime));
  box(13, 1.2, 5.2, -2.5, 3.0, 0);
  for (const x of [-8, -5, -2, 1, 4]) box(0.3, 1.5, 5.6, x, 3.0, 0, black);
  // The cab sits on the nose; its windows are lit.
  box(4.2, 1.5, 3.4, 8.6, 2.9, 0);
  const win = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.38).multiplyScalar(1.6), fog: false });
  box(0.05, 0.45, 2.8, 10.73, 3.1, 0, win);
  for (const side of [1, -1]) box(2.6, 0.4, 0.05, 9.2, 3.1, side * 1.73, win);
  // Twin booms and canted fins end the tail.
  for (const side of [1, -1]) {
    box(7, 0.9, 0.9, -15.5, 1.9, side * 2.8);
    const f = box(3.0, 3.6, 0.25, -17.6, 3.7, side * 3.1); f.rotation.x = side * 0.3;
  }
  box(0.5, 0.3, 6.4, -18.2, 2.3, 0, black);
  // Each engine: a massive duct on a trunnion; the whole duct turns.
  const uGlow = uniform(1.0);
  const glowMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  glowMat.colorNode = Fn(() => {
    const q = positionLocal.xz.div(CARRY_R * 0.97);
    const r = q.length(), a = atan(q.y, q.x);
    const pet = cos(a.mul(18.0)).mul(0.25).add(0.75);
    const c = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.78, 0.45), float(1.0).sub(smoothstep(0.2, 0.85, r)));
    return c.mul(exp(r.mul(r).mul(-3.0)).mul(2.4).add(0.6)).mul(mix(pet, 1.0, float(1.0).sub(smoothstep(0.4, 0.7, r)))).mul(uGlow);
  })();
  // The hinge stands HINGE metres over the nozzle exit.
  const HINGE = 2.9, DUCT_R = 3.1;
  const shroud = new THREE.CylinderGeometry(DUCT_R, DUCT_R * 0.94, 3.4, 36, 1, true);
  const inner = new THREE.CylinderGeometry(DUCT_R - 0.35, DUCT_R * 0.94 - 0.3, 3.4, 36, 1, true);
  const lip = new THREE.TorusGeometry(DUCT_R - 0.17, 0.3, 10, 36);
  lip.rotateX(Math.PI / 2);
  const band = new THREE.CylinderGeometry(DUCT_R + 0.12, DUCT_R + 0.12, 0.4, 36, 1, true);
  const core = new THREE.CylinderGeometry(1.5, 1.75, 3.0, 24);
  const spinner = new THREE.ConeGeometry(1.5, 1.4, 24);
  const skirt = new THREE.CylinderGeometry(1.75, CARRY_R * 1.08, 1.5, 28, 1, true);
  const mouth = new THREE.CircleGeometry(CARRY_R * 0.97, 36);
  mouth.rotateX(Math.PI / 2);
  const nozzles = [];
  for (const n of CARRY_NOZ) {
    const sx = Math.sign(n.x), sz = Math.sign(n.z), az = Math.abs(n.z);
    // A thick pylon and a brace carry the trunnion.
    strut([n.x, 1.0, sz * 4.0], [n.x, n.y + HINGE, sz * (az - DUCT_R + 0.2)], 1.5);
    strut([n.x - sx * 3.2, 0.4, sz * 4.2], [n.x, n.y + HINGE, sz * (az - DUCT_R + 0.2)], 0.45, black);
    const pivot = new THREE.Group();
    pivot.position.set(n.x, n.y + HINGE, n.z);
    grp.add(pivot);
    const add = (geo, mat, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; pivot.add(m); return m; };
    add(shroud, grime).material.side = THREE.DoubleSide;
    add(inner, black).material.side = THREE.DoubleSide;
    add(lip, scorched, 1.7);
    add(lip, scorched, -1.7);
    add(band, scorched, 0.6);
    add(band, scorched, -0.7);
    add(core, black, 0.1);
    add(spinner, scorched, 2.3);
    // Stator vanes hold the core in the duct.
    for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) { const v = box(DUCT_R * 2 - 0.5, 0.9, 0.16, 0, 0.9, 0, black, pivot); v.rotation.y = a; }
    for (const a of [Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6]) { const v = box(DUCT_R * 2 - 0.6, 0.7, 0.16, 0, -1.1, 0, black, pivot); v.rotation.y = a; }
    add(skirt, scorched, 0.75 - HINGE);
    add(mouth, glowMat, 0.4 - HINGE);
    // The exit sits at the skirt rim, in the pivot's frame.
    nozzles.push({ at: n, pivot, exit: new THREE.Vector3(0, -HINGE, 0) });
  }
  // The load rides clamped under the belly.
  for (const [x, z] of [[4.2, 1.9], [4.2, -1.9], [-4.2, 1.9], [-4.2, -1.9]]) box(0.6, 1.6, 0.6, x, -0.7, z, black);
  box(10.4, 3.0, 4.2, 0, -2.6, 0, cargo);
  for (const x of [-3.9, -1.3, 1.3, 3.9]) box(0.22, 3.2, 4.4, x, -2.6, 0, black);
  // A mast on the back.
  box(0.12, 3.0, 0.12, -6, 5.0, 1.6, black);
  // Marker lights: red to port, green to starboard, white at the tail, amber under the load.
  const dot3 = new THREE.SphereGeometry(0.16, 8, 6);
  for (const [x, y, z, col, kk] of [[8.5, 0.6, -11.9, 0xff2a1a, 2], [8.5, 0.6, 11.9, 0x2aff6a, 2], [-19.2, 3.0, 0, 0xfff6ea, 2], [0, -4.3, 0, 0xffd9a0, 4]]) {
    const m = new THREE.Mesh(dot3, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(kk), fog: false }));
    m.position.set(x, y, z);
    grp.add(m);
  }
  return { grp, uGlow, nozzles };
}

/* ---------- the bomber ---------- */
// Four engines in two paired nacelles under the wing roots, in the craft's frame.
const BOMB_R = 0.85, BOMB_SW = 1.5;
const BOMB_NOZ = [5.05, 3.15, -3.15, -5.05].map(z => new THREE.Vector3(-8, -1.7 - BOMB_SW, z));

// A heavy swing-wing bomber of my own design (Tom, 2026-12-06: "scary strategic bomber",
// "multiple big engines having sooty large cone exhausts"): a long needle body,
// broad wing roots, wings swept far back, one tall fin with the tailplane on it.
export function buildBomber() {
  const grp = new THREE.Group();
  // Near-black paint, paler under the belly, worn along the airflow.
  const paint = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.35 });
  const wear = mx_noise_float(vec3(positionLocal.x.mul(0.12), positionLocal.y.mul(1.4), positionLocal.z.mul(1.4))).mul(0.5).add(mx_noise_float(positionLocal.mul(0.5)).mul(0.5));
  paint.colorNode = Fn(() => {
    const base = mix(vec3(0.075, 0.08, 0.088), vec3(0.03, 0.033, 0.038), smoothstep(-0.6, 0.5, positionLocal.y));
    // Soot stains run aft of the engines.
    const stain = smoothstep(-6.0, -12.0, positionLocal.x).mul(smoothstep(8.0, 5.0, abs(positionLocal.z))).mul(0.6);
    return base.mul(wear.mul(0.22).add(1.0)).mul(float(1.0).sub(stain));
  })();
  paint.roughnessNode = wear.mul(0.15).add(0.5);
  const dark = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.8, metalness: 0.2 });
  const scorched = new THREE.MeshStandardMaterial({ color: 0x1c1a1b, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.08, metalness: 0.7 });
  const add = (geo, mat, to = grp) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  // The body: a drooped needle nose, a deep middle, a long thin tail cone.
  add(loft([
    [27.4, 0.01, 0.01, 0.01, -0.45],
    [25.6, 0.42, 0.4, 0.34, -0.32],
    [23.0, 0.95, 0.85, 0.7, -0.1],
    [19.5, 1.35, 1.3, 1.05, 0.1],
    [13.0, 1.55, 1.45, 1.3, 0.12],
    [4.0, 1.65, 1.35, 1.45, 0.05],
    [-6.0, 1.55, 1.25, 1.35, 0.05],
    [-16.0, 1.2, 1.0, 1.0, 0.15],
    [-23.0, 0.7, 0.6, 0.6, 0.35],
    [-27.6, 0.24, 0.24, 0.24, 0.55],
    [-28.0, 0.01, 0.01, 0.01, 0.55],
  ], 28, 2.4), paint);
  // The cockpit glass: a low dark band over the nose.
  add(loft([
    [22.6, 0.01, 0.01, 0.01, 0.62],
    [21.8, 0.62, 0.34, 0.05, 0.72],
    [20.2, 0.86, 0.42, 0.05, 0.98],
    [19.0, 0.6, 0.2, 0.05, 1.16],
    [18.6, 0.01, 0.01, 0.01, 1.2],
  ], 18, 2.2), glass);
  // The wing roots: a broad blended slab each side of the body.
  add(plate([[17.0, 1.1], [7.0, 5.2], [-4.0, 7.4], [-12.5, 7.4], [-14.5, 1.1], [-14.5, -1.1], [-12.5, -7.4], [-4.0, -7.4], [7.0, -5.2], [17.0, -1.1]], 0.55, -0.45), paint);
  // The wings, swept far back for speed.
  add(plate([[-1.5, 6.6], [-19.5, 20.5], [-22.5, 20.5], [-11.5, 6.6]], 0.26, -0.28), paint);
  add(plate([[-1.5, -6.6], [-11.5, -6.6], [-22.5, -20.5], [-19.5, -20.5]], 0.26, -0.28), paint);
  // One tall fin.
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-12.5, 0.9], [-22.5, 9.6], [-26.6, 9.6], [-25.6, 0.9]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.34, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2 });
  fin.translate(0, 0, -0.17);
  add(fin, paint);
  // The tailplane rides halfway up the fin.
  add(plate([[-19.2, 0.2], [-24.6, 6.8], [-26.8, 6.8], [-25.4, 0.2], [-25.4, -0.2], [-26.8, -6.8], [-24.6, -6.8], [-19.2, -0.2]], 0.18, 4.4), paint);
  // Two nacelles under the wing roots; each holds two engines.
  for (const side of [1, -1]) {
    const nac = loft([
      [7.0, 1.75, 0.55, 0.75, -1.35],
      [5.5, 1.95, 0.75, 0.95, -1.5],
      [-2.0, 2.0, 0.9, 1.05, -1.6],
      [-7.6, 1.95, 0.85, 1.0, -1.65],
      [-7.9, 1.7, 0.6, 0.75, -1.7],
    ], 24, 5.0);
    nac.translate(0, 0, side * 4.1);
    add(nac, paint);
    // The intake: a dark raked mouth with a splitter.
    const mouth = add(new THREE.BoxGeometry(0.12, 1.2, 3.3), dark);
    mouth.position.set(7.02, -1.42, side * 4.1);
    const split = add(new THREE.BoxGeometry(1.6, 1.4, 0.12), paint);
    split.position.set(6.6, -1.42, side * 4.1);
  }
  // The nozzles: wide petal cones with a hot throat.
  const uGlow = uniform(1.0);
  const glowMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  glowMat.colorNode = Fn(() => {
    const q = positionLocal.xz.div(BOMB_R * 0.97);
    const r = q.length(), a = atan(q.y, q.x);
    const pet = cos(a.mul(18.0)).mul(0.25).add(0.75);
    const c = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.78, 0.45), float(1.0).sub(smoothstep(0.2, 0.85, r)));
    return c.mul(exp(r.mul(r).mul(-3.0)).mul(2.4).add(0.6)).mul(mix(pet, 1.0, float(1.0).sub(smoothstep(0.4, 0.7, r)))).mul(uGlow);
  })();
  const cone = new THREE.CylinderGeometry(BOMB_R * 1.12, BOMB_R, 1.7, 32, 1, true);
  const throat = new THREE.CircleGeometry(BOMB_R * 0.97, 32);
  throat.rotateX(Math.PI / 2);
  const nozzles = [];
  for (const n of BOMB_NOZ) {
    const pivot = new THREE.Group();
    pivot.position.set(n.x, n.y + BOMB_SW, n.z);
    grp.add(pivot);
    add(cone, scorched, pivot).position.y = 0.85 - BOMB_SW;
    add(throat, glowMat, pivot).position.y = 0.5 - BOMB_SW;
    // The exit sits at the petal rim, in the pivot's frame.
    nozzles.push({ at: n, pivot, exit: new THREE.Vector3(0, -BOMB_SW, 0) });
  }
  // Marker lights: red to port, green to starboard, white on the tail, red under the belly.
  const dot3 = new THREE.SphereGeometry(0.2, 8, 6);
  for (const [x, y, z, col, kk] of [[-21, -0.2, -20.5, 0xff2a1a, 2], [-21, -0.2, 20.5, 0x2aff6a, 2], [-28.2, 0.55, 0, 0xfff6ea, 2], [2, -1.5, 0, 0xff2a1a, 3]]) {
    const m = add(dot3, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(kk), fog: false }));
    m.position.set(x, y, z);
  }
  return { grp, uGlow, nozzles };
}

// Each vehicle: its model, its jet slots, its hover and its camera.
// A slot holds a nozzle place and a kind: 'hot', 'fan' or null.
export const VEHICLES = {
  jet: {
    build: buildCraft, slots: [[NOZ[0], 'hot'], [NOZ[1], 'hot'], [FAN, 'fan'], [null, null]],
    r: 0.5, len: 3.8, hoverY: 6.1, nozDY: 1.62, distK: 1, aimY: 3.6, tightW: 10, lampK: 1,
  },
  // Level flight: the jet again, gear up, nozzles aft, the lift fan shut.
  flight: {
    build: buildCraft, slots: [[NOZ[0], 'hot'], [NOZ[1], 'hot'], [null, null], [null, null]],
    r: 0.5, len: 3.8, hoverY: 14, nozDY: 1.62, distK: 1, aimY: 11, tightW: 18, lampK: 1, flight: true,
    // The far lens: its frame width and how far aft the eye moves, in metres.
    farW: 75, farAft: 26,
  },
  carry: {
    build: buildCarryall, slots: CARRY_NOZ.map(n => [n, 'hot']),
    r: CARRY_R, len: 9, hoverY: 17, nozDY: 4.3, distK: 2.7, aimY: 9.5, tightW: 34, lampK: 2.2, dirty: true,
  },
  // The carryall in level flight: its ducts point halfway down from aft.
  carryfly: {
    build: buildCarryall, slots: CARRY_NOZ.map(n => [n, 'hot']),
    r: CARRY_R, len: 9, hoverY: 26, nozDY: 4.3, distK: 2.7, aimY: 21, tightW: 34, lampK: 2.2, dirty: true,
    flight: true, farW: 150, farAft: 45, leanY: -1, boxDrop: 3,
  },
  // The bomber flies only: four fixed nozzles, wide sooty cones.
  bomber: {
    build: buildBomber, slots: BOMB_NOZ.map(n => [n, 'hot']),
    r: BOMB_R, len: 9, hoverY: 34, nozDY: 1.7, distK: 3.6, aimY: 29, tightW: 80, lampK: 2.5,
    flight: true, farW: 240, farAft: 60,
    // Its own exhaust: a long, wide flame and heavy dark soot.
    tune: { xR: BOMB_R, xLen: 14, xSpread: 0.1, xSoot: 3.5, sDark: 1.4, sLife: 6, xTurb: 0.8 },
  },
};

/* ---------- the whole scene ---------- */
export function buildScene(vehicle = 'jet') {
  const scene = new THREE.Scene();
  scene.backgroundNode = farCountry(positionWorldDirection);
  const U = {
    hot: [0, 1, 2, 3].map(() => uniform(new THREE.Vector4())),
    noz: [0, 1, 2, 3].map(() => uniform(new THREE.Vector4())),
    hotCol: uniform(new THREE.Color(1.0, 0.42, 0.12)),
    haze: uniform(0.0026),
    // The flight scene slides the ground under the craft.
    scroll: uniform(new THREE.Vector2()),
  };
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), apronMaterial(U));
  apron.rotation.x = -Math.PI / 2;
  scene.add(apron);

  const craft = VEHICLES[vehicle].build();
  scene.add(craft.grp);

  // Light: the sky dome, a cool rim from the last light, warm light from below.
  const hemi = new THREE.HemisphereLight(0x3a4d78, 0x0c0b0a, 0.95);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight(0xffb48a, 1.4);
  rim.position.set(SUN.x * 30, 4, SUN.z * 30);
  scene.add(rim);
  // One lamp per jet slot, and one bounce lamp off the apron.
  const lamps = [0, 1, 2, 3, 4].map(() => {
    const l = new THREE.PointLight(0xff7a30, 0, 30, 2);
    scene.add(l);
    return l;
  });
  // Sets the sky, the light and the haze for an hour; returns the blend for main.
  const tod = hour => {
    const k = blendTod(hour);
    const sun = v3(k.sun).normalize();
    T.sun.value.copy(sun);
    for (const n of ['zen', 'hor', 'low', 'glow', 'wide', 'flank', 'crest', 'E', 'sunE', 'pTint']) T[n].value.setRGB(...k[n]);
    T.pGain.value = k.pGain; T.pHaze.value = k.pHaze;
    T.glowW.value = k.glowW; T.halo.value = k.halo; T.stars.value = k.stars; T.lights.value = k.lights;
    U.haze.value = k.haze;
    // Light colours are sRGB, as the hex values were.
    hemi.color.setRGB(...k.hemiSky, THREE.SRGBColorSpace); hemi.groundColor.setRGB(...k.hemiGround, THREE.SRGBColorSpace);
    hemi.intensity = k.hemiI;
    rim.color.setRGB(...k.rimCol, THREE.SRGBColorSpace); rim.intensity = k.rimI;
    rim.position.set(sun.x * 30, Math.max(sun.y * 30, 4), sun.z * 30);
    return k;
  };
  return { scene, apron, U, craft, lamps, hemi, rim, tod };
}
