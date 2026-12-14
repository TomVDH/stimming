import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { clamp, lerp, type Vec3 } from '../util.ts';
import { treeSurface, type MeshData, type Sample, type Strand } from './surface.ts';

/* ---------- the tree, in scene units: it stands about 3.2 tall ---------- */
// Each branch: points, base and tip radius, wobble slot, curl sense.
export interface Branch { pts: Vec3[]; r: [number, number]; w: number; curl?: number; crook?: number; from?: number }
export const TREE: Branch[] = [
  { pts: [[0, -0.12, 0], [0.05, 0.42, 0.02], [-0.07, 0.98, 0], [0.0, 1.46, -0.02], [0.02, 1.76, 0]], r: [0.19, 0.115], w: 0 },
  { pts: [[-0.02, 1.0, 0], [-0.42, 1.2, 0.03], [-0.92, 1.3, 0.05], [-1.38, 1.47, 0.02], [-1.62, 1.72, 0]], r: [0.085, 0.034], w: 1, curl: -1 },
  { pts: [[0.02, 1.12, 0], [0.46, 1.28, -0.03], [0.98, 1.37, -0.02], [1.44, 1.56, 0.02], [1.66, 1.84, 0]], r: [0.082, 0.032], w: 2, curl: 1 },
  { pts: [[0.0, 1.66, 0], [-0.32, 2.0, 0.02], [-0.76, 2.28, -0.02], [-1.16, 2.43, 0], [-1.4, 2.66, 0]], r: [0.078, 0.03], w: 3, curl: -1 },
  { pts: [[0.03, 1.68, 0], [0.36, 2.02, -0.02], [0.8, 2.26, 0.02], [1.18, 2.4, 0], [1.42, 2.62, 0]], r: [0.076, 0.03], w: 4, curl: 1 },
  { pts: [[0.24, 1.92, -0.06], [0.2, 2.34, -0.36], [0.26, 2.8, -0.24], [0.5, 3.06, -0.1], [0.78, 3.02, -0.03]], r: [0.05, 0.026], w: 5, crook: 1 },
  { pts: [[-0.6, 1.25, -0.06], [-0.69, 1.52, -0.12], [-0.64, 1.78, -0.14]], r: [0.04, 0.02], w: 1, curl: 1, from: 0.45 },
  { pts: [[0.74, 1.33, -0.06], [0.86, 1.6, -0.12], [0.8, 1.84, -0.14]], r: [0.04, 0.02], w: 2, curl: -1, from: 0.5 },
];
// The trunk sways from its base; this height takes the full sway.
export const HREF = 1.8;

// The stage shape decides how wide the tree spreads.
export let KX = 1, KY = 1;
export function setShape(kx: number, ky: number) { KX = kx; KY = ky; }
// A tall stage grows a taller tree, so the crown fills the frame.
export const treeShape = (A: number): [number, number] => (A < 1.1 ? [0.82, clamp(0.95 / A, 1.12, 1.6)] : [1.42, 1]);

// A branch curve runs through its scaled control points.
export function branchCurve(br: Branch) {
  const P = br.pts.map(([x, y, z]) => new Vector3(x * KX, y * KY, z));
  return new CatmullRomCurve3(P, false, 'centripetal');
}
// A curl tip is a shrinking spiral over the branch end.
function curlPoints(curve: CatmullRomCurve3, sense: number, R: number) {
  const end = curve.getPointAt(1), dir = curve.getTangentAt(1).setZ(0).normalize();
  const nx = -dir.y * sense, ny = dir.x * sense;
  const cx = end.x + nx * R, cy = end.y + ny * R, a0 = Math.atan2(end.y - cy, end.x - cx), pts: Vector3[] = [];
  for (let i = 1; i <= 14; i++) {
    const f = i / 14, a = a0 + sense * f * Math.PI * 1.55, r = R * (1 - 0.62 * f);
    pts.push(new Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, end.z));
  }
  return pts;
}

