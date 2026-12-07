// The place round the belts: the dock wall and the quiet clutter.
import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import { block, mat, rod, scene } from './world.ts';
import { kraft, paint, rnd } from './tex.ts';
import { bake } from './merge.ts';

const WALL_Z = -7.05;
const still = new Group();
const sheet = mat(0x39434f, 0.55, 0.45);
const iron = mat(0x2b3038, 0.5, 0.75);
const white = mat(0xb9bcc0, 0.6);
const wood = mat(0x7a6041, 0.9);
// Clutter stays plain card, so no box looks like a parcel to sort.
const card = [0, 1].map(i => new MeshStandardMaterial({ map: kraft(i ? '#8d7254' : '#77603f'), roughness: 0.92 }));

// The corrugated wall, with a gap for the dock door.
const DOOR = { x: -4.6, w: 3.0, open: 1.15, h: 3.4 };
const left = DOOR.x - DOOR.w / 2, right = DOOR.x + DOOR.w / 2;
still.add(
  block(left + 24, 5, 0.2, sheet, (left - 24) / 2, 2.5, WALL_Z - 0.1),
  block(24 - right, 5, 0.2, sheet, (right + 24) / 2, 2.5, WALL_Z - 0.1),
  block(DOOR.w, 5 - DOOR.h, 0.2, sheet, DOOR.x, (5 + DOOR.h) / 2, WALL_Z - 0.1),
);
for (let x = -18; x <= 18; x += 0.42) {
  if (x > left - 0.1 && x < right + 0.1) continue;
  still.add(block(0.16, 5, 0.07, sheet, x, 2.5, WALL_Z + 0.02));
}
still.add(block(36, 0.28, 0.16, iron, 0, 0.14, WALL_Z + 0.05));
// The roll door hangs part open over the night.
for (let y = DOOR.open; y < DOOR.h; y += 0.26) still.add(block(DOOR.w, 0.23, 0.08, white, DOOR.x, y + 0.13, WALL_Z - 0.02));
still.add(
  block(DOOR.w, 0.09, 0.12, iron, DOOR.x, DOOR.open, WALL_Z),
  block(0.14, DOOR.h, 0.18, iron, left, DOOR.h / 2, WALL_Z + 0.03),
  block(0.14, DOOR.h, 0.18, iron, right, DOOR.h / 2, WALL_Z + 0.03),
);
const night = new Mesh(new PlaneGeometry(DOOR.w, DOOR.open), new MeshBasicMaterial({
  map: paint(256, 96, g => {
    const sky = g.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, '#0b1430'); sky.addColorStop(1, '#1d2b46');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 96);
    // A parked van's back and its two tail lights.
    g.fillStyle = '#070a12'; g.fillRect(70, 14, 116, 64);
    g.fillStyle = '#b4452f'; g.fillRect(76, 56, 8, 14); g.fillRect(172, 56, 8, 14);
    g.fillStyle = '#05070c'; g.fillRect(80, 78, 18, 14); g.fillRect(158, 78, 18, 14);
  }),
}));
night.position.set(DOOR.x, DOOR.open / 2, WALL_Z - 0.18);
scene.add(night);
const spill = new PointLight(0x5f7fc4, 5, 6, 2);
spill.position.set(DOOR.x, 0.9, WALL_Z + 0.5);
scene.add(spill);
// Two short posts guard the door.
for (const x of [left - 0.25, right + 0.25]) {
  still.add(rod([x, 0, WALL_Z + 0.55], [x, 0.9, WALL_Z + 0.55], 0.1, white), rod([x, 0.55, WALL_Z + 0.55], [x, 0.7, WALL_Z + 0.55], 0.104, iron));
}

// A pallet with a stack of boxes.
function pallet(x: number, z: number, turn: number, layers: number) {
  const g = new Group();
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  for (let i = 0; i < 6; i++) g.add(block(0.17, 0.05, 1.2, wood, -0.55 + i * 0.22, 0.16, 0));
  for (const dz of [-0.5, 0, 0.5]) g.add(block(1.3, 0.12, 0.14, wood, 0, 0.07, dz));
  for (let l = 0; l < layers; l++) for (const bx of [-0.32, 0.32]) for (const bz of [-0.29, 0.29]) {
    if (l === layers - 1 && rnd() < 0.4) continue;
    const b = block(0.58 + rnd() * 0.05, 0.42, 0.52 + rnd() * 0.05, card[(l + (bx > 0 ? 1 : 0)) % 2], bx, 0.4 + l * 0.43, bz);
    b.rotation.y = (rnd() - 0.5) * 0.12;
    g.add(b);
  }
  still.add(g);
}
pallet(-6.3, -3.9, 0.15, 3);
pallet(-6.0, -1.9, -0.1, 2);
pallet(-7.9, -3.0, 0.05, 1);
pallet(3.6, -5.9, -0.2, 2);

// A rack along the right side.
const RACK = { x: 6.5, z0: -5.4, z1: -0.6, w: 0.9 };
for (let z = RACK.z0; z <= RACK.z1 + 0.01; z += 1.6) for (const dx of [-RACK.w / 2, RACK.w / 2]) {
  still.add(block(0.08, 2.3, 0.08, iron, RACK.x + dx, 1.15, z));
}
for (const y of [0.35, 1.2, 2.05]) {
  still.add(block(RACK.w, 0.06, RACK.z1 - RACK.z0, iron, RACK.x, y, (RACK.z0 + RACK.z1) / 2));
  for (let z = RACK.z0 + 0.4; z < RACK.z1 - 0.2; z += 0.62) {
    if (rnd() < 0.25) continue;
    const h = 0.24 + rnd() * 0.3;
    still.add(block(0.55 + rnd() * 0.2, h, 0.46, card[rnd() < 0.5 ? 0 : 1], RACK.x, y + 0.03 + h / 2, z));
  }
}

// A hand truck rests near the front left.
const hx = -5.1, hz = 3.3;
for (const dx of [-0.26, 0.26]) {
  still.add(
    rod([hx + dx, 0.12, hz], [hx + dx, 1.3, hz - 0.45], 0.035, iron),
    rod([hx + dx * 1.25, 0.14, hz - 0.06], [hx + dx * 1.45, 0.14, hz - 0.06], 0.14, mat(0x101113, 0.85)),
  );
}
for (const t of [0.3, 0.65, 1]) still.add(rod([hx - 0.26, 0.12 + 1.18 * t, hz - 0.45 * t], [hx + 0.26, 0.12 + 1.18 * t, hz - 0.45 * t], 0.025, iron));
still.add(block(0.6, 0.04, 0.36, iron, hx, 0.03, hz + 0.18));

// A packing bench stands at the front right.
const bx = 5.9, bz = 4.2;
still.add(block(1.7, 0.08, 0.85, wood, bx, 0.9, bz));
for (const dx of [-0.75, 0.75]) for (const dz of [-0.34, 0.34]) still.add(block(0.08, 0.88, 0.08, iron, bx + dx, 0.44, bz + dz));
still.add(
  block(0.5, 0.3, 0.42, card[1], bx - 0.4, 1.09, bz - 0.05),
  block(0.3, 0.1, 0.18, iron, bx + 0.35, 0.99, bz + 0.1),
  rod([bx + 0.62, 0.94, bz - 0.2], [bx + 0.62, 1.04, bz - 0.2], 0.13, card[0]),
);
bake(still, scene);
