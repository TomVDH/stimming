// Street trees. All leaves are one instanced mesh.
import { BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { box, matt, painted, skin, concrete, weld } from './steel.ts';
import { scene } from './world.ts';
import { STREET } from './dims.ts';

let seed = 5;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const wide = (v: number) => (rnd() * 2 - 1) * v;

const LEAVES = 2000, wood: BufferGeometry[] = [], beds: BufferGeometry[] = [], rims: BufferGeometry[] = [];
const up = new Vector3(0, 1, 0), at = new Matrix4(), turn = new Quaternion(), size = new Vector3(), hue = new Color();

// A limb from a to b, thinner at its end.
function limb(a: Vector3, b: Vector3, r: number, end: number) {
  const way = b.clone().sub(a), g = new CylinderGeometry(end, r, way.length(), 7, 1, true);
  wood.push(g.applyQuaternion(turn.setFromUnitVectors(up, way.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
}
/** Plants the trees: each has its x, its z and its height in metres. */
export function plant(spots: [number, number, number][]) {
  const leaves = new InstancedMesh(new PlaneGeometry(0.21, 0.13), new MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.75, side: DoubleSide }), spots.length * LEAVES);
  let n = 0;
  for (const [x, z, tall] of spots) {
    const foot = new Vector3(x, STREET, z), fork = new Vector3(x + wide(0.15), STREET + tall * 0.36, z + wide(0.15));
    limb(foot, fork, 0.17, 0.12);
    // Each branch ends in a cloud of leaves.
    const clouds = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4 + wide(0.3), out = i ? tall * (0.14 + 0.13 * rnd()) : 0, y = STREET + tall * (i ? 0.5 + 0.36 * rnd() : 0.88);
      const end = new Vector3(x + Math.cos(a) * out, y, z + Math.sin(a) * out);
      limb(fork, end, 0.07, 0.02);
      return { end, r: tall * (0.12 + 0.05 * rnd()) };
    });
    const tone = rnd();
    for (let i = 0; i < LEAVES; i++) {
      const { end, r } = clouds[i % clouds.length], way = new Vector3(wide(1), wide(1), wide(1)).normalize(), deep = Math.cbrt(rnd());
      turn.set(wide(1), wide(1), wide(1), wide(1)).normalize();
      leaves.setMatrixAt(n, at.compose(way.multiplyScalar(r * deep).multiply(size.set(1.15, 0.8, 1.15)).add(end), turn, size.setScalar(0.7 + 0.6 * rnd())));
      leaves.setColorAt(n++, hue.setHSL(0.24 + 0.05 * tone + wide(0.02), 0.34, 0.17 + 0.1 * deep * rnd()));
    }
    // A square bed in the pavement.
    box(beds, 1.3, 0.05, 1.3, x, STREET + 0.02, z);
    for (const s of [-1, 1]) { box(rims, 1.42, 0.09, 0.06, x, STREET + 0.045, z + s * 0.68); box(rims, 0.06, 0.09, 1.42, x + s * 0.68, STREET + 0.045, z); }
  }
  leaves.frustumCulled = false;
  scene.add(leaves);
  weld(wood, new MeshStandardNodeMaterial({ color: 0x4c4036, roughness: 0.95 }));
  weld(beds, skin(new MeshStandardNodeMaterial({ color: 0x2d241b }), matt(concrete(0.7, 1.5, 0.6))));
  weld(rims, painted);
}
