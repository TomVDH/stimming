// Three work lamps on posts beside the belt.
import { ConeGeometry, DoubleSide, Mesh, MeshBasicMaterial, SphereGeometry, SpotLight } from 'three';
import { block, mat, scene } from './world.ts';

export const LAMPS: SpotLight[] = [];
const iron = mat(0x2c3038, 0.5, 0.7);
const shade = mat(0x3d4a45, 0.45, 0.6);
shade.side = DoubleSide;
const glow = new MeshBasicMaterial({ color: 0xffe0ac });

// foot: where the post stands. aim: what the lamp lights.
function lamp(foot: [number, number], aim: [number, number], power: number) {
  const [x, z] = foot;
  const hx = x + (aim[0] - x) * 0.25, hz = z + (aim[1] - z) * 0.25, y = 2.7;
  scene.add(block(0.09, y + 0.15, 0.09, iron, x, (y + 0.15) / 2, z));
  const reach = block(0.06, 0.06, Math.hypot(hx - x, hz - z), iron, (x + hx) / 2, y + 0.15, (z + hz) / 2);
  reach.rotation.y = Math.atan2(hx - x, hz - z);
  const hood = new Mesh(new ConeGeometry(0.3, 0.28, 24, 1, true), shade);
  hood.position.set(hx, y, hz);
  const bulb = new Mesh(new SphereGeometry(0.09, 16, 12), glow);
  bulb.position.set(hx, y - 0.1, hz);
  const light = new SpotLight(0xffbf73, power, 0, 0.85, 0.8, 2);
  light.position.copy(bulb.position);
  light.target.position.set(aim[0], 0, aim[1]);
  scene.add(reach, hood, bulb, light, light.target);
  LAMPS.push(light);
}
lamp([1.9, -3.0], [0, -1.4], 26);
lamp([2.5, -0.3], [0, 1.8], 26);
lamp([2.2, -6.2], [0, -4.8], 16);
