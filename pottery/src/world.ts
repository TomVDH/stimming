// The scene: soft daylight and the spinning wheel head.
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

// Daylight from a window on the left: a cool sky above, a warm bounce from the floor.
export const sky = new HemisphereLight(0xeef2fb, 0xb8a58c, 1.0);
scene.add(sky);
export const key = new DirectionalLight(0xf6f7ff, 2.5);
key.position.set(-3.0, 4.0, 1.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -2.2;
key.shadow.camera.right = key.shadow.camera.top = 2.2;
key.shadow.camera.near = 1;
key.shadow.camera.far = 10;
key.shadow.bias = -0.0005;
// The pan's steep inner wall needs a normal offset against acne.
key.shadow.normalBias = 0.02;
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
  g.fillStyle = '#9b9ea2';
  g.fillRect(0, 0, s, s);
  // Fine lathe-turned lines in the cast aluminium.
  for (let f = 0.04; f < 1; f += 0.012) {
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,42,46'},${0.04 + 0.05 * Math.random()})`;
    g.lineWidth = 1;
    g.beginPath(); g.arc(s / 2, s / 2, f * s / 2, 0, Math.PI * 2); g.stroke();
  }
  g.strokeStyle = 'rgba(40,40,44,0.35)';
  for (const f of [0.92, 0.7, 0.48]) { g.lineWidth = 2; g.beginPath(); g.arc(s / 2, s / 2, f * s / 2, 0, Math.PI * 2); g.stroke(); }
  // Dried slip smears near the rim.
  for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2, d = (0.6 + 0.35 * Math.random()) * s / 2;
    g.fillStyle = `rgba(150,144,136,${0.12 + 0.15 * Math.random()})`;
    g.beginPath(); g.ellipse(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, 4 + 10 * Math.random(), 2 + 4 * Math.random(), a + Math.PI / 2, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(30,30,34,0.55)';
  g.fillRect(s / 2 - 3, s * 0.02, 6, s * 0.16);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const HEAD_R = 1.0;
const head = new Mesh(
  // The head reaches below the pan floor, so no light leaks under its edge.
  new CylinderGeometry(HEAD_R, HEAD_R * 0.97, 0.12, 96),
  [
    new MeshStandardMaterial({ color: 0x8e9195, roughness: 0.38, metalness: 0.7 }),
    new MeshStandardMaterial({ map: headTexture(), roughness: 0.42, metalness: 0.55 }),
    new MeshStandardMaterial({ color: 0x5a5c60, roughness: 0.6, metalness: 0.4 }),
  ],
);
head.position.y = -0.06;
head.receiveShadow = true;
head.castShadow = true;
spinning.add(head);
