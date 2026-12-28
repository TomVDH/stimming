// The block round the shop: the flat above, its stair, the houses, the cars, the lamps, the trees.
import { Group, Mesh } from 'three/webgpu';
import { float, normalGeometry } from 'three/tsl';
import { CASTS, LEVEL } from '../light.ts';
import { HOUSE, HYDRANT, PARKED, POSTS, SIGNPOST } from '../measures.ts';
import { M, bake } from './kit.ts';
import type { SnowLook } from '../snow/look.ts';
import { roofSites, walkSites, type Site } from '../snow/crystals.ts';
import { PAINT, car } from './cars.ts';
import { BRICK, layBrick } from './brick.ts';
import { backs } from './backs.ts';
import { house } from './houses.ts';
import { plumes, type Flue, type Plume } from './flues.ts';
import { building, type Pane } from './building.ts';
import { binBags, hydrant, lamp, noParking, tree } from './things.ts';

export interface Street {
  group: Group;
  sites: Site[];
  /** The crystals on the old cars' snow. */
  roofs: Site[];
  /** The windows of the flat above the shop. */
  panes: Pane[];
  /** The smoke over the neighbours' chimneys. */
  smoke: Plume[];
  /** The curved stair, its landing and the rain pipe. */
  stairs: Group;
  /** The lamps' metal, the trees, the hydrant, the parking signs' metal and the bin bags. */
  things: Group;
  /** The parked cars and their snow. The plates are not in it. */
  cars: Group;
  /** Takes the lamps' level from LEVEL. */
  dim(): void;
}

/** look gives the ground's own snow, for what lies on the cars. */
export function createStreet(look: SnowLook): Street {
  const g = new Group(), stairs = new Group(), things = new Group(), kerb = new Group(), across = new Group(), bags = new Group(), parked = new Group(), near = new Group(), front = new Group(), side = new Group();
  // On the side street, local +x runs to -z.
  // A baked mesh keeps world normals: its slope comes from them.
  const up = normalGeometry.normalize(), snow = look({ depth: float(1), around: float(1), loose: float(0), slope: up.xz.div(up.y.max(0.15)).negate() });
  side.rotation.y = across.rotation.y = Math.PI / 2;
  g.add(front, side);
  things.add(kerb, across);

  const sills: Site[] = [];
  const panes = building(g, front, side, sills, stairs);

  // Row houses down each street, into the snow.
  const a = HOUSE.side + 0.05;
  const flues: Flue[] = [];
  for (const [x, y, z] of [
    ...house(front, -18, -a, { brick: BRICK.tan, lit: [M.dark, M.warm, M.dark, M.dark, M.dim, M.dark], balcony: [1], stacks: [-15.8], tin: 'green' }),
    ...house(front, -27, -18.05, { brick: BRICK.red, h: 7.3, lit: [M.dark, M.dark, M.warm], stair: -1, stacks: [-25.6], tin: 'cream' }),
    ...house(front, -40, -27.05, { brick: BRICK.brown, lit: [M.dark, M.dim], stacks: [-36.4], tin: 'red' }),
  ]) flues.push({ x, y, z });
  for (const [x, y, z] of [
    ...house(side, a, 18, { brick: BRICK.red, h: 6.8, lit: [M.dim, M.dark, M.dark, M.dark, M.dark, M.warm], stair: 1, stacks: [16.6], tin: 'cream' }),
    ...house(side, 18.05, 27, { brick: BRICK.tan, h: 7.4, lit: [M.dark, M.warm], balcony: [1], stacks: [26], tin: 'green' }),
    ...house(side, 27.05, 40, { brick: BRICK.brown, lit: [M.dark, M.dark, M.dim], stacks: [36.2], tin: 'red' }),
  ]) flues.push({ x: z, y, z: -x });
  const { line, frontK, sideK } = POSTS;
  const lamps = POSTS.front.map((x, i) => lamp(front, kerb, x, line, { k: frontK[i] }));
  // The lamp nearest the shop on the side street casts the shadows.
  lamps.push(...POSTS.side.map((x, i) => lamp(side, across, x, line, i ? { k: sideK[i] } : { k: sideK[i], shadow: true, dx: -0.6 })));
  for (const [x, seed] of [[-15.4, 3], [-21.6, 8]]) tree(kerb, x, 2.5, seed);
  for (const [x, seed] of [[13, 5], [19.2, 2]]) tree(across, x, 2.5, seed);
  hydrant(kerb, HYDRANT.x, HYDRANT.z);
  noParking(front, kerb, SIGNPOST.x, SIGNPOST.z, 0.7);
  noParking(side, across, 15.2, 3.2, -0.7);
  // Parked cars, close together along the kerb.
  car(g, parked, -14.2, 4.5, 0, { shape: 'tall', paint: PAINT.grey, snow, deep: 0.24, seed: 2, wipers: true });
  car(g, parked, -19.4, 4.5, 0, { shape: 'sedan', paint: PAINT.navy, snow, deep: 0.2, seed: 3 });
  car(g, parked, -24.6, 4.5, 0, { shape: 'hatch', paint: PAINT.sand, snow, seed: 4 });
  car(g, parked, PARKED.x, -12.7, Math.PI / 2, { shape: 'tall', paint: PAINT.navy, snow, deep: 0.26, seed: 5 });
  car(g, parked, PARKED.x, -17.9, Math.PI / 2, { shape: 'sedan', paint: PAINT.sand, snow, seed: 6 });
  car(g, parked, PARKED.x, -23, Math.PI / 2, { shape: 'hatch', paint: PAINT.green, snow, seed: 7 });
  // These stand in the shop's beams: they throw a shadow there.
  binBags(bags);
  car(g, near, PARKED.x, PARKED.z, Math.PI / 2, { shape: 'hatch', paint: PAINT.red, snow, near: true, wipers: true });
  bake(g);
  layBrick(g);
  g.add(bake(stairs), bake(things), bake(parked));
  things.add(bake(bags));
  for (const m of bags.children) m.layers.enable(CASTS);
  for (const m of bake(near).children) m.layers.enable(CASTS);
  parked.add(near);
  const sites = walkSites(), roofs: Site[] = [];
  g.traverse(m => {
    if (m instanceof Mesh && (m.material === snow || m.material === M.snow)) {
      roofSites(m.material === snow ? roofs : sites, m.geometry.getAttribute('position').array, m.material === snow);
    }
  });
  sites.push(...sills);
  // These come after the count of roof snow: no crystal lights so far off.
  const far = backs();
  g.add(far.group);
  const full = lamps.map(l => l.intensity), head = M.lamp.color.clone();
  return {
    group: g, stairs, things, cars: parked, sites, roofs, panes, smoke: plumes(flues, far.flues),
    dim() {
      lamps.forEach((l, i) => { l.intensity = full[i] * LEVEL.street.value; });
      M.lamp.color.copy(head).multiplyScalar(LEVEL.street.value);
    },
  };
}
