// The shop: glass on both streets, a door across the corner, the lit room, the signs.
import { BackSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Shape, SpotLight, Vector2, type RectAreaLight } from 'three/webgpu';
import { Fn, positionWorld } from 'three/tsl';
import { CUT, FRONT, HOUSE } from '../measures.ts';
import { ok } from '../color.ts';
import { BEAMS, CASTS, DOOR_PANE, FRONT_PANE, LEVEL, SIDE_PANE, TUBE, TUBES, indoors, rgb, type Pane } from '../light.ts';
import { QUARTIER, type Print } from '../posters.ts';
import { M, bake, box, flipped, icicles, live, panel, put, shade } from './kit.ts';
import { sillSnow } from './loft.ts';
import type { Site } from '../snow/crystals.ts';
import { advert, catNotice, doorCard, fascia, mottledGlass, ouvert, paneGlass, paperBack, transom } from './print.ts';
import { stock } from './stock.ts';
import { threshold } from './threshold.ts';
import { doorDecals } from './decals.ts';

export interface ShopState {
  /** Each light, 0 to 1. sign is the light box over the door. */
  sign: number;
  neon: number;
  fridge: number;
  /** The ceiling tubes, front to back. */
  rows: [number, number, number];
  /** The card on the door: 0 says OUVERT, 1 says FERMÉ. */
  card: number;
}
export interface Shop {
  group: Group;
  sills: Site[];
  posters(prints: Print[]): void;
  set(on: ShopState): void;
  /** Takes the shop's level from LEVEL. */
  dim(): void;
  /** The glass, the card and the stickers of the door, on its hinge. */
  swing: Group;
  /** Shows the backs of the glass, the prints and the snacks, for an eye in the shop. */
  inside(on: boolean): void;
  /** The window's neon alone, 0 to 1. */
  neon(level: number): void;
  /** The frames, the canopy, the door and the steps. The glass and the prints are not in it. */
  shell: Group;
}

const TOP = HOUSE.floor2;
/** The door's hinge, across the cut from its middle. */
export const HINGE = -.5;

/** Keeps the parts that the Blender front replaces in groups of their own. */
export interface Shell { all: Group; of(wall: Group): Group }

/** The light box turns twice above the door. Its underside shelters the step. */
function canopy(g: Group, front: Group, cut: Group, side: Group, shell: Shell) {
  const end = FRONT - .21, bend = 1.16, nose = .29;
  const signs: MeshStandardMaterial[] = [];
  // Parallel mitres meet without overlaps at each change of depth.
  const course = (mat: typeof M.iron, y: number, h: number, out: number) => {
    const corner = bend - (out - nose) * (Math.SQRT2 - 1);
    const plan = new Shape([new Vector2(-end, -out), new Vector2(-corner, -out),
      new Vector2(out, corner), new Vector2(out, end), new Vector2(-.14, end),
      new Vector2(-.14, CUT), new Vector2(-CUT, .14), new Vector2(-end, .14)]);
    put(shell.all, new ExtrudeGeometry(plan, { depth: h, bevelEnabled: false }), mat, 0, y).rotation.x = -Math.PI / 2;
  };
  course(M.frame, 2.74, .055, nose);
  course(M.black, 2.795, .715, nose);
  course(M.steel, 2.79, .035, nose + .024);
  course(M.steel, 3.48, .04, nose + .024);
  course(M.snow, 3.52, .08, nose + .036);
  const panelFace = (f: Group, text: string, mid: number, width: number, z: number) => {
    const m = fascia(text, f === cut);
    put(f, new PlaneGeometry(width - .038, .655), m, mid, 3.1525, z + .005);
    signs.push(m);
    for (const x of [mid - width / 2, mid + width / 2]) {
      box(shell.of(f), M.steel, [x - .017, x + .017], [2.8, 3.5], [z - .025, z + .022]);
    }
    icicles(f, mid - width / 2, mid + width / 2, 2.79, z + .022);
  };
  panelFace(front, 'DÉPANNEUR VILLENEUVE', -(end + bend) / 2, end - bend, nose);
  panelFace(side, 'TABAGIE • LOTO', (end + bend) / 2, end - bend, nose);
  panelFace(cut, 'BIÈRE ET VIN', 0, (bend + nose) * Math.SQRT2, (CUT - bend + nose) * Math.SQRT1_2);
  const map = transom(), number = new MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff });
  const piers = shell.of(cut);
  box(piers, M.iron, [-1.24, 1.24], [2.54, 2.76], [-.04, .05]);
  put(cut, new PlaneGeometry(1, .188), number, 0, 2.65, .054);
  signs.push(number);
  for (const x of [-1.24, 1.24]) {
    box(piers, M.trim, [x - .13, x + .13], [0, 2.76], [-.18, .12]);
    box(piers, M.stone, [x - .15, x + .15], [0, .53], [-.19, .14]);
    box(piers, M.frame, [x - .14, x + .14], [2.59, 2.74], [-.2, .15]);
    for (let i = -2; i <= 2; i++) box(piers, M.frame, [x + i * .048 - .008, x + i * .048 + .008], [.54, 2.59], [.12, .13]);
  }
  return signs;
}

