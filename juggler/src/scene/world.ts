// The scene, the camera, the spotlight, the curtain and the boards.
import { Color, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SpotLight } from 'three';

export const scene = new Scene();
scene.background = new Color(0x160a0a);
scene.fog = new Fog(0x160a0a, 9, 22);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 60);

// A low warm fill keeps the dark side readable.
export const fill = new HemisphereLight(0xffe2c4, 0x2a1410, 0.45);
export const spot = new SpotLight(0xffe0b4, 95, 0, 0.5, 0.65, 2);
spot.position.set(0.9, 4.8, 2.8);
spot.target.position.set(0, 1.0, -0.2);
spot.castShadow = true;
spot.shadow.mapSize.set(2048, 2048);
spot.shadow.radius = 4;
spot.shadow.bias = -0.0005;
scene.add(fill, spot, spot.target);

// The curtain: a wide sheet folded into pleats.
const cloth = new PlaneGeometry(14, 9, 560, 1);
const at = cloth.attributes.position;
for (let i = 0; i < at.count; i++) {
  const x = at.getX(i);
  at.setZ(i, 0.11 * Math.sin(x * 11 + 1.6 * Math.sin(x * 2.3)) + 0.03 * Math.sin(x * 29));
}
cloth.computeVertexNormals();
const curtain = new Mesh(cloth, new MeshStandardMaterial({ color: 0x6e1518, roughness: 0.92 }));
curtain.position.set(0, 4.4, -1.15);
curtain.receiveShadow = true;

const floor = new Mesh(new PlaneGeometry(14, 10), new MeshStandardMaterial({ color: 0x4a2e1c, roughness: 0.7 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(curtain, floor);
