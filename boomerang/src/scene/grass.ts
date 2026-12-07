// Loose tufts of grass and a scatter of seed heads.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { scene } from './world.ts';
import { foliage } from './foliage.ts';
import { rnd } from './rand.ts';

// One tuft is eight bent blades, dark at the root.
function tuftGeometry(): BufferGeometry {
  const pos: number[] = [], col: number[] = [];
  const point = (x: number, y: number, z: number, shade: number) => { pos.push(x, y, z); col.push(shade, shade, shade); };
  for (let i = 0; i < 8; i++) {
    const a = rnd() * 6.283, lean = 0.03 + rnd() * 0.07, h = 0.08 + rnd() * 0.1;
    const bx = (rnd() - 0.5) * 0.09, bz = (rnd() - 0.5) * 0.09;
    const dx = Math.cos(a), dz = Math.sin(a), w = 0.006;
    const mx = bx + dx * lean * 0.4, mz = bz + dz * lean * 0.4, my = h * 0.65;
    point(bx - dz * w, 0, bz + dx * w, 0.45); point(bx + dz * w, 0, bz - dx * w, 0.45); point(mx + dz * w * 0.7, my, mz - dx * w * 0.7, 0.9);
    point(bx - dz * w, 0, bz + dx * w, 0.45); point(mx + dz * w * 0.7, my, mz - dx * w * 0.7, 0.9); point(mx - dz * w * 0.7, my, mz + dx * w * 0.7, 0.9);
    point(mx - dz * w * 0.7, my, mz + dx * w * 0.7, 0.9); point(mx + dz * w * 0.7, my, mz - dx * w * 0.7, 0.9); point(bx + dx * lean, h, bz + dz * lean, 1.3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  // Blades take the ground's light.
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

const dummy = new Object3D();
const tint = new Color();

function scatter(mesh: InstancedMesh, reach: number, set: () => void) {
  for (let i = 0; i < mesh.count; i++) {
    // Dense at the thrower's feet.
    const r = 0.5 + rnd() ** 1.6 * reach, a = rnd() * Math.PI * 2;
    dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    dummy.rotation.set(0, rnd() * 6, 0);
    set();
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tint);
  }
  mesh.userData.noCast = true;
  scene.add(mesh);
}

export const tufts = new InstancedMesh(tuftGeometry(), foliage(new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }), 0.12), 13000);
scatter(tufts, 34, () => {
  dummy.scale.setScalar(0.55 + rnd() * 0.85);
  tint.setHSL(0.15 + rnd() * 0.09, 0.5, 0.17 + rnd() * 0.12);
});

const heads = new InstancedMesh(new IcosahedronGeometry(0.009, 0), new MeshStandardMaterial({ roughness: 0.9 }), 360);
scatter(heads, 18, () => {
  dummy.position.y = 0.07 + rnd() * 0.08;
  dummy.scale.setScalar(0.7 + rnd() * 0.8);
  // Cream clover and a few buttercups.
  if (rnd() < 0.7) tint.set(0xd9d0b4); else tint.set(0xd3a52c);
});
