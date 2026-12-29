// The shop: glass on both streets, a door across the corner, the lit room, the signs.
// Blockout: plain boxes at true size. The posters are blank colour sheets.
import { Group, MeshBasicMaterial, PointLight, SpotLight, type Mesh, type RectAreaLight } from 'three/webgpu';
import { CUT, FRONT, HOUSE } from '../measures.ts';
import { ok } from '../color.ts';
import { M, PACKS, TUBE, bake, box, live, panel, posters, shade, sign, type Sheet } from './kit.ts';

export interface ShopState {
  sign: boolean;
  fridge: boolean;
  /** The ceiling tubes, front to back. */
  rows: [boolean, boolean, boolean];
}
export interface Shop { group: Group; set(on: ShopState): void }

const TOP = HOUSE.floor2;

/** Shelves full of packs, from x0 to x1 at z. */
function shelves(g: Group, x0: number, x1: number, z: number, levels = [0.45, 0.95, 1.45]) {
  for (const y of levels) {
    box(g, M.trim, [x0, x1], [y - 0.03, y], [z - 0.25, z + 0.25]);
    for (const side of [-1, 1]) for (let x = x0 + 0.05, i = side + 1; x < x1 - 0.1; i++) {
      const w = 0.14 + 0.13 * ((i * 7 + Math.round(y * 10)) % 5) / 4, h = 0.2 + 0.18 * ((i * 5 + Math.round(-z * 10)) % 4) / 3;
      box(g, PACKS[(i * 5 + Math.round(y * 20)) % 6], [x, x + w - 0.02], [y, y + h], side > 0 ? [z + 0.02, z + 0.22] : [z - 0.22, z - 0.02]);
      x += w;
    }
  }
}

