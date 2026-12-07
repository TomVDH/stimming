// The desk, the book, a squared page and a mug.
import { CircleGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, TorusGeometry, Vector2 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cloth, page, pages, wood } from '../textures.ts';
import { rig, scene } from './world.ts';

// One wood tile covers this many cm.
const TILE = 34;
const grain = wood();
grain.repeat.set(300 / TILE, 300 / TILE);
const desk = new Mesh(new PlaneGeometry(300, 300), new MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.35, roughness: 0.58 }));
desk.rotation.x = -Math.PI / 2;
desk.receiveShadow = true;
scene.add(desk);

function box(w: number, h: number, d: number, round: number, m: MeshStandardMaterial, x: number, y: number, z: number) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, round), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  rig.add(mesh);
  return mesh;
}

// A closed book lifts the sharpener, so the curl can hang.
const weave = cloth();
weave.repeat.set(2, 1.5);
const cover = new MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 0.6, roughness: 0.82 });
const leaf = new MeshStandardMaterial({ map: pages(), roughness: 0.9 });
box(4.9, 0.22, 3.5, 0.09, cover, 0.75, 0.11, -0.8);
box(4.68, 1.17, 3.28, 0.03, leaf, 0.8, 0.8, -0.8);
box(4.9, 0.22, 3.5, 0.09, cover, 0.75, 1.49, -0.8);
// The rounded spine joins the covers at the left.
box(0.34, 1.6, 3.5, 0.16, cover, -1.62, 0.8, -0.8);
// A gilt rule on the front board.
const gilt = new MeshStandardMaterial({ color: 0xc9a35a, roughness: 0.35, metalness: 1 });
for (const z of [-2.35, 0.75]) box(4.2, 0.008, 0.035, 0.002, gilt, 0.95, 1.604, z);

const sheet = new Mesh(new PlaneGeometry(12, 9), new MeshStandardMaterial({ map: page(), color: 0xb9b6ae, roughness: 0.92 }));
sheet.rotation.set(-Math.PI / 2, 0, 0.28);
sheet.position.set(9.4, 0.012, 3.2);
sheet.receiveShadow = true;
scene.add(sheet);

// A mug of coffee, back on the right.
const glaze = new MeshPhysicalMaterial({ color: 0x314a5c, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 });
const mug = new Group();
const wall = [[0, 0], [2.5, 0], [2.85, 0.3], [2.9, 6], [2.72, 6.2], [2.55, 6], [2.5, 0.8], [0, 0.6]].map(([x, y]) => new Vector2(x, y));
const cup = new Mesh(new LatheGeometry(wall, 48), glaze);
const handle = new Mesh(new TorusGeometry(1.5, 0.38, 12, 32, Math.PI * 1.2), glaze);
handle.position.set(2.8, 3.2, 0);
handle.rotation.z = -Math.PI * 0.6;
const coffee = new Mesh(new CircleGeometry(2.52, 40), new MeshStandardMaterial({ color: 0x1f0f06, roughness: 0.12 }));
coffee.rotation.x = -Math.PI / 2;
coffee.position.y = 5.2;
cup.castShadow = handle.castShadow = true;
cup.receiveShadow = true;
mug.add(cup, handle, coffee);
mug.position.set(7.3, 0, -4);
mug.scale.setScalar(0.62);
mug.rotation.y = -0.5;
scene.add(mug);
