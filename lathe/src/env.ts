// A soft room for reflections: no file, built from boxes at start.
import { Mesh, PMREMGenerator, type Object3D, type Texture, type WebGLRenderTarget } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

function bake(): WebGLRenderTarget {
  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  return rt;
}
export let room: Texture = bake().texture;

// A lost context empties the baked room.
// Bake it again and give it to every material that held the old one.
// The old target is not disposed: its objects died with the old context.
export function rebake(scene: Object3D) {
  const old = room;
  room = bake().texture;
  scene.traverse(o => {
    if (!(o instanceof Mesh)) return;
    for (const m of [o.material].flat()) if (m.envMap === old) m.envMap = room;
  });
}
