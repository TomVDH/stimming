// The scene: a plain warm backdrop, soft light, and the spinning wheel head.
import {
  CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

export const scene = new Scene();
scene.background = new Color(0xb7a58f);
export const camera = new PerspectiveCamera(30, 1, 0.05, 50);

// A soft room for reflections: built from boxes at start, no file.
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
pmrem.dispose();

export const sky = new HemisphereLight(0xfff3e2, 0x6d5c4a, 1.1);
scene.add(sky);
export const key = new DirectionalLight(0xfff1dc, 2.2);
key.position.set(-2.2, 3.6, 2.4);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = key.shadow.camera.bottom = -1.4;
key.shadow.camera.right = key.shadow.camera.top = 1.4;
key.shadow.camera.near = 1;
key.shadow.camera.far = 8;
key.shadow.bias = -0.0008;
key.shadow.radius = 4;
scene.add(key);

// Everything on the wheel turns with this group.
export const spinning = new Group();
scene.add(spinning);

// The wheel head shows the spin with rings and one notch.
function headTexture() {
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#8a8d90';
  g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(40,40,44,0.35)';
  for (const f of [0.92, 0.7, 0.48]) { g.lineWidth = 2; g.beginPath(); g.arc(s / 2, s / 2, f * s / 2, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(30,30,34,0.55)';
  g.fillRect(s / 2 - 3, s * 0.02, 6, s * 0.16);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const HEAD_R = 1.0;
const head = new Mesh(
  new CylinderGeometry(HEAD_R, HEAD_R * 0.97, 0.08, 96),
  [
    new MeshStandardMaterial({ color: 0x7d8084, roughness: 0.45, metalness: 0.6 }),
    new MeshStandardMaterial({ map: headTexture(), roughness: 0.5, metalness: 0.5 }),
    new MeshStandardMaterial({ color: 0x5a5c60, roughness: 0.6, metalness: 0.4 }),
  ],
);
head.position.y = -0.04;
head.receiveShadow = true;
head.castShadow = true;
spinning.add(head);
