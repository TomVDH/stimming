// The street: four small houses beside the towers, a drinks machine, poles with wires, and the ground of the two streets.
import { type BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, MeshBasicMaterial, Shape, TubeGeometry, Vector2, Vector3 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { APART, FACE, STREET, TOWERS, towerX, WIDE } from './dims.ts';

const plaster = (hex: number, wear = 0.35) => skin(new MeshStandardNodeMaterial({ color: hex }), matt(concrete(0.72, 0.4, wear)));
const walls = [plaster(0xb9ab92), plaster(0x6e4f38, 0.5), plaster(0x9ba49c), plaster(0xc2bfb6)], tiles = plaster(0x39424a, 0.45), wood = plaster(0x5b3d29, 0.5);
const slates: BufferGeometry[] = [], beams: BufferGeometry[] = [], steel: BufferGeometry[] = [], lit: BufferGeometry[] = [], dim: BufferGeometry[] = [], darkGlass: BufferGeometry[] = [];

const FRONT = FACE - 0.5, SILL = 0.95;
// A window: a pane, a frame and a bar. It glows when someone is at home.
function pane(x: number, y: number, z: number, w: number, h: number, light: 0 | 1 | 2) {
  box([darkGlass, dim, lit][light], w, h, 0.04, x, y + h / 2, z);
  for (const s of [-1, 1]) { box(beams, 0.07, h + 0.12, 0.1, x + s * w / 2, y + h / 2, z + 0.02); box(beams, w + 0.12, 0.07, 0.1, x, y + h / 2 + s * h / 2, z + 0.02); }
  box(beams, 0.05, h, 0.08, x, y + h / 2, z + 0.02);
}
/** One house: its middle, width and depth, its floors, and the windows of each floor from the left. */
interface House { x: number; w: number; d: number; floors: (0 | 1 | 2)[][]; balcony?: number; shop?: boolean }
const H = 2.75;
function house({ x, w, d, floors, balcony, shop }: House, m: MeshStandardNodeMaterial) {
  const z = FRONT - d / 2, tall = floors.length * H + 0.25, body: BufferGeometry[] = [], ridge = tall + w * 0.24;
  box(body, w, tall, d, x, STREET + tall / 2, z);
  // The gable looks at the street.
  const gable = new Shape([[-w / 2, 0], [w / 2, 0], [0, ridge - tall]].map(([a, b]) => new Vector2(a, b)));
  body.push(new ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }).translate(x, STREET + tall, z - d / 2));
  weld(body, m);
  const slope = Math.atan2(ridge - tall, w / 2), long = Math.hypot(ridge - tall, w / 2) + 0.55;
  for (const s of [-1, 1]) {
    const cx = x + s * Math.cos(slope) * long / 2, cy = STREET + ridge + 0.12 - Math.sin(slope) * long / 2;
    box(slates, long, 0.14, d + 1, cx, cy, z, -s * slope);
    // Rows of tiles run down the slope.
    for (let i = 0; i <= Math.round((d + 0.9) / 0.42); i++) box(slates, long, 0.09, 0.12, cx + s * Math.sin(slope) * 0.09, cy + Math.cos(slope) * 0.09, z - d / 2 - 0.45 + i * 0.42, -s * slope);
  }
  box(slates, 0.34, 0.26, d + 1.06, x, STREET + ridge + 0.26, z);
  for (const [f, row] of floors.entries()) for (const [i, on] of row.entries()) {
    const step = w / row.length, wx = x - w / 2 + (i + 0.5) * step, y = STREET + f * H;
    if (!f && shop) { pane(wx, y + 0.12, FRONT + 0.03, step - 0.5, 2.1, on); continue; }
    // The front door is a sliding one, with its own step.
    if (!f && !i) { pane(wx, y + 0.12, FRONT + 0.03, 1.5, 2.05, on); box(steel, 1.9, 0.12, 0.7, wx, y + 0.06, FRONT + 0.35); box(slates, 2.2, 0.08, 0.9, wx, y + 2.42, FRONT + 0.42); continue; }
    pane(wx, y + SILL, FRONT + 0.03, Math.min(1.7, step - 0.5), 1.2, on);
  }
  if (balcony) {
    const y = STREET + balcony * H;
    box(beams, w - 0.5, 0.12, 1, x, y - 0.02, FRONT + 0.5);
    for (let i = 0; i <= 24; i++) box(steel, 0.03, 0.9, 0.03, x - (w - 0.6) / 2 + (w - 0.6) * i / 24, y + 0.48, FRONT + 0.96);
    box(steel, w - 0.5, 0.05, 0.06, x, y + 0.95, FRONT + 0.96);
  }
  // A cooler and a downpipe on the wall.
  const wall = x + w / 2 - 0.35;
  box(steel, 0.8, 0.6, 0.32, wall - 0.35, STREET + 0.42, FRONT + 0.22);
  steel.push(new CylinderGeometry(0.045, 0.045, tall, 8).translate(wall + 0.2, STREET + tall / 2, FRONT + 0.08));
}
const GAP = APART - 2 * WIDE, between = (t: number) => (towerX(t) + towerX(t + 1)) / 2, END = towerX(TOWERS - 1) + WIDE;
house({ x: between(0), w: GAP - 0.7, d: 7.6, floors: [[1, 0], [2, 0]], balcony: 1 }, walls[1]);
house({ x: between(1), w: GAP - 0.6, d: 8.2, floors: [[2, 2], [0, 1], [2, 0]], balcony: 2, shop: true }, walls[0]);
house({ x: -END - 4.3, w: 7.6, d: 8, floors: [[1, 2, 0], [0, 0, 1]] }, walls[3]);
house({ x: END + 4.2, w: 7.4, d: 7.8, floors: [[0, 1], [2, 0]], balcony: 1 }, walls[2]);

