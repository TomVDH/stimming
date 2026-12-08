import { Float32BufferAttribute, IcosahedronGeometry, Mesh, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- shrubs: low faceted bushes round the foot of the trunk ---------- */
// Each clump is x, z and a size; the lantern stands in the gap front left.
export const SHRUBS = [[0.48, 0.26, 1], [0.6, -0.24, 0.8], [0.18, 0.5, 0.6], [-0.76, 0.02, 0.8], [-0.48, -0.34, 0.95], [0.1, -0.52, 0.9]];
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
      const g = new IcosahedronGeometry(r, 0).rotateY(rnd() * 3).rotateX(rnd() * 0.6);
      g.scale(1, 0.75 + rnd() * 0.2, 1);
      g.translate(x + Math.cos(a) * d, r * (i ? 0.4 : 0.55), z + Math.sin(a) * d);
      g.setAttribute('aTone', new Float32BufferAttribute(new Array(g.attributes.position.count).fill(rnd()), 1));
      lumps.push(g);
    }
  }
  const m = new Mesh(mergeGeometries(lumps), mat);
  lumps.forEach(g => g.dispose());
  return m;
}
