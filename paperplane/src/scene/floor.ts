// The polished stone floor. It lets a little of the mirrored room through.
import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { ROOM } from '../glide.ts';
import { floorStone } from './textures.ts';
import { scene } from './world.ts';

const LONG = ROOM.x1 - ROOM.x0;
const DEEP = 30;
const { colour, rough } = floorStone();
// One tile covers 4.8 metres, four slabs each way.
for (const t of [colour, rough]) t.repeat.set(LONG / 4.8, DEEP / 4.8);

const ground = new Mesh(
  new PlaneGeometry(LONG, DEEP).rotateX(-Math.PI / 2),
  new MeshStandardMaterial({ map: colour, roughnessMap: rough, roughness: 1, transparent: true, opacity: 0.8 }),
);
ground.position.set((ROOM.x0 + ROOM.x1) / 2, 0, 0);
ground.receiveShadow = true;
// The floor draws before the haze, so the haze stays on top.
ground.renderOrder = -1;
scene.add(ground);