// One branch's curves: the main run, and the full run with its curl.
export interface BranchMeta { main: CatmullRomCurve3; mainLen: number; len: number; along0: number }
// Each branch becomes a strand of samples along its curve.
// aInfo holds wobble slot, along, colour mix and the place along the branch.
export function treeStrands() {
  const meta: BranchMeta[] = [], strands: Strand[] = [];
  TREE.forEach((br, bi) => {
    const main = branchCurve(br), mainLen = main.getLength();
    let pts = main.getSpacedPoints(Math.max(8, Math.ceil(mainLen / 0.05)));
    if (br.curl) pts = pts.concat(curlPoints(main, br.curl, 0.085 * Math.max(KX, 0.85)));
    const full = new CatmullRomCurve3(pts, false, 'centripetal'), len = full.getLength();
    const along0 = br.from || 0;
    meta.push({ main, mainLen, len, along0 });
    const radius = (f: number) => {
      let r = lerp(br.r[0], br.r[1], Math.pow(f, 0.85));
      if (bi === 0) r += 0.11 * Math.exp(-f * 16) + 0.03 * Math.exp(-f * 5);
      // The last stretch rounds off into a blunt tip.
      const tip = clamp((1 - f) * len / (br.r[1] * 1.4));
      return r * Math.sqrt(1 - (1 - tip) * (1 - tip));
    };
    const n = Math.max(12, Math.ceil(len / 0.035)), S: Sample[] = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, p = full.getPointAt(f);
      S.push({ x: p.x, y: p.y, z: p.z, r: Math.max(radius(f), 0.002), along: bi ? along0 + (1 - along0) * f : 0, mix: bi ? 0.4 + 0.6 * f : f * 0.55, f });
    }
    // The trunk runs on below the stage floor.
    if (!bi) S.unshift({ ...S[0], y: S[0].y - 0.6 });
    strands.push({ slot: br.w, S });
  });
  return { meta, strands };
}
// The worker sends typed arrays; an in-place mesh sends plain arrays.
type MeshArrays = MeshData | { P: Float32Array; N: Float32Array; INFO: Float32Array; I: Uint32Array; AX: Float32Array };
function surfaceGeometry(m: MeshArrays) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(m.P, 3));
  g.setAttribute('normal', new Float32BufferAttribute(m.N, 3));
  g.setAttribute('aInfo', new Float32BufferAttribute(m.INFO, 4));
  g.setAttribute('aAxis', new Float32BufferAttribute(m.AX, 3));
  g.setIndex(Array.isArray(m.I) ? m.I : new BufferAttribute(m.I, 1));
  return g;
}
const meshCache = new Map<string, BufferGeometry>();
export function treeGeometry() {
  const { meta, strands } = treeStrands();
  // A stage shape builds its mesh once.
  const key = KX + ',' + KY;
  let g = meshCache.get(key);
  if (!g) meshCache.set(key, g = surfaceGeometry(treeSurface(strands)));
  return { g, meta };
}
// The first tree meshes in a worker, so the intro keeps its frame rate.
// A worker that fails leaves the cache empty; build() then meshes in place.
export async function premesh(w: number, h: number) {
  const [kx, ky] = treeShape(w / h);
  setShape(kx, ky);
  const key = KX + ',' + KY, { strands } = treeStrands();
  // The bundler may rename the function, so the worker binds it to its own name.
  const src = `const surface = ${treeSurface};
    onmessage = e => {
      const m = surface(e.data), out = { P: new Float32Array(m.P), N: new Float32Array(m.N), INFO: new Float32Array(m.INFO), AX: new Float32Array(m.AX), I: new Uint32Array(m.I) };
      postMessage(out, [out.P.buffer, out.N.buffer, out.INFO.buffer, out.AX.buffer, out.I.buffer]);
    };`;
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  try {
    const m = await new Promise<MeshArrays>((res, rej) => {
      const wk = new Worker(url);
      // The worker posts the typed arrays it built.
      wk.onmessage = e => { wk.terminate(); res(e.data as MeshArrays); };
      wk.onerror = e => { wk.terminate(); rej(e); };
      wk.postMessage(strands);
    });
    meshCache.set(key, surfaceGeometry(m));
  } catch (err) {
    console.warn(err);
  } finally {
    URL.revokeObjectURL(url);
  }
}
