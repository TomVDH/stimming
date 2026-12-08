// The scene, the camera and the evening light.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const scene = new Scene();
scene.background = new Color(0x1a1c2a);
// The far end of the atrium fades into the dusk.
scene.fog = new Fog(0x2a2434, 20, 66);
export const camera = new PerspectiveCamera(38, 16 / 9, 0.2, 120);

// A cool sky fill from the roof, warm bounce from the stone.
scene.add(new HemisphereLight(0x9fb4e0, 0x443830, 0.8));
// A skylight gives the one shadow, so the plane's height reads.
export const sun = new DirectionalLight(0xffd2a4, 1.25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 20, top: 12, bottom: -12, near: 1, far: 45 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
