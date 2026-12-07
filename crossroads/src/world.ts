// The scene, the camera, the night light and the ground.
// Units are metres. The pole stands at the origin; the approach road runs along +z.
import { Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

export const scene = new Scene();
const NIGHT = 0x05070b;
scene.background = new Color(NIGHT);
scene.fog = new Fog(NIGHT, 30, 140);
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

// Plain dark ground; the crossroads comes in step 2.
const ground = new Mesh(new PlaneGeometry(400, 400), new MeshStandardMaterial({ color: 0x17191b, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
