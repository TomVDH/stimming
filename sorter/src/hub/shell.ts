// The hub's building: dock walls, decks, girders, gantries, pylons and the roof trusses.
import { Mesh, MeshStandardMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, type Scene } from 'three';
import { ibeam } from '../hall/architecture.ts';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { buildRoof, skyMats } from '../hall/roof.ts';
import { mats } from '../hall/surfaces.ts';
import { HALL, LOOPS, PERIOD } from './flow.ts';
import { deckRoute, type Route } from './goods.ts';
import { boards } from './signs.ts';
import { HOUSE, PIT } from './house.ts';
import { DECK, DECKS, GANTRY, GIRDER, LAMPS, MEGA, PYLON, ROOF } from './mega.ts';

// Dark deck plate, so the boxes stand out.
const plate = new MeshStandardMaterial({ color: 0x474d57, roughness: 0.7, metalness: 0.35 });
const long = MEGA.near - MEGA.far, mid = MEGA.far + long / 2;

export function buildShell(scene: Scene, open: (side: number, at: number) => boolean) {
  const both = { cast: true };
  const columns: Copy[] = [], collars: Copy[] = [], bases: Copy[] = [], beams: Copy[] = [];
  const panels: Copy[] = [], cladding: Copy[] = [], posts: Copy[] = [];

  // The dock walls stand under the first deck; the near wall is full height.
  for (const side of [-1, 1]) for (let z = HALL.far + 6; z < HALL.near; z += 12) {
    if (!open(side, z)) panels.push({ x: side * (HALL.x + 0.5), y: 7, z, sx: 0.6, sy: 14, sz: 11.9 });
    posts.push({ x: side * HALL.x, y: 7.5, z: z - 6, sx: 1, sy: 15, sz: 1 });
  }
  // Past the docks the walls run closed to the far end.
  for (const side of [-1, 1]) for (let z = HALL.far - 24; z > MEGA.far; z -= 48) {
    panels.push({ x: side * (HALL.x + 0.5), y: 7.5, z, sx: 0.6, sy: 15, sz: 48 });
    posts.push({ x: side * HALL.x, y: 7.5, z: z - 24, sx: 1, sy: 15, sz: 1 });
  }
  for (let x = -HALL.x + 6; x < HALL.x; x += 12) if (!open(0, x)) panels.push({ x, y: 7, z: MEGA.near, sx: 11.9, sy: 14, sz: 0.6 });
  cladding.push({ x: 0, y: (14 + MEGA.roof) / 2, z: MEGA.near, sx: 2 * MEGA.x, sy: MEGA.roof - 14, sz: 0.5 });

  // Two rows of columns carry the girders over the sorting floor.
  for (let z = HALL.far; z <= HALL.near; z += 24) for (const side of [-1, 1]) {
    const x = side * 55, y = GIRDER.y - 3;
    columns.push({ x, y: y / 2, z, sx: 1, sy: y, sz: 1 });
    collars.push({ x, y: 1.1, z, sx: 1.16, sy: 1.4, sz: 1.16 });
    bases.push({ x, y: 0.1, z, sx: 1.8, sy: 0.2, sz: 1.8 });
    beams.push({ x: side * 48.6, y: y + 0.2, z, sx: 14, sy: 0.9, sz: 0.7 });
  }
  const run = HALL.near - HALL.far, at = (HALL.near + HALL.far) / 2;
  for (const side of [-1, 1]) for (const x of GIRDER.x) beams.push({ x: side * x, y: GIRDER.y - 1.7, z: at, sx: 1.2, sy: 2, sz: run });
  // Two cross girders hold the hung bridges of the upper tiers.
  for (const z of [-40, -150]) for (const e of [-0.62, 0.62]) {
    for (const h of [0, -2]) beams.push({ x: 0, y: GIRDER.y - 0.9 + h, z: z + e, sx: 88, sy: 0.32, sz: 0.32 });
    for (let x = -42, k = 0; x <= 42; x += 3, k++) beams.push({ x, y: GIRDER.y - 1.9, z: z + e, sx: 0.14, sy: 3.5, sz: 0.14, rz: k % 2 ? 0.95 : -0.95 });
  }

  // A gantry stands between two chutes and spans its loop.
  const legs: Copy[] = [], spans: Copy[] = [], hung: Copy[] = [], pools: Copy[] = [];
  for (const cx of LOOPS) for (let k = 0; k < GANTRY.count; k++) {
    const z = GANTRY.first - GANTRY.step * k;
    for (const e of [-1, 1]) legs.push({ x: cx + e * GANTRY.half, y: GANTRY.y / 2, z, sx: 0.26, sy: GANTRY.y, sz: 0.26 });
    spans.push({ x: cx, y: GANTRY.y - 0.05, z, sx: 2 * GANTRY.half + 0.3, sy: 0.45, sz: 0.26 });
    hung.push({ x: cx, y: GANTRY.y - LAMPS.gantry.down, z, sx: 0.5, sy: 0.16, sz: LAMPS.gantry.long });
    pools.push({ x: cx, y: 0.03, z, sx: 13, sz: 13 });
  }

  buildDecks(scene);
  // A lift shaft at each end feeds and empties the gantry belts.
  const shafts: Copy[] = [];
  for (const cx of LOOPS) for (const e of [-1, 1]) for (const z of [GANTRY.near + 0.6, GANTRY.near - PERIOD / 4 - 0.6]) {
    shafts.push({ x: cx + e * GANTRY.off, y: GANTRY.y / 2 - 0.3, z, sx: 1.7, sy: GANTRY.y - 0.6, sz: 1.7, color: 0xc9c2ae });
    for (const h of [1.2, 4.4, 7.6, 10.8]) shafts.push({ x: cx + e * GANTRY.off, y: h, z, sx: 1.8, sy: 0.24, sz: 1.8, color: 0xd9741c });
  }
  copies(scene, BOX, mats.tint, shafts, both);

  copies(scene, BOX, mats.concrete, panels);
  copies(scene, BOX, mats.sheet, cladding);
  copies(scene, ibeam(), mats.column, posts);
  copies(scene, ibeam(), mats.column, columns, both);
  copies(scene, BOX, mats.hazard, collars, both);
  copies(scene, BOX, mats.concrete, bases, both);
  copies(scene, BOX, mats.frame, beams, both);
  copies(scene, BOX, mats.frame, legs, both);
  copies(scene, BOX, mats.frame, spans, both);
  copies(scene, BOX, skyMats.lamp, hung, { receive: false });
  copies(scene, new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), skyMats.pool, pools, { receive: false });

  // The floor goes on past the sorting hall, with one pit.
  const half = HALL.x + 4, plan = new Shape(), pit = new Path(), { x, z } = HOUSE;
  plan.moveTo(-half, -HALL.far); plan.lineTo(half, -HALL.far); plan.lineTo(half, -MEGA.far); plan.lineTo(-half, -MEGA.far);
  pit.moveTo(x - PIT.x, PIT.z - z); pit.lineTo(x - PIT.x, -PIT.z - z); pit.lineTo(x + PIT.x, -PIT.z - z); pit.lineTo(x + PIT.x, PIT.z - z);
  plan.holes.push(pit);
  const floor = new Mesh(new ShapeGeometry(plan).rotateX(-Math.PI / 2), mats.floor);
  floor.position.y = -0.01;
  scene.add(floor);
  // air.ts lights the dust, so the roof draws no shafts here.
  buildRoof(scene, { x: MEGA.x, near: MEGA.near + 180, far: MEGA.far, roof: MEGA.roof, bay: ROOF.bay, gap: ROOF.gap, shafts: [0, 0], half: ROOF.half });
}

