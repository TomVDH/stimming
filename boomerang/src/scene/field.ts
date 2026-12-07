// The field: mown grass, loose tufts, fence posts and the far trees.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide,
  IcosahedronGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace,
} from 'three';
import { scene } from './world.ts';

// A fixed seed keeps the field the same on each visit.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function turfTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6d7a34';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    g.fillStyle = `hsl(${52 + rnd() * 40} ${35 + rnd() * 25}% ${22 + rnd() * 24}% / 0.5)`;
    g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 2 + rnd() * 6);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(90, 90);
  t.anisotropy = 8;
  return t;
}

const ground = new Mesh(new CircleGeometry(220, 64), new MeshStandardMaterial({ map: turfTexture(), roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.userData.noCast = true;
scene.add(ground);

const dummy = new Object3D();
const tint = new Color();

// One tuft is five thin blades.
function tuftGeometry(): BufferGeometry {
  const pts: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = Math.cos(a) * 0.04, z = Math.sin(a) * 0.04;
    pts.push(x - 0.008, 0, z, x + 0.008, 0, z, x * 2.4, 0.09 + (i % 3) * 0.025, z * 2.4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
  // Blades take the ground's light, so none turn black.
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pts.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
const TUFTS = 7000;
const tufts = new InstancedMesh(tuftGeometry(), new MeshStandardMaterial({ roughness: 1, side: DoubleSide }), TUFTS);
for (let i = 0; i < TUFTS; i++) {
  // Tufts are dense at the thrower's feet.
  const r = 0.6 + rnd() ** 1.7 * 30, a = rnd() * Math.PI * 2;
  dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  dummy.rotation.set(0, rnd() * 6, 0);
  dummy.scale.setScalar(0.6 + rnd() * 0.9);
  dummy.updateMatrix();
  tufts.setMatrixAt(i, dummy.matrix);
  tufts.setColorAt(i, tint.setHSL(0.16 + rnd() * 0.07, 0.45, 0.24 + rnd() * 0.14));
}
tufts.userData.noCast = true;
scene.add(tufts);

const POSTS = 40;
const posts = new InstancedMesh(new CylinderGeometry(0.07, 0.08, 1.1, 7), new MeshStandardMaterial({ color: 0x7a6248, roughness: 0.95 }), POSTS);
for (let i = 0; i < POSTS; i++) {
  const a = (i / POSTS) * Math.PI * 2;
  dummy.position.set(Math.cos(a) * 31, 0.55, Math.sin(a) * 31);
  dummy.rotation.set((rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.08);
  dummy.scale.setScalar(1);
  dummy.updateMatrix();
  posts.setMatrixAt(i, dummy.matrix);
}
scene.add(posts);

const TREES = 170;
const trunks = new InstancedMesh(new CylinderGeometry(0.2, 0.32, 3, 6), new MeshStandardMaterial({ color: 0x4d3a29, roughness: 1 }), TREES);
const crowns = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshStandardMaterial({ roughness: 1, flatShading: true }), TREES);
for (let i = 0; i < TREES; i++) {
  const a = (i / TREES) * Math.PI * 2 + rnd() * 0.05, r = 40 + rnd() * 30, s = 0.7 + rnd() * 0.8;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  dummy.rotation.set(0, rnd() * 6, 0);
  dummy.position.set(x, 1.5 * s, z);
  dummy.scale.setScalar(s);
  dummy.updateMatrix();
  trunks.setMatrixAt(i, dummy.matrix);
  dummy.position.y = 4.4 * s;
  dummy.scale.set(2.2 * s, 2.6 * s, 2.2 * s);
  dummy.updateMatrix();
  crowns.setMatrixAt(i, dummy.matrix);
  crowns.setColorAt(i, tint.setHSL(0.2 + rnd() * 0.08, 0.38, 0.16 + rnd() * 0.1));
}
scene.add(trunks, crowns);
