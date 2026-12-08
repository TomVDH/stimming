// The scene, the camera and the lights.
// Metres; the water is y = 0; the player looks toward -z.
import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';

export const scene = new Scene();
export const camera = new PerspectiveCamera(50, 16 / 9, 0.05, 1200);

// The low sun, ahead and to the left.
export const SUN = new Vector3();
export function setSun(bearing: number, height: number) {
  const a = bearing * Math.PI / 180, e = height * Math.PI / 180;
  SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}
setSun(-16, 5);

const sky = new HemisphereLight(0x9db0d8, 0x2a2018, 1.1);
const sun = new DirectionalLight(0xffa05a, 2.4);
sun.position.copy(SUN).setY(0.3);
// A soft fill from behind keeps the hand readable.
const fill = new DirectionalLight(0xffd9c0, 0.5);
fill.position.set(0.5, 1, 1);
scene.add(sky, sun, fill);
