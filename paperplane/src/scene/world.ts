// The scene, the camera and the evening light.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const scene = new Scene();
scene.background = new Color(0x171b24);
// The far end of the atrium fades into the dusk.
scene.fog = new Fog(0x171b24, 22, 62);
export const camera = new PerspectiveCamera(38, 16 / 9, 0.2, 120);

// A cool sky fill from the roof, warm bounce from the stone.
scene.add(new HemisphereLight(0x9fb0d0, 0x4a3a28, 0.75));
// A skylight gives the one shadow, so the plane's height reads.
export const sun = new DirectionalLight(0xffdcb4, 1.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 20, top: 12, bottom: -12, near: 1, far: 45 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
