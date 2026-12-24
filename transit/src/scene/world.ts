// The scene, the camera and the lights.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const DARK = new Color(0x15171a);
export const scene = new Scene();
scene.background = DARK;
export const camera = new PerspectiveCamera(26, 16 / 9, 0.5, 900);

/** The light levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { key: 3.6, rear: 0, fill: 1.5 };
export const fill = new HemisphereLight(0xdfe4ea, 0x57544f, LIGHT.fill);
// The key comes over the viewer's left shoulder, so it reaches into the cut.
export const key = new DirectionalLight(0xfff4e6, LIGHT.key);
key.position.set(-43, 47, 60);
key.target.position.set(-7, 0, -26);
key.castShadow = true;
// The shadow box fits the block and the square.
key.shadow.mapSize.set(4096, 2048);
key.shadow.camera.left = -116;
key.shadow.camera.right = 105;
key.shadow.camera.bottom = -60;
key.shadow.camera.top = 61;
key.shadow.camera.near = 10;
key.shadow.camera.far = 232;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.1;
// The rear light shows the block from behind. It casts no shadow.
export const rear = new DirectionalLight(0xe6ecf5, LIGHT.rear);
rear.position.set(30, 30, -106);
rear.visible = LIGHT.rear > 0;
scene.add(fill, key, key.target, rear);
