// The studio: splash pan, wheel body, floor and a plaster back wall.
import { BoxGeometry, Color, DoubleSide, Fog, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Vector2 } from 'three';
import { scene } from './world.ts';

// The studio colours: plaster wall, concrete floor.
const WALL = 0xe6dfd3, FLOOR = 0xaaa49b;
scene.background = new Color(WALL);
// Far things fade into the wall, as in a soft, bright room.
scene.fog = new Fog(WALL, 7, 16);

// The splash pan: a shallow round tray round the wheel head.
// Profile from the hidden middle, out along the floor, up the wall, over the rim, down the outside.
export const PAN = { inner: 1.1, rim: 0.05, outer: 1.2 };
const panPts = [
  [0.25, -0.1], [1.0, -0.1], [PAN.inner - 0.03, -0.095], [PAN.inner, -0.07], [PAN.inner, PAN.rim - 0.01],
  [PAN.inner + 0.015, PAN.rim], [PAN.outer - 0.015, PAN.rim], [PAN.outer, PAN.rim - 0.015], [PAN.outer, -0.17], [0.9, -0.17],
].map(([x, y]) => new Vector2(x, y));
const pan = new Mesh(new LatheGeometry(panPts, 128), new MeshStandardMaterial({ color: 0xdcd6cc, roughness: 0.55, metalness: 0 }));
scene.add(pan);

// Slip collects in the pan's gutter: a wet grey ring.
const slip = new Mesh(
  // It stays clear of the gutter's slope, so the pan never pokes through.
  new LatheGeometry([new Vector2(0.98, -0.091), new Vector2(1.055, -0.089)], 128),
  new MeshPhysicalMaterial({ color: 0x77726b, roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.2, side: DoubleSide }),
);
scene.add(slip);

// The wheel body: an enamelled cabinet under the pan.
// Its top sits under the pan and its corners inside the pan's edge, so no faces fight.
const body = new Mesh(new BoxGeometry(1.56, 0.74, 1.56), new MeshStandardMaterial({ color: 0x56636b, roughness: 0.42, metalness: 0.15 }));
body.position.y = -0.21 - 0.37;
scene.add(body);

const floor = new Mesh(new PlaneGeometry(40, 40), new MeshStandardMaterial({ color: FLOOR, roughness: 0.92, metalness: 0 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.95;
scene.add(floor);

const wall = new Mesh(new PlaneGeometry(40, 20), new MeshStandardMaterial({ color: WALL, roughness: 0.95, metalness: 0 }));
wall.position.set(0, 4, -5);
scene.add(wall);

for (const m of [pan, body]) { m.castShadow = true; m.receiveShadow = true; }
for (const m of [slip, floor, wall]) m.receiveShadow = true;
