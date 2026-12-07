// A soft room for reflections: no file, built from boxes at start.
import { PMREMGenerator, type MeshStandardMaterial, type Texture } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

function bake(): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  return rt.texture;
}
export let room: Texture = bake();

// A lost context empties the baked room, so bake it again.
export function rebake(m: MeshStandardMaterial) {
  room = bake();
  m.envMap = room;
}
