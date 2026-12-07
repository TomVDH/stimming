// The scene, the camera and the lights. The press lives in frame.ts.
// The bed top is y 0; the press faces +z.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const scene = new Scene();
scene.background = new Color(0x15171a);
scene.fog = new Fog(0x15171a, 12, 30);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 60);

// A plain grey shop: a soft sky fill, one key from the front left, a cool rim.
export const fill = new HemisphereLight(0xd6dde6, 0x2a2622, 0.7);
export const key = new DirectionalLight(0xfff1e0, 2.2);
key.position.set(-3, 6, 5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = key.shadow.camera.bottom = -4;
key.shadow.camera.right = key.shadow.camera.top = 4;
key.shadow.camera.far = 20;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
const rim = new DirectionalLight(0xbcd0ff, 0.6);
rim.position.set(4, 3, -4);
scene.add(fill, key, rim);
