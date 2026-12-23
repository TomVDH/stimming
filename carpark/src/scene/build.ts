// The tower's concrete: floor slabs, cast wall panels, roof and street.
// The frame is steel.ts. One merged mesh holds it all, in world metres.
import { type BufferGeometry, CircleGeometry, Color, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { B, F } from '../park.ts';
import { BAY, bayX, floorY, STREET, tall, X0, zr } from './dims.ts';
import { box, skin, weld } from './steel.ts';

/** The concrete's look; the Dev sheet (?dev) edits it. */
export const CONCRETE = { light: 1, wear: 0.35, relief: 1 };
const GREY = new Color(0x8a8780);
const uWear = { value: CONCRETE.wear }, uRelief = { value: CONCRETE.relief };
const cast = skin(new MeshStandardMaterial({ color: GREY }),
  // Bare concrete is duller than the painted kind.
  'sfMatt(sfConcrete(vT, normalize(vN), diffuse, diffuse * 0.72, uCastRelief, uCastWear))', true, { uCastWear: uWear, uCastRelief: uRelief });

export function setConcrete(k: keyof typeof CONCRETE, v: number) {
  CONCRETE[k] = v;
  uWear.value = CONCRETE.wear;
  uRelief.value = CONCRETE.relief;
  cast.color.copy(GREY).multiplyScalar(CONCRETE.light);
}

const W = -2 * X0, list: BufferGeometry[] = [], holes: BufferGeometry[] = [];
// The open joint between two pours, and a wall panel's thickness.
const GAP = 0.025, SKIN = 0.08;

// The ground: a pit under the tower, the street to each side.
const ROAD = 60, SLAB = 6;
for (let b = 0; b < B; b++) box(list, BAY.L - GAP, 0.4, BAY.D + 2, bayX(b), -0.2, 0);
for (let i = 0; i < ROAD / SLAB; i++) for (const s of [-1, 1]) box(list, SLAB - GAP, 0.4, 14, s * (-X0 + (i + 0.5) * SLAB), STREET - 0.2, 0);

// Each wall is a solid back with one cast panel a floor in front.
// The top panel also fills the strip under the roof.
const row = (y: number) => {
  const y0 = floorY(y), y1 = y === F - 1 ? tall : floorY(y + 1);
  return { h: y1 - y0 - GAP, y: (y0 + y1) / 2 };
};
// Four tie holes a panel, as the formwork leaves them.
const HOLE = 0.032, IN = 0.55;
const PW = BAY.L / 2, face = zr - 0.1;
box(list, W, tall, 0.2 - SKIN, 0, tall / 2, face - SKIN - (0.2 - SKIN) / 2);
for (let y = 0; y < F; y++) {
  const r = row(y);
  for (let i = 0; i < B * 2; i++) {
    const x = X0 + (i + 0.5) * PW;
    box(list, PW - GAP, r.h, SKIN, x, r.y, face - SKIN / 2);
    for (const s of [-1, 1]) for (const t of [-1, 1]) holes.push(new CircleGeometry(HOLE, 14).translate(x + s * (PW / 2 - IN), r.y + t * (r.h / 2 - IN), face + 0.004));
  }
  // The end walls; the left one is open at the exit door.
  for (const s of [-1, 1]) {
    if (s < 0 && y === 0) {
      // Two jambs hold the exit door.
      for (const a of [-1, 1]) box(list, 0.2, BAY.H, 0.15, X0 - 0.2, BAY.H / 2, a * (BAY.D / 2 - 0.075));
      continue;
    }
    const x = s * (-X0 + 0.1);
    box(list, 0.2 - SKIN, y === F - 1 ? tall - floorY(y) : BAY.H, BAY.D, x + s * (SKIN + (0.2 - SKIN) / 2), r.y, 0);
    box(list, SKIN, r.h, BAY.D, x + s * SKIN / 2, r.y, 0);
    for (const a of [-1, 1]) for (const t of [-1, 1]) holes.push(new CircleGeometry(HOLE, 14).rotateY(-s * Math.PI / 2).translate(x - s * 0.004, r.y + t * (r.h / 2 - IN), a * (BAY.D / 2 - IN)));
  }
}
// The roof: one slab a bay. The end slabs reach past the walls.
for (let b = 0; b < B; b++) {
  const end = b === 0 ? -1 : b === B - 1 ? 1 : 0;
  box(list, BAY.L - GAP + (end ? 0.3 : 0), 0.3, BAY.D + 0.6, bayX(b) + end * 0.15, tall + 0.15, -0.1);
}

weld(list, cast);
weld(holes, new MeshBasicMaterial({ color: 0x0b0b0a }));
