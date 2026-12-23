// The code boards over the chutes, the van bays and the dock doors.
import { InstancedMesh, MeshStandardMaterial, type Scene } from 'three';
import { BOX, copies, setCopy, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { CHUTE, CHUTES, DOORS, HALL, LOOP, doorZ } from './flow.ts';
import { BAY, bayZ } from './bays.ts';
import { ROUTES, bayRoute, dockRoute, type Route } from './goods.ts';
import { boardSkin, codeAttribute } from './labels.ts';

const enamel = (letters: 3 | 6) => boardSkin(new MeshStandardMaterial({ color: 0x14171b, roughness: 0.5, metalness: 0.1 }), letters);
export function boards(scene: Scene, letters: 3 | 6, at: Copy[], routes: Route[]) {
  const geo = BOX.clone();
  geo.setAttribute('aCode', codeAttribute(routes));
  const mesh = new InstancedMesh(geo, enamel(letters), at.length);
  at.forEach((k, i) => setCopy(mesh, i, k));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// A chute board stands over the slide, high enough for the tallest box.
const OVER = { at: 0.66, up: 0.7, w: 1, h: 0.28 };
// The beam that carries the bay boards runs along the column line.
const BEAM = { x: 55, y: 4.9 };

export function buildSigns(scene: Scene) {
  const both = { cast: true };
  const chutes: Copy[] = [], posts: Copy[] = [], bays: Copy[] = [], rods: Copy[] = [], doors: Copy[] = [];
  const side = Math.PI / 2;
  CHUTES.forEach(list => list.forEach(c => {
    const x = c.x + c.out * (CHUTE.edge + CHUTE.run * OVER.at), slide = LOOP.y - (LOOP.y - CHUTE.low) * OVER.at;
    chutes.push({ x, y: slide + OVER.up, z: c.z, sx: OVER.w, sy: OVER.h, sz: 0.04, ry: side });
    for (const e of [-1, 1]) posts.push({ x, y: slide + (OVER.up + OVER.h / 2) / 2, z: c.z + e * 0.55, sx: 0.04, sy: OVER.up + OVER.h / 2, sz: 0.04 });
  }));
  for (let b = 0; b < BAY.count; b++) {
    bays.push({ x: BEAM.x, y: 4, z: bayZ(b), sx: 1.9, sy: 0.8, sz: 0.06, ry: side });
    for (const e of [-0.7, 0.7]) rods.push({ x: BEAM.x, y: (4.4 + BEAM.y) / 2, z: bayZ(b) + e, sx: 0.04, sy: BEAM.y - 4.4, sz: 0.04 });
  }
  const long = BAY.count * BAY.pitch;
  const beam: Copy[] = [{ x: BEAM.x, y: BEAM.y + 0.12, z: bayZ(0) + BAY.pitch / 2 - long / 2, sx: 0.16, sy: 0.24, sz: long }];
  for (let k = 0; k < DOORS; k++) doors.push({ x: -HALL.x + 0.1, y: 7.6, z: doorZ(k), sx: 2, sy: 0.9, sz: 0.08, ry: side });

  boards(scene, 6, chutes, ROUTES.flat());
  boards(scene, 3, [...bays, ...doors], [...bays.map((_, b) => bayRoute(b)), ...doors.map((_, k) => dockRoute(k))]);
  copies(scene, BOX, mats.frame, posts);
  copies(scene, BOX, mats.frame, rods);
  copies(scene, BOX, mats.frame, beam, both);
}
