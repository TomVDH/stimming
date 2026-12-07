// A dark room with one warm lamp, baked for reflections. No file.
import {
  BackSide, CircleGeometry, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry,
  Float32BufferAttribute, type Object3D, type Texture,
} from 'three';
import { renderer } from './setup.ts';

function studio(): Scene {
  const s = new Scene();
  // The walls: warm below, from the table, and dark above.
  const dome = new SphereGeometry(10, 32, 24);
  const p = dome.getAttribute('position');
  const col: number[] = [];
  const low = new Color(0.16, 0.085, 0.04), high = new Color(0.035, 0.03, 0.032), c = new Color();
  for (let i = 0; i < p.count; i++) {
    c.lerpColors(low, high, Math.min(1, Math.max(0, p.getY(i) / 10 + 0.5)));
    col.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new Float32BufferAttribute(col, 3));
  s.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  const glow = (geo: CircleGeometry | PlaneGeometry, colour: Color, x: number, y: number, z: number) => {
    const m = new Mesh(geo, new MeshBasicMaterial({ color: colour }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  // The lamp, a dim window at the front right, and a soft ceiling.
  glow(new CircleGeometry(1.1, 24), new Color(1, 0.76, 0.48).multiplyScalar(14), -4.5, 5, -2.4);
  glow(new PlaneGeometry(2.2, 3.4), new Color(0.55, 0.68, 0.9).multiplyScalar(1.3), 6.5, 3, 4);
  glow(new PlaneGeometry(7, 4), new Color(0.5, 0.42, 0.34), 0.5, 8, 1);
  return s;
}
function bake(): Texture {
  const pmrem = new PMREMGenerator(renderer);
  const rt = pmrem.fromScene(studio(), 0.02);
  pmrem.dispose();
  return rt.texture;
}
export let room: Texture = bake();

// A lost context empties the baked room.
// Bake it again and give it to every material that held it.
export function rebake(scene: Object3D) {
  const old = room;
  room = bake();
  scene.traverse(o => {
    if (!(o instanceof Mesh)) return;
    for (const m of [o.material].flat()) if (m.envMap === old) m.envMap = room;
  });
}
