// Jet hover models: a Harrier for the hover, a Su-57 for level flight.
// Both are CC BY 4.0 by 42manako; see CREDITS.md. Markings are painted out.
// Craft frame: x points to the nose, y up, z to starboard. Units are metres.
import * as THREE from 'three/webgpu';
import { Fn, vec3, float, uniform, positionLocal, mix, smoothstep, exp, cos, atan } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODELS = { harrier: null, su57: null };

// Loads both models once; the build functions need them.
export async function loadModels() {
  if (MODELS.harrier) return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [h, s] = await Promise.all([
    loader.loadAsync(new URL('./harrier.glb', import.meta.url).href),
    loader.loadAsync(new URL('./su57.glb', import.meta.url).href),
  ]);
  MODELS.harrier = h.scene;
  MODELS.su57 = s.scene;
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