export function createShop(wake: () => void): Shop {
  const g = new Group(), front = new Group(), side = new Group(), cut = new Group();
  // On the side street, local +x runs to -z.
  side.rotation.y = Math.PI / 2;
  cut.rotation.y = Math.PI / 4;
  cut.position.set(-CUT / 2, 0, -CUT / 2);
  g.add(front, side, cut);
  const all = new Group(), twins = new Map([front, side, cut].map(f => [f, f.clone()]));
  all.add(...twins.values());
  const shell: Shell = { all, of: wall => twins.get(wall)! };
  // The tubes light these; the sign lights those.
  const byTubes: (RectAreaLight | SpotLight)[] = [], bySign: RectAreaLight[] = [], byNeon: RectAreaLight[] = [];
  const signs = canopy(g, front, cut, side, shell), papers: ReturnType<typeof advert>[] = [];
  const glass = mottledGlass(wake), sills: Site[] = [];
  const now = { sign: 1, neon: 1, cold: 1 };

  /** The glass front on one street, from x0 to x1. */
  const face = (f: Group, x0: number, x1: number, pane: Pane) => {
    const a = x0 + 0.3, b = x1 - 0.3, mid = (a + b) / 2, s = shell.of(f);
    box(s, M.green, [x0, x1], [0, 0.65], [-0.25, 0]);
    box(s, M.green, [x0, x1], [2.75, TOP], [-0.25, 0]);
    box(s, M.green, [x0, a], [0, TOP], [-0.25, 0.02]);
    box(s, M.green, [b, x1], [0, TOP], [-0.25, 0.02]);
    for (const x of [(a + mid) / 2, (mid + b) / 2]) {
      sillSnow(s, sills, (u, v, h) => [x + u * ((b - a) / 4 - .012), .64 + h, .063 + v * .071], .077, x);
    }
    for (const x of [a, mid, b]) {
      box(s, M.iron, [x - .045, x + .045], [.65, 2.75], [-.12, .03]);
      box(s, M.trim, [x - .031, x + .031], [.65, 2.75], [.03, .052]);
      box(s, M.frame, [x - .028, x - .018], [.65, 2.75], [.052, .059]);
    }
    for (const y of [.71, 2.707]) box(s, M.trim, [a, b], [y - .034, y + .034], [-.12, .022]);
    for (const x of [(a + mid) / 2, (mid + b) / 2]) {
      put(f, paneGlass((b - a) / 2, 2.05, x < mid ? 0 : 1, f === side), glass, x, 1.725, -.003);
    }
    for (const slot of pane.sheets) papers.push(advert(f, slot));
    for (let x = a; x < b; x += .24) box(s, M.iron, [x, x + .01], [.06, .63], [0, .015]);
    box(s, M.steel, [a, b], [.57, .64], [0, .12]);
    // The beam does the rest: this is the light that the glass scatters.
    byTubes.push(panel(f, TUBE, 2.5, b - a, 2, mid, 1.7, 0.04));
    bySign.push(panel(f, ok(0.95, 0.04, 90), 2.6, b - a, 0.6, mid, 3.15, 0.36, 0.7));
  };
  face(front, -FRONT, -CUT, FRONT_PANE);
  face(side, CUT, FRONT, SIDE_PANE);
  const tubesMap = ouvert();
  const neon = new MeshStandardMaterial({ color: M.black.color, roughness: .26, emissiveMap: tubesMap, emissive: 0xffffff });
  box(front, M.iron, [-4.006, -2.51], [2.004, 2.637], [-.155, -.085]);
  put(front, new PlaneGeometry(1.46, .6), neon, -3.26, 2.32, -.08);
  for (const x of [-3.87, -2.64]) box(front, M.black, [x, x + .012], [2.63, 2.8], [-.14, -.12]);
  byNeon.push(panel(front, ok(.65, .24, 27), 18, 1.35, .48, -3.26, 2.32, .09, .63));
  // The back of the red tubes lights the mullion and canopy.
  const spill = panel(front, ok(.64, .24, 27), 3.6, 1.32, .46, -3.26, 2.32, .17);
  spill.rotation.set(.24, 0, 0);
  byNeon.push(spill);

  // The cut: a door between two panes, two steps up.
  const w = CUT * Math.SQRT1_2;
  const door = shell.of(cut), swing = new Group(), leaf = new Group();
  // The glass, the card and the stickers of the door turn on its hinge.
  swing.position.x = HINGE; leaf.position.x = -HINGE;
  swing.add(leaf); cut.add(swing);
  box(door, M.green, [-w, w], [2.6, TOP], [-0.2, 0]);
  for (const x of [-w, -0.55, 0.55, w]) box(door, M.trim, [x - 0.05, x + 0.05], [0.3, 2.6], [-0.12, 0]);
  box(door, M.green, [-w, -0.55], [0, 0.65], [-0.2, 0]);
  box(door, M.green, [0.55, w], [0, 0.65], [-0.2, 0]);
  box(door, M.trim, [-0.55, 0.55], [1.15, 1.21], [0, 0.05]);
  const { sheets, blades } = threshold(front, side, cut, leaf, glass, shell);
  sheets.push(catNotice(front, wake), doorDecals(cut, leaf, wake));
  const card = doorCard(leaf);
  for (const slot of DOOR_PANE.sheets) papers.push(advert(cut, slot));
  const sheet = new Image();
  let selection = QUARTIER;
  const posters = (prints: Print[]) => {
    selection = prints;
    if (!sheet.naturalWidth) return;
    for (const p of papers) p.set(sheet, prints[p.index]);
    for (const beam of BEAMS) beam.repaint(prints);
    wake();
  };
  sheet.onload = () => posters(selection);
  sheet.src = './posters.webp';
  byTubes.push(panel(cut, TUBE, 2.2, 1.1, 2.1, 0, 1.5, 0.05));
  bySign.push(panel(cut, ok(.93, .07, 76), 12, 1.45, .22, 0, 2.72, .37, 1.55));

  // Both slabs stop at the diagonal doorway.
  const slab = new Shape([new Vector2(-FRONT, .18), new Vector2(.18 - CUT, .18),
    new Vector2(-.18, CUT - .18), new Vector2(-.18, FRONT), new Vector2(-FRONT, FRONT)]);
  for (const [mat, y, depth] of [[M.floor, -.05, .33], [M.wall, 2.9, .1]] as const) {
    put(g, new ExtrudeGeometry(slab, { depth, bevelEnabled: false }), mat, 0, y).rotation.x = -Math.PI / 2;
  }
  box(g, M.wall, [-FRONT, -FRONT + 0.1], [0, 3], [-FRONT, -0.25]);
  box(g, M.wall, [-FRONT, -0.25], [0, 3], [-FRONT, -FRONT + 0.1]);
  const { fridge, labels, rear } = stock(g, sheet, wake);
  // Each row dims on its own.
  const tubes = [-1.4, -3.2, -5].map(z => {
    const m = M.tube.clone();
    box(g, M.frame, [-5.23, -1.57], [2.84, 2.91], [z - .145, z + .145]);
    return { m, level: 1, pair: [-.08, .08].map(d => live(box(g, m, [-5.2, -1.6], [2.78, 2.84], [z + d - .032, z + d + .032]))) };
  });

  // Each pane throws a beam, with the shadow of its bars and posters in it.
  for (const b of BEAMS) {
    const l = new SpotLight(TUBE, b.pane.k, 24, 1.25, 0.25, 2);
    l.position.copy(b.from);
    l.target.position.copy(b.from).add(b.out);
    (l as unknown as { colorNode: unknown }).colorNode = Fn(() => b.cast(positionWorld, true));
    shade(l, 5);
    // The glass has its own shadow: only things in the street throw one here.
    l.shadow.camera.layers.set(CASTS);
    g.add(l, l.target);
    byTubes.push(l);
  }
  // These two stay in the room: no wall stops a point light.
  for (const [x, z, k] of [[-4.2, -1.25, 32], [-1.9, -4.2, 49]]) {
    const p = new PointLight(TUBE, 1, 9, 2);
    p.position.set(x, 2.4, z);
    (p as unknown as { colorNode: unknown }).colorNode = rgb(TUBE, k).mul(LEVEL.shop).mul(TUBES).mul(indoors(positionWorld));
    g.add(p);
  }
  bake(g);
  g.add(bake(all));
  // The glass has one face, for the street. Inside, the same mist shows from behind.
  const mist = new MeshBasicMaterial({ map: glass.map, transparent: true, depthWrite: false, side: BackSide, opacity: .34 }), panes = g.children.find((o): o is Mesh => o instanceof Mesh && o.material === glass)!;
  put(rear, panes.geometry.clone(), mist).castShadow = false;
  const returns = put(rear, flipped(new PlaneGeometry(.52, .34)), paperBack(sheets[0].map!, .2), .007, 1.29, -2.55);
  returns.rotation.set(0, Math.PI / 2, -.06, 'YXZ');
  bake(rear).visible = false;
  g.add(rear);
  const doorMist = live(put(leaf, paneGlass(1, 2.26, 2, false), mist, 0, 1.45, -.004));
  doorMist.castShadow = doorMist.visible = false;

  const full = byTubes.map(l => l.intensity), lit = bySign.map(l => l.intensity), red = byNeon.map(l => l.intensity);
  // These shine by the tubes' light: their own colours at level 1.
  const tube = M.tube.color.clone(), led = M.fridge.color.clone();
  let tubeLevel = 1;
  const dim = () => {
    const k = LEVEL.shop.value;
    byTubes.forEach((l, i) => { l.intensity = full[i] * k * TUBES.value; });
    for (const { m, level } of tubes) m.color.copy(tube).multiplyScalar(k * level);
    M.fridge.color.copy(led).multiplyScalar(k * now.cold);
    fridge.color.setScalar(Math.max(.009, 1.8 * k * now.cold));
    // Only the ceiling tubes backlight the condensation.
    glass.emissiveIntensity = .95 * k * TUBES.value;
    mist.color.setScalar(.02 + .5 * k * TUBES.value);
    for (const m of [...sheets, ...card.faces, labels]) m.emissiveIntensity = .44 * k * TUBES.value;
    for (const blade of blades) blade.emissiveIntensity = now.sign * .21 * k;
    for (const paper of papers) paper.material.emissiveIntensity = .96 * k * TUBES.value;
    bySign.forEach((l, i) => { l.intensity = lit[i] * k * now.sign; });
    byNeon.forEach((l, i) => { l.intensity = red[i] * k * now.neon; });
    for (const s of signs) s.emissiveIntensity = 2.1 * k * now.sign;
    neon.emissiveIntensity = 4 * k * tubeLevel * now.neon;
  };
  return {
    group: g, shell: all, posters, sills, swing,
    inside(on) {
      mist.visible = glass.visible;
      rear.visible = doorMist.visible = on;
      for (const paper of papers) paper.back.visible = on;
    },
    dim,
    neon(level: number) { if (level !== tubeLevel) { tubeLevel = level; neon.emissiveIntensity = 4 * LEVEL.shop.value * level * now.neon; } },
    set(on) {
      TUBES.value = (on.rows[0] + on.rows[1] + on.rows[2]) / 3;
      tubes.forEach((row, i) => { row.level = on.rows[i]; for (const t of row.pair) t.visible = row.level > .01; });
      now.sign = on.sign; now.neon = on.neon; now.cold = on.fridge;
      card.turn(on.card);
      dim();
    },
  };
}