// Twelve decks a side, with their columns, rails, lamps and numbers.
function buildDecks(scene: Scene) {
  const slabs: Copy[] = [], edges: Copy[] = [], backs: Copy[] = [], columns: Copy[] = [], rails: Copy[] = [], lamps: Copy[] = [], pylons: Copy[] = [], trusses: Copy[] = [];
  const signs: Copy[] = [], routes: Route[] = [];
  for (const side of [-1, 1]) {
    DECKS.forEach(({ y, edge }, i) => {
      const x = (off: number) => side * (edge + off);
      slabs.push({ x: x(DECK.deep / 2), y: y - 0.7, z: mid, sx: DECK.deep, sy: 1.4, sz: long });
      edges.push({ x: x(-0.15), y: y - 0.7, z: mid, sx: 0.5, sy: 1.9, sz: long });
      for (const h of [0.6, 1.2]) rails.push({ x: x(0.2), y: y + h, z: mid, sx: 0.09, sy: 0.09, sz: long });
      // The back of the top deck of a block is open to the next block.
      backs.push({ x: x(DECK.deep - 1), y: y + DECK.rise / 2, z: mid, sx: 1, sy: DECK.rise, sz: long });
      for (let z = MEGA.near - 12; z > MEGA.far; z -= 24) if ((i + 1) % DECK.block) columns.push({ x: x(7.4), y: y + DECK.rise / 2 - 0.7, z, sx: 0.9, sy: DECK.rise - 1.4, sz: 0.9 });
      for (let z = MEGA.near - LAMPS.deck.step / 2; z > MEGA.far; z -= LAMPS.deck.step) lamps.push({ x: x(LAMPS.deck.in), y: y - LAMPS.deck.down, z, sx: 0.5, sy: 0.18, sz: LAMPS.deck.long });
      for (let z = -70; z > -900; z -= 96) {
        signs.push({ x: x(-0.6), y: y - 0.7, z: z - 17 * (i % 3), sx: 5.2, sy: 2.2, sz: 0.2, ry: -side * Math.PI / 2 });
        routes.push(deckRoute(side, i));
      }
    });
    // Pylons rise in front of the upper blocks and carry the roof.
    for (let z = PYLON.first; z > MEGA.far; z -= PYLON.step) pylons.push({ x: side * (DECK.edge + 2), y: (PYLON.foot + MEGA.roof) / 2, z, sx: 4, sy: MEGA.roof - PYLON.foot, sz: 4 });
  }
  // Deep trusses span the void under the roof.
  for (let z = PYLON.first; z > MEGA.far; z -= PYLON.step) {
    const y = MEGA.roof - 2, half = DECK.edge + 2;
    for (const h of [0, -14]) trusses.push({ x: 0, y: y + h, z, sx: 2 * half + (h ? 0 : 160), sy: 1.8, sz: 1.8 });
    for (let x = -half, k = 0; x < half - 1; x += half / 6, k++) trusses.push({ x: x + half / 12, y: y - 7, z, sx: 0.9, sy: Math.hypot(14, half / 6), sz: 0.9, rz: (k % 2 ? 1 : -1) * Math.atan2(half / 6, 14) });
  }
  copies(scene, BOX, plate, slabs);
  copies(scene, BOX, mats.paintLine, edges);
  copies(scene, BOX, mats.dark, backs);
  copies(scene, ibeam(), mats.column, columns);
  copies(scene, BOX, mats.paintLine, rails);
  copies(scene, BOX, skyMats.lamp, lamps, { receive: false });
  copies(scene, ibeam(), mats.column, pylons);
  copies(scene, BOX, mats.frame, trusses);
  boards(scene, 3, signs, routes);
}
