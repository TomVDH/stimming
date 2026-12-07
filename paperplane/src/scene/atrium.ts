// The atrium, blocked in: stone floor, back wall, galleries, windows and lamps.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, RepeatWrapping, SphereGeometry, SRGBColorSpace,
} from 'three';
import type { Material } from 'three';
import { DECK, ROOM } from '../glide.ts';
import { scene } from './world.ts';

// A slab pattern, drawn in code: four stones with fine joints.
function slabs() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4c4740';
  g.fillRect(0, 0, 256, 256);
  ['#8d857a', '#837b71', '#878078', '#918a7e'].forEach((tone, i) => {
    g.fillStyle = tone;
    g.fillRect((i % 2) * 128 + 1, Math.floor(i / 2) * 128 + 1, 126, 126);
  });
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const matte = (color: number, roughness = 0.85) => new MeshStandardMaterial({ color, roughness });
const stone = matte(0x6d665e);
const plaster = matte(0x55525a, 0.95);
const oak = matte(0x6b4a30, 0.6);
const iron = matte(0x23242a, 0.5);
const glass = new MeshBasicMaterial({ color: 0x33466e });
const office = new MeshBasicMaterial({ color: 0xb98a52 });
const bulb = new MeshBasicMaterial({ color: 0xffe0b0 });

function box(w: number, h: number, d: number, m: Material, x: number, y: number, z: number, cast = true) {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  scene.add(o);
  return o;
}

const LONG = ROOM.x1 - ROOM.x0 + 16;
const MID = (ROOM.x1 + ROOM.x0) / 2;
const BACK = -ROOM.z - 0.5;

// One texture tile covers 2.4 m.
const map = slabs();
map.repeat.set(LONG / 2.4, 30 / 2.4);
const ground = new Mesh(new PlaneGeometry(LONG, 30).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map, roughness: 0.55 }));
ground.position.set(MID, 0, 0);
ground.receiveShadow = true;
scene.add(ground);

// The back wall, the far wall and the wall behind the thrower.
box(LONG, 22, 0.4, plaster, MID, 11, BACK - 0.2, false);
box(0.4, 22, 18, plaster, ROOM.x1 + 0.4, 11, 0, false);
box(0.4, 22, 18, plaster, ROOM.x0 - 0.4, 11, 0, false);

// Office floors run along the back wall, with a rail and lit or dark glass.
for (const y of [4.2, 8.4, 12.6]) {
  box(LONG, 0.35, 1.2, stone, MID, y, BACK + 0.6);
  box(LONG, 0.07, 0.07, iron, MID, y + 1.1, BACK + 1.15, false);
  for (let x = ROOM.x0, i = 0; x < ROOM.x1; x += 2.2, i++) {
    box(0.05, 0.95, 0.05, iron, x, y + 0.65, BACK + 1.15, false);
    // Some offices still have a light on.
    box(1.6, 2.4, 0.05, (i * 7 + Math.round(y)) % 5 === 0 ? office : glass, x + 1.1, y + 1.6, BACK + 0.03, false);
  }
}
// Pillars stand in front of the floors.
for (let x = 3; x < ROOM.x1; x += 8.8) box(0.6, 18, 0.6, stone, x, 9, BACK + 1.5);

// The thrower's gallery: a stone deck with an oak rail post.
box(DECK.x - ROOM.x0, 0.35, 5, stone, (DECK.x + ROOM.x0) / 2, DECK.top - 0.18, 0);
box(0.45, DECK.top - 0.35, 0.45, stone, DECK.x - 0.5, (DECK.top - 0.35) / 2, -2);
box(0.1, 1, 0.1, oak, DECK.x - 0.15, DECK.top + 0.5, -2.2);
box(DECK.x - ROOM.x0, 0.09, 0.14, oak, (DECK.x + ROOM.x0) / 2, DECK.top + 1, -2.2);

// Pendant lamps hang down the atrium; every second one lights the floor.
const globe = new SphereGeometry(0.28, 20, 14);
for (let i = 0; i < 6; i++) {
  const x = 3 + i * 7.5, y = 7.6, z = -4;
  const lamp = new Mesh(globe, bulb);
  lamp.position.set(x, y, z);
  const cord = new Mesh(new CylinderGeometry(0.012, 0.012, 12, 6), iron);
  cord.position.set(x, y + 6.2, z);
  scene.add(lamp, cord);
  if (i % 2 === 0) {
    const light = new PointLight(0xffb870, 28, 14, 1.8);
    light.position.set(x, y - 0.4, z);
    scene.add(light);
  }
}

// Benches and planters give the floor a sense of scale.
for (const [x, z] of [[9, -3.8], [21, -3.2], [33, -4]]) {
  box(2.2, 0.12, 0.6, oak, x, 0.48, z);
  for (const dx of [-0.9, 0.9]) box(0.12, 0.42, 0.5, iron, x + dx, 0.21, z);
  box(0.8, 0.7, 0.8, stone, x + 2, 0.35, z);
  const bush = new Mesh(new SphereGeometry(0.55, 12, 10), matte(0x34452f, 1));
  bush.position.set(x + 2, 1.1, z);
  bush.castShadow = true;
  scene.add(bush);
}
