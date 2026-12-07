// Droplets that jump at each touch.
import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { scene } from './world.ts';

const MAX = 400;
const pos = new Float32Array(MAX * 3).fill(-10);
const vel = new Float32Array(MAX * 3);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
const points = new Points(geo, new PointsMaterial({ color: 0xffd8bc, size: 0.018, transparent: true, opacity: 0.85 }));
points.frustumCulled = false;
scene.add(points);
let next = 0, alive = 0;

// up is the droplet speed upward; fx and fz carry the stone's way forward.
export function splash(x: number, z: number, count: number, up: number, fx: number, fz: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, out = Math.random() * 0.45;
    pos.set([x + Math.cos(a) * 0.05, 0.001, z + Math.sin(a) * 0.05], next * 3);
    vel.set([Math.cos(a) * out + fx * Math.random(), up * (0.35 + 0.65 * Math.random()), Math.sin(a) * out + fz * Math.random()], next * 3);
    next = (next + 1) % MAX;
  }
  geo.attributes.position.needsUpdate = true;
}
export function stepSplash(dt: number) {
  alive = 0;
  for (let i = 0; i < MAX * 3; i += 3) {
    if (pos[i + 1] <= -1) continue;
    vel[i + 1] -= 9.8 * dt;
    pos[i] += vel[i] * dt;
    pos[i + 1] += vel[i + 1] * dt;
    pos[i + 2] += vel[i + 2] * dt;
    // A droplet that falls back leaves the pool.
    if (pos[i + 1] < 0) pos[i + 1] = -10; else alive++;
  }
  geo.attributes.position.needsUpdate = true;
}
export const splashing = () => alive > 0;
export function clearSplash() { pos.fill(-10); alive = 0; geo.attributes.position.needsUpdate = true; }
