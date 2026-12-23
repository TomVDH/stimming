// The tower's walls and ground, in grey blocks. The frame is steel.ts.
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { scene } from './world.ts';
import { BAY, STREET, tall, X0, zr } from './dims.ts';

const W = -2 * X0;
const mat = (c: number, rough = 0.8, metal = 0) => new MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const concrete = mat(0x8a8780, 0.95);
const box = (w: number, h: number, d: number, m: MeshStandardMaterial, x: number, y: number, z: number) => {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  scene.add(o);
};

// The ground: a pit under the tower, the street to each side.
const ROAD = 60;
box(W, 0.4, BAY.D + 2, concrete, 0, -0.2, 0);
box(ROAD, 0.4, 14, concrete, X0 - ROAD / 2, STREET - 0.2, 0);
box(ROAD, 0.4, 14, concrete, -X0 + ROAD / 2, STREET - 0.2, 0);

// The back wall, the right wall, and the left wall over the exit door.
box(W, tall, 0.2, concrete, 0, tall / 2, zr - 0.2);
box(0.2, tall, BAY.D, concrete, -X0 + 0.2, tall / 2, 0);
box(0.2, tall - BAY.H, BAY.D, concrete, X0 - 0.2, BAY.H + (tall - BAY.H) / 2, 0);
box(W + 0.6, 0.3, BAY.D + 0.6, concrete, 0, tall + 0.15, -0.1);
