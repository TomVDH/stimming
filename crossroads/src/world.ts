// The scene, the camera and the light.
// The page opens as a model viewer: the signal alone on a studio stage.
// ?scene shows the crossroads at night instead.
// Units are metres. The pole stands at the origin; the approach road runs along +z.
import {
  BackSide, BoxGeometry, CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { qs, renderer } from './setup.ts';

// Tom, 2026-12-06: the lights come first, so the viewer leads for now.
export const SCENE = qs.has('scene');
export const scene = new Scene();
// The night sky near the horizon; the fog fades the fields into it.
const NIGHT = 0x0a0f17;
scene.background = new Color(SCENE ? NIGHT : 0x15171a);
if (SCENE) scene.fog = new Fog(NIGHT, 25, 170);
export const camera = new PerspectiveCamera(35, 16 / 9, 0.05, 400);

// The studio's reflections: a dark room with three softboxes.
// Gloss paint and glass show long soft highlights, as in a product photo.
function studio() {
  const room = new Scene();
  room.add(new Mesh(new BoxGeometry(30, 16, 30), new MeshBasicMaterial({ color: 0x0b0c0e, side: BackSide })));
  const box = (w: number, h: number, k: number, x: number, y: number, z: number, warm = false) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(warm ? 0xfff1e0 : 0xe8f0ff).multiplyScalar(k) }));
    m.position.set(x, y, z);
    m.lookAt(0, 2, 0);
    room.add(m);
  };
  // A big key box front left, a strip right, a hair light above, a dim floor bounce.
  box(5, 3.5, 4, -7, 6, 9, true);
  box(1.4, 6, 2.2, 8, 3, 5);
  box(6, 2, 1.6, 0, 7.8, -2);
  box(10, 4, 0.12, 0, -7.9, 0);
  return room;
}
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(SCENE ? new RoomEnvironment() : studio(), 0.02).texture;
pmrem.dispose();
// Soft shadows from the key light: visors on lenses, heads on boards.
renderer.shadowMap.enabled = !SCENE;
renderer.shadowMap.type = PCFSoftShadowMap;
scene.environmentIntensity = SCENE ? 0.18 : 0.6;

// Night: a cold sky fill and a low moon.
export const sky = new HemisphereLight(0x3a4a6e, 0x0d0d0f, 1.3);
export const moon = new DirectionalLight(0xa8b8ff, 0.9);
// The studio key: it casts the only shadows.
export const key = new DirectionalLight(0xfff4e6, 1.6);
// Points the key and its shadow box at the head.
export function aimKey(at: Vector3) {
  key.target.position.copy(at);
  key.position.copy(at).add(new Vector3(-6, 7, 10).setLength(12));
  const c = key.shadow.camera;
  c.left = c.bottom = -1.6; c.right = c.top = 1.6; c.near = 4; c.far = 22;
  c.updateProjectionMatrix();
}
moon.position.set(-20, 26, 14);
if (SCENE) scene.add(sky, moon);
else {
  // The studio: a soft fill, a key from the front left, a cool rim behind.
  const fill = new HemisphereLight(0xdfe6f0, 0x202226, 1.1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  key.shadow.radius = 4;
  const rim = new DirectionalLight(0xbcd0ff, 0.9);
  rim.position.set(5, 6, -8);
  // A dark floor disc under the pole.
  const floor = new Mesh(new CircleGeometry(0.9, 64), new MeshStandardMaterial({ color: 0x1d2024, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(fill, key, key.target, rim, floor);
}