weld(slates, tiles);
weld(beams, wood);
weld(lit, new MeshBasicMaterial({ color: new Color(0.85, 0.48, 0.2) }));
weld(dim, new MeshBasicMaterial({ color: new Color(0.3, 0.16, 0.075) }));
weld(darkGlass, new MeshStandardNodeMaterial({ color: 0x15191d, roughness: 0.15 }));

// A drinks machine stands beside the shop: a cream case with a lit window and rows of cans.
const VX = between(1) - GAP / 2 + 0.9, VZ = FRONT + 0.55, white: BufferGeometry[] = [], cream: BufferGeometry[] = [], cans: BufferGeometry[] = [];
box(cream, 1.05, 1.85, 0.7, VX, STREET + 0.925, VZ);
box(white, 0.86, 0.85, 0.02, VX, STREET + 1.3, VZ + 0.355);
for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) cans.push(new CylinderGeometry(0.036, 0.036, 0.15, 10).translate(VX - 0.36 + i * 0.12, STREET + 1.02 + r * 0.27, VZ + 0.4));
weld(cream, plaster(0xc9c4b6, 0.15));
weld(white, new MeshBasicMaterial({ color: new Color(1.1, 1.2, 1.25) }));
weld(cans, plaster(0x93382c, 0.1));

// Concrete poles carry the wires along the front street.
const poles: BufferGeometry[] = [], wires: BufferGeometry[] = [], PZ = FACE + 3.4, PX = [-END - 9.2, between(0), between(1), END + 8.6], TOP = 8.4;
for (const x of PX) {
  poles.push(new CylinderGeometry(0.12, 0.17, TOP, 14).translate(x, STREET + TOP / 2, PZ));
  for (const y of [7.4, 7.95]) box(steel, 0.1, 0.1, 1.7, x, STREET + y, PZ);
  steel.push(new CylinderGeometry(0.2, 0.2, 0.75, 14).translate(x + 0.36, STREET + 6.4, PZ));
}
for (const [i, x] of PX.slice(1).entries()) for (const [y, z] of [[7.5, -0.75], [7.5, 0], [7.5, 0.75], [8.05, -0.6], [8.05, 0.6], [6.1, 0.1]]) {
  const from = PX[i], sag = 0.012 * (x - from) ** 1.4;
  wires.push(new TubeGeometry(new CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(u => new Vector3(from + (x - from) * u, STREET + y - sag * (1 - (2 * u - 1) ** 2), PZ + z))), 20, 0.018, 5));
}
weld(poles, cast);
weld([...steel, ...wires], painted);

// The ground: one floor under the houses and the towers, and slabs for the two streets.
const ground: BufferGeometry[] = [], SLAB = 6, JOINT = 0.025, HALF = END + 11;
for (let t = 0; t < TOWERS; t++) box(ground, 2 * WIDE, 0.4, 2 * FACE + 0.4, towerX(t), -0.2, 0);
for (const [a, b] of [[-HALF, towerX(0) - WIDE], ...Array.from({ length: TOWERS - 1 }, (_, t) => [towerX(t) + WIDE, towerX(t + 1) - WIDE]), [END, HALF]]) box(ground, b - a - JOINT, 0.4, 2 * FACE + 0.6, (a + b) / 2, STREET - 0.2, 0);
const COLS = 6;
for (const s of [-1, 1]) for (let i = 0; i < 10; i++) for (let c = 0; c < COLS; c++) box(ground, 2 * HALF / COLS - JOINT, 0.4, SLAB - JOINT, -HALF + (c + 0.5) * 2 * HALF / COLS, STREET - 0.2, s * (FACE + 0.3 + (i + 0.5) * SLAB));
weld(ground, cast);
plant([[-HALF + 1.6, 7.6, 5.2], [HALF - 1.4, 8, 5.6], [between(0) - 1, -8.6, 5], [between(1) + 0.6, -8.8, 5.6], [-HALF + 2, -8, 6], [HALF - 2, -8.4, 5.4]]);
