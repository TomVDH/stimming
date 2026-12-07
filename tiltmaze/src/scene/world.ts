// The scene, the camera and the lights. One warm lamp leads.
import { Color, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SpotLight } from 'three';

export const scene = new Scene();
scene.background = new Color(0x17120e);
scene.fog = new Fog(0x17120e, 9, 18);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 60);

export const fill = new HemisphereLight(0xc9d2e0, 0x3a2a1c, 0.7);
scene.add(fill);
// The lamp hangs over the far left corner.
export const lamp = new SpotLight(0xffc489, 60, 0, 0.62, 0.75, 2);
lamp.position.set(-1.7, 4.2, -0.9);
lamp.target.position.set(0.1, 0, 0.15);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.camera.near = 1.5;
lamp.shadow.camera.far = 8;
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.012;
lamp.shadow.radius = 4;
scene.add(lamp, lamp.target);

// The table top under the case.
export const TABLE_Y = -0.56;
const table = new Mesh(new PlaneGeometry(24, 18), new MeshStandardMaterial({ color: 0x3a2417, roughness: 0.62 }));
table.rotation.x = -Math.PI / 2;
table.position.y = TABLE_Y;
table.receiveShadow = true;
scene.add(table);
