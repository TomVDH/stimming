// Jet hover models: a Harrier for the hover, a Su-57 for level flight,
// and two bombers for flight only: a Tu-160 and a Tu-95.
// All are CC BY 4.0; see CREDITS.md. Markings are painted out.
// Craft frame: x points to the nose, y up, z to starboard. Units are metres.
import * as THREE from 'three/webgpu';
import { Fn, vec3, float, uniform, positionLocal, mix, smoothstep, exp, cos, atan } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODELS = { harrier: null, su57: null, tu160: null, tu95: null };
const FILES = { harrier: './harrier.glb', su57: './su57.glb', tu160: './tu160.glb', tu95: './tu95.glb' };
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const pending = {};

// Loads the named models once; the build functions need them.
// The bombers load only when their scene is first picked.
export async function loadModels(keys = ['harrier', 'su57']) {
  await Promise.all(keys.map(k => (pending[k] ||= loader.loadAsync(new URL(FILES[k], import.meta.url).href).then(g => { MODELS[k] = g.scene; }))));
}

// The hot throat: petals glow round a white-hot centre.
function glowMaterial(r, uGlow) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  m.colorNode = Fn(() => {
    const q = positionLocal.xz.div(r * 0.97);
    const d = q.length(), a = atan(q.y, q.x);
    const pet = cos(a.mul(14.0)).mul(0.25).add(0.75);
    const c = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.78, 0.45), float(1.0).sub(smoothstep(0.2, 0.85, d)));
    return c.mul(exp(d.mul(d).mul(-3.0)).mul(2.4).add(0.6)).mul(mix(pet, 1.0, float(1.0).sub(smoothstep(0.4, 0.7, d)))).mul(uGlow);
  })();
  return m;
}

// A glow disc that faces down in its pivot's frame.
function glowDisc(r, mat, y) {
  const g = new THREE.CircleGeometry(r * 0.97, 32);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  return m;
}

const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

