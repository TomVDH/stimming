// The reflections: a dim hall with bright skylight bars, baked once.
import {
  BackSide, BoxGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene,
} from 'three';
import { renderer } from '../setup.ts';

export function lightHall(target: Scene) {
  const room = new Scene();
  const shell = new Mesh(new BoxGeometry(40, 20, 60), new MeshBasicMaterial({ color: 0x3a3f49, side: BackSide }));
  const floor = new Mesh(new PlaneGeometry(40, 60), new MeshBasicMaterial({ color: 0x5a544c }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -9.9;
  room.add(shell, floor);
  const bright = new MeshBasicMaterial({ color: 0xffffff });
  bright.color.multiplyScalar(5);
  for (let z = -26; z <= 26; z += 9) {
    const bar = new Mesh(new PlaneGeometry(38, 2.4), bright);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 9.9, z);
    room.add(bar);
  }
  const window = new MeshBasicMaterial({ color: 0xcfe0ff });
  window.color.multiplyScalar(2.2);
  for (const side of [-1, 1]) {
    const w = new Mesh(new PlaneGeometry(58, 5), window);
    w.rotation.y = -side * Math.PI / 2;
    w.position.set(side * 19.9, 2, 0);
    room.add(w);
  }
  const pmrem = new PMREMGenerator(renderer);
  target.environment = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
}
