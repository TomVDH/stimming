// A soft room for the metal to reflect, built at start.
import { PMREMGenerator, type Scene } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

// A lost context empties the room, so a restore bakes it again.
export function bake(scene: Scene) {
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
}