// Splits the model's triangles: a test picks a part, or drops a triangle.
// pick(a, b, c) returns a part index, -1 to keep, or -2 to drop.
// Each part comes back in the craft frame, as one plain geometry per material.
function split(root, pick, nParts) {
  root.updateMatrixWorld(true);
  const parts = Array.from({ length: nParts }, () => new Map());
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
    const M = o.matrixWorld, N = new THREE.Matrix3().getNormalMatrix(M);
    const idx = g.index ? g.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const keep = [];
    for (let t = 0; t < idx.length; t += 3) {
      for (let k = 0; k < 3; k++) tri[k].fromBufferAttribute(pos, idx[t + k]).applyMatrix4(M);
      const p = pick(tri[0], tri[1], tri[2]);
      if (p === -1) { keep.push(idx[t], idx[t + 1], idx[t + 2]); continue; }
      if (p < 0) continue;
      let bin = parts[p].get(o.material);
      if (!bin) parts[p].set(o.material, bin = { p: [], n: [], u: [] });
      for (let k = 0; k < 3; k++) {
        const i = idx[t + k];
        bin.p.push(tri[k].x, tri[k].y, tri[k].z);
        if (nrm) { const v = new THREE.Vector3().fromBufferAttribute(nrm, i).applyMatrix3(N).normalize(); bin.n.push(v.x, v.y, v.z); }
        if (uv) bin.u.push(uv.getX(i), uv.getY(i));
      }
    }
    g.setIndex(keep);
  });
  return parts.map(bins => [...bins].map(([mat, b]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    if (b.n.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    if (b.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    return { g, mat };
  }));
}

/* ---------- the Harrier ---------- */
// Model frame: nose at +z, x to port, wheels on y = 0.
// Its four nozzles point aft in the model; the hover turns them down.
// Each nozzle cowl turns about its own centre, on a lateral axis.
// root: the cowl centre; d: centre to mouth; r: the glow radius.
// box: the cowl's triangles, in |x|, y and z.
const HAR_PARTS = [
  { root: [0.82, 1.53, -0.51], d: 0.44, r: 0.2, box: [0.5, 1.15, 1.0, 1.95, -1.0, 0.1], hot: true },
  { root: [1.02, 1.78, 1.31], d: 0.39, r: 0.16, box: [0.7, 1.35, 1.4, 2.1, 0.85, 1.7], hot: false },
];
// Model to craft: a quarter turn, then the hot mouths on the old nozzle places.
const HAR_AT = new THREE.Vector3(-2.89, -2.84, 0);
const harToCraft = (v, out) => out.set(v.z + HAR_AT.x, v.y + HAR_AT.y, -v.x + HAR_AT.z);
// The four mouths in the hover pose: rear port, rear starboard, front port, front starboard.
const harMouth = (p, side) => harToCraft(new THREE.Vector3(side * p.root[0], p.root[1] - p.d, p.root[2]), new THREE.Vector3());
export const HAR_NOZ = [harMouth(HAR_PARTS[0], 1), harMouth(HAR_PARTS[0], -1)];
export const HAR_FRONT = [harMouth(HAR_PARTS[1], 1), harMouth(HAR_PARTS[1], -1)];

export function buildHarrier() {
  const grp = new THREE.Group();
  const model = MODELS.harrier.clone(true);
  model.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); });
  // Parts 0 to 3: rear port, rear starboard, front port, front starboard.
  const parts = split(model, (a, b, c) => {
    for (let n = 0; n < HAR_PARTS.length; n++) {
      const [x0, x1, y0, y1, z0, z1] = HAR_PARTS[n].box;
      const inBox = v => Math.abs(v.x) >= x0 && Math.abs(v.x) <= x1 && v.y >= y0 && v.y <= y1 && v.z >= z0 && v.z <= z1;
      if (inBox(a) && inBox(b) && inBox(c)) return n * 2 + (a.x + b.x + c.x > 0 ? 0 : 1);
    }
    return -1;
  }, 4);
  const body = new THREE.Group();
  body.add(model);
  body.rotation.y = Math.PI / 2;
  body.position.copy(HAR_AT);
  grp.add(body);
  const uGlow = uniform(1.0);
  const nozzles = [];
  const at = [HAR_NOZ[0], HAR_NOZ[1], HAR_FRONT[0], HAR_FRONT[1]];
  // The turn that lays an aft-pointing mouth down.
  const down = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  parts.forEach((bins, i) => {
    const p = HAR_PARTS[i >> 1], side = i % 2 ? -1 : 1;
    const pivot = new THREE.Group();
    harToCraft(new THREE.Vector3(side * p.root[0], p.root[1], p.root[2]), pivot.position);
    grp.add(pivot);
    for (const { g, mat } of bins) {
      // Model to craft, then about the root, then turned down.
      g.rotateY(Math.PI / 2);
      g.translate(HAR_AT.x - pivot.position.x, HAR_AT.y - pivot.position.y, HAR_AT.z - pivot.position.z);
      g.applyMatrix4(down);
      pivot.add(new THREE.Mesh(g, mat));
    }
    // Only the rear pair runs hot; the front pair blows cold fan air.
    if (p.hot) pivot.add(glowDisc(p.r, glowMaterial(p.r, uGlow), -p.d + 0.03));
    nozzles.push({ at: at[i], pivot, exit: new THREE.Vector3(0, -p.d, 0) });
  });
  return { grp, uGlow, nozzles };
}

/* ---------- the Su-57 ---------- */
// Model frame: nose at -z, x to starboard, gear down.
// Model to craft: a quarter turn the other way, centred on the wing.
const SU_AT = new THREE.Vector3(-2, -0.5, 0);
const suToCraft = (x, y, z) => new THREE.Vector3(-z + SU_AT.x, y + SU_AT.y, x + SU_AT.z);
// The two nozzle exits, port and starboard.
export const SU_R = 0.55;
export const SU_NOZ = [suToCraft(-1.37, 0.5, 7.3), suToCraft(1.37, 0.5, 7.3)];

