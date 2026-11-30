// The room: a stone floor round the coals, the fire's light from below, a soft lamp.
import { CircleGeometry, DirectionalLight, FogExp2, Group, HemisphereLight, Mesh, MeshStandardNodeMaterial, PointLight, type Scene } from 'three/webgpu';
import { POT } from './stage.ts';
import { ok } from '../color.ts';

export function createRoom(scene: Scene): Group {
  const room = new Group();
  const floor = new Mesh(new CircleGeometry(9, 64), new MeshStandardNodeMaterial({ color: ok(0.22, 0.01, 50), roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = POT.GROUND;
  room.add(floor);
  // The fire's light: warm, low, under the belly; the fire sets its colour each frame.
  const fire = new PointLight(ok(0.75, 0.17, 50), 40, 0, 2);
  fire.name = 'fireLight';
  fire.position.set(0, POT.GROUND + 0.55, 0);
  room.add(fire);
  // The lamp: a soft key from the upper back.
  const lamp = new DirectionalLight(ok(0.9, 0.03, 80), 2.5);
  lamp.position.set(-1.5, 6, -4);
  room.add(lamp);
  room.add(new HemisphereLight(ok(0.35, 0.03, 260), ok(0.2, 0.05, 40), 0.25));
  // A faint warm haze softens the far floor.
  scene.fog = new FogExp2(ok(0.07, 0.01, 40), 0.03);
  return room;
}
