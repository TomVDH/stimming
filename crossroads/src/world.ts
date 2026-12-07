// The scene, the camera and the light.
// The page opens as a model viewer: the signal alone on a studio stage.
// ?scene shows the crossroads at night instead.
// Units are metres. The pole stands at the origin; the approach road runs along +z.
import { CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene } from 'three';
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

// A faint room gives the metal something to reflect.
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
scene.environmentIntensity = SCENE ? 0.18 : 0.45;

// Night: a cold sky fill and a low moon.
export const sky = new HemisphereLight(0x3a4a6e, 0x0d0d0f, 1.3);
export const moon = new DirectionalLight(0xa8b8ff, 0.9);
moon.position.set(-20, 26, 14);
if (SCENE) scene.add(sky, moon);
else {
  // The studio: a soft fill, a key from the front left, a cool rim behind.
  const fill = new HemisphereLight(0xdfe6f0, 0x202226, 1.1);
  const key = new DirectionalLight(0xfff4e6, 1.6);
  key.position.set(-6, 9, 10);
  const rim = new DirectionalLight(0xbcd0ff, 0.9);
  rim.position.set(5, 6, -8);
  // A dark floor disc under the pole.
  const floor = new Mesh(new CircleGeometry(0.9, 64), new MeshStandardMaterial({ color: 0x1d2024, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(fill, key, rim, floor);
}

