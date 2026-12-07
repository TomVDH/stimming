// The metal hand sharpener: a waisted block, its bore, blade and screw.
import { CircleGeometry, CylinderGeometry, ExtrudeGeometry, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { brushed } from '../textures.ts';
import { AXIS_Y, rig, SLOT } from './world.ts';

const brush = brushed();
brush.repeat.set(0.55, 0.9);
const body = new MeshStandardMaterial({ color: 0xd9d4c9, metalness: 1, roughness: 0.4, roughnessMap: brush });
const steel = new MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.34, roughnessMap: brush });
const bright = new MeshStandardMaterial({ color: 0xf0efea, metalness: 1, roughness: 0.16 });
const dark = new MeshStandardMaterial({ color: 0x14110d, roughness: 0.85 });

function add(geo: BufferGeometry, m: MeshStandardMaterial, x: number, y: number, z: number) {
  const mesh = new Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  rig.add(mesh);
  return mesh;
}

// Half the depth at x: the sides curve in for the fingers.
const HALF = 1.3;
const waist = (x: number) => 0.84 - (Math.abs(x) < 1.1 ? 0.17 * Math.cos(Math.PI * x / 2.2) ** 2 : 0);
const plan = new Shape();
for (let i = 0; i <= 40; i++) {
  const x = -HALF + HALF * i / 20;
  if (i) plan.lineTo(x, waist(x)); else plan.moveTo(x, waist(x));
}
for (let i = 40; i >= 0; i--) {
  const x = -HALF + HALF * i / 20;
  plan.lineTo(x, -waist(x));
}
const BEVEL = 0.1;
const block = new ExtrudeGeometry(plan, { depth: 1.4 - 2 * BEVEL, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 4, curveSegments: 8 });
// The outline lies flat and rises to the top.
block.rotateX(-Math.PI / 2);
add(block, body, 0, AXIS_Y - 0.7 + BEVEL, 0);

// Milled grip ridges follow the curve.
const ridge = new RoundedBoxGeometry(0.08, 0.92, 0.07, 2, 0.03);
for (let i = 0; i < 7; i++) {
  const x = -0.66 + i * 0.22;
  for (const side of [1, -1]) {
    const m = add(ridge, body, x, AXIS_Y, side * waist(x));
    m.rotation.y = -side * Math.atan((waist(x + 0.01) - waist(x - 0.01)) / 0.02);
  }
}

// The way in: a dark bore in a countersunk ring.
add(new CircleGeometry(0.45, 40), dark, HALF + 0.004, AXIS_Y, 0).rotation.y = Math.PI / 2;
add(new TorusGeometry(0.47, 0.06, 12, 48), bright, HALF, AXIS_Y, 0).rotation.y = Math.PI / 2;

// The slot, the blade with its honed edge, and the screw.
const top = AXIS_Y + 0.7;
add(new RoundedBoxGeometry(1.95, 0.02, 0.16, 1, 0.005), dark, SLOT.x + 0.1, top + 0.004, SLOT.z + 0.03);
add(new RoundedBoxGeometry(1.95, 0.09, 0.66, 2, 0.025), steel, SLOT.x + 0.1, top + 0.045, SLOT.z - 0.38);
add(new RoundedBoxGeometry(1.9, 0.025, 0.1, 1, 0.008), bright, SLOT.x + 0.1, top + 0.062, SLOT.z - 0.05).rotation.x = 0.3;
const sx = SLOT.x + 0.1, sz = SLOT.z - 0.4;
add(new CylinderGeometry(0.22, 0.22, 0.05, 32), steel, sx, top + 0.11, sz);
add(new SphereGeometry(0.19, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), bright, sx, top + 0.125, sz).scale.y = 0.45;
for (const turn of [0.6, 0.6 + Math.PI / 2]) add(new RoundedBoxGeometry(0.24, 0.012, 0.045, 1, 0.004), dark, sx, top + 0.212, sz).rotation.y = turn;