export function buildFighter() {
  const grp = new THREE.Group();
  const model = MODELS.su57.clone(true);
  model.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); });
  // In flight the gear is up: drop the legs, the wheels and the low doors.
  split(model, (a, b, c) => {
    const top = Math.max(a.y, b.y, c.y), x = Math.abs(a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
    const nose = z > -5.6 && z < -3.3 && x < 0.6 && top < 0.32;
    const main = z > 0.2 && z < 2.8 && x > 0.5 && x < 3.2 && top < 0.05;
    return nose || main ? -2 : -1;
  }, 0);
  const body = new THREE.Group();
  body.add(model);
  body.rotation.y = -Math.PI / 2;
  body.position.copy(SU_AT);
  grp.add(body);
  const uGlow = uniform(1.0);
  const glow = glowMaterial(SU_R, uGlow);
  // Fixed nozzles: the pivot only lays the glow and the jet aft.
  const nozzles = SU_NOZ.map(n => {
    const pivot = new THREE.Group();
    pivot.position.copy(n);
    grp.add(pivot);
    pivot.add(glowDisc(SU_R, glow, 0.25));
    return { at: n, pivot, exit: new THREE.Vector3() };
  });
  return { grp, uGlow, nozzles };
}

/* ---------- the Tu-160 ---------- */
// Model frame: nose at +z, x lateral, y up; 225.5 units nose to tail.
// The real aircraft is 54.1 m long.
const T160_S = 54.1 / 225.5;
// The nozzle axis height, in model units.
const T160_Y = 12.715;
// Model to craft: a quarter turn; the nozzles sit 1.7 m under the origin.
const t160ToCraft = (x, y, z) => new THREE.Vector3(z * T160_S, (y - T160_Y) * T160_S - 1.7, -x * T160_S);
// The wing hinge, in model units: the panels sweep from 20 to 65 degrees.
const T160_HX = 45, T160_HY = 17, T160_HZ = -14;
// Four nozzle exits in two pairs, outer port first.
export const T160_R = 0.75;
export const T160_NOZ = [24.46, 16.95, -16.95, -24.46].map(x => t160ToCraft(x, T160_Y, -46.93));

export function buildTu160() {
  const grp = new THREE.Group();
  // The gear is out of the file: it flies gear up.
  const model = MODELS.tu160.clone(true);
  model.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); });
  // The outer wing panels: past the hinge, in the wing's height band.
  // The glove tip and the hinge fairing go with the panel.
  // Part 0 is the panel at model +x, part 1 the panel at -x.
  const panel = v => Math.abs(v.x) > 40.5 && v.y > 14.5 && v.y < 19 && v.z > -60;
  const parts = split(model, (a, b, c) => (panel(a) && panel(b) && panel(c) ? (a.x > 0 ? 0 : 1) : -1), 2);
  const body = new THREE.Group();
  body.add(model);
  body.scale.setScalar(T160_S);
  body.rotation.y = Math.PI / 2;
  body.position.set(0, -T160_Y * T160_S - 1.7, 0);
  grp.add(body);
  const uGlow = uniform(1.0);
  const glow = glowMaterial(T160_R, uGlow);
  // Fixed nozzles: the glow sits 0.9 m up the pipe.
  const nozzles = T160_NOZ.map(n => {
    const pivot = new THREE.Group();
    pivot.position.copy(n);
    grp.add(pivot);
    pivot.add(glowDisc(T160_R, glow, 0.9));
    return { at: n, pivot, exit: new THREE.Vector3() };
  });
  // Each panel turns about its hinge; a positive sweep moves both tips aft.
  const wings = parts.map((bins, i) => {
    const hx = i ? -T160_HX : T160_HX;
    const pivot = new THREE.Group();
    pivot.position.copy(t160ToCraft(hx, T160_HY, T160_HZ));
    grp.add(pivot);
    for (const { g, mat } of bins) {
      g.translate(-hx, -T160_HY, -T160_HZ);
      g.scale(T160_S, T160_S, T160_S);
      g.rotateY(Math.PI / 2);
      pivot.add(new THREE.Mesh(g, mat));
    }
    return { obj: pivot, dir: pivot.position.z < 0 ? 1 : -1 };
  });
  return { grp, uGlow, nozzles, wings };
}

