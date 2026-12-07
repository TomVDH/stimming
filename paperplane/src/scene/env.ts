// A dusk room for reflections, built from flat panels at start.
import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from 'three';
import { renderer } from '../setup.ts';
import { scene } from './world.ts';

const room = new Scene();
room.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: 0x1a1614, side: BackSide })));
// Brightness over 1 makes a panel act as a light source.
function panel(colour: number, power: number, w: number, h: number, x: number, y: number, z: number) {
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power) }));
  m.position.set(x, y, z);
  m.lookAt(0, 0, 0);
  room.add(m);
}
panel(0x6f8ccc, 1.2, 12, 6, 0, 9.5, 0);
panel(0xf0a060, 1.6, 6, 8, 9.5, 1, 0);
for (const x of [-6, 0, 6]) panel(0xffc080, 5, 1.2, 1.2, x, 3, -9);

const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(room, 0.04).texture;
scene.environmentIntensity = 0.7;
pmrem.dispose();
