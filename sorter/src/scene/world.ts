// The scene, the camera, the night light and the floor.
import { BoxGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene } from 'three';

// The top of every belt, over the floor.
export const BELT_Y = 0.9;

export const scene = new Scene();
scene.background = new Color(0x12151c);
// The far end of the hub fades into the night.
scene.fog = new Fog(0x12151c, 19, 34);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.5, 80);

export const fill = new HemisphereLight(0xb4c6ea, 0x4a3c30, 1.7);
// One key from the high front left casts the soft shadows.
export const key = new DirectionalLight(0xffe2bd, 2.2);
key.position.set(-4, 10, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 4;
key.shadow.bias = -0.0004;
const cam = key.shadow.camera;
cam.left = -8; cam.right = 8; cam.top = 9; cam.bottom = -9;
scene.add(fill, key);

// One shared box; every block scales it.
export const BOX = new BoxGeometry(1, 1, 1);
export const mat = (color: number, roughness = 0.8, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
export function block(w: number, h: number, d: number, m: MeshStandardMaterial, x = 0, y = 0, z = 0) {
  const b = new Mesh(BOX, m);
  b.scale.set(w, h, d);
  b.position.set(x, y, z);
  b.castShadow = true;
  b.receiveShadow = true;
  return b;
}

const floor = new Mesh(new PlaneGeometry(60, 60), mat(0x474a50, 0.95));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
