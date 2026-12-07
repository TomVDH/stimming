// The scene, the camera, the night light and the shared shapes.
import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, Vector3, type Material,
} from 'three';
import { lightRoom } from '../env.ts';

// The top of every belt, over the floor.
export const BELT_Y = 0.9;

export const scene = new Scene();
scene.background = new Color(0x0d1119);
// The far wall softens into the night haze.
scene.fog = new Fog(0x121722, 20, 40);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.5, 80);
lightRoom(scene);
scene.environmentIntensity = 0.22;

export const fill = new HemisphereLight(0x9db4e4, 0x3a2e22, 0.65);
// A cool key from the high front left casts the soft shadows.
export const key = new DirectionalLight(0xd6e0ff, 1.0);
key.position.set(-5, 11, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 4;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
const cam = key.shadow.camera;
cam.left = -10; cam.right = 10; cam.top = 11; cam.bottom = -11;
scene.add(fill, key);

export const mat = (color: number, roughness = 0.8, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
// One shared box and rod; every part scales them.
export const BOX = new BoxGeometry(1, 1, 1);
const ROD = new CylinderGeometry(1, 1, 1, 12);
function shadowed(m: Mesh) {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function block(w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0) {
  const b = new Mesh(BOX, m);
  b.scale.set(w, h, d);
  b.position.set(x, y, z);
  return shadowed(b);
}
// A round rod from a to b.
const UP = new Vector3(0, 1, 0);
export function rod(a: [number, number, number], b: [number, number, number], r: number, m: Material) {
  const from = new Vector3(...a), d = new Vector3(...b).sub(from);
  const c = new Mesh(ROD, m);
  c.scale.set(r, d.length(), r);
  c.position.copy(from).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(UP, d.normalize());
  return shadowed(c);
}