export function createShop(): Shop {
  const g = new Group(), front = new Group(), side = new Group(), cut = new Group();
  // On the side street, local +x runs to -z.
  side.rotation.y = Math.PI / 2;
  cut.rotation.y = Math.PI / 4;
  cut.position.set(-CUT / 2, 0, -CUT / 2);
  g.add(front, side, cut);
  // The tubes light these; the sign lights those.
  const byTubes: (RectAreaLight | SpotLight | PointLight)[] = [], bySign: RectAreaLight[] = [], signs: Mesh[] = [];

  /** The glass front on one street, from x0 to x1. */
  const face = (f: Group, x0: number, x1: number, sheets: Sheet[], text: string) => {
    const a = x0 + 0.3, b = x1 - 0.3, mid = (a + b) / 2;
    box(f, M.green, [x0, x1], [0, 0.65], [-0.25, 0]);
    box(f, M.green, [x0, x1], [2.75, TOP], [-0.25, 0]);
    box(f, M.green, [x0, a], [0, TOP], [-0.25, 0.02]);
    box(f, M.green, [b, x1], [0, TOP], [-0.25, 0.02]);
    box(f, M.snow, [a, b], [0.65, 0.7], [0, 0.1]);
    for (const x of [a, mid, b]) box(f, M.trim, [x - 0.04, x + 0.04], [0.65, 2.75], [-0.12, -0.02]);
    posters(f, sheets, -0.015);
    byTubes.push(panel(f, TUBE, 8, b - a, 2, mid, 1.7, 0.04));
    bySign.push(panel(f, ok(0.95, 0.04, 90), 2.6, b - a, 0.6, mid, 3.15, 0.36, 0.7));
    box(f, M.black, [a - 0.08, b + 0.08], [2.8, 3.5], [0, 0.28]);
    box(f, M.snow, [a - 0.08, b + 0.08], [3.5, 3.6], [0.02, 0.28]);
    const s = sign([[text, 0.36, 0.56]], b - a, 0.66, '#f5f1e4', '#a81c1c');
    s.position.set(mid, 3.15, 0.29);
    f.add(s);
    signs.push(s);
  };
  face(front, -FRONT, -CUT, [[-6.1, 1.5, 0.6, 0.9, 0], [-5.4, 1.9, 0.7, 0.5, 1], [-3.5, 1.3, 0.7, 1, 2]], 'DÉPANNEUR');
  face(side, CUT, FRONT, [[2.6, 1.9, 0.8, 0.5, 3], [3.6, 1.35, 0.6, 0.95, 5], [5.2, 1.8, 0.75, 0.6, 4]], 'LANTERNE');

  // The cut: a door between two panes, two steps up, a post at the corner.
  const w = CUT * Math.SQRT1_2;
  box(cut, M.green, [-w, w], [2.6, TOP], [-0.2, 0]);
  for (const x of [-w, -0.55, 0.55, w]) box(cut, M.trim, [x - 0.05, x + 0.05], [0.3, 2.6], [-0.12, 0]);
  box(cut, M.green, [-w, -0.55], [0, 0.65], [-0.2, 0]);
  box(cut, M.green, [0.55, w], [0, 0.65], [-0.2, 0]);
  box(cut, M.trim, [-0.55, 0.55], [1.15, 1.21], [0, 0.05]);
  box(cut, M.stone, [-0.95, 0.95], [0, 0.3], [-0.3, 0.45]);
  box(cut, M.stone, [-1.15, 1.15], [0, 0.15], [-0.3, 0.8]);
  byTubes.push(panel(cut, TUBE, 7, 1.1, 2.1, 0, 1.5, 0.05));
  // Two panels: the post stands between them.
  for (const [text, x, size] of [['BIÈRE FROIDE', -0.68, 0.21], ['VIN', 0.68, 0.28]] as const) {
    const s = sign([[text, 0.21, size]], 1.15, 0.4, '#a81c1c', '#f8e6b0');
    s.position.set(x, 3.1, 0.01);
    cut.add(s);
    signs.push(s);
  }
  box(g, M.iron, [-0.22, -0.08], [0, TOP], [-0.22, -0.08]);

  // The room, open to both streets.
  box(g, M.floor, [-FRONT, -0.25], [-0.05, 0.28], [-FRONT, -CUT]);
  box(g, M.floor, [-FRONT, -CUT], [-0.05, 0.28], [-CUT, -0.25]);
  box(g, M.wall, [-FRONT, -0.25], [2.9, 3], [-FRONT, -0.25]);
  box(g, M.wall, [-FRONT, -FRONT + 0.1], [0, 3], [-FRONT, -0.25]);
  box(g, M.wall, [-FRONT, -0.25], [0, 3], [-FRONT, -FRONT + 0.1]);
  const fridge = live(box(g, M.fridge, [-5.6, -1], [0.45, 2.2], [-FRONT + 0.1, -FRONT + 0.16]));
  for (let x = -5.6; x <= -0.9; x += 0.92) box(g, M.trim, [x - 0.03, x + 0.03], [0.3, 2.3], [-FRONT + 0.1, -FRONT + 0.2]);
  shelves(g, -5.6, -2.6, -2.2);
  shelves(g, -5.6, -2.6, -4.2);
  box(g, M.wood, [-1.5, -0.7], [0.28, 1.25], [-5.4, -3.2]);
  const tubes = [-1.4, -3.2, -5].map(z => live(box(g, M.tube, [-5.2, -1.6], [2.82, 2.87], [z - 0.06, z + 0.06])));

  // The hard part of the shop's light leaves by the cut corner.
  const hard = new SpotLight(TUBE, 190, 18, 1.2, 0.5, 2);
  hard.position.set(-3.4, 2.6, -3.4);
  hard.target.position.set(1.5, 0, 1.5);
  shade(hard, 6);
  g.add(hard, hard.target);
  byTubes.push(hard);
  for (const [x, z] of [[-4.6, -1.8], [-1.8, -4.6]]) {
    const p = new PointLight(TUBE, 55, 9, 2);
    p.position.set(x, 2.4, z);
    g.add(p);
    byTubes.push(p);
  }
  bake(g);

  const full = byTubes.map(l => l.intensity), lit = bySign.map(l => l.intensity);
  return {
    group: g,
    set(on) {
      const k = on.rows.filter(Boolean).length / 3;
      tubes.forEach((t, i) => { t.visible = on.rows[i]; });
      byTubes.forEach((l, i) => { l.intensity = full[i] * k; });
      bySign.forEach((l, i) => { l.intensity = on.sign ? lit[i] : 0; });
      for (const s of signs) (s.material as MeshBasicMaterial).color.setScalar(on.sign ? 1.6 : 0.02);
      fridge.visible = on.fridge;
    },
  };
}
