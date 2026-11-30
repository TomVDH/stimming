// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Sprouting seed, as sdSeed: a split brown seed grows a vine that climbs,
// arches out over the rim and hangs down outside the pot, with six broad leaves.
// Then it wilts and droops. Local +x points at the wall.
// Cooking drives it: growth over the first 60 per cent, wilting after.
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, dot, float, max, mix, mx_noise_float, positionLocal, sin, smoothstep, step, uniform, uv, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The vine's path, as SEED_V: up from the seed, over the rim, down outside.
const V = [[0, 0], [0, 0.08], [0.03, 0.19], [0.1, 0.28], [0.2, 0.33], [0.31, 0.32], [0.41, 0.26], [0.47, 0.17], [0.5, 0.08], [0.51, -0.02]];
// A joint of the vine; w droops it.
function seedPt(i: number, w: number) {
  const f = i / 9;
  return new Vector3(V[i][0] + w * 0.03 * f, V[i][1] - w * 0.1 * f * f, 0.014 * Math.sin(i * 1.9));
}

// lib.tube winds its faces inward; this turns them out.
function flip(g: BufferGeometry) {
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.index.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

// Joins indexed geometries with position and normal into one.
function merge(list: BufferGeometry[]) {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  for (const g of list) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array);
    nrm.push(...g.attributes.normal.array);
    for (const i of g.index.array) idx.push(i + base);
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

// The vine and the leaf stalks for a reach of 0 to 9 joints.
function buildVine(curve: CatmullRomCurve3, reach: number, w: number) {
  const parts: BufferGeometry[] = [];
  const e = Math.min(reach, 9) / 9;
  if (reach >= 0.05) {
    // Thick at the seed, thin at the tip.
    parts.push(flip(tube((t) => curve.getPoint(t * e), (t) => 0.012 + (0.004 - 0.012) * t * e, Math.max(4, Math.ceil(80 * e)), 10)));
  }
  for (const lf of leaves(curve, reach, w)) {
    const a = lf.c, b = lf.c.clone().addScaledVector(lf.u, 0.006);
    parts.push(flip(tube((t) => a.clone().lerp(b, t), () => 0.0025, 2, 6)));
  }
  return parts.length ? merge(parts) : new BufferGeometry();
}

// The six leaves: their base, direction, side and how far open.
function leaves(curve: CatmullRomCurve3, reach: number, w: number) {
  const out: { c: Vector3; u: Vector3; sd: Vector3; nn: Vector3; open: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const at = 1.2 + i * 1.35, open = sstep(at, at + 0.8, reach);
    if (open < 0.02) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const c = curve.getPoint(at / 9);
    // Over the rim they hang down; wilting droops them more.
    const u = new Vector3(0.2, 0.5 + (-0.8 - 0.5) * sstep(4, 7, at) - w * 0.6, side).normalize();
    const sd = new Vector3().crossVectors(u, new Vector3(0.001, 1.001, 0.001)).normalize();
    const nn = new Vector3().crossVectors(sd, u);
    out.push({ c, u, sd, nn, open });
  }
  return out;
}

// The leaf blades: broad near the base, a pointed tip, cupped a little.
// uv.x runs base to tip; uv.y runs midrib to edge.
function buildLeaves(curve: CatmullRomCurve3, reach: number, w: number) {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  const NU = 14, NV = 9;
  for (const { c, u, sd, nn, open } of leaves(curve, reach, w)) {
    const L = 0.085 * open, base = pos.length / 3;
    for (let i = 0; i <= NU; i++) {
      const t = i / NU, W = 0.036 * open * Math.sqrt(Math.max(Math.sin(Math.PI * Math.sqrt(t)), 0));
      for (let j = 0; j <= NV; j++) {
        const v = j / NV * 2 - 1, ls = v * W;
        const p = c.clone().addScaledVector(u, t * L).addScaledVector(sd, ls).addScaledVector(nn, 0.08 * ls * ls / Math.max(open, 0.1));
        pos.push(p.x, p.y, p.z);
        uvs.push(t, Math.abs(v));
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = base + i * (NV + 1) + j, b = a + 1, cc = a + NV + 1, d = cc + 1;
      idx.push(a, cc, b, b, cc, d);
    }
  }
  const g = new BufferGeometry();
  if (!idx.length) return g;
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'seed',
  build() {
    const root = new Group();
    const p = positionLocal;
    const wU = uniform(0);

    // The seed: a mottled brown oval, split along its top to show green.
    const seedG = new SphereGeometry(1, 32, 20);
    seedG.scale(0.032, 0.02, 0.024);
    const seedM = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.5 });
    seedM.colorNode = mix(col3(lch(0.42, 0.06, 60)).mul(float(0.8).add(n3(p.mul(90)).mul(0.3))), col3(lch(0.6, 0.14, 130)), smoothstep(0.004, 0, abs(p.z)).mul(step(0, p.y)));
    root.add(new Mesh(seedG, seedM));

    // The vine: fresh green, yellow-brown as it wilts.
    const vineM = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.4 });
    vineM.colorNode = mix(col3(lch(0.55, 0.15, 135)), col3(lch(0.45, 0.07, 75)), wU);
    const vine = new Mesh(new BufferGeometry(), vineM);

    // The leaves: dark green, a pale midrib and side veins, lighter at the edge.
    const sf = uv().y;
    let lc = mix(col3(lch(0.42, 0.15, 140)), col3(lch(0.55, 0.15, 128)), sf);
    const vein = smoothstep(0.75, 0.95, sin(sf.mul(6).sub(dot(p, vec3(40, 30, 40)).mul(2)))).mul(smoothstep(0.08, 0.2, sf));
    lc = mix(lc, col3(lch(0.66, 0.12, 120)), max(smoothstep(0.08, 0, sf), vein.mul(0.5)));
    const leafM = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.35, side: DoubleSide });
    leafM.colorNode = mix(lc, col3(lch(0.58, 0.12, 80)).mul(float(0.85).add(n3(p.mul(50)).mul(0.2))), wU);
    const leaf = new Mesh(new BufferGeometry(), leafM);
    root.add(vine, leaf);

    // The plant rebuilds only when the cooking moves by a step.
    let last = -1;
    const cook = (t: number) => {
      const key = Math.round(Math.min(Math.max(t, 0), 1) * 240);
      if (key === last) return;
      last = key;
      const ck = key / 240, g = sstep(0, 0.6, ck), w = sstep(0.6, 1, ck), reach = g * 9;
      wU.value = w;
      const curve = new CatmullRomCurve3(Array.from({ length: 10 }, (_, i) => seedPt(i, w)));
      vine.geometry.dispose();
      vine.geometry = buildVine(curve, reach, w);
      leaf.geometry.dispose();
      leaf.geometry = buildLeaves(curve, reach, w);
    };
    cook(0);

    return {
      root,
      cook,
      dispose() {
        seedG.dispose(); vine.geometry.dispose(); leaf.geometry.dispose();
        seedM.dispose(); vineM.dispose(); leafM.dispose();
      },
    };
  },
};
