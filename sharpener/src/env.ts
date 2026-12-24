// A soft room for the metal to reflect, built at start.
import { PMREMGenerator, type Scene } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

// A lost context empties the room, so a restore bakes it again.
export function bake(scene: Scene) {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // r187 drops the room 3.5 units; 0 keeps the first look.
  room.position.y = 0;
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
}
