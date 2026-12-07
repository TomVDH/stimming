// A soft room for reflections: no file, built at start.
import { PMREMGenerator, type Scene, type WebGLRenderTarget } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

function bake(): WebGLRenderTarget {
  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  return rt;
}
// A lost context empties the room, so a restore bakes it again.
export function lightRoom(scene: Scene) {
  scene.environment = bake().texture;
}
