// The scene, the camera and the lights. The tower lives in build.ts.
// The ground is y 0; the open face looks along +z.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const scene = new Scene();
scene.background = new Color(0x15171a);
scene.fog = new Fog(0x15171a, 70, 140);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.5, 200);

// A soft sky fill, one key from the front left, a cool rim.
// lamps.ts sets their levels from the hour.
export const fill = new HemisphereLight(0xd6dde6, 0x2a2622, 0.8);
export const key = new DirectionalLight(0xfff1e0, 2.0);
key.position.set(-14, 30, 26);
key.castShadow = true;
// The shadow box fits the tower and the near end of the exit street.
key.shadow.mapSize.set(4096, 2048);
key.shadow.camera.left = -26;
key.shadow.camera.right = 17;
key.shadow.camera.bottom = -12;
key.shadow.camera.top = 17;
key.shadow.camera.far = 90;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.04;
export const rim = new DirectionalLight(0xbcd0ff, 0.5);
rim.position.set(20, 12, -20);
scene.add(fill, key, rim);
