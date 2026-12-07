// The scene, the camera and the night light.
// Units are metres. The pole stands at the origin; the approach road runs along +z.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, PMREMGenerator, Scene } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

export const scene = new Scene();
// The night sky near the horizon; the fog fades the fields into it.
const NIGHT = 0x0a0f17;
scene.background = new Color(NIGHT);
scene.fog = new Fog(NIGHT, 25, 170);
export const camera = new PerspectiveCamera(35, 16 / 9, 0.05, 400);

// A faint room gives the metal something to reflect.
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
scene.environmentIntensity = 0.18;

// Night: a cold sky fill and a low moon.
export const sky = new HemisphereLight(0x3a4a6e, 0x0d0d0f, 1.3);
export const moon = new DirectionalLight(0xa8b8ff, 0.9);
moon.position.set(-20, 26, 14);
scene.add(sky, moon);

