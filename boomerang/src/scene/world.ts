// The scene, the camera and the late sun.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { dayAt } from '../../../shared/daytime.js';

// The hour sets the sky palette and the light; the toy keeps its own sun direction.
export const HOUR = 17;
const day = dayAt(HOUR);
const rgb = (c: number[]) => new Color().setRGB(c[0], c[1], c[2]);
// The haze takes the horizon's colour, halfway round from the sun.
export const HAZE = rgb(day.sky.band).lerp(rgb(day.sky.anti), 0.5);
export const scene = new Scene();
scene.fog = new Fog(HAZE.getHex(), 35, 230);
export const camera = new PerspectiveCamera(58, 16 / 9, 0.05, 400);
camera.rotation.order = 'YXZ';
// The camera is in the scene, so the held boomerang draws.
scene.add(camera);

// The sun stands low, to the front left, for long shadows.
export const SUN = new Vector3(-0.82, 0.25, -0.42).normalize();
// The toy's own levels for the key light and the fill.
const KEY = 5.8, FILL = 0.85;

// The fill takes the sky's zenith colour; the ground colour is the grass.
scene.add(new HemisphereLight(rgb(day.ambient), 0x6b5428, FILL));
export const sun = new DirectionalLight(rgb(day.light), KEY * day.level);
sun.position.copy(SUN).multiplyScalar(110);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 2.5;
// The shadow box takes in the trees that throw shadow on the field.
const box = sun.shadow.camera;
box.left = box.bottom = -60;
box.right = box.top = 60;
box.near = 20;
box.far = 220;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.05;
scene.add(sun);
