// The scene, the camera and the late sun.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';

export const HAZE = new Color(0xe3b988);
export const scene = new Scene();
scene.fog = new Fog(HAZE.getHex(), 35, 230);
export const camera = new PerspectiveCamera(58, 16 / 9, 0.05, 400);
camera.rotation.order = 'YXZ';
// The camera is in the scene, so the held boomerang draws.
scene.add(camera);

// The sun stands low, to the front left, for long shadows.
export const SUN = new Vector3(-0.82, 0.25, -0.42).normalize();

scene.add(new HemisphereLight(0xa9c1ee, 0x6b5428, 0.85));
export const sun = new DirectionalLight(0xffb868, 5.8);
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
