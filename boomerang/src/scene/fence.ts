// A weathered post and rail fence round the field.
import { BoxGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { scene } from './world.ts';
import { rnd } from './rand.ts';

const RADIUS = 31;
const POSTS = 66;
const wood = new MeshStandardMaterial({ color: 0x8a7257, roughness: 0.95 });
const dummy = new Object3D();

const posts = new InstancedMesh(new BoxGeometry(0.13, 1.15, 0.13), wood, POSTS);
const rails = new InstancedMesh(new BoxGeometry(1, 0.1, 0.045), wood, POSTS * 2);
const span = (Math.PI * 2) / POSTS;
for (let i = 0; i < POSTS; i++) {
  const a = i * span;
  dummy.position.set(Math.cos(a) * RADIUS, 0.55, Math.sin(a) * RADIUS);
  dummy.rotation.set((rnd() - 0.5) * 0.07, -a, (rnd() - 0.5) * 0.07);
  dummy.scale.setScalar(1);
  dummy.updateMatrix();
  posts.setMatrixAt(i, dummy.matrix);
  // Each rail is a chord from this post to the next.
  const m = a + span / 2, chord = 2 * RADIUS * Math.sin(span / 2);
  for (let k = 0; k < 2; k++) {
    dummy.position.set(Math.cos(m) * RADIUS * Math.cos(span / 2), 0.45 + k * 0.45, Math.sin(m) * RADIUS * Math.cos(span / 2));
    dummy.rotation.set(0, Math.PI / 2 - m, (rnd() - 0.5) * 0.03);
    dummy.scale.set(chord, 1, 1);
    dummy.updateMatrix();
    rails.setMatrixAt(i * 2 + k, dummy.matrix);
  }
}
scene.add(posts, rails);
