// The tower's concrete: floor slabs, cast wall panels, roof and street.
// The frame is steel.ts. One merged mesh holds it all, in world metres.
import { type BufferGeometry, CircleGeometry, Color, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { T } from '../gpu.ts';
import { B, EXITS, F, R } from '../park.ts';
import { BAY, bayX, floorY, LINES, rowZ, STREET, tall, X0, zf } from './dims.ts';
import { box, concrete, matt, skin, weld } from './steel.ts';

/** The concrete's look; the Dev sheet (?dev) edits it. */
export const CONCRETE = { light: 1, wear: 0.35, relief: 1 };
const GREY = new Color(0x8a8780);
const uWear = T.uniform(CONCRETE.wear);
const cast = new MeshStandardNodeMaterial({ color: GREY });
// Bare concrete is duller than the painted kind.
// The relief is a number in the shared surface, so a new one builds the shader again.
const pour = () => { skin(cast, matt(concrete(0.72, CONCRETE.relief, uWear))).needsUpdate = true; };
pour();

export function setConcrete(k: keyof typeof CONCRETE, v: number) {
  CONCRETE[k] = v;
  uWear.value = CONCRETE.wear;
  cast.color.copy(GREY).multiplyScalar(CONCRETE.light);
  if (k === 'relief') pour();
}

const list: BufferGeometry[] = [], holes: BufferGeometry[] = [];
// The open joint between two pours, and a wall panel's thickness.
const GAP = 0.025, SKIN = 0.08;

// The ground: a pit under the tower, the street to each side.
const ROAD = 60, SLAB = 6, WIDE = 2 * rowZ(0) + 11.1;
for (let b = 0; b < B; b++) box(list, BAY.L - GAP, 0.4, 2 * zf + 2, bayX(b), -0.2, 0);
for (let i = 0; i < ROAD / SLAB; i++) for (const s of [-1, 1]) box(list, SLAB - GAP, 0.4, WIDE, s * (-X0 + (i + 0.5) * SLAB), STREET - 0.2, 0);

// The end walls: a solid back with one cast panel a row on each floor.
// The top panel also fills the strip under the roof.
const row = (y: number) => {
  const y0 = floorY(y), y1 = y === F - 1 ? tall : floorY(y + 1);
  return { h: y1 - y0 - GAP, y: (y0 + y1) / 2 };
};
// Four tie holes a panel, as the formwork leaves them.
const HOLE = 0.032, IN = 0.55;
for (let y = 0; y < F; y++) {
  const r = row(y);
  // The left wall is open at the exit doors.
  for (const s of [-1, 1]) for (let k = 0; k < R; k++) {
    const z = (LINES[k] + LINES[k + 1]) / 2, deep = LINES[k] - LINES[k + 1];
    if (s < 0 && y === 0 && EXITS.includes(k * B * F)) {
      // Two jambs hold the exit door.
      const OPEN = BAY.D / 2 - 0.15;
      for (const e of [LINES[k], LINES[k + 1]]) {
        const wide = Math.abs(e - rowZ(k)) - OPEN;
        box(list, 0.2, BAY.H, wide, X0 - 0.2, BAY.H / 2, e - Math.sign(e - rowZ(k)) * wide / 2);
      }
      continue;
    }
    const x = s * (-X0 + 0.1);
    box(list, 0.2 - SKIN, y === F - 1 ? tall - floorY(y) : BAY.H, deep, x + s * (SKIN + (0.2 - SKIN) / 2), r.y, z);
    box(list, SKIN, r.h, deep - GAP, x + s * SKIN / 2, r.y, z);
    for (const a of [-1, 1]) for (const t of [-1, 1]) holes.push(new CircleGeometry(HOLE, 14).rotateY(-s * Math.PI / 2).translate(x - s * 0.004, r.y + t * (r.h / 2 - IN), z + a * (deep / 2 - IN)));
  }
}
// The roof: one slab a bay. The end slabs reach past the walls.
for (let b = 0; b < B; b++) {
  const end = b === 0 ? -1 : b === B - 1 ? 1 : 0;
  box(list, BAY.L - GAP + (end ? 0.3 : 0), 0.3, 2 * zf + 0.6, bayX(b) + end * 0.15, tall + 0.15, 0);
}

weld(list, cast);
weld(holes, new MeshBasicMaterial({ color: 0x0b0b0a }));
