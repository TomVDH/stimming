// The near shore: a bank of wet gravel under the thrower.
import { Color, IcosahedronGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry } from 'three';
import { scene } from './world.ts';

// A fixed seed gives the same beach on every visit.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The water's edge wanders left to right.
const edge = (x: number) => -2.05 - 0.22 * Math.sin(x * 1.3 + 0.8) - 0.1 * Math.sin(x * 3.7);

// The bank rises fast out of the water, then levels off.
const rise = (k: number) => -0.012 + 0.2 * Math.sqrt(k);

const bank = new PlaneGeometry(16, 1, 96, 8);
bank.rotateX(-Math.PI / 2);
const pos = bank.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), k = pos.getZ(i) + 0.5;
  const z = edge(x) + k * (3 - edge(x));
  pos.setXYZ(i, x, rise(k), z);
}
bank.computeVertexNormals();
scene.add(new Mesh(bank, new MeshStandardMaterial({ color: 0x3a3028, roughness: 0.85 })));

const COUNT = 1600;
const stones = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshStandardMaterial({ roughness: 0.7 }), COUNT);
const o = new Object3D();
const tint = new Color();
for (let i = 0; i < COUNT; i++) {
  const x = (rnd() - 0.5) * 9, k = rnd() * rnd() * 0.9;
  const z = edge(x) - 0.04 + k * (3 - edge(x));
  const s = 0.012 + 0.035 * rnd() * rnd();
  o.position.set(x, rise(k) + s * 0.15, z);
  o.rotation.set(rnd() * 0.5, rnd() * 6.3, rnd() * 0.5);
  o.scale.set(s * (1 + rnd() * 0.6), s * 0.45, s);
  o.updateMatrix();
  stones.setMatrixAt(i, o.matrix);
  stones.setColorAt(i, tint.setHSL(0.06 + rnd() * 0.06, 0.12, 0.09 + rnd() * 0.16));
}
scene.add(stones);
