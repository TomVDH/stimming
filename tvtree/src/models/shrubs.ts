import { Float32BufferAttribute, IcosahedronGeometry, Mesh, type BufferGeometry, type Material } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- shrubs: leafy bushes round the foot of the trunk ---------- */
// Each clump is x, z and a size; the lantern stands in the gap front left.
export const SHRUBS = [[0.48, 0.26, 1], [0.6, -0.24, 0.8], [0.18, 0.5, 0.6], [-0.76, 0.02, 0.8], [-0.48, -0.34, 0.95], [0.1, -0.52, 0.9]];
const CROWN_DETAIL = 7, FOOT_DETAIL = 5;
const BUMP = 0.18, FREQ = 1.6;

// Integer lattice hash to 0..1; the lump seed shifts the pattern.
const hash = (x: number, y: number, z: number, s: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
// Smooth value noise, 0..1.
function vnoise(x: number, y: number, z: number, s: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(ix + dx, iy + dy, iz + dz, s);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

export function buildShrubs(mat: Material) {
  // A fixed seed keeps the same bushes on every visit.
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lumps: BufferGeometry[] = [];
  for (const [x, z, k] of SHRUBS) {
    const n = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      // The first lump crowns the clump; the rest ring its foot.
      const r = (i ? 0.09 + rnd() * 0.06 : 0.19) * k, a = rnd() * Math.PI * 2, d = i ? (0.1 + rnd() * 0.1) * k : 0;
      let g: BufferGeometry = new IcosahedronGeometry(1, i ? FOOT_DETAIL : CROWN_DETAIL);
      // Normals and UVs split shared corners, so drop them before welding.
      g.deleteAttribute('normal');
      g.deleteAttribute('uv');
      g = mergeVertices(g);
      const pos = g.attributes.position, cav = new Float32Array(pos.count), ns = Math.floor(rnd() * 1000);
      for (let j = 0; j < pos.count; j++) {
        const px = pos.getX(j), py = pos.getY(j), pz = pos.getZ(j);
        // Two octaves of noise push out rounded leaf masses.
        const nv = (vnoise(px * FREQ, py * FREQ, pz * FREQ, ns) * 0.7 + vnoise(px * FREQ * 2.3, py * FREQ * 2.3, pz * FREQ * 2.3, ns + 7) * 0.3);
        const s = r * (1 + BUMP * (nv - 0.5) * 2);
        pos.setXYZ(j, px * s, py * s, pz * s);
        // Value noise sits near 0.5; stretch it so crevices reach 0 and tops reach 1.
        cav[j] = Math.min(Math.max((nv - 0.3) / 0.4, 0), 1);
      }
      g.setAttribute('aCav', new Float32BufferAttribute(cav, 1));
      g.rotateY(rnd() * 3).rotateX(rnd() * 0.6);
      g.scale(1, 0.75 + rnd() * 0.2, 1);
      g.translate(x + Math.cos(a) * d, r * (i ? 0.4 : 0.55), z + Math.sin(a) * d);
      // Normals come last so the squash and tilt shape them.
      g.computeVertexNormals();
      g.setAttribute('aTone', new Float32BufferAttribute(new Array(pos.count).fill(rnd()), 1));
      lumps.push(g);
    }
  }
  const merged = mergeGeometries(lumps);
  const m = new Mesh(merged, mat);
  lumps.forEach(g => g.dispose());
  return m;
}
