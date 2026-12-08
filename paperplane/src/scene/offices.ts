// The long side of the atrium: stone piers and four floors of empty offices.
import { Color, DoubleSide, MeshBasicMaterial } from 'three';
import { ROOM } from '../glide.ts';
import { clear, iron, oak, stone, wall } from './materials.ts';
import { box, mirrorBox, pane, put } from './parts.ts';
import { office, seeded } from './textures.ts';

const LONG = ROOM.x1 - ROOM.x0;
const MID = (ROOM.x1 + ROOM.x0) / 2;
export const BACK = -ROOM.z - 0.5;
// One storey, and one office bay along the wall.
const STOREY = 4.2;
const BAY = 2.2;

const lit = [1, 2, 3].map(i => new MeshBasicMaterial({ map: office(i, true), color: new Color(0xfff4e8).multiplyScalar(1.5), side: DoubleSide }));
const dark = [4, 5, 6, 7].map(i => new MeshBasicMaterial({ map: office(i, false), side: DoubleSide }));
const rand = seeded(7);
// These bays stay lit, so the first view has some life: level and bay.
const LATE = new Set(['0:2', '1:3', '1:4', '1:8', '2:6', '0:11']);

box(LONG, 20, 0.4, wall, MID, 10, BACK - 0.2);

for (let level = 0; level < 4; level++) {
  const y = level * STOREY;
  for (let x = ROOM.x0 + BAY / 2, i = 0; x < ROOM.x1 - 1; x += BAY, i++) {
    // Most people have gone home.
    const on = rand() < 0.18 || LATE.has(`${level}:${i}`);
    const set = on ? lit : dark;
    const m = set[Math.floor(rand() * set.length)];
    const h = level ? 2.9 : 2.7;
    const cy = y + 0.18 + h / 2;
    put(pane, m, BAY - 0.2, h, 1, x, cy, BACK + 0.02);
    // A negative height turns the picture over for the reflection.
    if (level < 3) put(pane, m, BAY - 0.2, -h, 1, x, -cy, BACK + 0.02);
    // Frame: a mullion each side, a thin centre bar, a head and a sill.
    box(0.12, h + 0.2, 0.14, iron, x - BAY / 2, cy, BACK + 0.07);
    box(0.04, h, 0.06, iron, x, cy, BACK + 0.05);
    box(BAY, 0.12, 0.14, iron, x, cy + h / 2 + 0.04, BACK + 0.07);
    box(BAY, 0.1, 0.18, stone, x, cy - h / 2, BACK + 0.09);
  }
  if (!level) continue;
  // The gallery slab, its stone edge, the glass guard and an oak handrail.
  box(LONG, 0.16, 1.2, stone, MID, y, BACK + 0.6, true);
  box(LONG, 0.42, 0.14, stone, MID, y - 0.08, BACK + 1.2, true);
  box(LONG, 0.9, 0.02, clear, MID, y + 0.58, BACK + 1.2);
  box(LONG, 0.08, 0.13, oak, MID, y + 1.08, BACK + 1.2);
  for (let x = ROOM.x0; x < ROOM.x1; x += BAY) box(0.04, 0.96, 0.05, iron, x, y + 0.56, BACK + 1.22);
  if (level < 3) mirrorBox(LONG, 0.42, 0.14, MID, y - 0.08, BACK + 1.2);
}

// Stone piers with a base and a collar at each floor.
export const PIERS: number[] = [];
for (let x = 3; x < ROOM.x1; x += 8.8) PIERS.push(x);
for (const x of PIERS) {
  box(0.55, 19, 0.55, stone, x, 9.5, BACK + 1.55, true);
  box(0.78, 0.5, 0.78, stone, x, 0.25, BACK + 1.55, true);
  for (let level = 1; level < 4; level++) box(0.68, 0.14, 0.68, stone, x, level * STOREY - 0.3, BACK + 1.55);
  mirrorBox(0.55, 12, 0.55, x, 6, BACK + 1.55);
}