/* ---------- the Tu-95 ---------- */
// Model frame: nose at -x, y up, z lateral; metres.
// Model to craft: a half turn about y.
const t95ToCraft = (x, y, z) => new THREE.Vector3(-x, y, -z);
// Each engine: the prop hub (y, z), and the prop slice along x.
// x: the spinner tip, the split between the two discs, the rear disc.
const T95_PROPS = [
  { hub: [-2.797, 6.411], x: [-12.9, -11.5, -10.85], disc: [-11.95, -11.1] },
  { hub: [-2.797, -6.411], x: [-12.9, -11.5, -10.85], disc: [-11.95, -11.1] },
  { hub: [-2.709, 12.319], x: [-9.6, -8.22, -7.6], disc: [-8.65, -7.8] },
  { hub: [-2.709, -12.319], x: [-9.6, -8.22, -7.6], disc: [-8.65, -7.8] },
];
const PROP_R = 2.8;
// The exhaust leaves each nacelle's side, just aft of its ring.
export const T95_EXH = [
  t95ToCraft(-4.2, -3.1, 12.319), t95ToCraft(-7.5, -3.2, 6.411),
  t95ToCraft(-7.5, -3.2, -6.411), t95ToCraft(-4.2, -3.1, -12.319),
];

export function buildTu95() {
  const grp = new THREE.Group();
  const model = MODELS.tu95.clone(true);
  model.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); });
  // Parts 0 to 7: each engine's front disc, then its rear disc.
  // A triangle across the split stays on the body.
  const parts = split(model, (a, b, c) => {
    for (let e = 0; e < T95_PROPS.length; e++) {
      const { hub: [hy, hz], x: [x0, xs, x1] } = T95_PROPS[e];
      const inside = v => v.x >= x0 && v.x <= x1 && Math.hypot(v.y - hy, v.z - hz) < PROP_R;
      if (!(inside(a) && inside(b) && inside(c))) continue;
      if (a.x < xs && b.x < xs && c.x < xs) return e * 2;
      if (a.x >= xs && b.x >= xs && c.x >= xs) return e * 2 + 1;
      return -1;
    }
    // In flight the gear is up: drop what hangs under the nacelles.
    return Math.max(a.y, b.y, c.y) < -3.75 ? -2 : -1;
  }, 8);
  const body = new THREE.Group();
  body.add(model);
  body.rotation.y = Math.PI;
  grp.add(body);
  // Each disc turns on its own hub; the two discs of an engine turn opposite ways.
  const spin = [], blurs = [];
  parts.forEach((bins, i) => {
    const { hub: [hy, hz] } = T95_PROPS[i >> 1];
    const pivot = new THREE.Group();
    pivot.position.copy(t95ToCraft(0, hy, hz));
    grp.add(pivot);
    for (const { g, mat } of bins) {
      g.rotateY(Math.PI);
      g.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z);
      pivot.add(new THREE.Mesh(g, mat));
    }
    // At speed the eye sees a faint disc, not the blades.
    const blur = new THREE.MeshBasicMaterial({ color: 0x24262a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.45, PROP_R - 0.1, 48).rotateY(Math.PI / 2), blur);
    disc.position.x = -T95_PROPS[i >> 1].disc[i % 2];
    pivot.add(disc);
    blurs.push(blur);
    spin.push({ obj: pivot, dir: i % 2 ? -1 : 1 });
  });
  // No flame: the exhaust pivots carry no glow.
  const nozzles = T95_EXH.map(n => {
    const pivot = new THREE.Group();
    pivot.position.copy(n);
    grp.add(pivot);
    return { at: n, pivot, exit: new THREE.Vector3() };
  });
  return { grp, uGlow: uniform(0), nozzles, spin, blurs };
}
